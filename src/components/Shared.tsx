import { useEffect, useRef, type ReactNode } from 'react'
import type { Attempt, Exam, Question, Score } from '../types'
import { formatDate, resolveExam, scoreAttempt } from '../lib/exam'
import { deleteAttempt } from '../lib/storage'
import { startAttempt } from '../lib/actions'
import { downloadAttemptReport } from '../lib/export'

export function Explanation({ q }: { q: Question }) {
  return (
    <div className="explain">
      <strong>Explicación</strong>
      <p>{q.explanation}</p>
      {q.pages && <p className="explain__src">Para releer: apunte, págs. {q.pages}</p>}
    </div>
  )
}

export function Verdict({ passed, kind }: { passed: boolean; kind?: Exam['kind'] }) {
  if (kind === 'review') return <span className="badge badge--review">REPASO</span>
  return (
    <span className={`badge ${passed ? 'badge--ok' : 'badge--bad'}`}>
      {passed ? 'APROBADO' : 'NO APROBADO'}
    </span>
  )
}

export function Dialog({
  title,
  children,
  actions,
  onClose,
}: {
  title: string
  children: ReactNode
  actions: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{title}</h2>
        <div className="dialog__body">{children}</div>
        <div className="dialog__actions">{actions}</div>
      </div>
    </div>
  )
}

export function ScorePills({ score }: { score: Score }) {
  return (
    <div className="pills">
      {score.modules.map((m) => (
        <span key={m.id} className={`pill ${m.passed ? 'pill--ok' : 'pill--bad'}`} title={m.title}>
          M{m.id}: {m.correct}/{m.total}
        </span>
      ))}
    </div>
  )
}

export function AttemptRow({ attempt }: { attempt: Attempt }) {
  const exam: Exam | undefined = resolveExam(attempt.examId)
  if (!exam) {
    return (
      <li className="attempt">
        <div className="attempt__main">
          <strong>Examen no disponible</strong>
          <span className="muted">{formatDate(attempt.startedAt)}</span>
        </div>
        <div className="attempt__actions">
          <button className="btn btn--ghost btn--sm" onClick={() => deleteAttempt(attempt.id)}>
            Eliminar
          </button>
        </div>
      </li>
    )
  }
  const finished = attempt.finishedAt !== undefined
  const score = finished ? scoreAttempt(exam, attempt) : undefined
  return (
    <li className="attempt">
      <div className="attempt__main">
        <strong>{exam.title}</strong>
        <span className="muted">
          {formatDate(attempt.finishedAt ?? attempt.startedAt)}
          {!finished && ' · en curso'}
        </span>
        {score && (
          <div className="attempt__score">
            <Verdict passed={score.passed} kind={exam.kind} />
            <ScorePills score={score} />
            <span className="muted">
              {score.correct}/{score.total} en total
            </span>
          </div>
        )}
      </div>
      <div className="attempt__actions">
        {finished ? (
          <>
            <a className="btn btn--sm" href={`#/resultado/${attempt.id}`}>
              Resultado
            </a>
            <a className="btn btn--outline btn--sm" href={`#/revision/${attempt.id}`}>
              Revisar
            </a>
            <button className="btn btn--outline btn--sm" onClick={() => startAttempt(exam)}>
              Rehacer
            </button>
            <button className="btn btn--outline btn--sm" onClick={() => downloadAttemptReport(attempt)}>
              Descargar
            </button>
          </>
        ) : (
          <a className="btn btn--sm" href={`#/examen/${attempt.id}`}>
            Continuar
          </a>
        )}
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => {
            if (window.confirm('¿Eliminar este intento del historial?')) deleteAttempt(attempt.id)
          }}
        >
          Eliminar
        </button>
      </div>
    </li>
  )
}
