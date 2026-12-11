import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, List, Wallet } from 'lucide-react'
import EmptyState from './EmptyState'
import KeywordsPanel from './KeywordsPanel'
import { formatCurrency, transactionGroupName } from '../domain/bankData'
import { getPeriodKey, getPeriodLabels, PERIOD_GRANULARITY_LABELS, type PeriodBucket, type PeriodGranularity } from '../domain/period'
import type { Transaction } from '../domain/types'

const PeriodChart = lazy(() => import('../PeriodChart'))
const PERIODS_PER_PAGE = 14

type Totals = {
  deposited: number
  withdrawn: number
  net: number
  transactionCount: number
}

export default function Dashboard({
  transactions,
  keywordTransactions,
  keywords,
  onAddKeyword,
  onRemoveKeyword,
  totals,
  granularity,
  hasTransactionsInPeriod,
  hasTransactions,
  dateRangeActive,
  onUpload,
}: {
  transactions: Transaction[]
  keywordTransactions: Transaction[]
  keywords: string[]
  onAddKeyword: (keyword: string) => void
  onRemoveKeyword: (keyword: string) => void
  totals: Totals
  granularity: PeriodGranularity
  hasTransactionsInPeriod: boolean
  hasTransactions: boolean
  dateRangeActive: boolean
  onUpload: () => void
}) {
  const [periodPage, setPeriodPage] = useState(0)
  const [pageInput, setPageInput] = useState('1')
  const periodData = useMemo(() => {
    const grouped = new Map<string, PeriodBucket>()
    for (const transaction of transactions) {
      const key = getPeriodKey(transaction.date, granularity)
      const current = grouped.get(key) ?? {
        key,
        ...getPeriodLabels(key, granularity),
        deposits: 0,
        withdrawals: 0,
        net: 0,
      }
      if (transaction.amount < 0) current.deposits += Math.abs(transaction.amount)
      if (transaction.amount > 0) current.withdrawals += transaction.amount
      current.net += transaction.amount
      grouped.set(key, current)
    }
    return [...grouped.values()].sort((a, b) => a.key.localeCompare(b.key))
  }, [granularity, transactions])

  useEffect(() => {
    setPeriodPage(0)
    setPageInput('1')
  }, [granularity, transactions])

  const pageCount = Math.ceil(periodData.length / PERIODS_PER_PAGE)
  const activePage = Math.min(periodPage, Math.max(pageCount - 1, 0))
  const pageEnd = periodData.length - activePage * PERIODS_PER_PAGE
  const pageStart = Math.max(0, pageEnd - PERIODS_PER_PAGE)
  const visiblePeriodData = periodData.slice(pageStart, pageEnd)

  const providers = useMemo(() => {
    const grouped = new Map<string, { provider: string; deposits: number; withdrawals: number; net: number }>()
    for (const transaction of transactions) {
      const provider = transactionGroupName(transaction, keywords)
      const current = grouped.get(provider) ?? { provider, deposits: 0, withdrawals: 0, net: 0 }
      if (transaction.amount < 0) current.deposits += Math.abs(transaction.amount)
      if (transaction.amount > 0) current.withdrawals += transaction.amount
      current.net += transaction.amount
      grouped.set(provider, current)
    }
    return [...grouped.values()].sort((a, b) => (b.deposits + b.withdrawals) - (a.deposits + a.withdrawals))
  }, [keywords, transactions])

  return (
    <>
      <section className="kpi-grid" aria-label="Kerncijfers">
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Totaal ontvangen</span><span className="kpi-icon kpi-green"><ArrowDownLeft size={17} /></span></div>
          <strong>{formatCurrency(totals.withdrawn)}</strong>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Totaal uitgegeven</span><span className="kpi-icon kpi-red"><ArrowUpRight size={17} /></span></div>
          <strong>{formatCurrency(totals.deposited)}</strong>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Netto resultaat</span><span className={`kpi-icon ${totals.net >= 0 ? 'kpi-green' : 'kpi-red'}`}><Wallet size={16} /></span></div>
          <strong className={totals.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(totals.net)}</strong>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Transacties</span><span className="kpi-icon kpi-green"><List size={16} /></span></div>
          <strong>{totals.transactionCount.toLocaleString('nl-NL')}</strong>
          <small>in geselecteerde periode</small>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="section-heading">
            <div><h2>Overzicht per {PERIOD_GRANULARITY_LABELS[granularity]}</h2><p>Ontvangen en uitgegeven in de gekozen periode</p></div>
            <div className="chart-tools">
              <div className="chart-legend"><span><i className="legend-dot payout-dot" /> Ontvangen</span><span><i className="legend-dot deposit-dot" /> Uitgegeven</span></div>
              {pageCount > 1 && (
                <div className="period-pagination" aria-label="Grafiekperioden">
                  <button
                    type="button"
                    aria-label="Nieuwere perioden"
                    disabled={activePage === 0}
                    onClick={() => {
                      setPeriodPage(activePage - 1)
                      setPageInput(String(activePage))
                    }}
                  ><ArrowLeft size={13} /></button>
                  <label className="period-page-field">
                    <input
                      type="number"
                      aria-label="Paginanummer"
                      min={1}
                      max={pageCount}
                      step={1}
                      required
                      value={pageInput}
                      onChange={(event) => setPageInput(event.target.value)}
                      onBlur={(event) => {
                        const input = event.currentTarget
                        if (!input.checkValidity()) {
                          input.reportValidity()
                          setPageInput(String(activePage + 1))
                          return
                        }
                        const nextPage = Number(input.value) - 1
                        setPeriodPage(nextPage)
                        setPageInput(String(nextPage + 1))
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') event.currentTarget.blur()
                      }}
                    />
                    <span aria-hidden="true">/</span>
                    <span>{pageCount}</span>
                  </label>
                  <button
                    type="button"
                    aria-label="Oudere perioden"
                    disabled={pageStart === 0}
                    onClick={() => {
                      setPeriodPage(activePage + 1)
                      setPageInput(String(activePage + 2))
                    }}
                  ><ArrowRight size={13} /></button>
                </div>
              )}
            </div>
          </div>
          {periodData.length ? (
            <>
              <div className="chart-wrap"><Suspense fallback={<div className="chart-loading">Grafiek laden...</div>}><PeriodChart data={visiblePeriodData} /></Suspense></div>
              <div className="monthly-table">
                <div className="table-header"><span>Periode</span><span>Ontvangen</span><span>Uitgegeven</span><span>Netto</span></div>
                {[...visiblePeriodData].reverse().map((item) => (
                  <div className="table-row" key={item.key}>
                    <strong>{item.label}</strong>
                    <span>{formatCurrency(item.withdrawals)}</span>
                    <span>{formatCurrency(item.deposits)}</span>
                    <span className={item.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(item.net)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : hasTransactionsInPeriod ? (
            <div className="compact-empty">Geen meegenomen transacties in deze periode.</div>
          ) : hasTransactions || dateRangeActive ? (
            <div className="compact-empty">Geen transacties in de gekozen periode.</div>
          ) : <EmptyState onUpload={onUpload} />}
        </article>

        <div className="dashboard-side-stack">
          <KeywordsPanel
            transactions={keywordTransactions}
            keywords={keywords}
            onAddKeyword={onAddKeyword}
            onRemoveKeyword={onRemoveKeyword}
          />
          <article className="panel provider-panel">
            <div className="section-heading">
              <div><h2>Per aanbieder</h2><p>Uitgegeven, nettoresultaat en aandeel van totaalvolume</p></div>
              <span className="count-badge">{providers.length}</span>
            </div>
            {providers.length ? (
              <div className="provider-list">
                {providers.map((provider, index) => {
                  const colorClass = `provider-color-${index % 5}`
                  const volume = provider.deposits + provider.withdrawals
                  const totalVolume = totals.deposited + totals.withdrawn
                  const portion = totalVolume > 0 ? volume / totalVolume * 100 : 0
                  const share = portion.toLocaleString('nl-NL', { maximumFractionDigits: 1 })
                  return (
                    <div className="provider-item" key={provider.provider}>
                      <div className="provider-line"><span className={`provider-mark ${colorClass}`}>{provider.provider.slice(0, 1).toUpperCase()}</span>
                        <div className="provider-name"><strong>{provider.provider}</strong><small>Uitgegeven: {formatCurrency(provider.deposits)}</small></div>
                        <div className="provider-net"><small>Netto resultaat</small><strong className={provider.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(provider.net)}</strong></div>
                      </div>
                      <div className="provider-share">
                        <span>Aandeel van totaalbedrag: {share}%</span>
                        <div
                          className="provider-progress"
                          role="meter"
                          aria-label={`${provider.provider}: aandeel in totaalvolume`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.min(portion, 100)}
                          title={`${share}% van het totale transactievolume`}
                        ><span className={colorClass} style={{ width: `${Math.min(portion, 100)}%` }} /></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : <div className="compact-empty">Aanbieders verschijnen zodra transacties zijn herkend.</div>}
          </article>
        </div>
      </section>
    </>
  )
}
