const testCsvLoaders = import.meta.glob<string>('../test-data/*.csv', {
  query: '?raw',
  import: 'default',
})

export const testCsvDatasets = [
  { id: 'test-afschrift-1000-transacties', label: 'Testafschrift (1.000 transacties)' },
  { id: 'test-periode-10-jaar-maandelijks', label: '10 jaar per maand (120 transacties)' },
  { id: 'test-periode-10-jaar-transacties', label: '10 jaar uitgebreid (12.000 transacties)' },
] as const

export function loadTestCsv(id: string) {
  const loader = testCsvLoaders[`../test-data/${id}.csv`]
  if (!loader) return Promise.reject(new Error(`Onbekende testdataset: ${id}`))
  return loader()
}
