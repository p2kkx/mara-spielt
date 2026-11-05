/** Text shown on screen for whatever is being read aloud (the child, or a parent helping, can read along). */

export function joinCaption(keys: string[], texts: Record<string, string>): string {
  return keys.map((k) => texts[k]).filter(Boolean).join(' ')
}

/** Minimum time a caption stays up, even when the clip is missing or very short. */
export function captionDuration(text: string): number {
  return Math.min(6000, Math.max(1500, 900 + 70 * text.length))
}

export function createCaptionController(setText: (text: string) => void, getTexts: () => Record<string, string>) {
  let current = 0
  return {
    /** Show the text for `keys` until `done` has resolved and the minimum reading time has passed. */
    show(keys: string[], done: Promise<void>): void {
      const text = joinCaption(keys, getTexts())
      if (!text) return
      const mine = ++current
      const shownAt = Date.now()
      setText(text)
      void done.then(() => {
        const wait = Math.max(0, captionDuration(text) - (Date.now() - shownAt))
        setTimeout(() => {
          if (mine === current) setText('')
        }, wait)
      })
    },
    hide(): void {
      current++
      setText('')
    },
  }
}
