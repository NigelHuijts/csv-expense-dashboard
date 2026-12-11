import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownLeft, ArrowDownUp, ArrowUpRight, Check, ChevronDown, FileUp, Filter, Layers, Search, Tags } from 'lucide-react'
import ControlButton from './ControlButton'
import EmptyState from './EmptyState'
import FilterChoice from './FilterChoice'
import OptionMenu from './OptionMenu'
import type { OptionMenuOption } from './OptionMenu'
import { formatCurrency, formatDate, transactionGroupName } from '../domain/bankData'
import type { Transaction } from '../domain/types'

type StatusFilter = 'all' | 'included' | 'excluded'
type DirectionFilter = 'all' | 'deposits' | 'payouts'
type SortMode = 'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name'
type ListItem =
  | { type: 'group'; name: string; count: number; collapsed: boolean }
  | { type: 'transaction'; transaction: Transaction }

const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'newest', label: 'Nieuwste eerst' },
  { value: 'oldest', label: 'Oudste eerst' },
  { value: 'amount-high', label: 'Bedrag: hoog-laag' },
  { value: 'amount-low', label: 'Bedrag: laag-hoog' },
  { value: 'name', label: 'Omschrijving: A-Z' },
]

const statusOptions: OptionMenuOption<StatusFilter>[] = [
  { value: 'all', label: 'Alle statussen' },
  { value: 'included', label: 'Meegenomen' },
  { value: 'excluded', label: 'Uitgesloten' },
]

const directionOptions: OptionMenuOption<DirectionFilter>[] = [
  { value: 'all', label: 'Alle transacties' },
  { value: 'deposits', label: 'Stortingen' },
  { value: 'payouts', label: 'Uitbetalingen' },
]

export default function TransactionsPanel({
  transactions,
  keywords,
  includedCount,
  onToggle,
  onGroupTransaction,
  onUpload,
}: {
  transactions: Transaction[]
  keywords: string[]
  includedCount: number
  onToggle: (id: string) => void
  onGroupTransaction: (id: string, group: string) => void
  onUpload: () => void
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all')
  const [groupFilter, setGroupFilter] = useState('all')
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [sortOpen, setSortOpen] = useState(false)
  const [grouped, setGrouped] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set())
  const [filterOpen, setFilterOpen] = useState(false)
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [groupInput, setGroupInput] = useState('')
  const [scrollTop, setScrollTop] = useState(0)
  const filterRef = useRef<HTMLDivElement>(null)
  const filterTriggerRef = useRef<HTMLButtonElement>(null)
  const sortRef = useRef<HTMLDivElement>(null)
  const sortTriggerRef = useRef<HTMLButtonElement>(null)
  const transactionsRef = useRef<HTMLDivElement>(null)
  const firstRowRef = useRef<HTMLDivElement>(null)
  const [rowHeight, setRowHeight] = useState(1)
  const [viewportHeight, setViewportHeight] = useState(0)
  const overscan = 4
  const groupOptions = useMemo(
    () => [...new Set(transactions.map((transaction) => transactionGroupName(transaction, keywords)))].sort((a, b) => a.localeCompare(b, 'nl-NL')),
    [keywords, transactions],
  )
  const groupFilterOptions = useMemo<OptionMenuOption<string>[]>(
    () => [{ value: 'all', label: 'Alle' }, ...groupOptions.map((name) => ({ value: name, label: name }))],
    [groupOptions],
  )
  const activeGroupFilter = groupOptions.includes(groupFilter) ? groupFilter : 'all'

  useEffect(() => {
    if (!filterOpen && !sortOpen) return
    function closeOnOutsideClick(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!filterRef.current?.contains(event.target)) setFilterOpen(false)
      if (!sortRef.current?.contains(event.target)) setSortOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && sortOpen) {
        setSortOpen(false)
        sortTriggerRef.current?.focus()
      } else if (event.key === 'Escape' && filterOpen) {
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
  }, [filterOpen, sortOpen])

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('nl-NL')
    return transactions
      .filter((transaction) => statusFilter === 'all' || (statusFilter === 'included') === transaction.included)
      .filter((transaction) => directionFilter === 'all' || (directionFilter === 'deposits' ? transaction.amount < 0 : transaction.amount > 0))
      .filter((transaction) => activeGroupFilter === 'all' || transactionGroupName(transaction, keywords) === activeGroupFilter)
      .filter((transaction) => {
        const groupName = transactionGroupName(transaction, keywords).toLocaleLowerCase('nl-NL')
        return !query ||
          transaction.description.toLocaleLowerCase('nl-NL').includes(query) ||
          transaction.date.includes(query) ||
          groupName.includes(query)
      })
      .sort((a, b) => {
        if (sortMode === 'oldest') return a.date.localeCompare(b.date) || a.description.localeCompare(b.description, 'nl-NL')
        if (sortMode === 'amount-high') return Math.abs(b.amount) - Math.abs(a.amount) || b.date.localeCompare(a.date)
        if (sortMode === 'amount-low') return Math.abs(a.amount) - Math.abs(b.amount) || b.date.localeCompare(a.date)
        if (sortMode === 'name') return a.description.localeCompare(b.description, 'nl-NL') || b.date.localeCompare(a.date)
        return b.date.localeCompare(a.date) || a.description.localeCompare(b.description, 'nl-NL')
      })
  }, [activeGroupFilter, directionFilter, keywords, search, sortMode, statusFilter, transactions])

  const listItems = useMemo<ListItem[]>(() => {
    if (!grouped) return visibleTransactions.map((transaction) => ({ type: 'transaction', transaction }))
    const groups = new Map<string, Transaction[]>()
    for (const transaction of visibleTransactions) {
      const name = transactionGroupName(transaction, keywords)
      const items = groups.get(name) ?? []
      items.push(transaction)
      groups.set(name, items)
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'nl-NL'))
      .flatMap(([name, items]) => [
        { type: 'group' as const, name, count: items.length, collapsed: collapsedGroups.has(name) },
        ...(collapsedGroups.has(name) ? [] : items.map((transaction) => ({ type: 'transaction' as const, transaction }))),
      ])
  }, [collapsedGroups, grouped, keywords, visibleTransactions])

  const startIndex = Math.min(
    Math.max(0, Math.floor(scrollTop / rowHeight) - overscan),
    Math.max(0, listItems.length - Math.ceil(viewportHeight / rowHeight)),
  )
  const endIndex = Math.min(
    listItems.length,
    Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan,
  )
  const displayedItems = listItems.slice(startIndex, endIndex)
  const firstVisibleTransactionId = displayedItems.find((item) => item.type === 'transaction')?.transaction.id
  const activeFilters = Number(statusFilter !== 'all') + Number(directionFilter !== 'all') + Number(activeGroupFilter !== 'all')

  useEffect(() => {
    if (!firstVisibleTransactionId) return
    const viewport = transactionsRef.current
    const row = firstRowRef.current
    if (!viewport || !row) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.height <= 0) continue
        if (entry.target === viewport) setViewportHeight(entry.contentRect.height)
        if (entry.target === row) setRowHeight(entry.contentRect.height)
      }
    })
    observer.observe(viewport)
    observer.observe(row)
    return () => observer.disconnect()
  }, [firstVisibleTransactionId])

  function resetListScroll() {
    if (transactionsRef.current) transactionsRef.current.scrollTop = 0
    setScrollTop(0)
  }

  function saveGroup(id: string, group: string) {
    onGroupTransaction(id, group)
    setEditingGroupId(null)
  }

  function toggleGroup(name: string) {
    setCollapsedGroups((current) => {
      const next = new Set(current)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
    resetListScroll()
  }

  return (
    <article className="panel transaction-panel" id="transactions">
      <div className="section-heading transaction-heading">
        <div><h2>Transacties</h2><p>{includedCount} meegenomen · {transactions.length} totaal</p></div>
        <button className="button button-outline" onClick={onUpload}><FileUp size={15} /> Importeren</button>
      </div>
      {transactions.length ? (
        <>
          <div className="transaction-controls">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => { setSearch(event.target.value); resetListScroll() }} placeholder="Zoek omschrijving, datum of bedrijf..." /></label>
            <div className="control-menu-anchor" ref={filterRef}>
              <ControlButton
                ref={filterTriggerRef}
                active={filterOpen}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={filterOpen}
                aria-controls="transaction-filter-menu"
                aria-label={`Transactiefilters${activeFilters ? `, ${activeFilters} actief` : ''}`}
                onClick={() => setFilterOpen((open) => !open)}
              >
                <Filter size={15} className="control-button-icon" />
                <span>Filters{activeFilters ? ` · ${activeFilters}` : ''}</span>
                <ChevronDown size={14} className="control-button-chevron" />
              </ControlButton>
              {filterOpen && (
                <div className="filter-menu filter-settings" id="transaction-filter-menu" role="dialog" aria-label="Transactiefilters">
                  <FilterChoice
                    id="transaction-status-menu"
                    label="Status"
                    options={statusOptions}
                    value={statusFilter}
                    onChange={(value) => { setStatusFilter(value); resetListScroll() }}
                  />
                  <FilterChoice
                    id="transaction-direction-menu"
                    label="Type"
                    options={directionOptions}
                    value={directionFilter}
                    onChange={(value) => { setDirectionFilter(value); resetListScroll() }}
                  />
                  <FilterChoice
                    id="transaction-group-menu"
                    label="Bedrijf of dienst"
                    options={groupFilterOptions}
                    value={activeGroupFilter}
                    onChange={(value) => { setGroupFilter(value); resetListScroll() }}
                  />
                  {activeFilters > 0 && <button className="filter-reset" type="button" onClick={() => { setStatusFilter('all'); setDirectionFilter('all'); setGroupFilter('all'); resetListScroll() }}>Filters wissen</button>}
                </div>
              )}
            </div>
            <div className="control-menu-anchor" ref={sortRef}>
              <ControlButton ref={sortTriggerRef} type="button" aria-haspopup="menu" aria-expanded={sortOpen} aria-controls="transaction-sort-menu" aria-label={`Sorteren: ${sortOptions.find((option) => option.value === sortMode)?.label}`} onClick={() => setSortOpen((open) => !open)}>
                <ArrowDownUp size={14} className="control-button-icon" />
                <span>{sortOptions.find((option) => option.value === sortMode)?.label}</span>
                <ChevronDown size={14} className="control-button-chevron" />
              </ControlButton>
              {sortOpen && (
                <OptionMenu
                  id="transaction-sort-menu"
                  label="Transacties sorteren"
                  options={sortOptions}
                  value={sortMode}
                  onSelect={(mode) => {
                    setSortMode(mode)
                    resetListScroll()
                    setSortOpen(false)
                    sortTriggerRef.current?.focus()
                  }}
                />
              )}
            </div>
            <ControlButton className="group-control-trigger" active={grouped} type="button" aria-pressed={grouped} onClick={() => { setGrouped((value) => !value); resetListScroll() }}>
              <Layers size={14} className="control-button-icon" /> Groeperen
            </ControlButton>
          </div>
          <div
            className="transactions-scroll"
            ref={transactionsRef}
            role="region"
            aria-label="Transactielijst"
            tabIndex={0}
            onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          >
            <div className="transactions-list">
              {startIndex > 0 && <div className="transaction-spacer" style={{ height: startIndex * rowHeight }} aria-hidden="true" />}
              {displayedItems.map((item) => {
                if (item.type === 'group') {
                  return (
                    <button className="transaction-group-heading" key={`group-${item.name}`} type="button" aria-expanded={!item.collapsed} onClick={() => toggleGroup(item.name)}>
                      <ChevronDown size={14} className={item.collapsed ? 'group-chevron-collapsed' : ''} />
                      <strong>{item.name}</strong>
                      <span>{item.count} {item.count === 1 ? 'transactie' : 'transacties'}</span>
                    </button>
                  )
                }
                const transaction = item.transaction
                const groupName = transactionGroupName(transaction, keywords)
                return (
                  <div
                    className={`transaction-row ${!transaction.included ? 'transaction-muted' : ''} ${editingGroupId === transaction.id ? 'transaction-row-editing' : ''}`}
                    key={transaction.id}
                    ref={transaction.id === firstVisibleTransactionId ? firstRowRef : undefined}
                  >
                    <button className={`include-toggle ${transaction.included ? 'toggle-on' : ''}`} type="button" onClick={() => onToggle(transaction.id)} aria-label={transaction.included ? 'Transactie uitsluiten' : 'Transactie meenemen'} title={transaction.included ? 'Klik om uit te sluiten' : 'Klik om mee te nemen'}>
                      {transaction.included && <Check size={13} />}
                    </button>
                    <div className={`transaction-symbol ${transaction.amount < 0 ? 'symbol-out' : 'symbol-in'}`}>{transaction.amount < 0 ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}</div>
                    <div className="transaction-description"><strong>{transaction.description}</strong><small>{formatDate(transaction.date)}{transaction.group && <span className="manual-tag">{transaction.group}</span>}{transaction.manualOverride && <span className="manual-tag">Handmatig</span>}</small></div>
                    <div className="transaction-group-action">
                      <button className={`group-edit-trigger ${transaction.group ? 'has-custom-group' : ''}`} type="button" aria-label={`Groep wijzigen voor ${transaction.description}`} title={`Groep: ${groupName}`} onClick={() => { setEditingGroupId(editingGroupId === transaction.id ? null : transaction.id); setGroupInput(transaction.group ?? '') }}>
                        <Tags size={14} />
                      </button>
                      {editingGroupId === transaction.id && (
                        <form className="group-editor" onSubmit={(event) => { event.preventDefault(); saveGroup(transaction.id, groupInput) }}>
                          <label>Eigen groep<input autoFocus value={groupInput} onChange={(event) => setGroupInput(event.target.value)} placeholder={groupName} aria-label={`Eigen groep voor ${transaction.description}`} /></label>
                          <div>
                            <button type="submit"><Check size={13} /> Opslaan</button>
                            <button type="button" onClick={() => saveGroup(transaction.id, '')}>Automatisch</button>
                          </div>
                        </form>
                      )}
                    </div>
                    <span className={`transaction-amount ${transaction.amount < 0 ? 'text-red' : 'text-green'}`}>{transaction.amount < 0 ? '−' : '+'}{formatCurrency(Math.abs(transaction.amount))}</span>
                  </div>
                )
              })}
              {endIndex < listItems.length && <div className="transaction-spacer" style={{ height: (listItems.length - endIndex) * rowHeight }} aria-hidden="true" />}
              {visibleTransactions.length === 0 && <div className="transaction-empty">Geen transacties gevonden met deze filters.</div>}
            </div>
          </div>
        </>
      ) : <EmptyState onUpload={onUpload} />}
    </article>
  )
}
