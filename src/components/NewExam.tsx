import { useState } from 'react'
import { BANK_SIZE, MODELS } from '../data/models'
import { DEFAULT_PER_MODULE } from '../lib/exam'
import { startRandomExam } from '../lib/actions'

export function NewExamPanel() {
  const [size, setSize] = useState<string>(String(DEFAULT_PER_MODULE))
  return (
    <div className="new-exam">
      <div>
        <h3>Nuevo examen desde cero</h3>
        <p className="muted">
          Arma un examen distinto cada vez, priorizando las preguntas que todavía no viste y mezclando
          preguntas y opciones dentro de cada módulo. Toma del banco total ({BANK_SIZE} preguntas de {MODELS.length}{' '}
          {MODELS.length === 1 ? 'modelo' : 'modelos'}). Las preguntas A/B mantienen sus opciones C–F.
        </p>
      </div>
      <div className="new-exam__controls">
        <label>
          <span>Preguntas por módulo</span>
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="20">20 (formato estándar)</option>
            <option value="15">15 (más corto)</option>
            <option value="all">Todo el banco</option>
          </select>
        </label>
        <button
          className="btn btn--red"
          onClick={() => startRandomExam(size === 'all' ? 'all' : Number(size))}
        >
          Generar y comenzar
        </button>
      </div>
    </div>
  )
}
