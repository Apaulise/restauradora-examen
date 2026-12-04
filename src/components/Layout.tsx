import { useState, type ReactNode } from 'react'
import type { Route } from '../lib/router'

const NAV: { label: string; href: string; match: Route['name'][] }[] = [
  { label: 'Inicio', href: '#/', match: ['home'] },
  { label: 'Exámenes', href: '#/examenes', match: ['examenes'] },
  { label: 'Historial', href: '#/historial', match: ['historial', 'resultado', 'revision'] },
  { label: 'Mis errores', href: '#/errores', match: ['errores'] },
]

export function Header({ route }: { route: Route }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="site-header">
      <div className="brand-row">
        <a href="#/" className="brand">
          <span className="brand__mark" aria-hidden="true">R</span>
          <span>
            <span className="brand__name">Restauradora</span>
            <span className="brand__sub">Modelos de examen de práctica</span>
          </span>
        </a>
        <div className="brand-tag" role="note">
          <span className="brand-tag__icon" aria-hidden="true">✎</span>
          <span>
            <strong>PRÁCTICA NO OFICIAL</strong>
            <small>Odontología Restauradora · Preclínica</small>
          </span>
        </div>
      </div>
      <nav className="main-nav" aria-label="Principal">
        <button
          className="main-nav__toggle"
          aria-expanded={open}
          aria-controls="nav-list"
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden="true">☰</span> Menú
        </button>
        <ul id="nav-list" className={open ? 'is-open' : ''}>
          {NAV.map((n) => (
            <li key={n.href}>
              <a
                href={n.href}
                className={n.match.includes(route.name) ? 'is-active' : ''}
                onClick={() => setOpen(false)}
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>
          <strong>Material de práctica no oficial.</strong> Este sitio es una herramienta de estudio
          armada por estudiantes: no pertenece a la Facultad de Odontología de la Universidad de
          Buenos Aires ni está avalado por la cátedra. Las preguntas son de práctica y no
          garantizan ningún resultado en el examen real.
        </p>
        <p className="site-footer__small">
          Tus intentos se guardan únicamente en este navegador. Descargá un respaldo desde Historial
          si querés conservarlos o pasarlos a otro dispositivo.
        </p>
      </div>
    </footer>
  )
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main className={`page${wide ? ' page--wide' : ''}`}>{children}</main>
}
