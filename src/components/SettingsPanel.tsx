import { useRef, useState, type FormEvent } from 'react'
import { AlertTriangle, Check, ChevronDown, CloudOff, Download, Plus, Trash2, Upload, X } from 'lucide-react'
import { formatCurrency } from '../domain/bankData'
import type { AppData } from '../domain/types'

export default function SettingsPanel({
  data,
  currentMonthDeposited,
  onSaveBudget,
  onAddKeyword,
  onRemoveKeyword,
  onExportBackup,
  onImportBackup,
  onClear,
}: {
  data: AppData
  currentMonthDeposited: number
  onSaveBudget: (budget: number) => void
  onAddKeyword: (keyword: string) => void
  onRemoveKeyword: (keyword: string) => void
  onExportBackup: () => void
  onImportBackup: (file: File) => void
  onClear: () => void
}) {
  const [budgetInput, setBudgetInput] = useState(String(data.budget))
  const [budgetError, setBudgetError] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const backupInput = useRef<HTMLInputElement>(null)
  const budgetExceeded = currentMonthDeposited > data.budget

  function submitBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const budget = Number(budgetInput.replace(',', '.'))
    if (!Number.isFinite(budget) || budget < 0) {
      setBudgetError('Vul een geldig budget van € 0 of hoger in.')
      return
    }
    setBudgetError('')
    onSaveBudget(budget)
  }

  function submitKeyword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const keyword = keywordInput.trim()
    if (!keyword) return
    onAddKeyword(keyword)
    setKeywordInput('')
  }

  return (
    <aside className="side-stack">
      <article className={`panel budget-panel ${budgetExceeded ? 'budget-warning' : ''}`}>
        <div className="section-heading">
          <div><h2>Maandbudget</h2><p>Limiet voor stortingen</p></div>
          <span className={`budget-status ${budgetExceeded ? 'status-warning' : ''}`}>{budgetExceeded ? <AlertTriangle size={14} /> : <Check size={14} />}</span>
        </div>
        <div className="budget-numbers"><strong>{formatCurrency(currentMonthDeposited)}</strong><span>van {formatCurrency(data.budget)}</span></div>
        <div className="budget-track"><span className={budgetExceeded ? 'budget-fill fill-warning' : 'budget-fill'} style={{ width: `${data.budget > 0 ? Math.min(currentMonthDeposited / data.budget * 100, 100) : currentMonthDeposited > 0 ? 100 : 0}%` }} /></div>
        <p className={`budget-caption ${budgetExceeded ? 'text-red' : ''}`}>{budgetExceeded ? 'Je maandbudget is overschreden.' : `${formatCurrency(Math.max(data.budget - currentMonthDeposited, 0))} beschikbaar deze maand`}</p>
        <form className="budget-form" onSubmit={submitBudget}>
          <label htmlFor="budget-input">Maandlimiet</label>
          <div className="budget-input-wrap"><span>€</span><input id="budget-input" value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} inputMode="decimal" /><button type="submit">Opslaan</button></div>
          {budgetError && <p className="budget-caption text-red" role="alert">{budgetError}</p>}
        </form>
      </article>

      <article className="panel keywords-panel" id="settings">
        <div className="section-heading"><div><h2>Herkenningsregels</h2><p>Beheer je trefwoorden</p></div><span className="count-badge">{data.keywords.length}</span></div>
        <div className="keyword-list">
          {data.keywords.map((keyword) => <span className="keyword-chip" key={keyword}>{keyword}<button onClick={() => onRemoveKeyword(keyword)} aria-label={`${keyword} verwijderen`}><X size={13} /></button></span>)}
        </div>
        <form className="keyword-form" onSubmit={submitKeyword}>
          <input value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} placeholder="Nieuw trefwoord..." aria-label="Nieuw trefwoord" />
          <button aria-label="Trefwoord toevoegen" type="submit"><Plus size={17} /></button>
        </form>
      </article>

      <article className="panel data-panel">
        <div className="section-heading"><div><h2>Jouw gegevens</h2><p>Blijven op dit apparaat</p></div><CloudOff size={17} className="muted-icon" /></div>
        <button className="data-action" onClick={onExportBackup}><span><Download size={16} /> JSON back-up exporteren</span><ChevronDown size={14} className="action-arrow" /></button>
        <button className="data-action" onClick={() => backupInput.current?.click()}><span><Upload size={16} /> Back-up terugzetten</span><ChevronDown size={14} className="action-arrow" /></button>
        <input ref={backupInput} type="file" accept=".json,application/json" hidden onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImportBackup(file)
          event.currentTarget.value = ''
        }} />
        <button className="data-action action-danger" onClick={onClear}><span><Trash2 size={16} /> Alle gegevens wissen</span><ChevronDown size={14} className="action-arrow" /></button>
      </article>
    </aside>
  )
}
