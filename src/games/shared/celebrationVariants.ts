/** The winning animations of `Celebration.svelte`; `?celebration=<name>` or the debug gallery can force one. */
const SHARED = ['burst', 'rain', 'balloons', 'rings', 'pop', 'rocket', 'hop', 'tumble', 'ducks', 'dance', 'jelly', 'splash', 'fireworks', 'rainbow', 'shooting', 'parade'] as const
/** Unicorns and flowers: only in the pink colour scheme. */
const PINK_ONLY = ['garden', 'gallop'] as const
/** Diggers, tractors and other vehicles: only in the blue colour scheme. */
const BLUE_ONLY = ['digger', 'tractor', 'firetruck', 'convoy', 'helicopter'] as const
export const CELEBRATION_VARIANTS = [...SHARED, ...PINK_ONLY, ...BLUE_ONLY] as const
export type CelebrationVariant = (typeof CELEBRATION_VARIANTS)[number]

/** The animations one colour scheme may pick from: all the shared ones plus its own. */
export function variantsFor(theme: string): readonly CelebrationVariant[] {
  return [...SHARED, ...(theme === 'blue' ? BLUE_ONLY : PINK_ONLY)]
}
