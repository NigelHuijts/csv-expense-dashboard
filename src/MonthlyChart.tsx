import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type Month = {
  month: string
  deposits: number
  withdrawals: number
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(value)
}

function monthLabel(value: string) {
  return new Intl.DateTimeFormat('nl-NL', { month: 'short', year: '2-digit' }).format(new Date(`${value}-15T12:00:00`))
}

export default function MonthlyChart({ data }: { data: Month[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barGap={5}>
        <CartesianGrid stroke="#252b32" vertical={false} />
        <XAxis dataKey="month" tickFormatter={monthLabel} axisLine={false} tickLine={false} tick={{ fill: '#858e99', fontSize: 11 }} dy={10} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#858e99', fontSize: 11 }} tickFormatter={(value: number) => `€${value}`} width={50} />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,.025)' }}
          contentStyle={{ background: '#171c22', border: '1px solid #303741', borderRadius: 10, color: '#edf0f2' }}
          formatter={(value) => formatCurrency(Number(value))}
          labelFormatter={(label) => monthLabel(String(label))}
        />
        <Bar dataKey="deposits" name="Gestort" fill="#ee7d67" radius={[4, 4, 0, 0]} maxBarSize={24} />
        <Bar dataKey="withdrawals" name="Uitbetaald" fill="#58c79c" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  )
}
