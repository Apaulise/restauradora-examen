import type { ExamModel, Question } from '../types'

const files = import.meta.glob<ExamModel>('./models/*.json', { eager: true, import: 'default' })

export const MODELS: ExamModel[] = Object.values(files).sort((a, b) => a.number - b.number)

// Versiones reemplazadas: no se ofrecen para rendir, pero siguen resolviendo el historial ya guardado.
const archivedFiles = import.meta.glob<ExamModel>('./archive/*.json', { eager: true, import: 'default' })

export const ARCHIVED: ExamModel[] = Object.values(archivedFiles)

export const ALL_MODELS: ExamModel[] = [...MODELS, ...ARCHIVED]

export const modelLabel = (modelId: string) => ALL_MODELS.find((m) => m.id === modelId)?.title ?? modelId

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
for (const model of ALL_MODELS) {
  for (const mod of model.modules) {
    for (const q of mod.questions) {
      BANK.set(globalQid(model.id, q.id), { q, moduleId: mod.id, modelId: model.id })
    }
  }
}

const activeIds = new Set(MODELS.map((m) => m.id))

/** Preguntas vigentes (las que pueden salir en un examen nuevo). */
export const bankByModule = (moduleId: number): string[] =>
  [...BANK.entries()].filter(([, e]) => e.moduleId === moduleId && activeIds.has(e.modelId)).map(([k]) => k)

export const BANK_SIZE = [1, 2, 3].reduce((a, n) => a + bankByModule(n).length, 0)
