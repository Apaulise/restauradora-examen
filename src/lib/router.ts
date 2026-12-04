import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'examenes' }
  | { name: 'historial' }
  | { name: 'errores' }
  | { name: 'examen'; id: string }
  | { name: 'resultado'; id: string }
  | { name: 'revision'; id: string }

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  switch (parts[0]) {
    case 'examenes':
      return { name: 'examenes' }
    case 'historial':
      return { name: 'historial' }
    case 'errores':
      return { name: 'errores' }
    case 'examen':
    case 'resultado':
    case 'revision':
      return parts[1] ? { name: parts[0], id: decodeURIComponent(parts[1]) } : { name: 'home' }
    default:
      return { name: 'home' }
  }
}

export function useRoute(): Route {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return parse(hash)
}

export const go = (path: string) => {
  window.location.hash = path
}
