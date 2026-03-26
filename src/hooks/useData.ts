import { useState, useEffect, useCallback } from 'react'
import { ref, onValue, set, remove, push } from 'firebase/database'
import { db, PATHS } from '../lib/firebase'
import type { GameRecord, KnownPlayer } from '../types'

// ─── localStorage fallback (preview mode) ────────────────────────────────────

const LS_RECORDS = 'preview_records'
const LS_PLAYERS = 'preview_players'

function lsGetRecords(): GameRecord[] {
  try { return JSON.parse(localStorage.getItem(LS_RECORDS) ?? '[]') } catch { return [] }
}
function lsSaveRecords(r: GameRecord[]) {
  localStorage.setItem(LS_RECORDS, JSON.stringify(r))
}
function lsGetPlayers(): KnownPlayer[] {
  try { return JSON.parse(localStorage.getItem(LS_PLAYERS) ?? '[]') } catch { return [] }
}
function lsSavePlayers(p: KnownPlayer[]) {
  localStorage.setItem(LS_PLAYERS, JSON.stringify(p))
}
function uid4() { return Math.random().toString(36).slice(2, 10) }

// ─── Records ─────────────────────────────────────────────────────────────────

export function useRecords(uid: string | null) {
  const [records, setRecords] = useState<GameRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!uid) return
    if (!db) {
      setRecords(lsGetRecords())
      setLoading(false)
      return
    }
    const unsubscribe = onValue(ref(db, PATHS.records(uid)), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val() as Record<string, GameRecord>
        setRecords(Object.values(data).sort((a, b) => b.createdAt - a.createdAt))
      } else {
        setRecords([])
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [uid])

  const addRecord = useCallback(
    async (record: Omit<GameRecord, 'id' | 'createdAt'>): Promise<string> => {
      if (!uid) throw new Error('Not authenticated')
      if (!db) {
        const newRecord: GameRecord = { ...record, id: uid4(), createdAt: Date.now() }
        const updated = [newRecord, ...lsGetRecords()]
        lsSaveRecords(updated)
        setRecords(updated)
        return newRecord.id
      }
      const newRef = push(ref(db, PATHS.records(uid)))
      const newRecord: GameRecord = { ...record, id: newRef.key!, createdAt: Date.now() }
      await set(newRef, newRecord)
      return newRef.key!
    },
    [uid],
  )

  const deleteRecord = useCallback(
    async (id: string) => {
      if (!uid) return
      if (!db) {
        const updated = lsGetRecords().filter((r) => r.id !== id)
        lsSaveRecords(updated)
        setRecords(updated)
        return
      }
      await remove(ref(db, PATHS.record(uid, id)))
    },
    [uid],
  )

  const updateRecord = useCallback(
    async (id: string, updates: Omit<GameRecord, 'id' | 'createdAt'>): Promise<void> => {
      if (!uid) throw new Error('Not authenticated')
      if (!db) {
        const existing = lsGetRecords().find((r) => r.id === id)
        if (!existing) throw new Error('Record not found')
        const updated = lsGetRecords().map((r) =>
          r.id === id ? { ...updates, id, createdAt: existing.createdAt } : r,
        )
        lsSaveRecords(updated)
        setRecords(updated)
        return
      }
      const existing = records.find((r) => r.id === id)
      if (!existing) throw new Error('Record not found')
      await set(ref(db, PATHS.record(uid, id)), { ...updates, id, createdAt: existing.createdAt })
    },
    [uid, records],
  )

  return { records, loading, addRecord, deleteRecord, updateRecord }
}

// ─── Known players ────────────────────────────────────────────────────────────

export function usePlayers(uid: string | null) {
  const [players, setPlayers] = useState<KnownPlayer[]>([])

  useEffect(() => {
    if (!uid) return
    if (!db) {
      setPlayers(lsGetPlayers())
      return
    }
    const unsubscribe = onValue(ref(db, PATHS.players(uid)), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val() as Record<string, KnownPlayer>
        setPlayers(Object.values(data).sort((a, b) => a.name.localeCompare(b.name, 'ja')))
      } else {
        setPlayers([])
      }
    })
    return () => unsubscribe()
  }, [uid])

  const addPlayer = useCallback(
    async (name: string): Promise<KnownPlayer> => {
      if (!uid) throw new Error('Not authenticated')
      if (!db) {
        const existing = lsGetPlayers().find((p) => p.name.toLowerCase() === name.trim().toLowerCase())
        if (existing) return existing
        const player: KnownPlayer = { id: uid4(), name: name.trim(), createdAt: Date.now() }
        const updated = [...lsGetPlayers(), player]
        lsSavePlayers(updated)
        setPlayers(updated)
        return player
      }
      const newRef = push(ref(db, PATHS.players(uid)))
      const player: KnownPlayer = { id: newRef.key!, name: name.trim(), createdAt: Date.now() }
      await set(newRef, player)
      return player
    },
    [uid],
  )

  return { players, addPlayer }
}
