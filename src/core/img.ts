export const img = (hex: string): string => `${import.meta.env.BASE_URL}images/openmoji/${hex}.svg`

/** The game's own icons (home tiles, levels, players, buttons, celebrations), keyed by the old OpenMoji code; see docs/icon-style.md. */
export const icon = (code: string): string => `${import.meta.env.BASE_URL}images/icons/${code}.png`
