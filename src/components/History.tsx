import { useStored } from '../lib/storage'
import { AttemptRow } from './Shared'

export function History() {
  const { attempts } = useStored()
  return (
    <>
      <h1 className="page-title">Historial de intentos</h1>
      <p className="muted note">
        Se guarda en este navegador (localStorage): no se sincroniza con otros dispositivos y se
        borra si limpiás los datos del sitio.
      </p>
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
