import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { AlertTriangle, Check, ChevronDown, CloudOff, Download, Plus, Trash2, Upload, X } from 'lucide-react'
import { formatCurrency, transactionMerchantHint } from '../domain/bankData'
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
  const [keywordSuggestionsOpen, setKeywordSuggestionsOpen] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)
  const backupInput = useRef<HTMLInputElement>(null)
  const budgetExceeded = currentMonthDeposited > data.budget
  const keywordSuggestions = useMemo(() => {
    const candidates = new Map<string, { label: string; count: number }>()
    for (const transaction of data.transactions) {
      const merchant = transactionMerchantHint(transaction.description)
      const words = merchant.split(/\s+/).filter(Boolean)
      for (let length = 1; length <= Math.min(words.length, 2); length += 1) {
        const suggestion = words.slice(0, length).join(' ')
        const key = suggestion.toLocaleLowerCase('nl-NL')
        const existing = candidates.get(key)
        candidates.set(key, { label: existing?.label ?? suggestion, count: (existing?.count ?? 0) + 1 })
      }
      if (words.length > 2) {
        const key = merchant.toLocaleLowerCase('nl-NL')
        const existing = candidates.get(key)
        candidates.set(key, { label: existing?.label ?? merchant, count: (existing?.count ?? 0) + 1 })
      }
    }
    const existing = new Set(data.keywords.map((keyword) => keyword.toLocaleLowerCase('nl-NL')))
    return [...candidates.entries()]
      .filter(([keyword]) => !existing.has(keyword))
      .sort(([, a], [, b]) => b.count - a.count || a.label.localeCompare(b.label, 'nl-NL'))
      .map(([, candidate]) => candidate.label)
  }, [data.keywords, data.transactions])
  const matchingSuggestions = useMemo(() => {
    const query = keywordInput.trim().toLocaleLowerCase('nl-NL')
    return keywordSuggestions
      .filter((suggestion) => !query || suggestion.toLocaleLowerCase('nl-NL').includes(query))
  }, [keywordInput, keywordSuggestions])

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
    setKeywordSuggestionsOpen(false)
    setActiveSuggestion(-1)
  }

  function chooseKeywordSuggestion(keyword: string) {
    onAddKeyword(keyword)
    setKeywordInput('')
    setKeywordSuggestionsOpen(false)
    setActiveSuggestion(-1)
  }

  function handleKeywordKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setKeywordSuggestionsOpen(false)
      setActiveSuggestion(-1)
    } else if (event.key === 'ArrowDown' && matchingSuggestions.length) {
      event.preventDefault()
      setKeywordSuggestionsOpen(true)
      setActiveSuggestion((current) => (current + 1) % matchingSuggestions.length)
    } else if (event.key === 'ArrowUp' && matchingSuggestions.length) {
      event.preventDefault()
      setKeywordSuggestionsOpen(true)
      setActiveSuggestion((current) => (current <= 0 ? matchingSuggestions.length - 1 : current - 1))
    } else if (event.key === 'Enter' && keywordSuggestionsOpen && activeSuggestion >= 0) {
      event.preventDefault()
      chooseKeywordSuggestion(matchingSuggestions[activeSuggestion])
    }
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
        <div className="keyword-entry">
          <form className="keyword-form" onSubmit={submitKeyword}>
            <input
              value={keywordInput}
              onChange={(event) => { setKeywordInput(event.target.value); setKeywordSuggestionsOpen(true); setActiveSuggestion(-1) }}
              onFocus={() => setKeywordSuggestionsOpen(true)}
              onBlur={() => { setKeywordSuggestionsOpen(false); setActiveSuggestion(-1) }}
              onKeyDown={handleKeywordKeyDown}
              placeholder="Nieuw trefwoord..."
              aria-label="Nieuw trefwoord"
              aria-autocomplete="list"
              aria-expanded={keywordSuggestionsOpen && matchingSuggestions.length > 0}
              aria-controls="keyword-suggestions"
              aria-activedescendant={activeSuggestion >= 0 ? `keyword-suggestion-${activeSuggestion}` : undefined}
            />
            <button aria-label="Trefwoord toevoegen" type="submit"><Plus size={17} /></button>
          </form>
          {keywordSuggestionsOpen && matchingSuggestions.length > 0 && (
            <div className="keyword-suggestions" id="keyword-suggestions" role="listbox" aria-label="Trefwoordsuggesties">
              {matchingSuggestions.map((suggestion, index) => (
                <button
                  className={index === activeSuggestion ? 'keyword-suggestion-active' : ''}
                  id={`keyword-suggestion-${index}`}
                  key={suggestion}
                  type="button"
                  role="option"
                  aria-selected={index === activeSuggestion}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseKeywordSuggestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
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
