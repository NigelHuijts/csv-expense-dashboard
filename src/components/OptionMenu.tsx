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
  onSelect,
}: {
  id: string
  label: string
  options: OptionMenuOption<Value>[]
  value: Value
  className?: string
  onSelect: (value: Value) => void
}) {
  const menuClassName = ['filter-menu', 'option-menu', className].filter(Boolean).join(' ')

  return (
    <div className={menuClassName} id={id} role="menu" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          className="filter-option"
          type="button"
          role="menuitemradio"
          aria-checked={value === option.value}
          onClick={() => onSelect(option.value)}
        >
          <span className="filter-option-check">{value === option.value && <Check size={13} />}</span>
          <span className="filter-option-label">{option.label}</span>
        </button>
      ))}
    </div>
  )
}
