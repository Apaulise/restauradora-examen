import { MODELS } from '../data/models'
import { buildModelExam, examSize, formatDate } from '../lib/exam'
import { startAttempt } from '../lib/actions'
import { deleteExam, useStored } from '../lib/storage'
import { NewExamPanel } from './NewExam'

export function Exams() {
  const { exams, attempts } = useStored()
  const count = (examId: string) => attempts.filter((a) => a.examId === examId && a.finishedAt).length

  return (
    <>
      <h1 className="page-title">Exámenes</h1>
      <NewExamPanel />

      <h2 className="section-title">Modelos de examen</h2>
      <ul className="exam-list">
        {MODELS.map((m) => {
          const exam = buildModelExam(m)
          return (
            <li key={m.id} className="exam-card">
              <div className="exam-card__main">
                <strong>{m.title}</strong>
                <span className="muted">
                  {exam.modules.map((x) => x.items.length).join(' + ')} = {examSize(exam)} preguntas · {count(m.id)}{' '}
                  {count(m.id) === 1 ? 'intento' : 'intentos'}
                </span>
              </div>
              <button className="btn btn--sm" onClick={() => startAttempt(exam)}>
                Rendir
              </button>
            </li>
          )
        })}
      </ul>
      <p className="muted note">
        Los próximos modelos (2, 3, …) se suman automáticamente al banco y a esta lista.
      </p>

      <h2 className="section-title">Mis exámenes generados</h2>
      {exams.length === 0 ? (
        <p className="muted">
          Todavía no generaste ninguno. Cada examen aleatorio queda guardado acá para volver a
          rendirlo con las mismas preguntas y el mismo orden.
        </p>
      ) : (
        <ul className="exam-list">
          {exams.map((e) => (
            <li key={e.id} className="exam-card">
              <div className="exam-card__main">
                <strong>{e.title}</strong>
                <span className="muted">
                  {formatDate(e.createdAt)} · {examSize(e)} preguntas · {count(e.id)}{' '}
                  {count(e.id) === 1 ? 'intento' : 'intentos'}
                </span>
              </div>
              <div className="exam-card__actions">
                <button className="btn btn--sm" onClick={() => startAttempt(e)}>
                  Rehacer
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    if (window.confirm('¿Eliminar este examen y sus intentos?')) deleteExam(e.id)
                  }}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
