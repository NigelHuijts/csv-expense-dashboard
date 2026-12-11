import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, ShieldCheck, Upload, Wallet, X } from 'lucide-react'
import CsvMappingDialog from './components/CsvMappingDialog'
import Dashboard from './components/Dashboard'
import PeriodFilter from './components/PeriodFilter'
import SettingsPanel from './components/SettingsPanel'
import TransactionsPanel from './components/TransactionsPanel'
import { filterTransactionsByPeriod } from './domain/period'
import type { PeriodSelection } from './domain/period'
import useBankData from './useBankData'
import './App.css'

function App() {
  const bank = useBankData()
  const [dragging, setDragging] = useState(false)
  const [period, setPeriod] = useState<PeriodSelection>({ from: '', to: '', granularity: 'month' })
  const csvInput = useRef<HTMLInputElement>(null)
  const periodTransactions = useMemo(
    () => filterTransactionsByPeriod(bank.data.transactions, period),
    [bank.data.transactions, period],
  )
  const includedPeriodTransactions = useMemo(
    () => periodTransactions.filter((transaction) => transaction.included),
    [periodTransactions],
  )
  const periodTotals = useMemo(() => {
    let deposited = 0
    let withdrawn = 0
    for (const transaction of includedPeriodTransactions) {
      if (transaction.amount < 0) deposited += Math.abs(transaction.amount)
      else if (transaction.amount > 0) withdrawn += transaction.amount
    }
    return {
      deposited,
      withdrawn,
      net: withdrawn - deposited,
      transactionCount: includedPeriodTransactions.length,
    }
  }, [includedPeriodTransactions])

  function chooseCsv() {
    csvInput.current?.click()
  }

  function receiveCsv(file?: File) {
    if (file) void bank.handleCsv(file)
    if (csvInput.current) csvInput.current.value = ''
  }

  return (
    <div
      className="app-shell"
      onDragEnter={(event) => {
        if (event.dataTransfer.types.includes('Files')) {
          event.preventDefault()
          setDragging(true)
        }
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        receiveCsv(event.dataTransfer.files[0])
      }}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true"><Wallet size={19} /></span>
          <span>Mijn<span className="brand-accent">BankBalans</span></span>
        </div>
        <div className="privacy-pill"><ShieldCheck size={15} /> <span>Alleen in geheugen</span></div>
      </header>

      <main>
        <section className="welcome-row" id="overview">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> PERSOONLIJK OVERZICHT</div>
            <h1>Jouw geld, <span>inzichtelijk.</span></h1>
            <p className="page-subtitle">Houd je stortingen en uitbetalingen overzichtelijk bij.</p>
          </div>
          <div className="upload-actions">
            <button className="button button-quiet" onClick={bank.loadSampleData}><span aria-hidden="true">✦</span> Probeer voorbeelddata</button>
            <button className="button button-primary" onClick={chooseCsv}><Upload size={16} /> CSV importeren</button>
            <input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={(event) => receiveCsv(event.target.files?.[0])} />
          </div>
        </section>

        {(bank.error || bank.notice) && (
          <div className={`feedback ${bank.error ? 'feedback-error' : 'feedback-success'}`} role={bank.error ? 'alert' : 'status'}>
            {bank.error ? <AlertTriangle size={17} /> : <Check size={17} />}
            <span>{bank.error || bank.notice}</span>
            {bank.error && <button aria-label="Melding sluiten" onClick={bank.clearError}><X size={16} /></button>}
          </div>
        )}

        <PeriodFilter period={period} onChange={setPeriod} />

        <Dashboard
          transactions={includedPeriodTransactions}
          keywords={bank.data.keywords}
          totals={periodTotals}
          granularity={period.granularity}
          hasTransactionsInPeriod={periodTransactions.length > 0}
          hasTransactions={bank.data.transactions.length > 0}
          dateRangeActive={Boolean(period.from || period.to)}
          onUpload={chooseCsv}
        />

        <section className="bottom-grid">
          <TransactionsPanel
            transactions={periodTransactions}
            keywords={bank.data.keywords}
            includedCount={includedPeriodTransactions.length}
            onToggle={bank.toggleTransaction}
            onGroupTransaction={bank.setTransactionGroup}
            onUpload={chooseCsv}
          />
          <SettingsPanel
            key={bank.data.budget}
            data={bank.data}
            currentMonthDeposited={bank.currentMonthDeposited}
            onSaveBudget={bank.saveBudget}
            onAddKeyword={bank.addKeyword}
            onRemoveKeyword={bank.removeKeyword}
            onClear={bank.clearAll}
          />
        </section>

        <footer className="page-footer"><ShieldCheck size={14} /><span>Geen browseropslag of uploads; data blijft in deze sessie.</span><span className="footer-separator">·</span><span>Geen account, cloud of tracking.</span></footer>
      </main>

      {dragging && <div className="drop-overlay">
        <div className="drop-card"><Upload size={30} /><strong>Laat je CSV-bestand hier los</strong><span>Je bestand wordt alleen lokaal verwerkt</span></div>
      </div>}

      {bank.mappingRows && <CsvMappingDialog
        rows={bank.mappingRows}
        headers={bank.mappingHeaders}
        mapping={bank.mapping}
        onMappingChange={bank.setMapping}
        onClose={bank.closeMapping}
        onImport={bank.importMappedRows}
      />}
    </div>
  )
}

export default App
