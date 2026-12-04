import { useRef, useState } from 'react'
import { downloadBackup, downloadHistoryCsv, downloadHistoryReport } from '../lib/export'
import { importBackup, useStored } from '../lib/storage'
import { AttemptRow } from './Shared'

export function History() {
  const { attempts } = useStored()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const hasFinished = attempts.some((a) => a.finishedAt !== undefined)

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      const r = importBackup(await file.text())
      setMessage(
        r.attempts + r.exams === 0
          ? 'No había nada nuevo en ese respaldo.'
          : `Importado: ${r.attempts} intento(s) y ${r.exams} examen(es) generado(s).`,
      )
    } catch (e) {
      setMessage(e instanceof SyntaxError ? 'El archivo no es un JSON válido.' : (e as Error).message)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <>
      <h1 className="page-title">Historial de intentos</h1>
      <p className="muted note">
        Se guarda en este navegador: no se sincroniza solo con otros dispositivos y se borra si
        limpiás los datos del sitio. Descargá un respaldo para no perderlo o para pasarlo a otro equipo.
      </p>

      <section className="downloads" aria-label="Descargas del historial">
        <button className="btn btn--red btn--sm" disabled={!hasFinished} onClick={downloadHistoryReport}>
          Descargar informe completo
        </button>
        <button className="btn btn--outline btn--sm" disabled={!hasFinished} onClick={downloadHistoryCsv}>
          Descargar planilla (CSV)
        </button>
        <button className="btn btn--outline btn--sm" disabled={attempts.length === 0} onClick={downloadBackup}>
          Guardar respaldo
        </button>
        <button className="btn btn--outline btn--sm" onClick={() => fileRef.current?.click()}>
          Importar respaldo
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        {message && (
          <p className="downloads__msg" role="status">
            {message}
          </p>
        )}
      </section>

      {attempts.length === 0 ? (
        <div className="empty">
          <p>Todavía no hay intentos guardados.</p>
          <a className="btn" href="#/examenes">
            Ir a los exámenes
          </a>
        </div>
      ) : (
        <ul className="attempts">
          {attempts.map((a) => (
            <AttemptRow key={a.id} attempt={a} />
          ))}
        </ul>
      )}
    </>
  )
}
