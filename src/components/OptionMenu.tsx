import { useLayoutEffect, useRef } from 'react'
import { Check } from 'lucide-react'

export type OptionMenuOption<Value extends string> = {
  value: Value
  label: string
}

export default function OptionMenu<Value extends string>({
  id,
  label,
  options,
  value,
  className = '',
  scrollSelectedIntoView = false,
  onSelect,
}: {
  id: string
  label: string
  options: OptionMenuOption<Value>[]
  value: Value
  className?: string
  scrollSelectedIntoView?: boolean
  onSelect: (value: Value) => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const selectedOptionRef = useRef<HTMLButtonElement>(null)
  const menuClassName = ['filter-menu', 'option-menu', className].filter(Boolean).join(' ')

  useLayoutEffect(() => {
    const menu = menuRef.current
    const selectedOption = selectedOptionRef.current
    if (!scrollSelectedIntoView || !menu || !selectedOption) return

    const selectedTop = selectedOption.getBoundingClientRect().top - menu.getBoundingClientRect().top + menu.scrollTop
    const centeredScrollTop = selectedTop - (menu.clientHeight - selectedOption.offsetHeight) / 2
    menu.scrollTop = Math.max(0, Math.min(centeredScrollTop, menu.scrollHeight - menu.clientHeight))
  }, [scrollSelectedIntoView, value])

  return (
    <div ref={menuRef} className={menuClassName} id={id} role="menu" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          className="filter-option"
          type="button"
          role="menuitemradio"
          aria-checked={value === option.value}
          onClick={() => onSelect(option.value)}
          ref={value === option.value ? selectedOptionRef : undefined}
        >
          <span className="filter-option-check">{value === option.value && <Check size={13} />}</span>
          <span className="filter-option-label">{option.label}</span>
        </button>
      ))}
    </div>
  )
}
