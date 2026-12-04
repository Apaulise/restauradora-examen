import { BANK, MODULE_TITLES } from '../data/models'
import type { Attempt, Exam } from '../types'
import { formatDate, resolveExam, resolveItems, scoreAttempt, type ResolvedItem } from './exam'
import { finishedAttempts, pendingErrors, questionStats } from './stats'
import { getStoredAttempts, getStoredExams } from './storage'

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const day = (ts = Date.now()) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const CSS = `
body{font-family:Roboto,Helvetica,Arial,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#151515;line-height:1.45;font-size:14px}
h1{font-size:22px;color:#8d1d01;margin:0 0 4px}h2{font-size:16px;color:#8d1d01;border-bottom:2px solid #8d1d01;padding-bottom:4px;margin:28px 0 12px}
.meta{color:#555;margin:0 0 12px}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
.q{border:1px solid #ddd;border-radius:6px;padding:12px 14px;margin:0 0 12px;break-inside:avoid}.q h3{font-size:14px;margin:0 0 6px}.q p{margin:0 0 6px}
ul{list-style:none;padding:0;margin:6px 0}li{padding:3px 6px;border-radius:4px}li.ok{background:#e7f5ec}li.bad{background:#fdecea}
.tag{font-size:11px;font-weight:700;margin-left:6px}.ex{background:#f4f4f4;border-radius:4px;padding:8px 10px;margin-top:6px}
.foot{color:#777;font-size:12px;margin-top:30px}.bar{margin-bottom:16px}button{padding:8px 14px;cursor:pointer}
@media print{.bar{display:none}body{padding:0}}
`

const page = (title: string, body: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head><body>
<div class="bar"><button onclick="window.print()">Imprimir / guardar como PDF</button></div>
${body}
<p class="foot">Material de práctica no oficial · Odontología Restauradora · Generado el ${esc(formatDate(Date.now()))}</p>
</body></html>`

interface CardOpts {
  heading: string
  given?: string
  /** mostrar respuesta correcta, la elegida y la explicación */
  solved: boolean
  note?: string
}

function card(it: ResolvedItem, { heading, given, solved, note }: CardOpts) {
  const { q } = it
  const options = it.options
    .map((o) => {
      const correct = solved && o.key === q.answer
      const mine = solved && o.key === given
      const cls = correct ? 'ok' : mine ? 'bad' : ''
      return `<li class="${cls}"><b>${esc(o.label)}.</b> ${esc(o.text)}${mine ? '<span class="tag">← tu respuesta</span>' : ''}${correct ? '<span class="tag">✓ correcta</span>' : ''}</li>`
    })
    .join('')
  return `<div class="q"><h3>${esc(heading)} · ${esc(q.title)}</h3>
${note ? `<p class="meta">${esc(note)}</p>` : ''}
${q.stem ? `<p>${esc(q.stem)}</p>` : ''}
${q.statements ? q.statements.map((s) => `<p><b>${s.key}.</b> ${esc(s.text)}</p>`).join('') : ''}
<ul>${options}</ul>
${solved && given === undefined ? '<p><b>Sin responder.</b></p>' : ''}
${solved ? `<div class="ex"><b>Por qué:</b> ${esc(q.explanation)}${q.pages ? ` <i>(apunte, págs. ${esc(q.pages)})</i>` : ''}</div>` : ''}
</div>`
}

export function downloadAttemptReport(attempt: Attempt, onlyWrong = false) {
  const exam = resolveExam(attempt.examId)
  if (!exam) return
  const score = scoreAttempt(exam, attempt)
  const verdict = exam.kind === 'review' ? 'REPASO' : score.passed ? 'APROBADO' : 'NO APROBADO'
  const rows = score.modules
    .map(
      (m) =>
        `<tr><td>Módulo ${m.id} · ${esc(m.title)}</td><td>${m.correct}/${m.total}</td><td>${m.threshold}</td><td>${m.passed ? 'Alcanzado' : 'No alcanzado'}</td></tr>`,
    )
    .join('')
  const body = exam.modules
    .map((mod, mi) => {
      const cards = resolveItems(exam, mi, attempt)
        .map((it, i) => ({ it, i }))
        .filter(({ it }) => !onlyWrong || attempt.answers[it.qid] !== it.q.answer)
        .map(({ it, i }) => card(it, { heading: `${i + 1}`, given: attempt.answers[it.qid], solved: true }))
        .join('')
      return `<h2>Módulo ${mod.id} · ${esc(mod.title)}</h2>${cards || '<p>Sin errores en este módulo.</p>'}`
    })
    .join('')
  const title = `${exam.title} — ${onlyWrong ? 'errores' : 'informe'}`
  const html = page(
    title,
    `<h1>${esc(title)}</h1><p class="meta">${esc(formatDate(attempt.finishedAt ?? attempt.startedAt))} · <b>${verdict}</b> · ${score.correct}/${score.total} aciertos</p>
<table><tr><th>Módulo</th><th>Aciertos</th><th>Mínimo</th><th>Estado</th></tr>${rows}</table>${body}`,
  )
  download(`${onlyWrong ? 'errores' : 'informe'}-${slug(exam.title)}-${day(attempt.finishedAt)}.html`, html, 'text/html')
}

function errorSections(attempts: Attempt[]) {
  const errors = pendingErrors(questionStats(attempts))
  return [1, 2, 3]
    .map((id) => {
      const cards = errors
        .filter((s) => BANK.get(s.qid)?.moduleId === id)
        .map((s, i) => {
          const entry = BANK.get(s.qid)!
          const attempt = attempts.find((a) => a.id === s.lastAttemptId)
          const order = attempt?.orders?.[s.qid] ?? entry.q.options.map((o) => o.key)
          const exam: Exam = {
            id: 'x',
            title: '',
            kind: 'review',
            createdAt: 0,
            modules: [{ id, title: '', passThreshold: 0, items: [{ qid: s.qid, order }] }],
          }
          return card(resolveItems(exam, 0)[0], {
            heading: `${i + 1}`,
            given: s.lastGiven,
            solved: true,
            note: `Fallada ${s.failed} de ${s.seen} ${s.seen === 1 ? 'vez' : 'veces'} · Modelo ${entry.modelId.replace('modelo-', '')} · última: ${formatDate(s.lastAt)}`,
          })
        })
        .join('')
      return `<h2>Módulo ${id} · ${esc(MODULE_TITLES[id - 1])}</h2>${cards || '<p>Sin errores pendientes.</p>'}`
    })
    .join('')
}

export function downloadErrorsReport() {
  const html = page('Errores pendientes', `<h1>Errores pendientes de repaso</h1>${errorSections(getStoredAttempts())}`)
  download(`errores-pendientes-${day()}.html`, html, 'text/html')
}

export function downloadHistoryReport() {
  const attempts = getStoredAttempts()
  const done = finishedAttempts(attempts)
  const rows = done
    .map((a, i) => {
      const exam = resolveExam(a.examId)
      if (!exam) return ''
      const s = scoreAttempt(exam, a)
      const verdict = exam.kind === 'review' ? 'Repaso' : s.passed ? 'APROBADO' : 'NO APROBADO'
      const mods = [1, 2, 3]
        .map((id) => {
          const m = s.modules.find((x) => x.id === id)
          return `<td>${m ? `${m.correct}/${m.total}` : '—'}</td>`
        })
        .join('')
      return `<tr><td>${i + 1}</td><td>${esc(formatDate(a.finishedAt!))}</td><td>${esc(exam.title)}</td>${mods}<td>${verdict}</td></tr>`
    })
    .join('')
  const html = page(
    'Historial de práctica',
    `<h1>Historial de práctica</h1><p class="meta">${done.length} ${done.length === 1 ? 'intento enviado' : 'intentos enviados'}</p>
<table><tr><th>#</th><th>Fecha</th><th>Examen</th><th>M1</th><th>M2</th><th>M3</th><th>Resultado</th></tr>${rows}</table>
<h1 style="margin-top:30px">Errores pendientes: qué fallaste y por qué</h1>${errorSections(attempts)}`,
  )
  download(`historial-restauradora-${day()}.html`, html, 'text/html')
}

export function downloadHistoryCsv() {
  const cell = (v: string | number) => {
    let s = String(v)
    if (/^[=+\-@]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  const lines: (string | number)[][] = [
    ['Fecha', 'Examen', 'Intento', 'Módulo', 'N°', 'Pregunta', 'Modelo', 'Tu respuesta', 'Respuesta correcta', 'Resultado', 'Explicación', 'Páginas'],
  ]
  finishedAttempts(getStoredAttempts()).forEach((a, n) => {
    const exam = resolveExam(a.examId)
    if (!exam) return
    exam.modules.forEach((mod, mi) => {
      resolveItems(exam, mi, a).forEach((it, i) => {
        const given = a.answers[it.qid]
        const text = (key?: string) => {
          const o = it.options.find((x) => x.key === key)
          return o ? o.text : ''
        }
        lines.push([
          formatDate(a.finishedAt!),
          exam.title,
          n + 1,
          mod.id,
          i + 1,
          it.q.title,
          BANK.get(it.qid)!.modelId.replace('modelo-', ''),
          given === undefined ? '(sin responder)' : text(given),
          text(it.q.answer),
          given === undefined ? 'Sin responder' : given === it.q.answer ? 'Correcta' : 'Incorrecta',
          it.q.explanation,
          it.q.pages ?? '',
        ])
      })
    })
  })
  // BOM + ";" para que Excel en español lo abra directo
  download(`historial-restauradora-${day()}.csv`, '﻿' + lines.map((l) => l.map(cell).join(';')).join('\r\n'), 'text/csv')
}

export function downloadBackup() {
  const data = {
    app: 'fouba-restauradora',
    version: 1,
    exportedAt: new Date().toISOString(),
    exams: getStoredExams(),
    attempts: getStoredAttempts(),
  }
  download(`respaldo-restauradora-${day()}.json`, JSON.stringify(data, null, 2), 'application/json')
}

/** Examen para resolver en papel, con la clave opcional al final. */
export function downloadPrintableExam(exam: Exam, withKey: boolean) {
  const key: string[] = []
  const body = exam.modules
    .map((mod, mi) => {
      const cards = resolveItems(exam, mi)
        .map((it, i) => {
          const o = it.options.find((x) => x.key === it.q.answer)!
          key.push(
            `<tr><td>M${mod.id}-${i + 1}</td><td><b>${esc(o.label)}</b></td><td>${esc(it.q.explanation)}${it.q.pages ? ` <i>(págs. ${esc(it.q.pages)})</i>` : ''}</td></tr>`,
          )
          return card(it, { heading: `${i + 1}`, solved: false })
        })
        .join('')
      return `<h2>Módulo ${mod.id} · ${esc(mod.title)} — mínimo ${mod.passThreshold}</h2>${cards}`
    })
    .join('')
  const html = page(
    exam.title,
    `<h1>${esc(exam.title)} — Odontología Restauradora</h1><p class="meta">Una sola respuesta correcta por pregunta. Se aprueba con 12 aciertos o más en cada módulo.</p>${body}
${withKey ? `<h2 style="break-before:page">Clave de respuestas</h2><table><tr><th>Preg.</th><th>Resp.</th><th>Justificación</th></tr>${key.join('')}</table>` : ''}`,
  )
  download(`${slug(exam.title)}${withKey ? '-con-clave' : ''}.html`, html, 'text/html')
}
