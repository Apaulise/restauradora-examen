import { formatDate, resolveExam, scoreAttempt } from '../lib/exam'
import { startAttempt, startRandomExam, startReview } from '../lib/actions'
import { downloadAttemptReport } from '../lib/export'
import { resolveItems } from '../lib/exam'
import { useStored } from '../lib/storage'
import { NotFound } from './NotFound'
import { Verdict } from './Shared'

export function Result({ attemptId }: { attemptId: string }) {
  const { attempts } = useStored()
  const attempt = attempts.find((a) => a.id === attemptId)
  const exam = attempt ? resolveExam(attempt.examId) : undefined
  if (!attempt || !exam) return <NotFound />
  if (!attempt.finishedAt) {
    return (
      <div className="empty">
        <p>Este intento todavía no fue enviado.</p>
        <a className="btn" href={`#/examen/${attempt.id}`}>
          Continuar examen
        </a>
      </div>
    )
  }
  const score = scoreAttempt(exam, attempt)
  const failed = score.modules.filter((m) => !m.passed)
  const isReview = exam.kind === 'review'
  const wrong = exam.modules.flatMap((_, mi) =>
    resolveItems(exam, mi, attempt)
      .filter((it) => attempt.answers[it.qid] !== it.q.answer)
      .map((it) => it.qid),
  )

  return (
    <>
      <div className={`verdict ${score.passed ? 'verdict--ok' : 'verdict--bad'}`}>
        <p className="eyebrow">
          {exam.title} · {formatDate(attempt.finishedAt)}
        </p>
        <h1>
          <Verdict passed={score.passed} kind={exam.kind} />
        </h1>
        <p className="verdict__total">
          {score.correct} / {score.total} aciertos en total
        </p>
        {isReview ? (
          <p>
            {wrong.length === 0
              ? 'Contestaste bien todo el repaso.'
              : `Te ${wrong.length === 1 ? 'queda 1 pregunta' : `quedan ${wrong.length} preguntas`} para volver a ver.`}
          </p>
        ) : score.passed ? (
          <p>Llegaste a 12 aciertos o más en los tres módulos.</p>
        ) : (
          <p>
            {failed.length === 1 ? 'No alcanzaste el mínimo en el ' : 'No alcanzaste el mínimo en los '}
            <strong>
              {failed.length === 1 ? 'Módulo ' : 'Módulos '}
              {failed.map((m) => m.id).join(', ').replace(/, (\d)$/, ' y $1')} ({''}
              {failed.map((m) => `${m.correct}/${m.threshold}`).join(', ')})
            </strong>
            . Con un módulo por debajo de 12 el examen no se aprueba, aunque el promedio sea alto.
          </p>
        )}
      </div>

      <div className="score-grid">
        {score.modules.map((m) => (
          <section key={m.id} className={`score-card ${m.passed ? 'score-card--ok' : 'score-card--bad'}`}>
            <p className="eyebrow">Módulo {m.id}</p>
            <h2>{m.title}</h2>
            <p className="score-card__num">
              {m.correct}
              <small> / {m.total}</small>
            </p>
            <div className="meter" aria-hidden="true">
              <div className="meter__fill" style={{ width: `${(m.correct / m.total) * 100}%` }} />
              <div className="meter__mark" style={{ left: `${(m.threshold / m.total) * 100}%` }} />
            </div>
            <p className="muted">{isReview ? 'Meta' : 'Mínimo para aprobar'}: {m.threshold}</p>
            <p className={m.passed ? 'ok-text' : 'bad-text'}>
              {m.passed
                ? isReview ? 'Meta alcanzada' : 'Módulo aprobado'
                : `${isReview ? 'Meta no alcanzada' : 'Módulo no aprobado'} (${m.threshold - m.correct === 1 ? 'faltó 1 acierto' : `faltaron ${m.threshold - m.correct} aciertos`})`}
            </p>
          </section>
        ))}
      </div>

      <div className="actions-row">
        <a className="btn btn--red" href={`#/revision/${attempt.id}`}>
          Revisar respuestas y explicaciones
        </a>
        {wrong.length > 0 && (
          <button className="btn btn--outline" onClick={() => startReview(wrong)}>
            Practicar lo que fallé
          </button>
        )}
        <button className="btn btn--outline" onClick={() => downloadAttemptReport(attempt)}>
          Descargar informe
        </button>
        <button className="btn btn--outline" onClick={() => startAttempt(exam)}>
          Rehacer este examen
        </button>
        <button className="btn btn--outline" onClick={() => startRandomExam(20)}>
          Nuevo examen desde cero
        </button>
        <a className="btn btn--ghost" href="#/historial">
          Historial
        </a>
      </div>
    </>
  )
}
