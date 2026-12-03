export interface Option {
  key: string
  text: string
}

export interface Question {
  id: string
  type: 'ab' | 'mcq'
  title: string
  stem?: string
  statements?: { key: 'A' | 'B'; text: string }[]
  options: Option[]
  answer: string
  explanation: string
}

export interface ModuleData {
  id: number
  title: string
  passThreshold: number
  questions: Question[]
}

export interface ExamModel {
  id: string
  number: number
  title: string
  modules: ModuleData[]
}

export interface ExamItem {
  qid: string
  order: string[]
}

export interface ExamModule {
  id: number
  title: string
  passThreshold: number
  items: ExamItem[]
}

export interface Exam {
  id: string
  title: string
  kind: 'model' | 'random'
  createdAt: number
  modules: ExamModule[]
}

export interface Attempt {
  id: string
  examId: string
  startedAt: number
  finishedAt?: number
  answers: Record<string, string>
  moduleIndex: number
  qIndex: number
}

export interface ModuleScore {
  id: number
  title: string
  correct: number
  total: number
  answered: number
  threshold: number
  passed: boolean
}

export interface Score {
  modules: ModuleScore[]
  correct: number
  total: number
  passed: boolean
}
