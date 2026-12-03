import type { ExamModel, Question } from '../types'

const files = import.meta.glob<ExamModel>('./models/*.json', { eager: true, import: 'default' })

export const MODELS: ExamModel[] = Object.values(files).sort((a, b) => a.number - b.number)

export const MODULE_TITLES: string[] = [1, 2, 3].map(
  (n) => MODELS[0]?.modules.find((m) => m.id === n)?.title ?? `Módulo ${n}`,
)

export const globalQid = (modelId: string, qid: string) => `${modelId}:${qid}`

export interface BankEntry {
  q: Question
  moduleId: number
  modelId: string
}

export const BANK = new Map<string, BankEntry>()
for (const model of MODELS) {
  for (const mod of model.modules) {
    for (const q of mod.questions) {
      BANK.set(globalQid(model.id, q.id), { q, moduleId: mod.id, modelId: model.id })
    }
  }
}

export const bankByModule = (moduleId: number): string[] =>
  [...BANK.entries()].filter(([, e]) => e.moduleId === moduleId).map(([k]) => k)
