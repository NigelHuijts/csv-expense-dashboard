import { useEffect, useMemo, useState } from 'react'
import Papa from 'papaparse'
import {
  automaticMatch,
  canAutoMap,
  EMPTY_DATA,
  mapTransactions,
  suggestColumnMapping,
} from './domain/bankData'
import { generateDemoTransactions } from './domain/demoData'
import type { AppData, ColumnMapping, ParsedRow } from './domain/types'

const LEGACY_STORAGE_KEYS = [
  'bankbalanceapp-data-v1',
  'bankbalanceapp-sample-dismissed-v1',
]

function clearLegacyStorage() {
  let failed = false
  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key)
    } catch {
      failed = true
    }
  }
  return failed
}

export default function useBankData() {
  const [data, setData] = useState<AppData>(() => ({ ...EMPTY_DATA }))
  const [error, setError] = useState(() =>
    clearLegacyStorage()
      ? 'Oude gegevens uit een eerdere versie konden niet volledig uit browseropslag worden verwijderd.'
      : '',
  )
  const [notice, setNotice] = useState('')
  const [mappingRows, setMappingRows] = useState<ParsedRow[] | null>(null)
  const [mappingHeaders, setMappingHeaders] = useState<string[]>([])
  const [mapping, setMapping] = useState<ColumnMapping>({ date: '', description: '', amount: '', direction: '' })
  const [replaceOnImport, setReplaceOnImport] = useState(false)
  const [currentMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const matchedTransactions = useMemo(
    () => data.transactions.filter((transaction) => transaction.included),
    [data.transactions],
  )
  const currentMonthDeposited = useMemo(
    () => matchedTransactions
      .filter((transaction) => transaction.amount < 0 && transaction.date.startsWith(currentMonth))
      .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0),
    [currentMonth, matchedTransactions],
  )

  function showError(message: string) {
    setError(message)
    setNotice('')
  }

  function acceptRows(rows: ParsedRow[], headers: string[], replaceExisting = false) {
    if (!rows.length || !headers.length) {
      showError('Dit CSV-bestand bevat geen transacties.')
      return
    }
    const suggested = suggestColumnMapping(headers)
    if (!canAutoMap(suggested, headers)) {
      setMappingRows(rows)
      setMappingHeaders(headers)
      setMapping(suggested)
      setReplaceOnImport(replaceExisting)
      return
    }
    importRows(rows, suggested, headers, replaceExisting)
  }

  async function handleCsvText(source: string | Promise<string>, replaceExisting = false) {
    setError('')
    setNotice('')
    try {
      const result = Papa.parse<ParsedRow>(await source, {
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
      acceptRows(rows, result.meta.fields ?? [], replaceExisting)
    } catch {
      showError('Het CSV-bestand kon niet worden geopend.')
    }
  }

  function handleCsv(file?: File) {
    if (file) void handleCsvText(file.text())
  }

  function importRows(
    rows: ParsedRow[],
    selectedMapping: ColumnMapping,
    headers = mappingHeaders,
    replaceExisting = false,
  ) {
    if (!selectedMapping.date || !selectedMapping.description || !selectedMapping.amount) {
      showError('Kies een datum-, omschrijving- en bedragkolom.')
      return
    }
    const result = mapTransactions(rows, selectedMapping, headers, data.keywords, replaceExisting ? [] : data.transactions)
    if (!result.transactions.length) {
      showError(result.skipped ? `Geen nieuwe transacties toegevoegd (${result.skipped} ongeldig of dubbel).` : 'Geen transacties gevonden.')
    } else {
      setData((current) => ({
        ...current,
        transactions: replaceExisting ? result.transactions : [...current.transactions, ...result.transactions],
      }))
      setNotice(`${result.transactions.length} transacties ${replaceExisting ? 'geladen' : 'toegevoegd'}${result.skipped ? `, ${result.skipped} overgeslagen` : ''}.`)
      setError('')
    }
    setMappingRows(null)
    setReplaceOnImport(false)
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
    setData((current) => ({ ...current, transactions: samples }))
    setError('')
    setNotice('De voorbeelddata is geladen.')
  }

  function clearAll() {
    if (!window.confirm('Weet je zeker dat je alle transacties, trefwoorden en het budget wilt wissen?')) return
    const storageCleanupFailed = clearLegacyStorage()
    setData({ ...EMPTY_DATA })
    setError(storageCleanupFailed
      ? 'Sessiegegevens zijn gewist, maar oude gegevens uit een eerdere versie konden niet volledig uit browseropslag worden verwijderd.'
      : '')
    setNotice(storageCleanupFailed ? '' : 'Alle sessiegegevens zijn gewist.')
  }

  function saveBudget(budget: number | null) {
    setData((current) => ({ ...current, budget }))
    setError('')
    setNotice('')
  }

  return {
    data,
    error,
    notice,
    mappingRows,
    mappingHeaders,
    mapping,
    currentMonthDeposited,
    setMapping,
    closeMapping: () => {
      setMappingRows(null)
      setReplaceOnImport(false)
    },
    clearError: () => setError(''),
    handleCsv,
    handleCsvText,
    importMappedRows: () => {
      if (mappingRows) importRows(mappingRows, mapping, mappingHeaders, replaceOnImport)
    },
    toggleTransaction,
    setTransactionGroup,
    addKeyword,
    removeKeyword,
    loadSampleData,
    clearAll,
    saveBudget,
  }
}
