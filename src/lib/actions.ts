import type { Attempt, Exam } from '../types'
import { buildRandomExam, uid } from './exam'
import { go } from './router'
import { saveAttempt, saveExam } from './storage'

export function startAttempt(exam: Exam) {
  if (exam.kind === 'random') saveExam(exam)
  const attempt: Attempt = {
    id: uid(),
    examId: exam.id,
    startedAt: Date.now(),
    answers: {},
    moduleIndex: 0,
    qIndex: 0,
  }
  saveAttempt(attempt)
  go(`/examen/${attempt.id}`)
}

export function startRandomExam(perModule: number | 'all') {
  startAttempt(buildRandomExam(perModule))
}
