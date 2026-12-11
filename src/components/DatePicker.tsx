import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import ControlButton from './ControlButton'

const WEEKDAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']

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

function capitalize(value: string) {
  return value.charAt(0).toLocaleUpperCase('nl-NL') + value.slice(1)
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
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(parseDate(value) ?? new Date()))
  const pickerRef = useRef<HTMLDivElement>(null)
  const selectedDate = parseDate(value)
  const todayValue = toDateValue(new Date())
  const monthTitle = capitalize(new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(visibleMonth))
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()
  const firstWeekday = (new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay() + 6) % 7
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const displayValue = selectedDate
    ? new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }).format(selectedDate)
    : 'Kies een datum'

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !pickerRef.current?.contains(event.target)) setOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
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
      return
    }
    setVisibleMonth(startOfMonth(selectedDate ?? new Date()))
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
                onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}
              ><ChevronLeft size={16} /></button>
              <strong>{monthTitle}</strong>
              <button
                type="button"
                aria-label="Volgende maand"
                onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}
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
                    }}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
            <div className="calendar-footer">
              <button type="button" disabled={!value} onClick={() => {
                onChange('')
                setOpen(false)
              }}>Wissen</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
