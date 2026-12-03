export function NotFound() {
  return (
    <div className="empty">
      <h1>No encontramos este examen</h1>
      <p className="muted">
        Puede que el intento haya sido eliminado o que se haya guardado en otro navegador.
      </p>
      <a className="btn" href="#/">
        Volver al inicio
      </a>
    </div>
  )
}
