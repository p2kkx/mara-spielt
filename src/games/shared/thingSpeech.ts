/**
 * The clip that names a finished bead or pricking picture: "Fisch!", "A!", "Sieben!", "3 Uhr 30!".
 * `name` is the name of the template or motif: `fish`, `letter-A`, `glyph-7`, `digit-7`,
 * `clock-3-30`, `digital-3:30`. Null when there is nothing to say.
 */
export function thingKey(name: string): string | null {
  const parts = name.split('-')
  switch (parts[0]) {
    case 'letter':
    case 'glyph': {
      const ch = parts[1]
      return /^\d$/.test(ch) ? `numwin.${ch}` : `thing.letter.${ch}`
    }
    case 'digit': return `numwin.${parts[1]}`
    case 'clock': return `thing.time.${parts[1]}.${parts[2]}`
    case 'digital': {
      const [h, m] = parts[1].split(':').map(Number)
      return `thing.time.${h}.${m}`
    }
    case 'pic': return null // pricking outline pictures have no clip of their own (yet)
    default: return `thing.${name === 'sun2' ? 'sun' : name}`
  }
}
