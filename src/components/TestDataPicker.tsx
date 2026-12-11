import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { testCsvDatasets } from '../domain/testCsvData'

export default function TestDataPicker({
  onLoadDemo,
  onLoadDataset,
}: {
  onLoadDemo: () => void
  onLoadDataset: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !pickerRef.current?.contains(event.target)) setOpen(false)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="sample-data-picker" ref={pickerRef}>
      <button
        ref={triggerRef}
        className="button button-quiet"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="sample-data-menu"
        onClick={() => setOpen((current) => !current)}
      >
        <span aria-hidden="true">✦</span> Testdata kiezen <ChevronDown size={14} />
      </button>
      {open && (
        <div className="filter-menu sample-data-menu" id="sample-data-menu" role="menu" aria-label="Voorbeeld- en testdata">
          <button className="filter-option" type="button" role="menuitem" onClick={() => { onLoadDemo(); closeMenu() }}>
            <span className="filter-option-label">Voorbeelddata (1.000 transacties)</span>
          </button>
          {testCsvDatasets.map((dataset) => (
            <button
              key={dataset.id}
              className="filter-option"
              type="button"
              role="menuitem"
              onClick={() => { onLoadDataset(dataset.id); closeMenu() }}
            >
              <span className="filter-option-label">{dataset.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
