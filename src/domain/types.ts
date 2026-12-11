export type Transaction = {
  id: string
  date: string
  description: string
  amount: number
  included: boolean
  manualOverride: boolean
  group?: string
}

export type AppData = {
  transactions: Transaction[]
  keywords: string[]
  budget: number | null
}

export type ColumnMapping = {
  date: string
  description: string
  amount: string
  direction: string
}

export type ParsedRow = Record<string, string>
