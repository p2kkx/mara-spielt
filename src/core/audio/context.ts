let ctx: AudioContext | null = null

/** One shared AudioContext for speech clips and jingles. */
export function getContext(): AudioContext {
  return (ctx ??= new AudioContext())
}
