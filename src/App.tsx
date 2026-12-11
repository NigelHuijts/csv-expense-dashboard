import { useRef, useState } from 'react'
import { AlertTriangle, Check, ShieldCheck, Upload, Wallet, X } from 'lucide-react'
import CsvMappingDialog from './components/CsvMappingDialog'
import Dashboard from './components/Dashboard'
import SettingsPanel from './components/SettingsPanel'
import TransactionsPanel from './components/TransactionsPanel'
import useBankData from './useBankData'
import './App.css'

function App() {
  const bank = useBankData()
  const [dragging, setDragging] = useState(false)
  const csvInput = useRef<HTMLInputElement>(null)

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
        <a className="brand" href="#overview" aria-label="BankBalance overzicht">
          <span className="brand-icon"><Wallet size={19} /></span>
          <span>bank<span className="brand-accent">balance</span></span>
        </a>
        <nav className="top-nav" aria-label="Hoofdnavigatie">
          <a className="nav-active" href="#overview">Overzicht</a>
          <a href="#transactions">Transacties</a>
          <a href="#settings">Instellingen</a>
        </nav>
        <div className="privacy-pill"><ShieldCheck size={15} /> <span>Alleen op dit apparaat</span></div>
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

        <Dashboard
          transactions={bank.matchedTransactions}
          keywords={bank.data.keywords}
          totals={bank.totals}
          onUpload={chooseCsv}
        />

        <section className="bottom-grid">
          <TransactionsPanel
            transactions={bank.data.transactions}
            keywords={bank.data.keywords}
            includedCount={bank.matchedTransactions.length}
            onToggle={bank.toggleTransaction}
            onGroupTransaction={bank.setTransactionGroup}
            onUpload={chooseCsv}
          />
          <SettingsPanel
            key={bank.data.budget}
            data={bank.data}
            currentMonthDeposited={bank.totals.currentMonthDeposited}
            onSaveBudget={bank.saveBudget}
            onAddKeyword={bank.addKeyword}
            onRemoveKeyword={bank.removeKeyword}
            onExportBackup={bank.exportBackup}
            onImportBackup={(file) => void bank.importBackup(file)}
            onClear={bank.clearAll}
          />
        </section>

        <footer className="page-footer"><ShieldCheck size={14} /><span>Je bankgegevens verlaten nooit deze browser.</span><span className="footer-separator">·</span><span>Geen account, geen cloud, geen tracking.</span></footer>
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
