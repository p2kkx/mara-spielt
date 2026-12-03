export const img = (hex: string): string => `${import.meta.env.BASE_URL}images/openmoji/${hex}.svg`

// The folder of the icon set in use (the parents choose in their options); a getter, so that it can read reactive state.
let iconDir: () => string = () => 'icons-new'
export const setIconDir = (dir: () => string): void => { iconDir = dir }

/** The game's own icons (home tiles, levels, players, buttons, celebrations), keyed by the old OpenMoji code; see docs/icon-style.md. */
export const icon = (code: string): string => iconIn(iconDir(), code)
/** One icon from a named folder ('icons-new' or 'icons'), for previews of a set that is not in use. */
export const iconIn = (dir: string, code: string): string => `${import.meta.env.BASE_URL}images/${dir}/${code}.png`
