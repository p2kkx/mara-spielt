/** Waits `ms` milliseconds (the pause after a win, before the next round). */
export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))
