import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import ControlButton from './ControlButton'
import OptionMenu, { type OptionMenuOption } from './OptionMenu'

const WEEKDAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
const MONTHS = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
]
const monthOptions: OptionMenuOption<string>[] = MONTHS.map((month, index) => ({
  value: String(index),
  label: month.charAt(0).toLocaleUpperCase('nl-NL') + month.slice(1),
}))

function parseDate(value: string) {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 12)
}

export default function DatePicker({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: string
  min?: string
  max?: string
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [openSelector, setOpenSelector] = useState<'month' | 'year' | null>(null)
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(parseDate(value) ?? new Date()))
  const pickerRef = useRef<HTMLDivElement>(null)
  const pickerId = label.toLocaleLowerCase('nl-NL').replace(/\s+/g, '-')
  const selectedDate = parseDate(value)
  const todayValue = toDateValue(new Date())
  const currentYear = Number(todayValue.slice(0, 4))
  const yearCandidates = [
    currentYear - 30,
    currentYear + 10,
    visibleMonth.getFullYear(),
    selectedDate?.getFullYear(),
    min ? Number(min.slice(0, 4)) : undefined,
    max ? Number(max.slice(0, 4)) : undefined,
  ].filter((year): year is number => year !== undefined)
  const firstYear = Math.min(...yearCandidates)
  const lastYear = Math.max(...yearCandidates)
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index)
  const yearOptions: OptionMenuOption<string>[] = years.map((year) => ({ value: String(year), label: String(year) }))
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()
  const firstWeekday = (new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay() + 6) % 7
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const displayValue = selectedDate
    ? new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }).format(selectedDate)
    : 'Kies een datum'

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !pickerRef.current?.contains(event.target)) {
        setOpen(false)
        setOpenSelector(null)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        setOpenSelector(null)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function toggleCalendar() {
    if (open) {
      setOpen(false)
      setOpenSelector(null)
      return
    }
    setVisibleMonth(startOfMonth(selectedDate ?? new Date()))
    setOpenSelector(null)
    setOpen(true)
  }

  return (
    <div className="period-date-field">
      <span>{label}</span>
      <div className="custom-date-picker" ref={pickerRef}>
        <ControlButton
          type="button"
          className="calendar-trigger"
          active={open}
          aria-label={`${label}: ${displayValue}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggleCalendar}
        >
          <CalendarDays size={15} className="control-button-icon" aria-hidden="true" />
          <span>{displayValue}</span>
        </ControlButton>
        {open && (
          <div className="calendar-popover" role="dialog" aria-label={`${label} kiezen`}>
            <div className="calendar-header">
              <button
                type="button"
                aria-label="Vorige maand"
                onClick={() => {
                  setOpenSelector(null)
                  setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))
                }}
              ><ChevronLeft size={16} /></button>
              <div className="calendar-header-title">
                <div className="calendar-selector">
                  <button
                    className="calendar-value-trigger"
                    type="button"
                    aria-label={`${label} maand: ${monthOptions[visibleMonth.getMonth()].label}`}
                    aria-haspopup="menu"
                    aria-expanded={openSelector === 'month'}
                    aria-controls={`${pickerId}-month-menu`}
                    onClick={() => setOpenSelector((current) => current === 'month' ? null : 'month')}
                  >{monthOptions[visibleMonth.getMonth()].label}<ChevronDown size={12} /></button>
                  {openSelector === 'month' && (
                    <OptionMenu
                      id={`${pickerId}-month-menu`}
                      label={`${label} maand`}
                      options={monthOptions}
                      value={String(visibleMonth.getMonth())}
                      className="calendar-date-menu calendar-month-menu"
                      scrollSelectedIntoView
                      onSelect={(month) => {
                        setVisibleMonth((date) => new Date(date.getFullYear(), Number(month), 1, 12))
                        setOpenSelector(null)
                      }}
                    />
                  )}
                </div>
                <div className="calendar-selector">
                  <button
                    className="calendar-value-trigger"
                    type="button"
                    aria-label={`${label} jaar: ${visibleMonth.getFullYear()}`}
                    aria-haspopup="menu"
                    aria-expanded={openSelector === 'year'}
                    aria-controls={`${pickerId}-year-menu`}
                    onClick={() => setOpenSelector((current) => current === 'year' ? null : 'year')}
                  >{visibleMonth.getFullYear()}<ChevronDown size={12} /></button>
                  {openSelector === 'year' && (
                    <OptionMenu
                      id={`${pickerId}-year-menu`}
                      label={`${label} jaar`}
                      options={yearOptions}
                      value={String(visibleMonth.getFullYear())}
                      className="calendar-date-menu calendar-year-menu"
                      scrollSelectedIntoView
                      onSelect={(year) => {
                        setVisibleMonth((month) => new Date(Number(year), month.getMonth(), 1, 12))
                        setOpenSelector(null)
                      }}
                    />
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Volgende maand"
                onClick={() => {
                  setOpenSelector(null)
                  setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))
                }}
              ><ChevronRight size={16} /></button>
            </div>
            <div className="calendar-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
            </div>
            <div className="calendar-days">
              {Array.from({ length: cellCount }, (_, index) => {
                const day = index - firstWeekday + 1
                if (day < 1 || day > daysInMonth) return <span className="calendar-empty-day" key={index} />

                const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day, 12)
                const dateValue = toDateValue(date)
                const isSelected = dateValue === value
                const isToday = dateValue === todayValue
                const isDisabled = Boolean((min && dateValue < min) || (max && dateValue > max))
                const className = [
                  'calendar-day',
                  isSelected && 'calendar-day-selected',
                  isToday && 'calendar-day-today',
                ].filter(Boolean).join(' ')

                return (
                  <button
                    type="button"
                    className={className}
                    key={dateValue}
                    aria-label={new Intl.DateTimeFormat('nl-NL', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }).format(date)}
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                    disabled={isDisabled}
                    onClick={() => {
                      onChange(dateValue)
                      setOpen(false)
                      setOpenSelector(null)
                    }}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
            <div className="calendar-footer">
              <button
                type="button"
                disabled={Boolean((min && todayValue < min) || (max && todayValue > max))}
                onClick={() => {
                  onChange(todayValue)
                  setOpen(false)
                  setOpenSelector(null)
                }}
              >Vandaag</button>
              <button type="button" disabled={!value} onClick={() => {
                onChange('')
                setOpen(false)
                setOpenSelector(null)
              }}>Wissen</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
