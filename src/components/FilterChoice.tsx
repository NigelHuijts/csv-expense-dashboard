import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import ControlButton from './ControlButton'
import OptionMenu, { type OptionMenuOption } from './OptionMenu'

export default function FilterChoice<Value extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: OptionMenuOption<Value>[]
  value: Value
  onChange: (value: Value) => void
}) {
  const [open, setOpen] = useState(false)
  const choiceRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selectedOption = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !choiceRef.current?.contains(event.target)) setOpen(false)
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

  return (
    <div className="filter-choice" ref={choiceRef}>
      <span className="filter-choice-label">{label}</span>
      <div className="filter-choice-control">
        <ControlButton
          ref={triggerRef}
          className="filter-choice-trigger"
          active={open}
          type="button"
          aria-label={`${label}: ${selectedOption?.label ?? ''}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{selectedOption?.label}</span>
          <ChevronDown size={14} className="control-button-chevron" />
        </ControlButton>
        {open && (
          <OptionMenu
            id={id}
            label={`${label} opties`}
            options={options}
            value={value}
            className="filter-choice-menu"
            onSelect={(nextValue) => {
              onChange(nextValue)
              setOpen(false)
              triggerRef.current?.focus()
            }}
          />
        )}
      </div>
    </div>
  )
}
