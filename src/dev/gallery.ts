// The local content gallery (gallery.html, dev server only). Shows the data the games really use.
import gallery from '../content/gallery.json'
import type { GalleryGame } from '../content/gallery'
import { img } from '../core/img'
import { loadLocale } from '../core/i18n/i18n'
import { OWN as ownColoring, PAGES as coloringPages } from '../games/coloring/pictures'
import { COLORS, TEMPLATES, type Template } from '../games/beads/logic'
import { parseIrb } from '../games/beads/irb'
import { ALL_MOTIFS, MOTIFS } from '../games/pricking/logic'
import { OWN as ownPuzzle, builtInPictures } from '../games/puzzle/pictures'

interface Item { id: string; label: string; thumb: () => HTMLElement; /** file name inside the game's own folder; set only for deletable items */ file?: string }
interface Section { game: GalleryGame; title: string; items: Item[]; accept?: string; note?: string }

const disabled: Record<string, string[]> = structuredClone(gallery.disabled)
const api = (path: string) => `${import.meta.env.BASE_URL}__gallery/${path}`

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  const { class: cls, ...rest } = props
  if (cls) e.className = cls
  Object.assign(e, rest)
  e.append(...kids)
  return e
}
const image = (src: string) => el('img', { src, alt: '', loading: 'lazy' })

function beadThumb(t: Template): HTMLElement {
  const cell = 6
  const w = Math.max(...t.rows.map((r) => r.length))
  const canvas = el('canvas', { width: w * cell, height: t.rows.length * cell })
  const ctx = canvas.getContext('2d')!
  t.rows.forEach((row, y) => [...row].forEach((c, x) => {
    const color = t.palette?.[c] ?? COLORS[c]
    if (!color) return
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell / 2 - 0.5, 0, Math.PI * 2)
    ctx.fill()
  }))
  return canvas
}

function motifThumb(outline: { x: number; y: number }[]): HTMLElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('width', '100')
  svg.setAttribute('height', '100')
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
  line.setAttribute('points', outline.map((p) => `${p.x},${p.y}`).join(' '))
  line.setAttribute('fill', 'none')
  line.setAttribute('stroke', '#333')
  line.setAttribute('stroke-width', '2')
  svg.append(line)
  return svg as unknown as HTMLElement
}

function sections(): Section[] {
  const ownId = (name: string) => `own/${name}`
  const fileOf = (id: string) => id.slice('own/'.length)
  const beadTemplates = new Map<string, Template>()
  for (const list of Object.values(TEMPLATES)) for (const t of list) if (t.kind === 'imported' || (t.kind ?? 'picture') === 'picture') beadTemplates.set(t.name, t)
  return [
    {
      game: 'coloring', title: 'Coloring', accept: '.svg,.png', note: 'Added pages: black lines on white or transparent, SVG or PNG.',
      items: [
        ...coloringPages.map((p) => ({ id: p.id, label: `${p.id}`, thumb: () => image(p.url) })),
        ...ownColoring.map((p) => ({ id: p.id, label: p.id, file: fileOf(p.id), thumb: () => image(p.url) })),
      ],
    },
    {
      game: 'puzzle', title: 'Puzzle', accept: '.jpg,.jpeg,.png,.webp',
      items: [
        ...builtInPictures().map((p) => ({ id: p.id, label: `${p.word} ${p.id}`, thumb: () => image(p.url) })),
        ...ownPuzzle.map((p) => ({ id: p.id, label: p.id, file: fileOf(p.id), thumb: () => image(p.url) })),
      ],
    },
    {
      game: 'beads', title: 'Beads (Bügelperlen)', accept: '.irb', note: 'Added patterns are .irb files (docs/irb-format.md). Letters, digits and clocks are not shown.',
      items: [...beadTemplates.values()].map((t) => ({ id: t.name, label: t.name, file: t.file, thumb: () => beadThumb(t) })),
    },
    {
      game: 'pricking', title: 'Pricking (Prickeln)', note: 'Adding new shapes is not supported yet; shapes can only be switched on or off. Letters, digits and clocks are not shown.',
      items: [
        ...Object.entries(MOTIFS).map(([name, m]) => ({ id: name, label: name, thumb: () => motifThumb(m.outline) })),
        ...Object.entries(ALL_MOTIFS).filter(([name]) => name.startsWith('pic-')).map(([name, m]) => ({ id: name, label: name, thumb: () => motifThumb(m.strokes![0].pts) })),
      ],
    },
  ]
}

async function post(path: string, init: RequestInit): Promise<Response> {
  const res = await fetch(api(path), init)
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? `HTTP ${res.status}`)
  return res
}

await loadLocale('de') // the puzzle examples come from the German word lists
const secs = sections()
let current: GalleryGame = (location.hash.slice(1) as GalleryGame) || 'coloring'
if (!secs.some((s) => s.game === current)) current = 'coloring'
const filters: Record<string, string> = {}
let message = ''

async function upload(s: Section, files: FileList | File[]) {
  const notes: string[] = []
  let saved = 0
  for (const f of files) {
    try {
      if (s.game === 'beads') {
        const p = parseIrb(await f.text()) // an unreadable pattern is refused here, before anything is saved
        notes.push(...p.warnings.map((w) => `${f.name}: ${w}`))
      }
      await post(`upload?game=${s.game}&name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f })
      saved++
    } catch (e) {
      notes.push(`${f.name}: not added (${e instanceof Error ? e.message : e})`)
    }
  }
  if (saved === 0) { message = notes.join('\n'); return render() }
  if (notes.length > 0) { message = `${saved} added.\n${notes.join('\n')}`; render() }
  setTimeout(() => location.reload(), notes.length > 0 ? 3000 : 0) // the games' file lists are read at load time
}

async function setOn(s: Section, id: string, enabled: boolean) {
  try {
    await post('state', { method: 'POST', body: JSON.stringify({ game: s.game, id, enabled }) })
    disabled[s.game] = enabled ? disabled[s.game].filter((x) => x !== id) : [...disabled[s.game], id]
    message = ''
  } catch (e) {
    message = `Could not save: ${e instanceof Error ? e.message : e}`
  }
  render()
}

async function remove(s: Section, item: Item) {
  if (!confirm(`Delete ${item.label} for good?`)) return
  try {
    await post(`file?game=${s.game}&name=${encodeURIComponent(item.file!)}`, { method: 'DELETE' })
    if (disabled[s.game].includes(item.id)) await post('state', { method: 'POST', body: JSON.stringify({ game: s.game, id: item.id, enabled: true }) })
    location.reload()
  } catch (e) {
    message = `Could not delete: ${e instanceof Error ? e.message : e}`
    render()
  }
}

function render() {
  const tabs = document.getElementById('tabs')!
  tabs.replaceChildren(...secs.map((s) => el('button', {
    class: s.game === current ? 'active' : '',
    textContent: s.title,
    onclick: () => { current = s.game; location.hash = s.game; message = ''; render() },
  })))

  const s = secs.find((x) => x.game === current)!
  const on = (i: Item) => !disabled[s.game].includes(i.id)
  const active = s.items.filter(on).length
  const filter = filters[s.game] ?? 'all'
  const shown = s.items.filter((i) => filter === 'all' || (filter === 'active') === on(i))

  const select = el('select', { onchange: () => { filters[s.game] = select.value; render() } },
    ...['all', 'active', 'inactive'].map((v) => el('option', { value: v, textContent: v, selected: v === filter })))
  const bar = el('div', { class: 'bar' },
    el('span', { class: 'count', textContent: `${active} of ${s.items.length} active` }),
    el('label', {}, 'Show: ', select))
  if (s.accept) {
    const input = el('input', { type: 'file', accept: s.accept, multiple: true, onchange: () => { if (input.files?.length) void upload(s, input.files) } })
    const drop = el('div', { class: 'drop' }, 'Add (or drop files here): ', input)
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over') }
    drop.ondragleave = () => drop.classList.remove('over')
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer?.files.length) void upload(s, e.dataTransfer.files) }
    bar.append(drop)
  }

  const cards = shown.map((item) => {
    const isOn = on(item)
    const row = el('div', { class: 'row' }, el('button', { class: `toggle ${isOn ? 'on' : 'off'}`, textContent: isOn ? 'active' : 'inactive', onclick: () => void setOn(s, item.id, !isOn) }))
    if (item.file) row.append(el('button', { class: 'delete', textContent: 'Delete', onclick: () => void remove(s, item) }))
    return el('div', { class: `card${isOn ? '' : ' off'}`, title: item.id }, el('div', { class: 'thumb' }, item.thumb()), el('div', { class: 'label', textContent: item.label }), row)
  })

  const section = el('section', {}, bar)
  if (s.note) section.append(el('p', { class: 'note', textContent: s.note }))
  if (active === 0) section.append(el('p', { class: 'note', textContent: 'Everything is off: the game uses all of them.' }))
  if (message) section.append(el('p', { class: 'msg', textContent: message }))
  section.append(el('div', { class: 'grid' }, ...cards))
  document.getElementById('main')!.replaceChildren(section)
}

render()
