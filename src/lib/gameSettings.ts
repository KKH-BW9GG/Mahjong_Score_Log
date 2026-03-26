import type { GameType } from '../types'

const KEY = 'game_settings'

interface SavedSettings {
  gameType: GameType
  startingScore: number
  returnScore: number
  umaKey: string
}

const DEFAULTS: SavedSettings = {
  gameType: 'hanchan',
  startingScore: 25000,
  returnScore: 30000,
  umaKey: '30-10',
}

export function loadGameSettings(): SavedSettings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

export function saveGameSettings(s: SavedSettings) {
  localStorage.setItem(KEY, JSON.stringify(s))
}
