import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { PeriodSelection } from '../domain/period'
import ControlButton from './ControlButton'
import DatePicker from './DatePicker'
import OptionMenu from './OptionMenu'

const granularityOptions: { value: PeriodSelection['granularity']; label: string }[] = [
  { value: 'day', label: 'Per dag' },
  { value: 'week', label: 'Per week' },
  { value: 'month', label: 'Per maand' },
]

export default function PeriodFilter({
  period,
  latestTransactionDate,
  onChange,
}: {
  period: PeriodSelection
  latestTransactionDate: string
  onChange: (period: PeriodSelection) => void
}) {
  const invalidRange = Boolean(period.from && period.to && period.from > period.to)
  const [granularityOpen, setGranularityOpen] = useState(false)
  const [todayValue] = useState(() => {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  })
  const granularityRef = useRef<HTMLDivElement>(null)
  const granularityTriggerRef = useRef<HTMLButtonElement>(null)
  const maxAvailableDate = latestTransactionDate > todayValue ? latestTransactionDate : todayValue
  const maxFromDate = period.to && period.to < maxAvailableDate ? period.to : maxAvailableDate

  useEffect(() => {
    if (!granularityOpen) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !granularityRef.current?.contains(event.target)) {
        setGranularityOpen(false)
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setGranularityOpen(false)
        granularityTriggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [granularityOpen])

  const selectedGranularity = granularityOptions.find((option) => option.value === period.granularity)

  return (
    <section className="panel period-filter" aria-label="Periodefilter">
      <div className="period-filter-heading">
        <div>
          <h2>Periode</h2>
          <p>Filter het dashboard en de transactielijst; het maandbudget blijft op deze maand.</p>
        </div>
        <button
          className="period-reset"
          type="button"
          disabled={!period.from && !period.to}
          onClick={() => onChange({ ...period, from: '', to: '' })}
        >
          Hele periode
        </button>
      </div>
      <div className="period-controls">
        <DatePicker
          label="Vanaf"
          value={period.from}
          max={maxFromDate}
          onChange={(from) => onChange({ ...period, from })}
        />
        <DatePicker
          label="Tot en met"
          value={period.to}
          min={period.from || undefined}
          max={maxAvailableDate}
          onChange={(to) => onChange({ ...period, to })}
        />
        <div className="period-select-field">
          <span>Weergave</span>
          <div className="period-view-select" ref={granularityRef}>
            <ControlButton
              ref={granularityTriggerRef}
              className="period-view-trigger"
              active={granularityOpen}
              type="button"
              aria-haspopup="menu"
              aria-expanded={granularityOpen}
              aria-controls="period-granularity-menu"
              onClick={() => setGranularityOpen((open) => !open)}
            >
              <span>{selectedGranularity?.label}</span>
              <ChevronDown size={14} className="control-button-chevron" />
            </ControlButton>
            {granularityOpen && (
              <OptionMenu
                id="period-granularity-menu"
                label="Weergave"
                options={granularityOptions}
                value={period.granularity}
                className="period-view-menu"
                onSelect={(granularity) => {
                  onChange({ ...period, granularity })
                  setGranularityOpen(false)
                  granularityTriggerRef.current?.focus()
                }}
              />
            )}
          </div>
        </div>
      </div>
      {invalidRange && <p className="period-error" role="alert">De startdatum moet vóór de einddatum liggen.</p>}
    </section>
  )
}
