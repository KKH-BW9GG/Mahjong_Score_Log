export type GameType = 'hanchan' | 'tonpuu'

export interface KnownPlayer {
  id: string
  name: string
  createdAt: number
}

export interface PlayerResult {
  playerId: string   // references KnownPlayer.id
  playerName: string // denormalized for display
  score: number      // final score in points e.g. 38000
  rank: number       // 1–4
}

// [1st, 2nd, 3rd, 4th] each value in thousands e.g. [30, 10, -10, -30]
export type Uma = [number, number, number, number]

export interface GameRecord {
  id: string
  createdAt: number
  date: string          // YYYY-MM-DD (session date)
  location: string      // '' if not set
  community: string     // '' if not set e.g. "大学の友人", "職場"
  memo: string          // '' if not set
  gameType: GameType
  startingScore: number // e.g. 25000
  returnScore: number   // e.g. 30000
  uma: Uma
  results: PlayerResult[]
}
