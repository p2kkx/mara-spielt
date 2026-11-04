/**
 * Reader for IRB 1 bead patterns (`.irb`, see docs/irb-format.md): metadata, palette and a grid
 * of one-character colour symbols, `.` for an empty peg.
 */
export interface IrbPattern {
  meta: Record<string, string>
  /** symbol -> { hex, name } in file order */
  palette: { symbol: string; hex: string; name: string }[]
  /** top row first; `.` = empty peg */
  grid: string[]
  /** contradictions between derived values (meta, counts) and the grid; the grid wins */
  warnings: string[]
}

export class IrbError extends Error {}

export function parseIrb(text: string): IrbPattern {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim())
  if (lines[0] !== 'IRB 1') throw new IrbError(`not an IRB 1 file (first line: "${lines[0] ?? ''}")`)
  const sections = new Map<string, string[]>()
  let current: string[] | null = null
  for (const line of lines.slice(1)) {
    const m = /^\[([^\]]+)\]$/.exec(line)
    if (m) {
      current = []
      sections.set(m[1].trim().toLowerCase(), current)
    } else if (current) current.push(line)
  }
  const content = (name: string) => (sections.get(name) ?? []).filter((l) => l !== '' && !l.startsWith('#'))

  const meta: Record<string, string> = {}
  for (const l of content('meta')) {
    const i = l.indexOf('=')
    if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim()
  }

  if (!sections.has('palette')) throw new IrbError('no [palette] section')
  if (!sections.has('grid')) throw new IrbError('no [grid] section')
  const palette: IrbPattern['palette'] = []
  const counts = new Map<string, number>()
  for (const l of content('palette')) {
    const [symbol, hex, count, ...name] = l.split(/\s+/)
    if (!/^[A-Za-z0-9]$/.test(symbol ?? '')) throw new IrbError(`bad palette symbol "${symbol}"`)
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex ?? '')) throw new IrbError(`bad colour "${hex}" for ${symbol}`)
    if (palette.some((p) => p.symbol === symbol)) throw new IrbError(`symbol ${symbol} defined twice`)
    palette.push({ symbol, hex: hex.toLowerCase(), name: name.join(' ') })
    if (count !== undefined && /^\d+$/.test(count)) counts.set(symbol, Number(count))
  }

  // the grid: no comments or blank lines inside it, blank lines at the end are ignored
  const raw = sections.get('grid')!
  let end = raw.length
  while (end > 0 && raw[end - 1] === '') end--
  const grid = raw.slice(0, end)
  if (grid.length === 0) throw new IrbError('empty grid')
  const width = grid[0].length
  const symbols = new Set(palette.map((p) => p.symbol))
  grid.forEach((row, y) => {
    if (row.length !== width) throw new IrbError(`grid row ${y + 1} has ${row.length} cells, expected ${width}`)
    for (const c of row) if (c !== '.' && !symbols.has(c)) throw new IrbError(`unknown symbol "${c}" in grid row ${y + 1}`)
  })

  const warnings: string[] = []
  const used = new Map<string, number>()
  for (const row of grid) for (const c of row) if (c !== '.') used.set(c, (used.get(c) ?? 0) + 1)
  const check = (key: string, actual: number) => {
    if (meta[key] !== undefined && Number(meta[key]) !== actual) warnings.push(`${key} = ${meta[key]}, but the grid has ${actual}`)
  }
  check('width', width)
  check('height', grid.length)
  check('beads', [...used.values()].reduce((a, b) => a + b, 0))
  check('colors', palette.length)
  for (const [s, n] of counts) if ((used.get(s) ?? 0) !== n) warnings.push(`count of ${s} is ${n}, but the grid has ${used.get(s) ?? 0}`)
  return { meta, palette, grid, warnings }
}
