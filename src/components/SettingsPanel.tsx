import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Check, CloudOff, Trash2 } from 'lucide-react'
import { formatCurrency } from '../domain/bankData'
import type { AppData } from '../domain/types'

export default function SettingsPanel({
  data,
  currentMonthDeposited,
  onSaveBudget,
  onClear,
}: {
  data: AppData
  currentMonthDeposited: number
  onSaveBudget: (budget: number | null) => void
  onClear: () => void
}) {
  const [budgetInput, setBudgetInput] = useState(data.budget === null ? '' : String(data.budget))
  const [budgetError, setBudgetError] = useState('')
  const lastSavedBudget = useRef(data.budget)
  const budgetExceeded = data.budget !== null && currentMonthDeposited > data.budget

  useEffect(() => {
    if (data.budget === lastSavedBudget.current) return
    lastSavedBudget.current = data.budget
    setBudgetInput(data.budget === null ? '' : String(data.budget))
    setBudgetError('')
  }, [data.budget])

  function updateBudget(value: string) {
    setBudgetInput(value)
    const normalized = value.trim().replace(',', '.')
    if (!normalized) {
      setBudgetError('')
      lastSavedBudget.current = null
      onSaveBudget(null)
      return
    }

    if (!/^\d*(?:\.\d*)?$/.test(normalized)) {
      setBudgetError('Vul een geldig budget van € 0 of hoger in.')
      return
    }

    if (normalized === '.' || normalized.endsWith('.')) {
      setBudgetError('')
      return
    }

    const budget = Number(normalized)
    if (!Number.isFinite(budget) || budget < 0) {
      setBudgetError('Vul een geldig budget van € 0 of hoger in.')
      return
    }
    setBudgetError('')
    lastSavedBudget.current = budget
    onSaveBudget(budget)
  }

  return (
    <aside className="side-stack">
      <article className={`panel budget-panel ${budgetExceeded ? 'budget-warning' : ''}`}>
        <div className="section-heading">
          <div><h2>Maandbudget</h2><p>Limiet voor uitgaven</p></div>
          {data.budget !== null && <span className={`budget-status ${budgetExceeded ? 'status-warning' : ''}`}>{budgetExceeded ? <AlertTriangle size={14} /> : <Check size={14} />}</span>}
        </div>
        <div className="budget-numbers"><strong>{formatCurrency(currentMonthDeposited)}</strong>{data.budget !== null && <span>van {formatCurrency(data.budget)}</span>}</div>
        {data.budget !== null && <div className="budget-track"><span className={budgetExceeded ? 'budget-fill fill-warning' : 'budget-fill'} style={{ width: `${data.budget > 0 ? Math.min(currentMonthDeposited / data.budget * 100, 100) : currentMonthDeposited > 0 ? 100 : 0}%` }} /></div>}
        <p className={`budget-caption ${budgetExceeded ? 'text-red' : ''}`}>{data.budget === null ? 'Stel een maandlimiet in om je uitgaven te volgen.' : budgetExceeded ? 'Je maandbudget is overschreden.' : `${formatCurrency(Math.max(data.budget - currentMonthDeposited, 0))} beschikbaar deze maand`}</p>
        <div className="budget-form">
          <label htmlFor="budget-input">Maandlimiet</label>
          <div className="budget-input-wrap"><span>€</span><input id="budget-input" value={budgetInput} onChange={(event) => updateBudget(event.target.value)} inputMode="decimal" placeholder="Geen limiet" /></div>
          {budgetError && <p className="budget-caption text-red" role="alert">{budgetError}</p>}
        </div>
      </article>

      <article className="panel data-panel">
        <div className="section-heading"><div><h2>Sessiegegevens</h2><p>Alleen in geheugen; herladen wist ze</p></div><CloudOff size={17} className="muted-icon" /></div>
        <p className="session-data-note">Geen browseropslag of JSON-back-ups. De CSV wordt niet gekopieerd of geüpload.</p>
        <button className="data-action action-danger" onClick={onClear}><span><Trash2 size={16} /> Sessiegegevens wissen</span></button>
      </article>
    </aside>
  )
}
