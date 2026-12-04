import { useMemo, useSyncExternalStore } from 'react'
import type { Attempt, Exam } from '../types'

const EXAMS_KEY = 'fouba-restauradora:v1:exams'
const ATTEMPTS_KEY = 'fouba-restauradora:v1:attempts'

const memory = new Map<string, string>()
const listeners = new Set<() => void>()

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? '[]'
  } catch {
    return memory.get(key) ?? '[]'
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
  listeners.forEach((l) => l())
}

function parse<T>(raw: string): T[] {
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? (v as T[]) : []
  } catch {
    return []
  }
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

export function useStored() {
  const rawExams = useSyncExternalStore(subscribe, () => read(EXAMS_KEY))
  const rawAttempts = useSyncExternalStore(subscribe, () => read(ATTEMPTS_KEY))
  const exams = useMemo(() => parse<Exam>(rawExams), [rawExams])
  const attempts = useMemo(() => parse<Attempt>(rawAttempts), [rawAttempts])
  return { exams, attempts }
}

export const getStoredExam = (id: string) => parse<Exam>(read(EXAMS_KEY)).find((e) => e.id === id)

export const getStoredExams = () => parse<Exam>(read(EXAMS_KEY))
export const getStoredAttempts = () => parse<Attempt>(read(ATTEMPTS_KEY))

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const isExam = (v: unknown): v is Exam =>
  isObj(v) &&
  typeof v.id === 'string' &&
  typeof v.title === 'string' &&
  typeof v.createdAt === 'number' &&
  (v.kind === 'random' || v.kind === 'review') &&
  Array.isArray(v.modules) &&
  v.modules.every(
    (m) =>
      isObj(m) &&
      typeof m.id === 'number' &&
      typeof m.passThreshold === 'number' &&
      Array.isArray(m.items) &&
      m.items.every((i) => isObj(i) && typeof i.qid === 'string' && Array.isArray(i.order)),
  )

const isAttempt = (v: unknown): v is Attempt =>
  isObj(v) &&
  typeof v.id === 'string' &&
  /^[\w-]+$/.test(v.id) &&
  typeof v.examId === 'string' &&
  typeof v.startedAt === 'number' &&
  (v.finishedAt === undefined || typeof v.finishedAt === 'number') &&
  isObj(v.answers) &&
  (v.orders === undefined || (isObj(v.orders) && Object.values(v.orders).every(Array.isArray))) &&
  typeof v.moduleIndex === 'number' &&
  typeof v.qIndex === 'number'

/** Suma un respaldo al historial local sin pisar lo que ya existe. */
export function importBackup(text: string): { attempts: number; exams: number } {
  const data: unknown = JSON.parse(text)
  if (!isObj(data) || data.app !== 'fouba-restauradora' || !Array.isArray(data.attempts) || !Array.isArray(data.exams))
    throw new Error('El archivo no es un respaldo de este sitio.')
  const exams = getStoredExams()
  const attempts = getStoredAttempts()
  const examIds = new Set(exams.map((e) => e.id))
  const attemptIds = new Set(attempts.map((a) => a.id))
  const newExams = data.exams.filter(isExam).filter((e) => !examIds.has(e.id))
  const newAttempts = data.attempts.filter(isAttempt).filter((a) => !attemptIds.has(a.id))
  write(EXAMS_KEY, JSON.stringify([...exams, ...newExams].sort((a, b) => b.createdAt - a.createdAt)))
  write(ATTEMPTS_KEY, JSON.stringify([...attempts, ...newAttempts].sort((a, b) => b.startedAt - a.startedAt)))
  return { attempts: newAttempts.length, exams: newExams.length }
}

export function saveExam(exam: Exam) {
  const list = parse<Exam>(read(EXAMS_KEY)).filter((e) => e.id !== exam.id)
  list.unshift(exam)
  write(EXAMS_KEY, JSON.stringify(list))
}

export function saveAttempt(attempt: Attempt) {
  const list = parse<Attempt>(read(ATTEMPTS_KEY))
  const i = list.findIndex((a) => a.id === attempt.id)
  if (i >= 0) list[i] = attempt
  else list.unshift(attempt)
  write(ATTEMPTS_KEY, JSON.stringify(list))
}

export function deleteAttempt(id: string) {
  write(ATTEMPTS_KEY, JSON.stringify(parse<Attempt>(read(ATTEMPTS_KEY)).filter((a) => a.id !== id)))
}

export function deleteExam(id: string) {
  write(EXAMS_KEY, JSON.stringify(parse<Exam>(read(EXAMS_KEY)).filter((e) => e.id !== id)))
  write(ATTEMPTS_KEY, JSON.stringify(parse<Attempt>(read(ATTEMPTS_KEY)).filter((a) => a.examId !== id)))
}
