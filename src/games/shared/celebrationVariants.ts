/** The winning animations of `Celebration.svelte`; `?celebration=<name>` or the debug gallery can force one. */
export const CELEBRATION_VARIANTS = ['burst', 'rain', 'balloons', 'rings', 'pop', 'rocket', 'hop', 'tumble', 'ducks', 'dance', 'jelly', 'splash', 'fireworks', 'rainbow', 'shooting', 'parade', 'garden', 'gallop'] as const
export type CelebrationVariant = (typeof CELEBRATION_VARIANTS)[number]
