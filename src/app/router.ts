export type Route =
  | { name: 'start' }
  | { name: 'profiles' }
  | { name: 'home' }
  | { name: 'levels'; gameId: string }
  | { name: 'game'; gameId: string; level: number }
  | { name: 'parent' }
  | { name: 'credits' }
  | { name: 'sounds' }

const HOME: Route = { name: 'home' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '')
  if (path === '' || path === '/') return { name: 'start' }
  const parts = path.split('/').filter(Boolean)
  switch (parts[0]) {
    case 'profiles': return parts.length === 1 ? { name: 'profiles' } : HOME
    case 'home': return parts.length === 1 ? HOME : HOME
    case 'parent': return parts.length === 1 ? { name: 'parent' } : HOME
    case 'credits': return parts.length === 1 ? { name: 'credits' } : HOME
    case 'dev': return parts[1] === 'sounds' && parts.length === 2 ? { name: 'sounds' } : HOME
    case 'game': {
      if (parts.length === 2) return { name: 'levels', gameId: parts[1] }
      if (parts.length === 3 && /^[1-9]\d*$/.test(parts[2])) return { name: 'game', gameId: parts[1], level: Number(parts[2]) }
      return HOME
    }
    default: return HOME
  }
}

export function href(r: Route): string {
  switch (r.name) {
    case 'start': return '#/'
    case 'profiles': return '#/profiles'
    case 'home': return '#/home'
    case 'levels': return `#/game/${r.gameId}`
    case 'game': return `#/game/${r.gameId}/${r.level}`
    case 'parent': return '#/parent'
    case 'credits': return '#/credits'
    case 'sounds': return '#/dev/sounds'
  }
}
