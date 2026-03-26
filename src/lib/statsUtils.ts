import type { GameRecord, Uma } from '../types'

// ─── Shared calculation ───────────────────────────────────────────────────────

export function calcTotal(
  score: number,
  returnScore: number,
  rank: number,
  uma: Uma,
): number {
  return Math.round((score - returnScore) / 1000) + uma[rank - 1]
}

// ─── Filters ─────────────────────────────────────────────────────────────────

export interface StatsFilters {
  period: 'all' | 'year' | 'month'
  gameType: 'all' | 'hanchan' | 'tonpuu'
  community: 'all' | string
}

// ─── Result types ─────────────────────────────────────────────────────────────

export interface MonthlyEntry {
  month: string   // 'YYYY-MM'
  profit: number
  games: number
}

export interface VenueStat {
  location: string
  games: number
  winRate: number
  avgRank: number
  profit: number
}

export interface GameTypeStat {
  games: number
  winRate: number
  avgRank: number
  profit: number
}

export interface HeadToHeadEntry {
  wins: number
  total: number
  myAvgRank: number
  myProfit: number
}

export interface MyStats {
  totalGames: number
  rankCounts: [number, number, number, number]
  firstCount: number
  winRate: number
  avgRank: number
  totalProfit: number
  thisYearProfit: number
  thisMonthProfit: number
  monthlyProfits: MonthlyEntry[]
  bestScore: number
  worstScore: number
  maxWinStreak: number
  maxLoseStreak: number
  currentStreak: { type: 'win' | 'lose' | 'none'; count: number }
  venueStats: VenueStat[]
  gameTypeStats: { hanchan: GameTypeStat; tonpuu: GameTypeStat }
  headToHead: Record<string, HeadToHeadEntry>
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function nowYM() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return { year: String(y), month: `${y}-${m}` }
}

function applyFilters(
  records: GameRecord[],
  myName: string,
  filters: StatsFilters,
): GameRecord[] {
  const { year, month } = nowYM()
  return records.filter((r) => {
    if (!r.results.some((p) => p.playerName.toLowerCase() === myName.toLowerCase())) return false
    if (filters.period === 'year' && !r.date.startsWith(year)) return false
    if (filters.period === 'month' && !r.date.startsWith(month)) return false
    if (filters.gameType !== 'all' && r.gameType !== filters.gameType) return false
    if (filters.community !== 'all' && (r.community ?? '') !== filters.community) return false
    return true
  })
}

// ─── Main function ────────────────────────────────────────────────────────────

export function computeMyStats(
  myName: string,
  allRecords: GameRecord[],
  filters: StatsFilters,
): MyStats {
  const { year, month } = nowYM()
  const filtered = applyFilters(allRecords, myName, filters)

  // For thisYear/thisMonth profits: ignore period filter, apply only gameType+community
  const filtersNoperiod: StatsFilters = { ...filters, period: 'all' }
  const baseRecords = applyFilters(allRecords, myName, filtersNoperiod)

  // For gameTypeStats: ignore gameType filter too
  const filtersForGameType: StatsFilters = { ...filters, period: 'all', gameType: 'all' }
  const gameTypeBase = applyFilters(allRecords, myName, filtersForGameType)

  // Sort ascending by date for streak calculation
  const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date))

  let firstCount = 0
  let rankSum = 0
  let totalProfit = 0
  let bestScore = -Infinity
  let worstScore = Infinity
  const rankCounts: [number, number, number, number] = [0, 0, 0, 0]
  const h2hMap: Record<string, { wins: number; total: number; rankSum: number; profit: number }> = {}
  const venueMap: Record<string, { games: number; wins: number; rankSum: number; profit: number }> = {}
  const monthlyMap: Record<string, { profit: number; games: number }> = {}

  for (const record of sorted) {
    const me = record.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
    const profit = calcTotal(me.score, record.returnScore, me.rank, record.uma)

    rankCounts[me.rank - 1]++
    if (me.rank === 1) firstCount++
    rankSum += me.rank
    totalProfit += profit
    if (me.score > bestScore) bestScore = me.score
    if (me.score < worstScore) worstScore = me.score

    const mk = record.date.slice(0, 7)
    if (!monthlyMap[mk]) monthlyMap[mk] = { profit: 0, games: 0 }
    monthlyMap[mk].profit += profit
    monthlyMap[mk].games++

    if (record.location?.trim()) {
      const v = record.location.trim()
      if (!venueMap[v]) venueMap[v] = { games: 0, wins: 0, rankSum: 0, profit: 0 }
      venueMap[v].games++
      venueMap[v].rankSum += me.rank
      venueMap[v].profit += profit
      if (me.rank === 1) venueMap[v].wins++
    }

    for (const opp of record.results) {
      if (opp.playerName.toLowerCase() === myName.toLowerCase()) continue
      const n = opp.playerName
      if (!h2hMap[n]) h2hMap[n] = { wins: 0, total: 0, rankSum: 0, profit: 0 }
      h2hMap[n].total++
      h2hMap[n].rankSum += me.rank
      h2hMap[n].profit += profit
      if (me.rank < opp.rank) h2hMap[n].wins++
    }
  }

  // thisYear / thisMonth (period-agnostic)
  let thisYearProfit = 0
  let thisMonthProfit = 0
  for (const record of baseRecords) {
    const me = record.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
    const profit = calcTotal(me.score, record.returnScore, me.rank, record.uma)
    if (record.date.startsWith(year)) thisYearProfit += profit
    if (record.date.startsWith(month)) thisMonthProfit += profit
  }

  // Streaks
  let maxWinStreak = 0
  let maxLoseStreak = 0
  let curWin = 0
  let curLose = 0
  for (const record of sorted) {
    const me = record.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
    if (me.rank === 1) {
      curWin++; curLose = 0
      if (curWin > maxWinStreak) maxWinStreak = curWin
    } else if (me.rank === 4) {
      curLose++; curWin = 0
      if (curLose > maxLoseStreak) maxLoseStreak = curLose
    } else {
      curWin = 0; curLose = 0
    }
  }

  // Current streak (most recent first)
  let currentType: 'win' | 'lose' | 'none' = 'none'
  let currentCount = 0
  for (const record of [...sorted].reverse()) {
    const me = record.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
    if (currentType === 'none') {
      if (me.rank === 1) { currentType = 'win'; currentCount = 1 }
      else if (me.rank === 4) { currentType = 'lose'; currentCount = 1 }
      else break
    } else if (currentType === 'win' && me.rank === 1) {
      currentCount++
    } else if (currentType === 'lose' && me.rank === 4) {
      currentCount++
    } else {
      break
    }
  }

  // Monthly profits: last 12 months
  const monthlyProfits: MonthlyEntry[] = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    monthlyProfits.push({ month: key, ...(monthlyMap[key] ?? { profit: 0, games: 0 }) })
  }

  // Venue stats
  const venueStats: VenueStat[] = Object.entries(venueMap)
    .sort((a, b) => b[1].games - a[1].games)
    .map(([location, d]) => ({
      location,
      games: d.games,
      winRate: Math.round((d.wins / d.games) * 100),
      avgRank: Math.round((d.rankSum / d.games) * 100) / 100,
      profit: d.profit,
    }))

  // Game type stats
  function makeGameTypeStat(gt: 'hanchan' | 'tonpuu'): GameTypeStat {
    const recs = gameTypeBase.filter((r) => r.gameType === gt)
    let wins = 0, rs = 0, profit = 0
    for (const r of recs) {
      const me = r.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
      if (me.rank === 1) wins++
      rs += me.rank
      profit += calcTotal(me.score, r.returnScore, me.rank, r.uma)
    }
    return {
      games: recs.length,
      winRate: recs.length ? Math.round((wins / recs.length) * 100) : 0,
      avgRank: recs.length ? Math.round((rs / recs.length) * 100) / 100 : 0,
      profit,
    }
  }

  // Head-to-head
  const headToHead: Record<string, HeadToHeadEntry> = {}
  for (const [name, d] of Object.entries(h2hMap)) {
    headToHead[name] = {
      wins: d.wins,
      total: d.total,
      myAvgRank: Math.round((d.rankSum / d.total) * 100) / 100,
      myProfit: d.profit,
    }
  }

  const n = filtered.length
  return {
    totalGames: n,
    rankCounts,
    firstCount,
    winRate: n ? Math.round((firstCount / n) * 100) : 0,
    avgRank: n ? Math.round((rankSum / n) * 100) / 100 : 0,
    totalProfit,
    thisYearProfit,
    thisMonthProfit,
    monthlyProfits,
    bestScore: n ? bestScore : 0,
    worstScore: n ? worstScore : 0,
    maxWinStreak,
    maxLoseStreak,
    currentStreak: { type: currentType, count: currentCount },
    venueStats,
    gameTypeStats: { hanchan: makeGameTypeStat('hanchan'), tonpuu: makeGameTypeStat('tonpuu') },
    headToHead,
  }
}
