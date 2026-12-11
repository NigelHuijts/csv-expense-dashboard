import { useEffect, useMemo, useState } from 'react'
import Papa from 'papaparse'
import {
  automaticMatch,
  canAutoMap,
  DEFAULT_KEYWORDS,
  EMPTY_DATA,
  mapTransactions,
  readStoredData,
  STORAGE_KEY,
  suggestColumnMapping,
  transactionGroupName,
  transactionKey,
} from './domain/bankData'
import { generateDemoTransactions } from './domain/demoData'
import type { AppData, ColumnMapping, ParsedRow, Transaction } from './domain/types'

const SAMPLE_DISMISSED_KEY = 'bankbalanceapp-sample-dismissed-v1'

const LEGACY_SAMPLE = [
  ['BetCity iDEAL storting', -25],
  ['TOTO Online uitbetaling', 42.5],
  ['Unibet betaling', -15],
  ['Holland Casino online', -35],
  ['Holland Casino uitbetaling', 80],
  ['Albert Heijn supermarkt', -32.4],
  ['bet365 storting', -20],
  ["Jack's Casino online", 55],
  ['711 betaling', -12.5],
  ['LeoVegas uitbetaling', 26.75],
  ['Circus Casino', -18],
  ['Adyen webshop voorbeeld', -14.95],
] as const

function isLegacySample(transactions: Transaction[]) {
  return transactions.length === LEGACY_SAMPLE.length && transactions.every((transaction) =>
    !transaction.manualOverride &&
    LEGACY_SAMPLE.some(([description, amount]) =>
      transaction.description === description && transaction.amount === amount,
    ),
  )
}

function readInitialData() {
  const saved = readStoredData()
  const isLegacyData = isLegacySample(saved.data.transactions)
  let sampleDismissed = false
  try {
    sampleDismissed = localStorage.getItem(SAMPLE_DISMISSED_KEY) === 'true'
  } catch {
    sampleDismissed = false
  }
  if (!isLegacyData && (saved.data.transactions.length > 0 || sampleDismissed)) return saved
  return {
    ...saved,
    data: { ...saved.data, transactions: generateDemoTransactions(saved.data.keywords) },
  }
}

function isBackup(value: unknown): value is AppData {
  if (
    typeof value !== 'object' || value === null ||
    !('transactions' in value) || !Array.isArray(value.transactions) ||
    !('keywords' in value) || !Array.isArray(value.keywords) ||
    !('budget' in value) || typeof value.budget !== 'number'
  ) return false
  return value.transactions.every((transaction) =>
    typeof transaction.id === 'string' &&
    typeof transaction.date === 'string' &&
    typeof transaction.description === 'string' &&
    typeof transaction.amount === 'number' &&
    Number.isFinite(transaction.amount) &&
    typeof transaction.included === 'boolean' &&
    typeof transaction.manualOverride === 'boolean' &&
    (transaction.group === undefined || typeof transaction.group === 'string'),
  )
}

export default function useBankData() {
  const [initial] = useState(readInitialData)
  const [data, setData] = useState<AppData>(initial.data)
  const [error, setError] = useState(initial.error)
  const [notice, setNotice] = useState('')
  const [mappingRows, setMappingRows] = useState<ParsedRow[] | null>(null)
  const [mappingHeaders, setMappingHeaders] = useState<string[]>([])
  const [mapping, setMapping] = useState<ColumnMapping>({ date: '', description: '', amount: '', direction: '' })
  const [currentMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Report storage errors instead of silently losing local changes.
      // oxlint-disable-next-line react/set-state-in-effect
      setError('Lokale opslag is niet beschikbaar. Exporteer een back-up om je gegevens te bewaren.')
    }
  }, [data])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const matchedTransactions = useMemo(
    () => data.transactions.filter((transaction) => transaction.included),
    [data.transactions],
  )
  const totals = useMemo(() => {
    const deposited = matchedTransactions.filter((transaction) => transaction.amount < 0)
      .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0)
    const withdrawn = matchedTransactions.filter((transaction) => transaction.amount > 0)
      .reduce((sum, transaction) => sum + transaction.amount, 0)
    const currentMonthTransactions = matchedTransactions.filter((transaction) => transaction.date.startsWith(currentMonth))
    return {
      deposited,
      withdrawn,
      net: withdrawn - deposited,
      currentMonthNet: currentMonthTransactions.reduce((sum, transaction) => sum + transaction.amount, 0),
      currentMonthDeposited: currentMonthTransactions
        .filter((transaction) => transaction.amount < 0)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0),
    }
  }, [currentMonth, matchedTransactions])

  function showError(message: string) {
    setError(message)
    setNotice('')
  }

  function acceptRows(rows: ParsedRow[], headers: string[]) {
    if (!rows.length || !headers.length) {
      showError('Dit CSV-bestand bevat geen transacties.')
      return
    }
    const suggested = suggestColumnMapping(headers)
    if (!canAutoMap(suggested, headers)) {
      setMappingRows(rows)
      setMappingHeaders(headers)
      setMapping(suggested)
      return
    }
    importRows(rows, suggested, headers)
  }

  async function handleCsv(file?: File) {
    if (!file) return
    setError('')
    setNotice('')
    try {
      const result = Papa.parse<ParsedRow>(await file.text(), {
        header: true,
        skipEmptyLines: 'greedy',
        delimiter: '',
        delimitersToGuess: [',', ';', '\t', '|'],
        transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
      })
      if (result.errors.length > 0 && result.data.length === 0) {
        showError(`CSV kon niet worden gelezen: ${result.errors[0].message}`)
        return
      }
      const rows = result.data.filter((row) => Object.values(row).some((value) => String(value ?? '').trim()))
      acceptRows(rows, result.meta.fields ?? [])
    } catch {
      showError('Het CSV-bestand kon niet worden geopend.')
    }
  }

  function importRows(rows: ParsedRow[], selectedMapping: ColumnMapping, headers = mappingHeaders) {
    if (!selectedMapping.date || !selectedMapping.description || !selectedMapping.amount) {
      showError('Kies een datum-, omschrijving- en bedragkolom.')
      return
    }
    const result = mapTransactions(rows, selectedMapping, headers, data.keywords, data.transactions)
    if (!result.transactions.length) {
      showError(result.skipped ? `Geen nieuwe transacties toegevoegd (${result.skipped} ongeldig of dubbel).` : 'Geen transacties gevonden.')
    } else {
      setData((current) => ({ ...current, transactions: [...current.transactions, ...result.transactions] }))
      setNotice(`${result.transactions.length} transacties toegevoegd${result.skipped ? `, ${result.skipped} overgeslagen` : ''}.`)
      setError('')
    }
    setMappingRows(null)
  }

  function toggleTransaction(id: string) {
    setData((current) => ({
      ...current,
      transactions: current.transactions.map((transaction) =>
        transaction.id === id
          ? { ...transaction, included: !transaction.included, manualOverride: true }
          : transaction,
      ),
    }))
  }

  function setTransactionGroup(id: string, group: string) {
    const normalizedGroup = group.trim()
    setData((current) => {
      const target = current.transactions.find((transaction) => transaction.id === id)
      if (!target) return current
      return {
        ...current,
        transactions: current.transactions.map((transaction) =>
          transaction.description === target.description
            ? { ...transaction, group: normalizedGroup || undefined }
            : transaction,
        ),
      }
    })
  }

  function addKeyword(keyword: string) {
    if (!keyword || data.keywords.some((item) => item.toLocaleLowerCase('nl-NL') === keyword.toLocaleLowerCase('nl-NL'))) return
    setData((current) => {
      const keywords = [...current.keywords, keyword]
      return {
        ...current,
        keywords,
        transactions: current.transactions.map((transaction) =>
          transaction.manualOverride ? transaction : { ...transaction, included: automaticMatch(transaction.description, keywords) },
        ),
      }
    })
  }

  function removeKeyword(keyword: string) {
    setData((current) => {
      const keywords = current.keywords.filter((item) => item !== keyword)
      return {
        ...current,
        keywords,
        transactions: current.transactions.map((transaction) =>
          transaction.manualOverride ? transaction : { ...transaction, included: automaticMatch(transaction.description, keywords) },
        ),
      }
    })
  }

  function loadSampleData() {
    const samples = generateDemoTransactions(data.keywords)
    setData((current) => {
      const previous = isLegacySample(current.transactions) ? [] : current.transactions
      const seen = new Set(previous.map(transactionKey))
      const added = samples.filter((sample) => !seen.has(transactionKey(sample)))
      return { ...current, transactions: [...previous, ...added] }
    })
    setError('')
    setNotice('De ingebouwde CSV-dataset is geladen of bijgewerkt.')
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `bankbalance-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Back-up geëxporteerd.')
  }

  async function importBackup(file: File) {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isBackup(parsed)) {
        showError('Deze back-up heeft niet het verwachte formaat of bevat ongeldige transacties.')
        return
      }
      const importedData = {
        ...parsed,
        keywords: parsed.keywords.filter((keyword): keyword is string => typeof keyword === 'string'),
        budget: Math.max(0, parsed.budget),
      }
      importedData.transactions = importedData.transactions.map((transaction) =>
        transaction.manualOverride
          ? transaction
          : { ...transaction, included: automaticMatch(transaction.description, importedData.keywords) },
      )
      if (importedData.transactions.length === 0) localStorage.setItem(SAMPLE_DISMISSED_KEY, 'true')
      setData(importedData)
      setError('')
      setNotice(`${parsed.transactions.length} transacties uit back-up geladen.`)
    } catch {
      showError('Dit JSON-bestand kon niet als back-up worden gelezen.')
    }
  }

  function clearAll() {
    if (!window.confirm('Weet je zeker dat je alle transacties, trefwoorden en het budget wilt wissen?')) return
    try {
      localStorage.setItem(SAMPLE_DISMISSED_KEY, 'true')
      localStorage.removeItem(STORAGE_KEY)
      setData({ ...EMPTY_DATA, transactions: [], keywords: [...DEFAULT_KEYWORDS] })
      setError('')
      setNotice('Alle lokale gegevens zijn gewist.')
    } catch {
      showError('De lokale gegevens konden niet worden gewist.')
    }
  }

  function saveBudget(budget: number) {
    setData((current) => ({ ...current, budget }))
    setError('')
    setNotice('Maandbudget opgeslagen.')
  }

  return {
    data,
    error,
    notice,
    mappingRows,
    mappingHeaders,
    mapping,
    matchedTransactions,
    totals,
    currentMonth,
    setMapping,
    closeMapping: () => setMappingRows(null),
    clearError: () => setError(''),
    handleCsv,
    importMappedRows: () => {
      if (mappingRows) importRows(mappingRows, mapping)
    },
    toggleTransaction,
    setTransactionGroup,
    addKeyword,
    removeKeyword,
    loadSampleData,
    exportBackup,
    importBackup,
    clearAll,
    saveBudget,
  }
}
