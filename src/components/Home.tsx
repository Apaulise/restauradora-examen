import { MODELS, MODULE_TITLES } from '../data/models'
import { examSize, resolveExam, scoreAttempt, buildModelExam } from '../lib/exam'
import { startAttempt } from '../lib/actions'
import { useStored } from '../lib/storage'
import { NewExamPanel } from './NewExam'
import { Verdict } from './Shared'

export function Home() {
  const { attempts } = useStored()
  const inProgress = attempts.find((a) => a.finishedAt === undefined && resolveExam(a.examId))
  const recent = attempts.filter((a) => a.finishedAt !== undefined).slice(0, 5)

  return (
    <div className="home-grid">
      <div className="home-main">
        {inProgress && (
          <div className="resume">
            <div>
              <strong>Tenés un examen en curso</strong>
              <span className="muted"> · {resolveExam(inProgress.examId)?.title}</span>
            </div>
            <a className="btn btn--sm" href={`#/examen/${inProgress.id}`}>
              Continuar
            </a>
          </div>
        )}

        <section className="hero">
          <p className="eyebrow">Facultad de Odontología · Preclínica</p>
          <h1>Examen de Odontología Restauradora</h1>
          <p className="hero__lead">
            Practicá el examen en tres módulos temáticos, con corrección automática, revisión
            pregunta por pregunta y explicación de cada respuesta.
          </p>
          <ul className="rules">
            <li>
              <strong>3 módulos</strong> secuenciales, una sola respuesta correcta por pregunta.
            </li>
            <li>
              Se aprueba con <strong>12 aciertos o más en cada módulo</strong>. No hay promedio que
              compense: si un módulo queda abajo, el examen no se aprueba.
            </li>
            <li>Preguntas A/B con opciones C–F y multiple choice clásico.</li>
          </ul>
          <div className="hero__cta">
            {MODELS.length > 0 && (
              <button className="btn btn--red" onClick={() => startAttempt(buildModelExam(MODELS[MODELS.length - 1]))}>
                Rendir {MODELS[MODELS.length - 1].title}
              </button>
            )}
            <a className="btn btn--outline" href="#/examenes">
              Ver todos los exámenes
            </a>
          </div>
        </section>

        <section className="modules-overview" aria-label="Los tres módulos">
          {MODULE_TITLES.map((t, i) => (
            <div className="module-card" key={t}>
              <span className="module-card__n">{i + 1}</span>
              <span>{t}</span>
            </div>
          ))}
        </section>

        <NewExamPanel />
      </div>

      <aside className="sidebar" aria-label="Últimos intentos">
        <h2 className="sidebar__title">Últimos intentos</h2>
        {recent.length === 0 ? (
          <p className="muted">
            Todavía no rendiste ningún examen. Tus intentos quedan guardados en este navegador.
          </p>
        ) : (
          <ul className="news">
            {recent.map((a) => {
              const exam = resolveExam(a.examId)
              const score = exam ? scoreAttempt(exam, a) : undefined
              const d = new Date(a.finishedAt ?? a.startedAt)
              return (
                <li key={a.id}>
                  <div className="news__date">
                    <b>{String(d.getDate()).padStart(2, '0')}</b>
                    {d.toLocaleString('es-AR', { month: 'short' }).replace('.', '')}
                  </div>
                  <div className="news__body">
                    <a href={`#/resultado/${a.id}`}>{exam?.title ?? 'Examen no disponible'}</a>
                    {score && (
                      <span className="news__meta">
                        <Verdict passed={score.passed} kind={exam?.kind} /> {score.correct}/{score.total}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {recent.length > 0 && (
          <a className="sidebar__more" href="#/historial">
            Ver historial completo →
          </a>
        )}
        <div className="sidebar__stat">
          <span>Banco disponible</span>
          <strong>
            {MODELS.reduce((a, m) => a + examSize(buildModelExam(m)), 0)} preguntas
          </strong>
        </div>
      </aside>
    </div>
  )
}
