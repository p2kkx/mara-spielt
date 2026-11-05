import sentences from '../../locales/de/sentences.json'

/** Number of praise clips (praise.1 ... praise.N, see sentences.json). */
export const PRAISE_COUNT = sentences.praise.length

/** A random praise clip key, e.g. `praise.7`. */
export const praiseKey = (rng: () => number): string => `praise.${Math.floor(rng() * PRAISE_COUNT) + 1}`
