# Examen de Restauradora · Práctica FOUBA (no oficial)

App web (Vite + React + TypeScript) para practicar el examen de Odontología Restauradora:
3 módulos secuenciales, resultado con regla "≥ 12 aciertos en cada módulo", revisión con
explicaciones, examen nuevo aleatorio e historial local (localStorage).

## Comandos

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/ (sitio estático, rutas con hash: funciona en cualquier hosting)
npm run preview  # sirve dist/ en local
```

## Agregar un Modelo 2, 3, …

1. Escribir el modelo en Markdown con el mismo formato que `source/modelo-1.md`
   (mismos 3 módulos, preguntas `### Mx-yy.`, clave al final).
2. Generar el JSON:
   `node scripts/parse-model.mjs source/modelo-2.md src/data/models/modelo-2.json 2`
3. Listo: `src/data/models.ts` carga automáticamente todos los `src/data/models/*.json`;
   el modelo aparece en "Exámenes" y sus preguntas entran al banco del examen aleatorio.

Formato JSON por modelo: `{ id, number, title, modules: [{ id, title, passThreshold, questions: [...] }] }`
con `question = { id, type: "ab" | "mcq", title, stem?, statements?, options: [{key,text}], answer, explanation }`.

## Datos del usuario

Intentos y exámenes generados se guardan solo en el navegador (`localStorage`,
claves `fouba-restauradora:v1:*`). No hay backend ni base de datos.

## Aviso

Material de práctica no oficial. El nombre y el logo de la Facultad de Odontología (UBA)
se usan solo como referencia visual.
