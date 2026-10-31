import { attachHoverSpeech } from './hoverSpeech'
import { audio } from './state.svelte'

/** Svelte action: `use:speakOn={['ui.back']}`. */
export function speakOn(node: HTMLElement, keys: string[]) {
  return attachHoverSpeech(node, keys, { speak: (k) => void audio.speak(k), stop: () => audio.stop() })
}
