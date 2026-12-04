import type { Attempt, Exam } from '../types'
import { buildRandomExam, buildReviewExam, shuffleOrders, uid } from './exam'
import { go } from './router'
import { seenQuestions } from './stats'
import { getStoredAttempts, saveAttempt, saveExam } from './storage'

export function startAttempt(exam: Exam) {
  if (exam.kind !== 'model') saveExam(exam)
  const attempt: Attempt = {
    id: uid(),
    examId: exam.id,
    startedAt: Date.now(),
    answers: {},
    orders: shuffleOrders(exam),
    moduleIndex: 0,
    qIndex: 0,
  }
  saveAttempt(attempt)
  go(`/examen/${attempt.id}`)
}

export function startRandomExam(perModule: number | 'all') {
  startAttempt(buildRandomExam(perModule, seenQuestions(getStoredAttempts())))
}

export function startReview(qids: readonly string[], title = 'Repaso de errores') {
  if (qids.length > 0) startAttempt(buildReviewExam(qids, title))
}
