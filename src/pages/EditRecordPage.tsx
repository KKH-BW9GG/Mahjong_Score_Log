import { useState, useEffect, useId } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useRecords, usePlayers } from '../hooks/useData'
import { PlayerSelect, getMyName } from '../components/PlayerSelect'
import { saveGameSettings } from '../lib/gameSettings'
import type { GameType, Uma, PlayerResult } from '../types'

const UMA_PRESETS: Record<string, Uma> = {
  '30-10': [30, 10, -10, -30] as Uma,
  '20-10': [20, 10, -10, -20] as Uma,
  'なし': [0, 0, 0, 0] as Uma,
}

function umaToKey(uma: Uma): string {
  if (uma[0] === 30) return '30-10'
  if (uma[0] === 20 && uma[1] === 10) return '20-10'
  if (uma[0] === 0) return 'なし'
  return '30-10'
}

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c2f', '#475569']
const RANK_BG = ['#2d1f00', '#1a2535', '#2a1a08', '#141e2d']

interface Opponent {
  name: string
  score: string
}

export default function EditRecordPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { uid } = useAuth()
  const { records, updateRecord } = useRecords(uid)
  const { players, addPlayer } = usePlayers(uid)
  const [saving, setSaving] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const settingsPanelId = useId()

  const myName = getMyName()
  const record = records.find((r) => r.id === id)

  // Meta
  const [date, setDate] = useState('')
  const [location, setLocation] = useState('')
  const [community, setCommunity] = useState('')
  const [memo, setMemo] = useState('')

  // Game settings
  const [gameType, setGameType] = useState<GameType>('hanchan')
  const [startingScore, setStartingScore] = useState(25000)
  const [returnScore, setReturnScore] = useState(30000)
  const [umaKey, setUmaKey] = useState('30-10')

  // Players
  const [myScore, setMyScore] = useState('')
  const [opponents, setOpponents] = useState<Opponent[]>([])

  useEffect(() => {
    if (!record) return
    setDate(record.date)
    setLocation(record.location)
    setCommunity(record.community ?? '')
    setMemo(record.memo)
    setGameType(record.gameType)
    setStartingScore(record.startingScore)
    setReturnScore(record.returnScore)
    setUmaKey(umaToKey(record.uma))

    const me = record.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())
    const others = record.results.filter((p) => p.playerName.toLowerCase() !== myName.toLowerCase())
      .sort((a, b) => a.rank - b.rank)

    setMyScore(String(me ? me.score : record.results.sort((a, b) => a.rank - b.rank)[0].score))
    setOpponents(others.map((p) => ({ name: p.playerName, score: String(p.score) })))
  }, [record?.id])

  function updateOpponent(i: number, field: keyof Opponent, value: string) {
    setOpponents((prev) => prev.map((o, idx) => (idx === i ? { ...o, [field]: value } : o)))
  }

  // Live rank calculation
  const allPlayers = [
    { name: myName || '自分', score: myScore },
    ...opponents,
  ]
  const ranked = [...allPlayers].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
  const rankMap: Record<string, number> = {}
  ranked.forEach((p, i) => { rankMap[p.name] = i + 1 })

  function autoCalc(targetName: string) {
    const others = allPlayers.filter((p) => p.name !== targetName)
    const othersSum = others.reduce((s, p) => s + (Number(p.score) || 0), 0)
    const val = startingScore * allPlayers.length - othersSum
    if (targetName === (myName || '自分')) {
      setMyScore(String(val))
    } else {
      const idx = opponents.findIndex((o) => o.name === targetName)
      if (idx >= 0) updateOpponent(idx, 'score', String(val))
    }
  }

  const totalScore = allPlayers.reduce((s, p) => s + (Number(p.score) || 0), 0)
  const expectedSum = startingScore * allPlayers.length
  const sumDiff = totalScore - expectedSum
  const sumOk = Math.abs(sumDiff) <= 1000

  const canSave = myScore.trim() !== '' && opponents.some((o) => o.name.trim() && o.score.trim())

  async function save() {
    if (!uid || !canSave || saving || !id) return
    setSaving(true)
    try {
      const filledPlayers = [
        { name: myName || '自分', score: Number(myScore) },
        ...opponents.filter((o) => o.name.trim() && o.score.trim()).map((o) => ({ name: o.name.trim(), score: Number(o.score) })),
      ].sort((a, b) => b.score - a.score)

      const results: PlayerResult[] = await Promise.all(
        filledPlayers.map(async (p, rank) => {
          const existing = players.find((kp) => kp.name.toLowerCase() === p.name.toLowerCase())
          const playerId = existing ? existing.id : (await addPlayer(p.name)).id
          return { playerId, playerName: p.name, score: p.score, rank: rank + 1 }
        }),
      )

      saveGameSettings({ gameType, startingScore, returnScore, umaKey })
      await updateRecord(id, {
        date,
        location: location.trim(),
        community: community.trim(),
        memo: memo.trim(),
        gameType,
        startingScore,
        returnScore,
        uma: UMA_PRESETS[umaKey],
        results,
      })
      navigate(`/record/${id}`)
    } finally {
      setSaving(false)
    }
  }

  if (!record) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 text-sm">読み込み中...</p>
      </div>
    )
  }

  const communities = [...new Set(records.map((r) => r.community ?? '').filter(Boolean))]

  return (
    <div className="min-h-screen" style={{ background: '#07101f' }}>
      <header className="sticky top-0 backdrop-blur border-b border-[#1e3554] z-10" style={{ background: 'rgba(7,16,31,0.95)' }}>
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-slate-500 hover:text-white text-sm transition-colors">
            ← 戻る
          </button>
          <h1 className="text-base font-semibold text-white tracking-wide">記録を編集</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5 pb-28">
        {/* Meta */}
        <div className="space-y-3">
          <div>
            <label htmlFor="edit-date" className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">日付</label>
            <input id="edit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-base" />
          </div>
          <div>
            <label htmlFor="edit-location" className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">場所（任意）</label>
            <input id="edit-location" type="text" placeholder="例：自宅、雀荘名" value={location} onChange={(e) => setLocation(e.target.value)} className="input-base" />
          </div>
          <div>
            <label htmlFor="edit-community" className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">グループ（任意）</label>
            <input
              id="edit-community"
              type="text"
              list="community-list-edit"
              placeholder="例：大学の友人、職場"
              value={community}
              onChange={(e) => setCommunity(e.target.value)}
              className="input-base"
            />
            <datalist id="community-list-edit">
              {communities.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
        </div>

        {/* Players */}
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">プレイヤーと点数</p>
          <div className="surface-card overflow-hidden">
            {/* Self */}
            {(() => {
              const name = myName || '自分'
              const rank = rankMap[name]
              return (
                <div className="flex items-center gap-2 px-3 py-3 border-b border-[#1e3554]/60">
                  <div className="rank-badge text-xs flex-shrink-0" style={{ color: RANK_COLORS[rank - 1], background: RANK_BG[rank - 1] }}>{rank}</div>
                  <div className="flex-1 min-w-0 flex items-center gap-1.5">
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 rounded-md px-1.5 py-0.5 flex-shrink-0">自分</span>
                    <span className="text-sm text-white truncate">{name}</span>
                  </div>
                  <button onClick={() => autoCalc(name)} className="text-[10px] text-slate-600 hover:text-emerald-400 transition-colors flex-shrink-0 px-1.5 py-1 rounded" aria-label={`${name}の点数を自動計算`}>自動</button>
                  <input
                    type="number"
                    aria-label="自分の点数"
                    value={myScore}
                    onChange={(e) => setMyScore(e.target.value)}
                    className="w-24 bg-transparent text-right text-white placeholder-slate-700 text-sm outline-none tabular-nums"
                    step={100}
                  />
                </div>
              )
            })()}

            {/* Opponents */}
            {opponents.map((opp, i) => {
              const rank = rankMap[opp.name] ?? i + 2
              return (
                <div key={i} className={`flex items-center gap-2 px-3 py-3 ${i < opponents.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
                  <div className="rank-badge text-xs flex-shrink-0" style={{ color: RANK_COLORS[rank - 1], background: RANK_BG[rank - 1] }}>{rank}</div>
                  <div className="flex-1 min-w-0">
                    <PlayerSelect
                      value={opp.name}
                      onChange={(v) => updateOpponent(i, 'name', v)}
                      players={players}
                    />
                  </div>
                  <button onClick={() => autoCalc(opp.name)} className="text-[10px] text-slate-600 hover:text-emerald-400 transition-colors flex-shrink-0 px-1.5 py-1 rounded" aria-label={`${opp.name}の点数を自動計算`}>自動</button>
                  <input
                    type="number"
                    aria-label={`相手${i + 1}の点数`}
                    value={opp.score}
                    onChange={(e) => updateOpponent(i, 'score', e.target.value)}
                    className="w-24 bg-transparent text-right text-white placeholder-slate-700 text-sm outline-none tabular-nums"
                    step={100}
                  />
                </div>
              )
            })}
          </div>

          {/* Sum check */}
          <div className={`mt-2 px-3 py-2 rounded-xl text-xs flex items-center justify-between ${sumOk ? 'bg-emerald-950/40 text-emerald-500 border border-emerald-900/40' : 'bg-red-950/40 text-red-400 border border-red-900/40'}`}>
            <span>合計: {totalScore.toLocaleString()}</span>
            <span>{sumOk ? `✓ 期待値 ${expectedSum.toLocaleString()}` : `差 ${sumDiff > 0 ? '+' : ''}${sumDiff.toLocaleString()} (期待値 ${expectedSum.toLocaleString()})`}</span>
          </div>
        </div>

        {/* Memo */}
        <div>
          <label htmlFor="edit-memo" className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">メモ（任意）</label>
          <textarea id="edit-memo" placeholder="コメント..." value={memo} onChange={(e) => setMemo(e.target.value)} rows={3} className="input-base resize-none" />
        </div>

        {/* Game settings */}
        <button
          onClick={() => setShowSettings((v) => !v)}
          aria-expanded={showSettings}
          aria-controls={settingsPanelId}
          className="w-full flex items-center justify-between px-4 py-3 bg-[#132038] border border-[#1e3554] rounded-xl text-slate-400 hover:text-slate-200 text-sm transition-colors"
        >
          <span>ゲーム設定</span>
          <span className="text-xs text-slate-600">{showSettings ? '▲' : '▼'}</span>
        </button>

        {showSettings && (
          <div id={settingsPanelId} className="surface-card p-4 space-y-4">
            <div>
              <p className="text-xs text-slate-500 mb-2">種別</p>
              <div className="flex gap-2" role="group" aria-label="種別">
                {(['hanchan', 'tonpuu'] as GameType[]).map((t) => (
                  <button key={t} onClick={() => setGameType(t)} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${gameType === t ? 'bg-emerald-700 text-white' : 'bg-[#0a1628] text-slate-400 hover:text-white border border-[#1e3554]'}`}>
                    {t === 'hanchan' ? '半荘' : '東風'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label htmlFor="edit-starting" className="text-xs text-slate-500 mb-1.5 block">配給点</label>
                <input id="edit-starting" type="number" value={startingScore} onChange={(e) => setStartingScore(Number(e.target.value))} className="input-base text-center" />
              </div>
              <div className="flex-1">
                <label htmlFor="edit-return" className="text-xs text-slate-500 mb-1.5 block">返し点</label>
                <input id="edit-return" type="number" value={returnScore} onChange={(e) => setReturnScore(Number(e.target.value))} className="input-base text-center" />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-2">ウマ</p>
              <div className="flex gap-2" role="group" aria-label="ウマ">
                {Object.keys(UMA_PRESETS).map((key) => (
                  <button key={key} onClick={() => setUmaKey(key)} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${umaKey === key ? 'bg-emerald-700 text-white' : 'bg-[#0a1628] text-slate-400 hover:text-white border border-[#1e3554]'}`}>
                    {key}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sticky save button */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-6 pt-3" style={{ background: 'linear-gradient(to top, #07101f 70%, transparent)' }}>
        <div className="max-w-lg mx-auto">
          <button onClick={save} disabled={!canSave || saving} className="btn-primary">
            {saving ? '保存中...' : '変更を保存'}
          </button>
        </div>
      </div>
    </div>
  )
}
