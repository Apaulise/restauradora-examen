import { BANK, MODELS, MODULE_TITLES, bankByModule, globalQid } from '../data/models'
import type { Attempt, Exam, ExamModel, Option, Question, Score } from '../types'
import { getStoredExam } from './storage'

export const PASS_THRESHOLD = 12
export const DEFAULT_PER_MODULE = 20

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function buildModelExam(model: ExamModel): Exam {
  return {
    id: model.id,
    title: model.title,
    kind: 'model',
    createdAt: 0,
    modules: model.modules.map((m) => ({
      id: m.id,
      title: m.title,
      passThreshold: m.passThreshold,
      items: m.questions.map((q) => ({
        qid: globalQid(model.id, q.id),
        order: q.options.map((o) => o.key),
      })),
    })),
  }
}

export function buildRandomExam(perModule: number | 'all'): Exam {
  const now = new Date()
  const stamp = now.toLocaleString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  return {
    id: `rnd-${uid()}`,
    title: `Examen aleatorio · ${stamp}`,
    kind: 'random',
    createdAt: now.getTime(),
    modules: [1, 2, 3].map((id) => {
      const pool = shuffle(bankByModule(id))
      const picked = perModule === 'all' ? pool : pool.slice(0, perModule)
      return {
        id,
        title: MODULE_TITLES[id - 1],
        passThreshold: PASS_THRESHOLD,
        items: picked.map((qid) => {
          const q = BANK.get(qid)!.q
          const keys = q.options.map((o) => o.key)
          return { qid, order: q.type === 'ab' ? keys : shuffle(keys) }
        }),
      }
    }),
  }
}

export function resolveExam(id: string): Exam | undefined {
  const model = MODELS.find((m) => m.id === id)
  if (model) return buildModelExam(model)
  return getStoredExam(id)
}

export interface ResolvedItem {
  qid: string
  q: Question
  options: (Option & { label: string })[]
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export function resolveItems(exam: Exam, moduleIndex: number): ResolvedItem[] {
  return exam.modules[moduleIndex].items.flatMap((it) => {
    const entry = BANK.get(it.qid)
    if (!entry) return []
    const q = entry.q
    const byKey = new Map(q.options.map((o) => [o.key, o]))
    const options = it.order.flatMap((k, i) => {
      const o = byKey.get(k)
      if (!o) return []
      return [{ ...o, label: q.type === 'ab' ? o.key : LETTERS[i] }]
    })
    return [{ qid: it.qid, q, options }]
  })
}

export const examSize = (exam: Exam) => exam.modules.reduce((a, m) => a + m.items.length, 0)

export function scoreAttempt(exam: Exam, attempt: Attempt): Score {
  const modules = exam.modules.map((m, idx) => {
    const items = resolveItems(exam, idx)
    const correct = items.filter((it) => attempt.answers[it.qid] === it.q.answer).length
    const answered = items.filter((it) => attempt.answers[it.qid] !== undefined).length
    return {
      id: m.id,
      title: m.title,
      correct,
      total: items.length,
      answered,
      threshold: m.passThreshold,
      passed: correct >= m.passThreshold,
    }
  })
  return {
    modules,
    correct: modules.reduce((a, m) => a + m.correct, 0),
    total: modules.reduce((a, m) => a + m.total, 0),
    passed: modules.every((m) => m.passed),
  }
}

export const formatDate = (ts: number) =>
  new Date(ts).toLocaleString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
