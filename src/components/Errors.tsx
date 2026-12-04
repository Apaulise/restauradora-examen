import { useState } from 'react'
import { BANK, MODULE_TITLES } from '../data/models'
import { startReview } from '../lib/actions'
import { downloadErrorsReport } from '../lib/export'
import { moduleAccuracy, pendingErrors, questionStats } from '../lib/stats'
import { useStored } from '../lib/storage'
import { formatDate } from '../lib/exam'
import { Explanation } from './Shared'

export function Errors() {
  const { attempts } = useStored()
  const [moduleFilter, setModuleFilter] = useState(0)
  const stats = questionStats(attempts)
  const errors = pendingErrors(stats)
  const accuracy = moduleAccuracy(stats, attempts)
  const shown = errors.filter((s) => moduleFilter === 0 || BANK.get(s.qid)?.moduleId === moduleFilter)

  if (stats.length === 0) {
    return (
      <>
        <h1 className="page-title">Mis errores</h1>
        <div className="empty">
          <p>Cuando envíes tu primer examen, acá vas a ver qué fallaste, por qué y en qué módulo flojeás.</p>
          <a className="btn" href="#/examenes">
            Ir a los exámenes
          </a>
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="page-title">Mis errores</h1>
      <p className="muted note">
        Una pregunta queda pendiente si la última vez que te apareció la respondiste mal o la dejaste en
        blanco. Sale de la lista cuando la contestás bien.
      </p>

      <div className="score-grid">
        {accuracy.map((m) => {
          const pct = m.total ? Math.round((m.right / m.total) * 100) : 0
          const pending = errors.filter((s) => BANK.get(s.qid)?.moduleId === m.id).length
          return (
            <section key={m.id} className={`score-card ${pct >= 60 ? 'score-card--ok' : 'score-card--bad'}`}>
              <p className="eyebrow">Módulo {m.id}</p>
              <h2>{MODULE_TITLES[m.id - 1]}</h2>
              <p className="score-card__num">
                {m.total ? `${pct}%` : '—'}
                <small> de acierto</small>
              </p>
              <div className="meter" aria-hidden="true">
                <div className="meter__fill" style={{ width: `${pct}%` }} />
                <div className="meter__mark" style={{ left: '60%' }} />
              </div>
              <p className="muted">
                {pending} {pending === 1 ? 'error pendiente' : 'errores pendientes'}
              </p>
            </section>
          )
        })}
      </div>

      <div className="actions-row">
        <button className="btn btn--red" disabled={shown.length === 0} onClick={() => startReview(shown.map((s) => s.qid))}>
          Practicar {moduleFilter === 0 ? 'mis errores' : `errores del módulo ${moduleFilter}`}
        </button>
        <button className="btn btn--outline" disabled={errors.length === 0} onClick={downloadErrorsReport}>
          Descargar errores con explicaciones
        </button>
      </div>

      <div className="filters" role="group" aria-label="Filtrar por módulo">
        {[0, 1, 2, 3].map((id) => (
          <button
            key={id}
            aria-pressed={moduleFilter === id}
            className={`filter${moduleFilter === id ? ' is-active' : ''}`}
            onClick={() => setModuleFilter(id)}
          >
            {id === 0 ? `Todos (${errors.length})` : `Módulo ${id}`}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="muted">No tenés errores pendientes acá.</p>}
      {shown.map((s) => {
        const { q, moduleId, modelId } = BANK.get(s.qid)!
        const correct = q.options.find((o) => o.key === q.answer)!
        const given = q.options.find((o) => o.key === s.lastGiven)
        const ab = q.type === 'ab'
        return (
          <details key={s.qid} className="rcard rcard--wrong errcard">
            <summary>
              <span className="rcard__n">
                Módulo {moduleId} · Modelo {modelId.replace('modelo-', '')} · fallada {s.failed}/{s.seen}
              </span>
              <strong>{q.title}</strong>
            </summary>
            {q.stem && <p className="qcard__stem">{q.stem}</p>}
            {q.statements && (
              <div className="statements">
                {q.statements.map((st) => (
                  <p key={st.key}>
                    <b>{st.key}.</b> {st.text}
                  </p>
                ))}
              </div>
            )}
            <p>
              <span className="bad-text">Tu última respuesta:</span>{' '}
              {given ? `${ab ? `${given.key}. ` : ''}${given.text}` : 'sin responder'}
            </p>
            <p>
              <span className="ok-text">Correcta:</span> {ab ? `${correct.key}. ` : ''}
              {correct.text}
            </p>
            <Explanation q={q} />
            <p className="muted">Último intento: {formatDate(s.lastAt)}</p>
          </details>
        )
      })}
    </>
  )
}
