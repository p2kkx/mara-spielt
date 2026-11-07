// Dev-server only (used by vite.config.ts with `apply: 'serve'`): the write API behind gallery.html.
// Imports only node modules, so it is type-checked with tsconfig.node.json and never reaches a build.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'

export const GAMES = ['coloring', 'puzzle', 'beads', 'pricking'] as const
export type Game = (typeof GAMES)[number]
export type GalleryState = { disabled: Record<Game, string[]> }

/** Folders of content that parents add (relative to the project root) and the file types each accepts. */
export const OWN_DIRS: Partial<Record<Game, { dir: string; ext: string[] }>> = {
  coloring: { dir: 'src/content/coloring-own', ext: ['svg', 'png'] },
  puzzle: { dir: 'src/content/puzzle', ext: ['jpg', 'jpeg', 'png', 'webp'] },
  beads: { dir: 'src/content/beads', ext: ['irb'] },
}
export const MAX_UPLOAD = 20 * 1024 * 1024

const isGame = (g: unknown): g is Game => typeof g === 'string' && (GAMES as readonly string[]).includes(g)
const extOf = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase()

/** A file name that is safe to write: a-z, 0-9, `.`, `_`, `-` only, with an extension the game accepts. Null if none. */
export function sanitizeName(game: Game, name: string): string | null {
  const base = name.split(/[\\/]/).pop()!.toLowerCase().replace(/[^a-z0-9._-]/g, '_').replace(/^[._-]+/, '')
  const dot = base.lastIndexOf('.')
  if (dot < 1 || !OWN_DIRS[game]?.ext.includes(base.slice(dot + 1))) return null
  return base
}

/** `name`, or `name-2`, `name-3`... before the extension, until `exists` says it is free. */
export function uniqueName(name: string, exists: (n: string) => boolean): string {
  const dot = name.lastIndexOf('.')
  for (let i = 1; ; i++) {
    const candidate = i === 1 ? name : `${name.slice(0, dot)}-${i}${name.slice(dot)}`
    if (!exists(candidate)) return candidate
  }
}

/** The absolute path of an existing-style own file, or null if `name` could point anywhere else (path traversal, wrong type, other game). */
export function ownFilePath(root: string, game: Game, name: string): string | null {
  const own = OWN_DIRS[game]
  if (!own || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name.includes('..') || !own.ext.includes(extOf(name))) return null
  const dir = resolve(root, own.dir)
  const path = resolve(dir, name)
  return path.startsWith(dir + sep) ? path : null
}

/** gallery.json with one item switched on or off; the lists stay sorted without duplicates. */
export function setEnabled(state: GalleryState, game: Game, id: string, enabled: boolean): GalleryState {
  const rest = state.disabled[game].filter((x) => x !== id)
  return { ...state, disabled: { ...state.disabled, [game]: (enabled ? rest : [...rest, id]).sort() } }
}

/** Writing is for the machine the dev server runs on. In a container, a request from the host arrives from the Docker bridge (172.16/12). */
export function isLocalClient(addr: string | undefined, inContainer: boolean): boolean {
  if (!addr) return false
  if (addr === '::1' || addr === '127.0.0.1' || addr === '::ffff:127.0.0.1') return true
  return inContainer && /^(::ffff:)?172\.(1[6-9]|2\d|3[01])\./.test(addr)
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
/** Host header (and Origin, when sent) must name this machine, so another web page or a DNS-rebound name cannot reach the API. */
export function isLocalHost(host: string | undefined, origin: string | undefined): boolean {
  const name = (h: string) => h.replace(/:\d+$/, '')
  if (!host || !LOCAL_HOSTS.includes(name(host))) return false
  if (origin === undefined) return true
  try { return LOCAL_HOSTS.includes(name(new URL(origin).host)) } catch { return false }
}

function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((ok, fail) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > limit) { chunks.length = 0; fail(new Error('too big')); return } // keep draining so the client can read the answer
      chunks.push(c)
    })
    req.on('end', () => ok(Buffer.concat(chunks)))
    req.on('error', fail)
  })
}

export function galleryPlugin(): Plugin {
  const root = process.cwd()
  const statePath = join(root, 'src/content/gallery.json')
  const inContainer = existsSync('/.dockerenv')
  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }

  return {
    name: 'gallery-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const m = /\/__gallery\/(state|upload|file)$/.exec(url.pathname)
        if (!m) return next()
        if (!isLocalClient(req.socket.remoteAddress, inContainer) || !isLocalHost(req.headers.host, req.headers.origin)) return send(res, 403, { error: 'forbidden' })
        try {
          const game = url.searchParams.get('game')
          if (m[1] === 'state' && req.method === 'POST') {
            const body = JSON.parse((await readBody(req, 10_000)).toString('utf8')) as { game: unknown; id: unknown; enabled: unknown }
            if (!isGame(body.game) || typeof body.id !== 'string' || !body.id || body.id.length > 200 || typeof body.enabled !== 'boolean') return send(res, 400, { error: 'bad request' })
            const next = setEnabled(JSON.parse(readFileSync(statePath, 'utf8')) as GalleryState, body.game, body.id, body.enabled)
            writeFileSync(statePath, JSON.stringify(next, null, 2) + '\n')
            return send(res, 200, { ok: true })
          }
          if (m[1] === 'upload' && req.method === 'POST' && isGame(game)) {
            const name = sanitizeName(game, url.searchParams.get('name') ?? '')
            if (!name) return send(res, 400, { error: 'file type not accepted for this game' })
            const dir = resolve(root, OWN_DIRS[game]!.dir)
            let data: Buffer
            try { data = await readBody(req, MAX_UPLOAD) } catch { return send(res, 413, { error: 'file too big (20 MB at most)' }) }
            mkdirSync(dir, { recursive: true })
            const unique = uniqueName(name, (n) => existsSync(join(dir, n)))
            writeFileSync(join(dir, unique), data, { flag: 'wx' })
            return send(res, 200, { name: unique })
          }
          if (m[1] === 'file' && req.method === 'DELETE' && isGame(game)) {
            const path = ownFilePath(root, game, url.searchParams.get('name') ?? '')
            if (!path || !existsSync(path)) return send(res, 404, { error: 'not found' })
            unlinkSync(path)
            return send(res, 200, { ok: true })
          }
          send(res, 405, { error: 'not allowed' })
        } catch (e) {
          send(res, 500, { error: String(e) })
        }
      })
    },
  }
}
