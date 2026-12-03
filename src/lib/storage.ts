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
