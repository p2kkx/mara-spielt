import { describe, expect, it } from 'vitest'
import { isLocalClient, isLocalHost, ownFilePath, sanitizeName, setEnabled, uniqueName, type GalleryState } from './galleryServer'

describe('ownFilePath', () => {
  const root = '/proj'
  it('accepts a plain file name in an own-content folder', () => {
    expect(ownFilePath(root, 'puzzle', 'cat.jpg')).toBe('/proj/src/content/puzzle/cat.jpg')
    expect(ownFilePath(root, 'beads', 'Bildschirmfoto_1.irb')).toBe('/proj/src/content/beads/Bildschirmfoto_1.irb')
  })
  it('rejects path traversal and separators', () => {
    for (const n of ['../gallery.json', '..', '../../../etc/passwd.jpg', 'a/b.jpg', 'a\\b.jpg', '/etc/x.jpg', '..jpg', 'a..b.jpg', '%2e%2e/x.jpg', ''])
      expect(ownFilePath(root, 'puzzle', n), n).toBeNull()
  })
  it('rejects the wrong file type, .gitkeep and games without own files', () => {
    expect(ownFilePath(root, 'puzzle', 'x.svg')).toBeNull()
    expect(ownFilePath(root, 'coloring', '.gitkeep')).toBeNull()
    expect(ownFilePath(root, 'pricking', 'x.png')).toBeNull()
  })
})

describe('sanitizeName / uniqueName', () => {
  it('keeps only a-z 0-9 . _ - and a whitelisted extension', () => {
    expect(sanitizeName('puzzle', 'Mein Bild (1).JPG')).toBe('mein_bild__1_.jpg')
    expect(sanitizeName('puzzle', '../../.evil.png')).toBe('evil.png')
    expect(sanitizeName('puzzle', 'a.svg')).toBeNull()
    expect(sanitizeName('pricking', 'a.png')).toBeNull()
    expect(sanitizeName('beads', '.irb')).toBeNull()
  })
  it('adds a suffix instead of overwriting', () => {
    const taken = new Set(['a.png', 'a-2.png'])
    expect(uniqueName('a.png', (n) => taken.has(n))).toBe('a-3.png')
    expect(uniqueName('b.png', (n) => taken.has(n))).toBe('b.png')
  })
})

describe('setEnabled', () => {
  const state: GalleryState = { disabled: { coloring: [], puzzle: ['b'], beads: [], pricking: [] } }
  it('adds sorted, without duplicates, and removes', () => {
    const off = setEnabled(setEnabled(state, 'puzzle', 'a', false), 'puzzle', 'a', false)
    expect(off.disabled.puzzle).toEqual(['a', 'b'])
    expect(setEnabled(off, 'puzzle', 'b', true).disabled.puzzle).toEqual(['a'])
    expect(state.disabled.puzzle).toEqual(['b'])
  })
})

describe('request guards', () => {
  it('accepts loopback; the Docker bridge only inside a container', () => {
    expect(isLocalClient('127.0.0.1', false)).toBe(true)
    expect(isLocalClient('::1', false)).toBe(true)
    expect(isLocalClient('192.168.1.5', true)).toBe(false)
    expect(isLocalClient('172.18.0.1', false)).toBe(false)
    expect(isLocalClient('172.18.0.1', true)).toBe(true)
    expect(isLocalClient(undefined, true)).toBe(false)
  })
  it('accepts only local host names and origins', () => {
    expect(isLocalHost('localhost:5173', undefined)).toBe(true)
    expect(isLocalHost('127.0.0.1:5173', 'http://localhost:5173')).toBe(true)
    expect(isLocalHost('192.168.1.5:5173', undefined)).toBe(false)
    expect(isLocalHost('localhost:5173', 'https://evil.example')).toBe(false)
    expect(isLocalHost('evil.example', undefined)).toBe(false)
    expect(isLocalHost(undefined, undefined)).toBe(false)
  })
})
