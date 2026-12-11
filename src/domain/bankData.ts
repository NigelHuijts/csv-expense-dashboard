import type { AppData, ColumnMapping, ParsedRow, Transaction } from './types'

export const STORAGE_KEY = 'bankbalanceapp-data-v1'
export const DEFAULT_KEYWORDS = [
  'BetCity',
  'Holland Casino',
  'TOTO',
  'Unibet',
  "Jack's",
  '711',
  'Circus',
  'LeoVegas',
  'bet365',
]
export const EMPTY_DATA: AppData = { transactions: [], keywords: DEFAULT_KEYWORDS, budget: 250 }

const DATE_ALIASES = ['datum', 'boekdatum', 'transactiedatum', 'date', 'valutadatum']
const DESCRIPTION_ALIASES = [
  'naamomschrijving',
  'naam',
  'omschrijving',
  'mededelingen',
  'tegenpartij',
  'tegenrekeninghouder',
  'description',
  'details',
]
const AMOUNT_ALIASES = ['bedrag', 'amount', 'mutatiebedrag', 'transactiebedrag']
const DIRECTION_ALIASES = ['afbij', 'afbijbedrag', 'debitcredit', 'bijaf']

export function readStoredData(): { data: AppData; error: string } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return { data: EMPTY_DATA, error: '' }
    const parsed: unknown = JSON.parse(saved)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('transactions' in parsed) ||
      !Array.isArray(parsed.transactions) ||
      !('keywords' in parsed) ||
      !Array.isArray(parsed.keywords) ||
      !('budget' in parsed) ||
      typeof parsed.budget !== 'number'
    ) {
      return {
        data: EMPTY_DATA,
        error: 'Opgeslagen gegevens zijn ongeldig. Importeer een back-up of wis de lokale gegevens.',
      }
    }
    const keywords = parsed.keywords.filter((keyword): keyword is string => typeof keyword === 'string')
    const transactions = parsed.transactions as Transaction[]
    return {
      data: {
        transactions: keywords.some((keyword) => keyword.trim())
          ? transactions
          : transactions.map((transaction) =>
              transaction.manualOverride ? transaction : { ...transaction, included: true },
            ),
        keywords,
        budget: parsed.budget,
      },
      error: '',
    }
  } catch {
    return { data: EMPTY_DATA, error: 'Lokale gegevens konden niet worden gelezen. Controleer de browseropslag.' }
  }
}

export function normalizeHeader(value: string) {
  return value.toLocaleLowerCase('nl-NL').replace(/[^a-z0-9]/g, '')
}

function findColumn(headers: string[], aliases: string[]) {
  return headers.find((header) => aliases.includes(normalizeHeader(header))) ?? ''
}

export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    date: findColumn(headers, DATE_ALIASES),
    description: findColumn(headers, DESCRIPTION_ALIASES),
    amount: findColumn(headers, AMOUNT_ALIASES),
    direction: findColumn(headers, DIRECTION_ALIASES),
  }
  const debitColumn = headers.find((header) => normalizeHeader(header) === 'af')
  const creditColumn = headers.find((header) => normalizeHeader(header) === 'bij')
  if (!mapping.amount && debitColumn && creditColumn) mapping.amount = '__af_bij__'
  if (!mapping.amount) {
    mapping.amount = headers.find((header) => ['af', 'bij'].includes(normalizeHeader(header))) ?? ''
  }
  return mapping
}

export function canAutoMap(mapping: ColumnMapping, headers: string[]) {
  const hasAmount = Boolean(mapping.amount) || headers.some((header) => ['af', 'bij', 'afbij'].includes(normalizeHeader(header)))
  return Boolean(mapping.date && mapping.description && hasAmount && mapping.amount)
}

function parseDate(value: string) {
  const text = value.trim()
  if (/^\d{8}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`
  const dutch = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
  if (dutch) return `${dutch[3]}-${dutch[2].padStart(2, '0')}-${dutch[1].padStart(2, '0')}`
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseAmount(value: string) {
  let text = value.trim().replace(/[€\s]/g, '')
  if (!text) return null
  let negative = false
  if (/^\(.*\)$/.test(text)) {
    negative = true
    text = text.slice(1, -1)
  }
  if (text.endsWith('-')) {
    negative = true
    text = text.slice(0, -1)
  }
  if (text.startsWith('-')) {
    negative = true
    text = text.slice(1)
  } else if (text.startsWith('+')) {
    text = text.slice(1)
  }
  if (text.includes(',') && text.includes('.')) {
    text = text.lastIndexOf(',') > text.lastIndexOf('.')
      ? text.replace(/\./g, '').replace(',', '.')
      : text.replace(/,/g, '')
  } else if (text.includes(',')) {
    text = text.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, '')
  }
  const amount = Number(text)
  if (!Number.isFinite(amount)) return null
  return negative ? -Math.abs(amount) : amount
}

function directionAdjusted(amount: number, direction: string) {
  const value = direction.trim().toLocaleLowerCase('nl-NL')
  if (value === 'af' || value === 'debit' || value === 'd') return -Math.abs(amount)
  if (value === 'bij' || value === 'credit' || value === 'c') return Math.abs(amount)
  return amount
}

export function transactionKey(transaction: Pick<Transaction, 'date' | 'amount' | 'description'>) {
  return `${transaction.date}|${transaction.amount.toFixed(2)}|${transaction.description.trim().toLocaleLowerCase('nl-NL')}`
}

export function automaticMatch(description: string, keywords: string[]) {
  const activeKeywords = keywords.filter((keyword) => keyword.trim())
  if (activeKeywords.length === 0) return true
  const normalized = description.toLocaleLowerCase('nl-NL')
  return activeKeywords.some((keyword) => normalized.includes(keyword.trim().toLocaleLowerCase('nl-NL')))
}

const MERCHANT_TRAILING_WORDS = new Set([
  'betaling',
  'betalingen',
  'storting',
  'stortingen',
  'uitbetaling',
  'uitbetalingen',
  'terugbetaling',
  'terugbetalingen',
  'online',
  'ideal',
  'pin',
])

export function transactionMerchantHint(description: string) {
  const merchant = description.trim().split(/[|,;:]/, 1)[0].split(/\s+[-–—]\s+/, 1)[0]
  const words = merchant.split(/\s+/).filter(Boolean)
  while (words.length > 1 && MERCHANT_TRAILING_WORDS.has(words[words.length - 1].toLocaleLowerCase('nl-NL'))) {
    words.pop()
  }
  const wordCount = words[1] === '&' || words[1] === '/' ? 3 : 2
  return words.slice(0, wordCount).join(' ').trim() || 'Overig'
}

export function transactionGroupName(transaction: Transaction, keywords: string[]) {
  const manualGroup = transaction.group?.trim()
  if (manualGroup) return manualGroup
  const description = transaction.description.trim()
  const normalized = description.toLocaleLowerCase('nl-NL')
  const keyword = keywords
    .filter((item) => item.trim())
    .sort((a, b) => b.trim().length - a.trim().length)
    .find((item) => normalized.includes(item.trim().toLocaleLowerCase('nl-NL')))
  if (keyword) return keyword.trim()
  return transactionMerchantHint(description)
}

export function mapTransactions(
  rows: ParsedRow[],
  mapping: ColumnMapping,
  headers: string[],
  keywords: string[],
  existing: Transaction[],
) {
  const seen = new Set(existing.map(transactionKey))
  const transactions: Transaction[] = []
  let skipped = 0

  for (const row of rows) {
    const date = parseDate(String(row[mapping.date] ?? ''))
    const description = String(row[mapping.description] ?? '').trim()
    let amount: number | null
    if (mapping.amount === '__af_bij__') {
      const debitColumn = headers.find((header) => normalizeHeader(header) === 'af')
      const creditColumn = headers.find((header) => normalizeHeader(header) === 'bij')
      const debit = debitColumn ? parseAmount(String(row[debitColumn] ?? '')) : null
      const credit = creditColumn ? parseAmount(String(row[creditColumn] ?? '')) : null
      if (debit !== null && debit !== 0) amount = -Math.abs(debit)
      else if (credit !== null && credit !== 0) amount = Math.abs(credit)
      else if (debit !== null) amount = -Math.abs(debit)
      else amount = credit
    } else {
      amount = parseAmount(String(row[mapping.amount] ?? ''))
    }
    if (!date || !description || amount === null) {
      skipped += 1
      continue
    }
    if (mapping.amount !== '__af_bij__' && mapping.direction) {
      amount = directionAdjusted(amount, String(row[mapping.direction] ?? ''))
    } else if (mapping.amount !== '__af_bij__' && /^bij\b/i.test(mapping.amount)) {
      amount = Math.abs(amount)
    } else if (mapping.amount !== '__af_bij__' && /^af\b/i.test(mapping.amount)) {
      amount = -Math.abs(amount)
    }

    const transaction: Transaction = {
      id: crypto.randomUUID(),
      date,
      description,
      amount,
      included: automaticMatch(description, keywords),
      manualOverride: false,
    }
    const key = transactionKey(transaction)
    if (seen.has(key)) {
      skipped += 1
      continue
    }
    seen.add(key)
    transactions.push(transaction)
  }
  return { transactions, skipped }
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(value)
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

export function monthLabel(value: string) {
  return new Intl.DateTimeFormat('nl-NL', { month: 'short', year: '2-digit' }).format(new Date(`${value}-15T12:00:00`))
}
