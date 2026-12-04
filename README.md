# Examen de Restauradora · Práctica no oficial

App web (Vite + React + TypeScript) para practicar el examen de Odontología Restauradora:
3 módulos secuenciales, resultado con regla "≥ 12 aciertos en cada módulo", revisión con
explicaciones, examen nuevo aleatorio e historial local (localStorage).

- **Modelos 1, 2 y 3** (180 preguntas, 20 por módulo) y exámenes aleatorios que priorizan preguntas no vistas.
- **Opciones mezcladas en cada intento** (opción múltiple), para no memorizar letras.
- **Mis errores**: qué fallaste, por qué, porcentaje por módulo y examen de repaso.
- **Descargas**: informe por intento o de todo el historial (HTML imprimible a PDF), planilla CSV,
  examen en blanco o con clave, y respaldo/importación en JSON.

## Comandos

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/ (sitio estático, rutas con hash: funciona en cualquier hosting)
npm run preview  # sirve dist/ en local
```

## Agregar un modelo nuevo

1. Escribir el modelo en Markdown con el mismo formato que `source/modelo-1.md`
   (mismos 3 módulos, preguntas `### Mx-yy.`, clave al final).
2. Generar el JSON:
   `node scripts/parse-model.mjs source/modelo-4.md src/data/models/modelo-4.json 4`
3. Listo: `src/data/models.ts` carga automáticamente todos los `src/data/models/*.json`;
   el modelo aparece en "Exámenes" y sus preguntas entran al banco del examen aleatorio.

Formato JSON por modelo: `{ id, number, title, modules: [{ id, title, passThreshold, questions: [...] }] }`
con `question = { id, type: "ab" | "mcq", title, stem?, statements?, options: [{key,text}], answer, explanation, pages? }`.
La clave admite una 4ª columna opcional con las páginas del apunte.

Si reescribís un modelo ya publicado, mové el JSON anterior a `src/data/archive/` y pasale al
nuevo un id distinto como 4º argumento (así se hizo con `modelo-1-v2`): los intentos viejos
siguen viéndose en el historial y no se recalifican contra preguntas nuevas.

## Datos del usuario

Intentos y exámenes generados se guardan solo en el navegador (`localStorage`,
claves `fouba-restauradora:v1:*`). No hay backend ni base de datos.

## Aviso

Material de práctica no oficial, sin relación institucional con la Facultad de Odontología
de la UBA ni con la cátedra. No usa sus logos.
