import { useState } from 'react'
import { resolveExam, resolveItems, scoreAttempt } from '../lib/exam'
import { startAttempt } from '../lib/actions'
import { downloadAttemptReport } from '../lib/export'
import { useStored } from '../lib/storage'
import { NotFound } from './NotFound'
import { Explanation, Verdict } from './Shared'

type Filter = 'all' | 'wrong' | 'blank' | 'right'

const truth = (answer: string) => ({ A: answer === 'C' || answer === 'E', B: answer === 'D' || answer === 'E' })

export function Review({ attemptId }: { attemptId: string }) {
  const { attempts } = useStored()
  const [filter, setFilter] = useState<Filter>('all')
  const attempt = attempts.find((a) => a.id === attemptId)
  const exam = attempt ? resolveExam(attempt.examId) : undefined
  if (!attempt || !exam) return <NotFound />

  const score = scoreAttempt(exam, attempt)
  const status = (qid: string, answer: string) => {
    const given = attempt.answers[qid]
    return given === undefined ? 'blank' : given === answer ? 'right' : 'wrong'
  }

  return (
    <>
      <div className="review-head">
        <div>
          <p className="eyebrow">Revisión · {exam.title}</p>
          <h1 className="page-title">Revisión de respuestas</h1>
          <p>
            <Verdict passed={score.passed} kind={exam.kind} /> <span className="muted">{score.correct}/{score.total} aciertos</span>
          </p>
        </div>
        <div className="review-head__actions">
          <a className="btn btn--outline btn--sm" href={`#/resultado/${attempt.id}`}>
            Ver resultado
          </a>
          <button className="btn btn--outline btn--sm" onClick={() => downloadAttemptReport(attempt)}>
            Descargar informe
          </button>
          <button className="btn btn--outline btn--sm" onClick={() => downloadAttemptReport(attempt, true)}>
            Descargar solo errores
          </button>
          <button className="btn btn--sm" onClick={() => startAttempt(exam)}>
            Rehacer examen
          </button>
        </div>
      </div>

      <div className="filters" role="tablist" aria-label="Filtrar preguntas">
        {(
          [
            ['all', 'Todas'],
            ['wrong', 'Incorrectas'],
            ['blank', 'Sin responder'],
            ['right', 'Correctas'],
          ] as [Filter, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={filter === k}
            className={`filter${filter === k ? ' is-active' : ''}`}
            onClick={() => setFilter(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {exam.modules.map((mod, mi) => {
        const items = resolveItems(exam, mi, attempt)
        const ms = score.modules[mi]
        const shown = items
          .map((it, i) => ({ it, i }))
          .filter(({ it }) => filter === 'all' || status(it.qid, it.q.answer) === filter)
        return (
          <section key={mod.id} className="review-module">
            <h2 className="review-module__title">
              <span>
                Módulo {mod.id} · {mod.title}
              </span>
              <span className={`pill ${ms.passed ? 'pill--ok' : 'pill--bad'}`}>
                {ms.correct}/{ms.total}
              </span>
            </h2>
            {shown.length === 0 && <p className="muted">No hay preguntas para este filtro.</p>}
            {shown.map(({ it, i }) => {
              const st = status(it.qid, it.q.answer)
              const given = attempt.answers[it.qid]
              const correctOpt = it.options.find((o) => o.key === it.q.answer)
              const t = it.q.type === 'ab' ? truth(it.q.answer) : undefined
              return (
                <article key={it.qid} className={`rcard rcard--${st}`}>
                  <header className="rcard__head">
                    <span className="rcard__n">
                      Módulo {mod.id} · Pregunta {i + 1}
                    </span>
                    {it.q.type === 'ab' && <span className="tag">A/B</span>}
                    <span className={`status status--${st}`}>
                      {st === 'right' ? '✓ Correcta' : st === 'wrong' ? '✗ Incorrecta' : '— Sin responder'}
                    </span>
                  </header>
                  <h3 className="qcard__title">{it.q.title}</h3>
                  {it.q.stem && <p className="qcard__stem">{it.q.stem}</p>}
                  {it.q.statements && (
                    <div className="statements">
                      {it.q.statements.map((s) => (
                        <p key={s.key}>
                          <b>{s.key}.</b> {s.text}{' '}
                          {t && (
                            <em className={t[s.key] ? 'ok-text' : 'bad-text'}>
                              ({t[s.key] ? 'verdadera' : 'falsa'})
                            </em>
                          )}
                        </p>
                      ))}
                    </div>
                  )}
                  <ul className="ropts">
                    {it.options.map((o) => {
                      const isCorrect = o.key === it.q.answer
                      const isGiven = o.key === given
                      return (
                        <li
                          key={o.key}
                          className={`ropt${isCorrect ? ' is-correct' : ''}${isGiven && !isCorrect ? ' is-wrong' : ''}`}
                        >
                          <span className="option__letter">{o.label}</span>
                          <span className="option__text">{o.text}</span>
                          <span className="ropt__tags">
                            {isGiven && <span className="mini mini--you">Tu respuesta</span>}
                            {isCorrect && <span className="mini mini--ok">Correcta</span>}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="rcard__answers">
                    <span>
                      Tu respuesta:{' '}
                      <strong>
                        {given === undefined ? 'sin responder' : `${it.options.find((o) => o.key === given)?.label}`}
                      </strong>
                    </span>
                    <span>
                      Respuesta correcta: <strong>{correctOpt?.label}</strong>
                    </span>
                  </p>
                  <Explanation q={it.q} />
                </article>
              )
            })}
          </section>
        )
      })}
    </>
  )
}
