import type { Component } from 'svelte'
import type { JingleName } from '../core/audio/audio'

export interface LevelDef {
  id: number
  /** OpenMoji hex code, shown instead of text. */
  icon: string
  /** Key of the spoken label, e.g. 'level.letter-hunt.1'. */
  labelKey: string
}

export interface GameApi {
  speak(keys: string[]): Promise<void>
  stopSpeech(): void
  jingle(n: JingleName): void
  /** Records a success (star, level progress) and plays the success jingle. */
  success(): { offerNextLevel: boolean }
  loadState<T>(): T | undefined
  saveState<T>(s: T): void
  rng: () => number
  /** Query-string parameter (e.g. `seed`), for tests and debugging. */
  param(name: string): string | null
  /** Leave the game, back to its level picker. */
  exit(): void
  /** Switch to another level of this game. */
  goLevel(level: number): void
}

export interface GameModule {
  id: string
  /** OpenMoji hex code for the home tile. */
  icon: string
  /** Key used for the spoken (and displayed) title. */
  titleKey: string
  levels: LevelDef[]
  /** Not tested or not finished: shown only to a player named Debug (see `isDebugName`). */
  unfinished?: boolean
  /** Free painting: starting the level afresh changes nothing, so the forward arrow is only shown where it leads somewhere else (random play, or climbing to the next level). */
  sandbox?: (level: number) => boolean
  /** Free play has no rounds (e.g. free bead designs): the play timer stops it after a short grace period. */
  isFree?: (level: number) => boolean
  /** Discovery levels (press or tap anything to hear about it) have no rounds either: random play skips them, climbing leaves them after a few tries. */
  isDiscover?: (level: number) => boolean
  /** Levels that never end by themselves (the snake keeps growing): Play and random play do not move on from them; random play skips them. */
  isEndless?: (level: number) => boolean
  /** How the level is played; 'keyboard' or 'pointer' makes the app say so when the other device is used. Missing = both. */
  input?: (level: number) => Input
  component: Component<{ level: number; api: GameApi }>
}

export type Input = 'keyboard' | 'pointer' | 'both'
