import { forwardRef, type ButtonHTMLAttributes } from 'react'

type ControlButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
}

const ControlButton = forwardRef<HTMLButtonElement, ControlButtonProps>(function ControlButton(
  { active = false, className = '', ...props },
  ref,
) {
  const classes = ['control-button', active && 'control-button-active', className].filter(Boolean).join(' ')
  return <button {...props} ref={ref} className={classes} />
})

export default ControlButton
