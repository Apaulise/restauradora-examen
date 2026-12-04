import { BANK } from '../data/models'
import type { Attempt, Exam } from '../types'
import { resolveExam, resolveItems } from './exam'

export interface QuestionStat {
  qid: string
  seen: number
  failed: number
  /** resultado en el intento enviado más reciente */
  last: 'right' | 'wrong' | 'blank'
  lastGiven?: string
  lastAt: number
  lastAttemptId: string
}

export const finishedAttempts = (attempts: Attempt[]) =>
  attempts.filter((a) => a.finishedAt !== undefined).sort((a, b) => a.finishedAt! - b.finishedAt!)

/** Preguntas que ya aparecieron en algún intento (terminado o no). */
export function seenQuestions(attempts: Attempt[], resolve: (id: string) => Exam | undefined = resolveExam) {
  const seen = new Set<string>()
  for (const a of attempts) {
    resolve(a.examId)?.modules.forEach((m) => m.items.forEach((i) => seen.add(i.qid)))
  }
  return seen
}

export function questionStats(attempts: Attempt[]): QuestionStat[] {
  const map = new Map<string, QuestionStat>()
  for (const a of finishedAttempts(attempts)) {
    const exam = resolveExam(a.examId)
    if (!exam) continue
    exam.modules.forEach((_, mi) => {
      for (const it of resolveItems(exam, mi, a)) {
        const given = a.answers[it.qid]
        const last = given === undefined ? 'blank' : given === it.q.answer ? 'right' : 'wrong'
        const prev = map.get(it.qid)
        map.set(it.qid, {
          qid: it.qid,
          seen: (prev?.seen ?? 0) + 1,
          failed: (prev?.failed ?? 0) + (last === 'right' ? 0 : 1),
          last,
          lastGiven: given,
          lastAt: a.finishedAt!,
          lastAttemptId: a.id,
        })
      }
    })
  }
  return [...map.values()]
}

/** Errores pendientes: la última vez que apareció no se contestó bien. Primero las más falladas. */
export const pendingErrors = (stats: QuestionStat[]) =>
  stats.filter((s) => s.last !== 'right').sort((a, b) => b.failed - a.failed || b.lastAt - a.lastAt)

export const moduleAccuracy = (stats: QuestionStat[], attempts: Attempt[]) =>
  [1, 2, 3].map((id) => {
    let right = 0
    let total = 0
    for (const s of stats) {
      if (BANK.get(s.qid)?.moduleId !== id) continue
      total += s.seen
      right += s.seen - s.failed
    }
    return { id, right, total, attempts: finishedAttempts(attempts).length }
  })
