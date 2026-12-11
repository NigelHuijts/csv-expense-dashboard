import { CircleHelp, X } from 'lucide-react'
import { normalizeHeader } from '../domain/bankData'
import type { ColumnMapping, ParsedRow } from '../domain/types'

export default function CsvMappingDialog({
  rows,
  headers,
  mapping,
  onMappingChange,
  onClose,
  onImport,
}: {
  rows: ParsedRow[]
  headers: string[]
  mapping: ColumnMapping
  onMappingChange: (mapping: ColumnMapping) => void
  onClose: () => void
  onImport: () => void
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section className="mapping-modal" role="dialog" aria-modal="true" aria-labelledby="mapping-title">
        <div className="mapping-title">
          <div><span className="modal-icon"><CircleHelp size={19} /></span><div><h2 id="mapping-title">Kolommen koppelen</h2><p>We herkennen dit CSV-formaat niet automatisch.</p></div></div>
          <button onClick={onClose} aria-label="Sluiten"><X size={18} /></button>
        </div>
        <div className="mapping-fields">
          {([
            ['date', 'Datum', true],
            ['description', 'Omschrijving', true],
            ['amount', 'Bedrag', true],
            ['direction', 'Af / Bij (optioneel)', false],
          ] as const).map(([field, label, required]) => (
            <label key={field}>{label}{required && <span className="required-mark"> *</span>}
              <select value={mapping[field]} onChange={(event) => onMappingChange({ ...mapping, [field]: event.target.value })}>
                <option value="">Kies kolom...</option>
                {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                {field === 'amount' && headers.some((header) => normalizeHeader(header) === 'af') && headers.some((header) => normalizeHeader(header) === 'bij') &&
                  <option value="__af_bij__">Af + Bij (twee kolommen)</option>}
              </select>
            </label>
          ))}
        </div>
        <div className="mapping-footer"><span>{rows.length} rijen gevonden</span><button className="button button-primary" onClick={onImport}>Transacties importeren</button></div>
      </section>
    </div>
  )
}
