import { Upload } from 'lucide-react'

export default function EmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Upload size={19} /></span>
      <strong>Nog geen transacties</strong>
      <p>Upload een bankafschrift om je overzicht te starten.</p>
      <button className="button button-outline" onClick={onUpload}>CSV importeren</button>
    </div>
  )
}
