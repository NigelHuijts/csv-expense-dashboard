import { useMemo, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { transactionMerchantHint } from '../domain/bankData'
import type { Transaction } from '../domain/types'

export default function KeywordsPanel({
  transactions,
  keywords,
  onAddKeyword,
  onRemoveKeyword,
}: {
  transactions: Transaction[]
  keywords: string[]
  onAddKeyword: (keyword: string) => void
  onRemoveKeyword: (keyword: string) => void
}) {
  const [keywordInput, setKeywordInput] = useState('')
  const [keywordSuggestionsOpen, setKeywordSuggestionsOpen] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)
  const keywordSuggestions = useMemo(() => {
    const candidates = new Map<string, { label: string; count: number }>()
    for (const transaction of transactions) {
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
    const existing = new Set(keywords.map((keyword) => keyword.toLocaleLowerCase('nl-NL')))
    return [...candidates.entries()]
      .filter(([keyword]) => !existing.has(keyword))
      .sort(([, a], [, b]) => b.count - a.count || a.label.localeCompare(b.label, 'nl-NL'))
      .map(([, candidate]) => candidate.label)
  }, [keywords, transactions])
  const matchingSuggestions = useMemo(() => {
    const query = keywordInput.trim().toLocaleLowerCase('nl-NL')
    return keywordSuggestions
      .filter((suggestion) => !query || suggestion.toLocaleLowerCase('nl-NL').includes(query))
  }, [keywordInput, keywordSuggestions])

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
    <article className="panel keywords-panel" id="settings">
      <div className="section-heading">
        <div><h2>Trefwoorden</h2><p>Beheer je herkenningsregels</p></div>
        <span className="count-badge">{keywords.length}</span>
      </div>
      <div className="keyword-list">
        {keywords.map((keyword) => (
          <span className="keyword-chip" key={keyword}>
            {keyword}
            <button type="button" onClick={() => onRemoveKeyword(keyword)} aria-label={`${keyword} verwijderen`}><X size={13} /></button>
          </span>
        ))}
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
  )
}
