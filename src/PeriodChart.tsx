import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PeriodBucket } from './domain/period'

function formatCurrency(value: number) {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(value)
}

export default function PeriodChart({ data }: { data: PeriodBucket[] }) {
  const [chartWidth, setChartWidth] = useState(0)
  const maxTicks = chartWidth > 0 && chartWidth < 440 ? 7 : 14
  const tickInterval = Math.max(0, Math.ceil(data.length / maxTicks) - 1)

  return (
    <ResponsiveContainer width="100%" height="100%" onResize={(width) => setChartWidth(width)}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barGap={5}>
        <CartesianGrid stroke="#252b32" vertical={false} />
        <XAxis
          dataKey="label"
          tickFormatter={(_label, index) => data[index]?.shortLabel ?? ''}
          interval={tickInterval}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#858e99', fontSize: chartWidth > 0 && chartWidth < 440 ? 9 : 11 }}
          dy={10}
        />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#858e99', fontSize: 11 }} tickFormatter={(value: number) => `€${value}`} width={50} />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,.025)' }}
          contentStyle={{ background: '#171c22', border: '1px solid #303741', borderRadius: 10, color: '#edf0f2' }}
          formatter={(value) => formatCurrency(Number(value))}
        />
        <Bar dataKey="withdrawals" name="Ontvangen" fill="#58c79c" radius={[4, 4, 0, 0]} maxBarSize={24} />
        <Bar dataKey="deposits" name="Uitgegeven" fill="#ee7d67" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  )
}
