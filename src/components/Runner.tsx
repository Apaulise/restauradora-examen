import { useEffect, useMemo, useState } from 'react'
import type { Attempt } from '../types'
import { resolveExam, resolveItems } from '../lib/exam'
import { go } from '../lib/router'
import { saveAttempt, useStored } from '../lib/storage'
import { Dialog } from './Shared'
import { NotFound } from './NotFound'

export function Runner({ attemptId }: { attemptId: string }) {
  const { attempts } = useStored()
  const attempt = attempts.find((a) => a.id === attemptId)
  const exam = useMemo(() => (attempt ? resolveExam(attempt.examId) : undefined), [attempt?.examId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (attempt?.finishedAt) go(`/resultado/${attempt.id}`)
  }, [attempt?.finishedAt, attempt?.id])

  if (!attempt || !exam) return <NotFound />
  if (attempt.finishedAt) return null
  return <RunnerBody attempt={attempt} exam={exam} />
}

function RunnerBody({ attempt, exam }: { attempt: Attempt; exam: NonNullable<ReturnType<typeof resolveExam>> }) {
  const mi = attempt.moduleIndex
  const mod = exam.modules[mi]
  const items = useMemo(() => resolveItems(exam, mi, attempt), [exam, mi, attempt.orders]) // eslint-disable-line react-hooks/exhaustive-deps
  const answeredInModule = items.filter((it) => attempt.answers[it.qid] !== undefined).length
  const [intro, setIntro] = useState(answeredInModule === 0 && attempt.qIndex === 0)
  const [confirm, setConfirm] = useState(false)

  const qi = Math.min(attempt.qIndex, items.length - 1)
  const item = items[qi]
  const isLastModule = mi === exam.modules.length - 1
  const unanswered = items.length - answeredInModule
  const update = (patch: Partial<Attempt>) => saveAttempt({ ...attempt, ...patch })

  const select = (key: string) => update({ answers: { ...attempt.answers, [item.qid]: key } })
  const clear = () => {
    const rest = { ...attempt.answers }
    delete rest[item.qid]
    update({ answers: rest })
  }
  const goTo = (i: number) => update({ qIndex: Math.max(0, Math.min(items.length - 1, i)) })

  const finishModule = () => {
    setConfirm(false)
    if (isLastModule) {
      saveAttempt({ ...attempt, finishedAt: Date.now() })
      go(`/resultado/${attempt.id}`)
    } else {
      update({ moduleIndex: mi + 1, qIndex: 0 })
      setIntro(true)
      window.scrollTo(0, 0)
    }
  }

  const totalQ = exam.modules.reduce((a, m) => a + m.items.length, 0)
  const doneQ =
    exam.modules.slice(0, mi).reduce((a, m) => a + m.items.length, 0) + answeredInModule

  const stepper = (
    <ol className="stepper" aria-label="Módulos">
      {exam.modules.map((m, i) => (
        <li key={m.id} className={i < mi ? 'is-done' : i === mi ? 'is-current' : ''}>
          <span className="stepper__dot">{i < mi ? '✓' : m.id}</span>
          <span className="stepper__label">Módulo {m.id}</span>
        </li>
      ))}
    </ol>
  )

  if (items.length === 0) return <NotFound />

  if (intro) {
    return (
      <div className="runner">
        {stepper}
        <section className="intro">
          <p className="eyebrow">
            {exam.title} · Módulo {mod.id}
          </p>
          <h1>{mod.title}</h1>
          <p>
            {items.length} {items.length === 1 ? 'pregunta' : 'preguntas'} ·{' '}
            {exam.kind === 'review' ? 'meta de repaso: ' : 'necesitás '}
            <strong>
              {mod.passThreshold} {mod.passThreshold === 1 ? 'acierto' : 'aciertos'}
            </strong>
            {exam.kind === 'review' ? '.' : ' para aprobar este módulo.'} Una sola respuesta correcta por
            pregunta; podés cambiar tus respuestas hasta finalizar el módulo, y después no se puede volver.
          </p>
          <button className="btn btn--red" onClick={() => setIntro(false)}>
            {answeredInModule > 0 ? 'Continuar módulo' : 'Comenzar módulo'}
          </button>
        </section>
      </div>
    )
  }

  const selected = attempt.answers[item.qid]
  const pct = Math.round((doneQ / totalQ) * 100)

  return (
    <div className="runner">
      {stepper}
      <div className="runner__head">
        <div>
          <p className="eyebrow">
            {exam.title} · Módulo {mod.id}
          </p>
          <h1 className="runner__module">{mod.title}</h1>
        </div>
        <div className="runner__count">
          <strong>
            {answeredInModule}/{items.length}
          </strong>{' '}
          respondidas
        </div>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Progreso del examen"
      >
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <p className="progress__text muted">Progreso total del examen: {doneQ} de {totalQ}</p>

      <div className="runner__layout">
        <section className="qcard" aria-live="polite">
          <div className="qcard__meta">
            <span>
              Pregunta {qi + 1} de {items.length}
            </span>
            {item.q.type === 'ab' && <span className="tag">A/B</span>}
          </div>
          <h2 className="qcard__title">{item.q.title}</h2>
          {item.q.stem && <p className="qcard__stem">{item.q.stem}</p>}
          {item.q.statements && (
            <div className="statements">
              {item.q.statements.map((s) => (
                <p key={s.key}>
                  <b>{s.key}.</b> {s.text}
                </p>
              ))}
            </div>
          )}
          <div className="options" role="radiogroup" aria-label="Opciones de respuesta">
            {item.options.map((o) => (
              <button
                key={o.key}
                role="radio"
                aria-checked={selected === o.key}
                className={`option${selected === o.key ? ' is-selected' : ''}`}
                onClick={() => select(o.key)}
              >
                <span className="option__letter">{o.label}</span>
                <span className="option__text">{o.text}</span>
              </button>
            ))}
          </div>
          <div className="qcard__nav">
            <button className="btn btn--outline" disabled={qi === 0} onClick={() => goTo(qi - 1)}>
              ← Anterior
            </button>
            {selected !== undefined && (
              <button className="btn btn--ghost" onClick={clear}>
                Borrar respuesta
              </button>
            )}
            {qi < items.length - 1 ? (
              <button className="btn" onClick={() => goTo(qi + 1)}>
                Siguiente →
              </button>
            ) : (
              <button className="btn btn--red" onClick={() => setConfirm(true)}>
                {isLastModule ? 'Enviar examen' : 'Finalizar módulo'}
              </button>
            )}
          </div>
        </section>

        <aside className="qnav" aria-label="Navegador de preguntas">
          <h3>Preguntas del módulo</h3>
          <div className="qnav__grid">
            {items.map((it, i) => (
              <button
                key={it.qid}
                className={`qnav__chip${i === qi ? ' is-current' : ''}${attempt.answers[it.qid] !== undefined ? ' is-answered' : ''}`}
                onClick={() => goTo(i)}
                aria-label={`Pregunta ${i + 1}${attempt.answers[it.qid] !== undefined ? ' (respondida)' : ''}`}
                aria-current={i === qi}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <ul className="legend">
            <li><i className="qnav__chip is-answered" /> Respondida</li>
            <li><i className="qnav__chip" /> Sin responder</li>
          </ul>
          <button className="btn btn--red btn--block" onClick={() => setConfirm(true)}>
            {isLastModule ? 'Enviar examen' : 'Finalizar módulo'}
          </button>
        </aside>
      </div>

      {confirm && (
        <Dialog
          title={isLastModule ? 'Enviar examen' : `Finalizar módulo ${mod.id}`}
          onClose={() => setConfirm(false)}
          actions={
            <>
              <button className="btn btn--outline" onClick={() => setConfirm(false)}>
                Volver a las preguntas
              </button>
              <button className="btn btn--red" onClick={finishModule}>
                {isLastModule ? 'Enviar y ver resultado' : 'Finalizar y seguir'}
              </button>
            </>
          }
        >
          {unanswered > 0 ? (
            <p>
              Te quedan <strong>{unanswered}</strong> {unanswered === 1 ? 'pregunta' : 'preguntas'} sin
              responder en este módulo; contarán como incorrectas.
            </p>
          ) : (
            <p>Respondiste todas las preguntas de este módulo.</p>
          )}
          <p className="muted">
            {isLastModule
              ? 'Al enviar se calcula el resultado final.'
              : 'Una vez finalizado, no se puede volver a este módulo.'}
          </p>
        </Dialog>
      )}
    </div>
  )
}
