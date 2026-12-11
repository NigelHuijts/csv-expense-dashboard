import { automaticMatch } from './bankData'
import type { Transaction } from './types'

const DEMO_BOOKMAKERS = [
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
const DEMO_MERCHANTS = [
  'Albert Heijn',
  'Bol.com',
  'Thuisbezorgd',
  'Horeca & Koffie',
  'Picnic',
  'Jumbo',
  'Apotheek / Kruidvat',
  'NS Reizen',
  'Adyen webshop',
  'Worldpay betaling',
]

export function generateDemoTransactions(keywords: string[]): Transaction[] {
  const firstMonth = new Date()
  firstMonth.setDate(1)
  firstMonth.setMonth(firstMonth.getMonth() - 17)

  return Array.from({ length: 1000 }, (_, index) => {
    const date = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + Math.floor(index / 56), index % 28 + 1)
    const isBookmaker = index % 5 === 0
    const bookmaker = DEMO_BOOKMAKERS[Math.floor(index / 5) % DEMO_BOOKMAKERS.length]
    const merchant = DEMO_MERCHANTS[(index * 7 + Math.floor(index / 28)) % DEMO_MERCHANTS.length]
    const payout = isBookmaker ? index % 25 === 0 : index % 31 === 0
    const description = isBookmaker
      ? `${bookmaker} ${payout ? 'uitbetaling' : 'iDEAL storting'}`
      : `${merchant} ${payout ? 'terugbetaling' : 'betaling'}`
    const cents = 450 + (index * 7919) % 18000
    const amount = (payout ? 1 : -1) * cents / 100
    const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

    return {
      id: crypto.randomUUID(),
      date: isoDate,
      description,
      amount,
      included: automaticMatch(description, keywords),
      manualOverride: false,
    }
  })
}
