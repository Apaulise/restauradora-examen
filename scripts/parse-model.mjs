// Uso: node scripts/parse-model.mjs source/modelo-1.md src/data/models/modelo-1.json 1 modelo-1-v2
// El id (4º argumento) cambia cuando se reescribe un modelo ya publicado, para no recalificar intentos viejos.
import fs from 'node:fs';

const [, , input, output, modelNumber = '1', modelId] = process.argv;
if (!input || !output) {
  console.error('Uso: node scripts/parse-model.mjs <fuente.md> <salida.json> [numeroModelo] [id]');
  process.exit(1);
}

const lines = fs.readFileSync(input, 'utf8').split('\n').map((l) => l.replace(/\s+$/, ''));
const clean = (s) => s.replace(/\*\*/g, '').replace(/\*/g, '').trim();

const AB_OPTIONS = {
  C: 'Solo A es correcta',
  D: 'Solo B es correcta',
  E: 'Ambas son correctas',
  F: 'Ninguna es correcta',
};

const moduleTitles = {};
const questions = [];
const answerKey = {};
let current = null;
let section = 'questions';

const flush = () => {
  if (current) questions.push(current);
  current = null;
};

for (const line of lines) {
  if (/^## Clave de respuestas/.test(line)) {
    flush();
    section = 'key';
    continue;
  }
  const mod = line.match(/^## Módulo (\d) — (.+)$/);
  if (mod && section === 'questions') {
    flush();
    moduleTitles[mod[1]] = clean(mod[2]);
    continue;
  }
  if (section === 'key') {
    // La 4ta columna (páginas del apunte) es opcional.
    const row =
      line.match(/^\|\s*(M\d-\d{2})\s*\|\s*\*\*([A-F])\*\*\s*\|\s*([^|]+?)\s*\|\s*(\d[\d\s,\-–]*?)\s*\|$/) ??
      line.match(/^\|\s*(M\d-\d{2})\s*\|\s*\*\*([A-F])\*\*\s*\|\s*(.+?)\s*\|$/);
    if (row) answerKey[row[1]] = { answer: row[2], explanation: clean(row[3]), pages: row[4] };
    continue;
  }
  const q = line.match(/^### (M(\d)-(\d{2}))\.\s*(\(A\/B\)\s*)?(.+)$/);
  if (q) {
    flush();
    current = {
      id: q[1],
      module: Number(q[2]),
      type: q[4] ? 'ab' : 'mcq',
      title: clean(q[5]),
      statements: [],
      stem: [],
      options: [],
    };
    continue;
  }
  if (!current) continue;
  if (/^---/.test(line)) { flush(); continue; }
  if (line.startsWith('*') && !line.startsWith('**') && /preguntas/.test(line)) continue;
  const opt = line.match(/^- ([A-F])\.\s*(.+)$/);
  if (opt) {
    let text = clean(opt[2]);
    if (current.type === 'ab') text = AB_OPTIONS[opt[1]] ?? text;
    current.options.push({ key: opt[1], text });
    continue;
  }
  const st = line.match(/^\*\*([AB])\.\*\*\s*(.+)$/);
  if (st && current.type === 'ab') {
    current.statements.push({ key: st[1], text: clean(st[2]) });
    continue;
  }
  if (line.trim() && !line.startsWith('*') && !line.startsWith('|')) current.stem.push(clean(line));
}
flush();

const modules = [1, 2, 3].map((n) => ({
  id: n,
  title: moduleTitles[n],
  passThreshold: 12,
  questions: questions
    .filter((x) => x.module === n)
    .map((x) => {
      const k = answerKey[x.id];
      if (!k) throw new Error(`Falta clave para ${x.id}`);
      if (!x.options.some((o) => o.key === k.answer)) throw new Error(`Clave inválida ${x.id}`);
      if (x.type === 'ab' && (x.statements.length !== 2 || x.options.length !== 4))
        throw new Error(`Pregunta A/B mal formada ${x.id}`);
      if (x.type === 'mcq' && x.options.length < 4) throw new Error(`MCQ mal formada ${x.id}`);
      const out = {
        id: x.id,
        type: x.type,
        title: x.title,
        stem: x.stem.join(' ') || undefined,
        statements: x.type === 'ab' ? x.statements : undefined,
        options: x.options,
        answer: k.answer,
        explanation: k.explanation,
        pages: k.pages,
      };
      return out;
    }),
}));

const model = {
  id: modelId ?? `modelo-${modelNumber}`,
  number: Number(modelNumber),
  title: `Modelo ${modelNumber}`,
  modules,
};
fs.writeFileSync(output, JSON.stringify(model, null, 2) + '\n');
console.log(
  `OK ${output}:`,
  modules.map((m) => `M${m.id}=${m.questions.length}`).join(' '),
  'total',
  modules.reduce((a, m) => a + m.questions.length, 0),
);
