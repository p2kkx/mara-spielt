import { attachHoverSpeech } from './hoverSpeech'
import { speech } from './state.svelte'

/** Svelte action: `use:speakOn={['ui.back']}`. */
export function speakOn(node: HTMLElement, keys: string[]) {
  return attachHoverSpeech(node, keys, { speak: (k) => void speech.speak(k), stop: () => speech.stop() })
}
