import { lazy, Suspense, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ShieldCheck, Wallet } from 'lucide-react'
import EmptyState from './EmptyState'
import { formatCurrency, monthLabel } from '../domain/bankData'
import type { Transaction } from '../domain/types'

const MonthlyChart = lazy(() => import('../MonthlyChart'))

type Totals = {
  deposited: number
  withdrawn: number
  net: number
  currentMonthNet: number
}

export default function Dashboard({
  transactions,
  keywords,
  totals,
  onUpload,
}: {
  transactions: Transaction[]
  keywords: string[]
  totals: Totals
  onUpload: () => void
}) {
  const [currentMonthTitle] = useState(() =>
    new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(new Date()),
  )

  const monthlyData = useMemo(() => {
    const grouped = new Map<string, { month: string; deposits: number; withdrawals: number; net: number }>()
    for (const transaction of transactions) {
      const month = transaction.date.slice(0, 7)
      const current = grouped.get(month) ?? { month, deposits: 0, withdrawals: 0, net: 0 }
      if (transaction.amount < 0) current.deposits += Math.abs(transaction.amount)
      if (transaction.amount > 0) current.withdrawals += transaction.amount
      current.net += transaction.amount
      grouped.set(month, current)
    }
    return [...grouped.values()].sort((a, b) => a.month.localeCompare(b.month))
  }, [transactions])

  const providers = useMemo(() => {
    const grouped = new Map<string, { provider: string; deposits: number; withdrawals: number; net: number }>()
    for (const transaction of transactions) {
      const normalizedDescription = transaction.description.toLocaleLowerCase('nl-NL')
      const provider = keywords.find((keyword) => normalizedDescription.includes(keyword.toLocaleLowerCase('nl-NL'))) ?? 'Handmatig'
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
          <div className="kpi-top"><span>Totaal gestort</span><span className="kpi-icon kpi-red"><ArrowUpRight size={17} /></span></div>
          <strong>{formatCurrency(totals.deposited)}</strong>
          <small>naar bookmakers</small>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Totaal uitbetaald</span><span className="kpi-icon kpi-green"><ArrowDownLeft size={17} /></span></div>
          <strong>{formatCurrency(totals.withdrawn)}</strong>
          <small>terug ontvangen</small>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Netto resultaat</span><span className={`kpi-icon ${totals.net >= 0 ? 'kpi-green' : 'kpi-red'}`}><Wallet size={16} /></span></div>
          <strong className={totals.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(totals.net)}</strong>
          <small>uitbetaald min gestort</small>
        </article>
        <article className="panel kpi-card">
          <div className="kpi-top"><span>Deze maand</span><span className={`kpi-icon ${totals.currentMonthNet >= 0 ? 'kpi-green' : 'kpi-red'}`}><ArrowDownLeft size={17} /></span></div>
          <strong className={totals.currentMonthNet >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(totals.currentMonthNet)}</strong>
          <small>{currentMonthTitle}</small>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="section-heading">
            <div><h2>Maandoverzicht</h2><p>Stortingen en uitbetalingen per maand</p></div>
            <div className="chart-legend"><span><i className="legend-dot deposit-dot" /> Gestort</span><span><i className="legend-dot payout-dot" /> Uitbetaald</span></div>
          </div>
          {monthlyData.length ? (
            <>
              <div className="chart-wrap"><Suspense fallback={<div className="chart-loading">Grafiek laden...</div>}><MonthlyChart data={monthlyData} /></Suspense></div>
              <div className="monthly-table">
                <div className="table-header"><span>Maand</span><span>Gestort</span><span>Uitbetaald</span><span>Netto</span></div>
                {[...monthlyData].reverse().slice(0, 5).map((month) => (
                  <div className="table-row" key={month.month}>
                    <strong>{monthLabel(month.month)}</strong>
                    <span>{formatCurrency(month.deposits)}</span>
                    <span>{formatCurrency(month.withdrawals)}</span>
                    <span className={month.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(month.net)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <EmptyState onUpload={onUpload} />}
        </article>

        <article className="panel provider-panel">
          <div className="section-heading">
            <div><h2>Per aanbieder</h2><p>Waar je geld naartoe gaat</p></div>
            <span className="count-badge">{providers.length}</span>
          </div>
          {providers.length ? (
            <div className="provider-list">
              {providers.map((provider, index) => {
                const colorClass = `provider-color-${index % 5}`
                const volume = provider.deposits + provider.withdrawals
                const totalVolume = totals.deposited + totals.withdrawn
                const portion = totalVolume > 0 ? volume / totalVolume * 100 : 0
                return (
                  <div className="provider-item" key={provider.provider}>
                    <div className="provider-line"><span className={`provider-mark ${colorClass}`}>{provider.provider.slice(0, 1).toUpperCase()}</span>
                      <div className="provider-name"><strong>{provider.provider}</strong><small>{formatCurrency(provider.deposits)} gestort</small></div>
                      <strong className={provider.net >= 0 ? 'text-green' : 'text-red'}>{formatCurrency(provider.net)}</strong>
                    </div>
                    <div className="provider-progress"><span className={colorClass} style={{ width: `${Math.min(portion, 100)}%` }} /></div>
                  </div>
                )
              })}
            </div>
          ) : <div className="compact-empty">Aanbieders verschijnen zodra transacties zijn herkend.</div>}
          <div className="provider-note"><ShieldCheck size={14} /> Herkend op basis van jouw trefwoorden</div>
        </article>
      </section>
    </>
  )
}
