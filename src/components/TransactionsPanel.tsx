import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, ChevronDown, FileUp, Filter, Search } from 'lucide-react'
import EmptyState from './EmptyState'
import { formatCurrency, formatDate } from '../domain/bankData'
import type { Transaction } from '../domain/types'

export default function TransactionsPanel({
  transactions,
  includedCount,
  onToggle,
  onUpload,
}: {
  transactions: Transaction[]
  includedCount: number
  onToggle: (id: string) => void
  onUpload: () => void
}) {
  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'included' | 'excluded'>('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const filterTriggerRef = useRef<HTMLButtonElement>(null)
  const filterOptions = [
    { value: 'all', label: 'Alle transacties' },
    { value: 'included', label: 'Meegenomen' },
    { value: 'excluded', label: 'Uitgesloten' },
  ] as const

  useEffect(() => {
    if (!filterOpen) return
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !filterRef.current?.contains(event.target)) {
        setFilterOpen(false)
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setFilterOpen(false)
        filterTriggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [filterOpen])

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('nl-NL')
    return [...transactions]
      .filter((transaction) => filterMode === 'all' || (filterMode === 'included') === transaction.included)
      .filter((transaction) => !query || transaction.description.toLocaleLowerCase('nl-NL').includes(query) || transaction.date.includes(query))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [filterMode, search, transactions])
  const displayedTransactions = showAll ? visibleTransactions : visibleTransactions.slice(0, 8)

  return (
    <article className="panel transaction-panel" id="transactions">
      <div className="section-heading transaction-heading">
        <div><h2>Transacties</h2><p>{includedCount} meegenomen · {transactions.length} totaal</p></div>
        <button className="button button-outline" onClick={onUpload}><FileUp size={15} /> Importeren</button>
      </div>
      {transactions.length ? (
        <>
          <div className="transaction-controls">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Zoek omschrijving of datum..." /></label>
            <div className={`filter-field ${filterOpen ? 'filter-open' : ''}`} ref={filterRef}>
              <button
                ref={filterTriggerRef}
                className="filter-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={filterOpen}
                aria-controls="transaction-filter-menu"
                aria-label={`Filter transacties: ${filterOptions.find((option) => option.value === filterMode)?.label}`}
                onClick={() => setFilterOpen((open) => !open)}
              >
                <Filter size={15} />
                <span>{filterOptions.find((option) => option.value === filterMode)?.label}</span>
                <ChevronDown size={14} className={filterOpen ? 'filter-chevron-open' : ''} />
              </button>
              {filterOpen && (
                <div className="filter-menu" id="transaction-filter-menu" role="menu" aria-label="Transacties filteren">
                  {filterOptions.map((option) => (
                    <button
                      key={option.value}
                      className="filter-option"
                      type="button"
                      role="menuitemradio"
                      aria-checked={filterMode === option.value}
                      onClick={() => {
                        setFilterMode(option.value)
                        setFilterOpen(false)
                        filterTriggerRef.current?.focus()
                      }}
                    >
                      <span className="filter-option-check">{filterMode === option.value && <Check size={13} />}</span>
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="transactions-list">
            {displayedTransactions.map((transaction) => (
              <div className={`transaction-row ${!transaction.included ? 'transaction-muted' : ''}`} key={transaction.id}>
                <button className={`include-toggle ${transaction.included ? 'toggle-on' : ''}`} onClick={() => onToggle(transaction.id)} aria-label={transaction.included ? 'Transactie uitsluiten' : 'Transactie meenemen'} title={transaction.included ? 'Klik om uit te sluiten' : 'Klik om mee te nemen'}>
                  {transaction.included && <Check size={13} />}
                </button>
                <div className={`transaction-symbol ${transaction.amount < 0 ? 'symbol-out' : 'symbol-in'}`}>{transaction.amount < 0 ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}</div>
                <div className="transaction-description"><strong>{transaction.description}</strong><small>{formatDate(transaction.date)}{transaction.manualOverride && <span className="manual-tag">Handmatig</span>}</small></div>
                <span className={`transaction-amount ${transaction.amount < 0 ? 'text-red' : 'text-green'}`}>{transaction.amount < 0 ? '−' : '+'}{formatCurrency(Math.abs(transaction.amount))}</span>
              </div>
            ))}
          </div>
          {visibleTransactions.length > 8 && <button className="show-more" onClick={() => setShowAll((current) => !current)}>{showAll ? 'Toon minder' : `Toon alle ${visibleTransactions.length} transacties`}</button>}
        </>
      ) : <EmptyState onUpload={onUpload} />}
    </article>
  )
}
