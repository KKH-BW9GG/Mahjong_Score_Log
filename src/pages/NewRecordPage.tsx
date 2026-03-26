import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useRecords, usePlayers } from '../hooks/useData'
import { PlayerSelect, getMyName } from '../components/PlayerSelect'
import { loadGameSettings, saveGameSettings } from '../lib/gameSettings'
import { calcTotal } from '../lib/statsUtils'
import type { GameType, Uma, PlayerResult, GameRecord } from '../types'

// ─── Constants ────────────────────────────────────────────────────────────────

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

function today() {
  return new Date().toISOString().slice(0, 10)
}

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c2f', '#475569']
const RANK_BG = ['#2d1f00', '#1a2535', '#2a1a08', '#141e2d']

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepBar({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3].map((s) => (
        <div
          key={s}
          className="h-1 rounded-full transition-all duration-300"
          style={{
            flex: s === step ? 2 : 1,
            background: s <= step ? '#22d3a8' : '#1e3554',
          }}
        />
      ))}
    </div>
  )
}

// ─── Step 1: Game settings ────────────────────────────────────────────────────

interface Step1Props {
  gameType: GameType
  startingScore: number
  returnScore: number
  umaKey: string
  date: string
  location: string
  community: string
  recentRecords: GameRecord[]
  setGameType: (v: GameType) => void
  setStartingScore: (v: number) => void
  setReturnScore: (v: number) => void
  setUmaKey: (v: string) => void
  setDate: (v: string) => void
  setLocation: (v: string) => void
  setCommunity: (v: string) => void
  allRecords: GameRecord[]
  onNext: () => void
}

function Step1({ gameType, startingScore, returnScore, umaKey, date, location, community,
  recentRecords, setGameType, setStartingScore, setReturnScore, setUmaKey,
  setDate, setLocation, setCommunity, allRecords, onNext }: Step1Props) {

  function applyRecord(r: GameRecord) {
    setGameType(r.gameType)
    setStartingScore(r.startingScore)
    setReturnScore(r.returnScore)
    setUmaKey(umaToKey(r.uma))
  }

  const communities = [...new Set(allRecords.map((r) => r.community ?? '').filter(Boolean))]

  return (
    <div className="space-y-5">
      {/* Previous record shortcuts */}
      {recentRecords.length > 0 && (
        <div>
          <p className="text-xs text-slate-500 mb-2">前回の設定をコピー</p>
          <div className="flex flex-col gap-2">
            {recentRecords.map((r) => (
              <button
                key={r.id}
                onClick={() => applyRecord(r)}
                className="w-full flex items-center gap-3 px-3 py-2.5 bg-[#0a1628] border border-[#1e3554] rounded-xl text-left hover:border-emerald-800 transition-colors"
              >
                <span className="text-xs text-slate-500 flex-shrink-0">{r.date.slice(5).replace('-', '/')}</span>
                <span className="text-xs text-slate-300">{r.gameType === 'hanchan' ? '半荘' : '東風'}</span>
                <span className="text-xs text-slate-500">配給点{r.startingScore.toLocaleString()}</span>
                <span className="text-xs text-slate-500">ウマ{umaToKey(r.uma)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Date */}
      <div>
        <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">日付</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-base" />
      </div>

      {/* Location */}
      <div>
        <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">場所（任意）</label>
        <input type="text" placeholder="例：自宅、雀荘名" value={location} onChange={(e) => setLocation(e.target.value)} className="input-base" />
      </div>

      {/* Community */}
      <div>
        <label className="text-xs text-slate-500 uppercase tracking-widest mb-1.5 block">グループ（任意）</label>
        <input
          type="text"
          list="community-list-new"
          placeholder="例：大学の友人、職場"
          value={community}
          onChange={(e) => setCommunity(e.target.value)}
          className="input-base"
        />
        <datalist id="community-list-new">
          {communities.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>

      {/* Game type */}
      <div>
        <label className="text-xs text-slate-500 mb-2 block">種別</label>
        <div className="flex gap-2">
          {(['hanchan', 'tonpuu'] as GameType[]).map((t) => (
            <button
              key={t}
              onClick={() => setGameType(t)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${gameType === t ? 'bg-emerald-700 text-white' : 'bg-[#0a1628] text-slate-400 hover:text-white border border-[#1e3554]'}`}
            >
              {t === 'hanchan' ? '半荘' : '東風'}
            </button>
          ))}
        </div>
      </div>

      {/* Scores */}
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1.5 block">配給点</label>
          <input type="number" value={startingScore} onChange={(e) => setStartingScore(Number(e.target.value))} className="input-base text-center" />
        </div>
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1.5 block">返し点</label>
          <input type="number" value={returnScore} onChange={(e) => setReturnScore(Number(e.target.value))} className="input-base text-center" />
        </div>
      </div>

      {/* Uma */}
      <div>
        <label className="text-xs text-slate-500 mb-2 block">ウマ</label>
        <div className="flex gap-2">
          {Object.keys(UMA_PRESETS).map((key) => (
            <button
              key={key}
              onClick={() => setUmaKey(key)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${umaKey === key ? 'bg-emerald-700 text-white' : 'bg-[#0a1628] text-slate-400 hover:text-white border border-[#1e3554]'}`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <button onClick={onNext} className="btn-primary">次へ</button>
    </div>
  )
}

// ─── Step 2: Members ──────────────────────────────────────────────────────────

interface Step2Props {
  myName: string
  opponents: string[]
  playerCount: number
  players: import('../types').KnownPlayer[]
  setOpponents: (v: string[]) => void
  setPlayerCount: (v: number) => void
  onNext: () => void
  onBack: () => void
}

function Step2({ myName, opponents, playerCount, players, setOpponents, setPlayerCount, onNext, onBack }: Step2Props) {
  const opponentCount = playerCount - 1

  function updateOpponent(i: number, v: string) {
    const next = [...opponents]
    next[i] = v
    setOpponents(next)
  }

  const canNext = opponents.slice(0, opponentCount).some((o) => o.trim())

  return (
    <div className="space-y-5">
      {/* Player count toggle */}
      <div>
        <label className="text-xs text-slate-500 uppercase tracking-widest mb-2 block">人数</label>
        <div className="flex gap-2">
          {[3, 4].map((n) => (
            <button
              key={n}
              onClick={() => setPlayerCount(n)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${playerCount === n ? 'bg-emerald-700 text-white' : 'bg-[#0a1628] text-slate-400 hover:text-white border border-[#1e3554]'}`}
            >
              {n}人打ち
            </button>
          ))}
        </div>
      </div>

      {/* Self (fixed) */}
      <div className="surface-card overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#1e3554]/60">
          <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 rounded-md px-1.5 py-0.5 flex-shrink-0">自分</span>
          <span className="text-white text-sm font-medium flex-1">{myName || '（未設定）'}</span>
          <span className="text-xs text-slate-600">固定</span>
        </div>

        {/* Opponents */}
        {Array.from({ length: opponentCount }).map((_, i) => (
          <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i < opponentCount - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
            <span className="text-xs text-slate-600 w-8 flex-shrink-0">相手{i + 1}</span>
            <PlayerSelect
              value={opponents[i] ?? ''}
              onChange={(v) => updateOpponent(i, v)}
              players={players}
            />
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3.5 rounded-2xl bg-[#0a1628] text-slate-400 border border-[#1e3554] text-sm font-medium">戻る</button>
        <button onClick={onNext} disabled={!canNext} className="flex-[2] btn-primary disabled:opacity-40" style={{ width: 'auto' }}>次へ</button>
      </div>
    </div>
  )
}

// ─── Step 3: Scores ───────────────────────────────────────────────────────────

interface Step3Props {
  myName: string
  opponents: string[]
  playerCount: number
  startingScore: number
  returnScore: number
  scores: Record<string, string>
  setScores: (v: Record<string, string>) => void
  saving: boolean
  onSave: () => void
  onBack: () => void
}

function Step3({ myName, opponents, playerCount, startingScore, scores, setScores, saving, onSave, onBack }: Step3Props) {
  const opponentCount = playerCount - 1
  const allPlayers = [myName, ...opponents.slice(0, opponentCount).filter((o) => o.trim())]

  function setScore(name: string, v: string) {
    setScores({ ...scores, [name]: v })
  }

  function autoCalc(targetName: string) {
    const others = allPlayers.filter((p) => p !== targetName)
    const othersSum = others.reduce((s, p) => s + (Number(scores[p]) || startingScore), 0)
    const val = startingScore * allPlayers.length - othersSum
    setScores({ ...scores, [targetName]: String(val) })
  }

  // Live rank
  const withScores = allPlayers.map((name) => ({
    name,
    score: Number(scores[name] ?? startingScore),
  }))
  const sorted = [...withScores].sort((a, b) => b.score - a.score)
  const rankMap: Record<string, number> = {}
  sorted.forEach((p, i) => { rankMap[p.name] = i + 1 })

  const totalScore = allPlayers.reduce((s, p) => s + (Number(scores[p] ?? startingScore)), 0)
  const expectedSum = startingScore * allPlayers.length
  const diff = totalScore - expectedSum
  const sumOk = Math.abs(diff) <= 1000

  const canSave = allPlayers.length >= 2

  return (
    <div className="space-y-4">
      <div className="surface-card overflow-hidden">
        {allPlayers.map((name, i) => {
          const score = scores[name] ?? String(startingScore)
          const rank = rankMap[name]
          const isMe = name === myName
          return (
            <div key={name} className={`flex items-center gap-2 px-3 py-3 ${i < allPlayers.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
              <div
                className="rank-badge text-xs flex-shrink-0"
                style={{ color: RANK_COLORS[rank - 1], background: RANK_BG[rank - 1] }}
              >
                {rank}
              </div>
              <div className="flex-1 min-w-0 flex items-center gap-1.5">
                {isMe && (
                  <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 rounded-md px-1.5 py-0.5 flex-shrink-0">自分</span>
                )}
                <span className="text-sm text-white truncate">{name}</span>
              </div>
              <button
                onClick={() => autoCalc(name)}
                className="text-[10px] text-slate-600 hover:text-emerald-400 transition-colors flex-shrink-0 px-1.5 py-1 rounded"
                title="自動計算"
              >
                自動
              </button>
              <input
                type="number"
                value={score}
                onChange={(e) => setScore(name, e.target.value)}
                className="w-24 bg-transparent text-right text-white placeholder-slate-700 text-sm outline-none tabular-nums"
                step={100}
              />
            </div>
          )
        })}
      </div>

      {/* Sum check */}
      <div className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between ${sumOk ? 'bg-emerald-950/40 text-emerald-500 border border-emerald-900/40' : 'bg-red-950/40 text-red-400 border border-red-900/40'}`}>
        <span>合計: {totalScore.toLocaleString()}</span>
        <span>{sumOk ? `✓ 期待値 ${expectedSum.toLocaleString()}` : `差 ${diff > 0 ? '+' : ''}${diff.toLocaleString()} (期待値 ${expectedSum.toLocaleString()})`}</span>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3.5 rounded-2xl bg-[#0a1628] text-slate-400 border border-[#1e3554] text-sm font-medium">戻る</button>
        <button onClick={onSave} disabled={!canSave || saving} className="flex-[2] btn-primary disabled:opacity-40" style={{ width: 'auto' }}>
          {saving ? '保存中...' : '記録する'}
        </button>
      </div>
    </div>
  )
}

// ─── Step 4: Result summary ───────────────────────────────────────────────────

interface ResultData {
  myRank: number
  myScore: number
  myProfit: number
  recentAvg: number | null
  gameType: GameType
}

function Step4({ result, onHome, onAgain }: { result: ResultData; onHome: () => void; onAgain: () => void }) {
  const rankLabels = ['', '1位 トップ', '2位', '3位', '4位 ラス']
  const rankColors = ['', '#fbbf24', '#94a3b8', '#cd7c2f', '#475569']
  const isGood = result.myRank <= 2

  const diff = result.recentAvg !== null ? result.myProfit - result.recentAvg : null

  return (
    <div className="space-y-5">
      <div className="surface-card p-6 text-center space-y-4">
        <p className="text-sm text-slate-500">{result.gameType === 'hanchan' ? '半荘' : '東風'}の結果</p>

        {/* Rank */}
        <div>
          <p className="text-5xl font-black mb-1" style={{ color: rankColors[result.myRank] }}>
            {rankLabels[result.myRank]}
          </p>
          <p className="text-slate-500 text-sm">{result.myScore.toLocaleString()}点</p>
        </div>

        {/* Profit */}
        <div
          className="text-3xl font-black tabular-nums"
          style={{ color: result.myProfit >= 0 ? '#4ade80' : '#fb7185' }}
        >
          {result.myProfit >= 0 ? '+' : ''}{result.myProfit}
          <span className="text-base font-medium text-slate-400 ml-1">千点</span>
        </div>

        {/* Comparison */}
        {diff !== null && (
          <p className={`text-sm ${diff >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            直近5局平均より{diff >= 0 ? '+' : ''}{Math.round(diff * 10) / 10}千点
          </p>
        )}

        {!isGood && result.myRank === 1 && (
          <p className="text-emerald-400 text-sm font-medium">トップおめでとう！</p>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={onHome} className="flex-1 py-3.5 rounded-2xl bg-[#0a1628] text-slate-300 border border-[#1e3554] text-sm font-medium">ホームへ</button>
        <button onClick={onAgain} className="flex-1 btn-primary" style={{ width: 'auto' }}>もう1局</button>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function NewRecordPage() {
  const navigate = useNavigate()
  const { uid } = useAuth()
  const { records, addRecord } = useRecords(uid)
  const { players, addPlayer } = usePlayers(uid)
  const myName = getMyName()

  const savedSettings = loadGameSettings()
  const recentRecords = records.slice(0, 2)

  // Step
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  // Step 1
  const [date, setDate] = useState(today())
  const [location, setLocation] = useState('')
  const [community, setCommunity] = useState('')
  const [gameType, setGameType] = useState<GameType>(savedSettings.gameType)
  const [startingScore, setStartingScore] = useState(savedSettings.startingScore)
  const [returnScore, setReturnScore] = useState(savedSettings.returnScore)
  const [umaKey, setUmaKey] = useState(savedSettings.umaKey)

  // Step 2
  const [playerCount, setPlayerCount] = useState(4)
  const [opponents, setOpponents] = useState<string[]>(['', '', ''])

  // Step 3
  const [scores, setScores] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // Step 4
  const [result, setResult] = useState<ResultData | null>(null)

  const opponentCount = playerCount - 1
  const activePlayers = [myName, ...opponents.slice(0, opponentCount).filter((o) => o.trim())]

  function handleStep1Next() {
    saveGameSettings({ gameType, startingScore, returnScore, umaKey })
    setStep(2)
  }

  function handleStep2Next() {
    // Initialize scores with startingScore
    const init: Record<string, string> = {}
    activePlayers.forEach((p) => { init[p] = String(startingScore) })
    setScores(init)
    setStep(3)
  }

  async function handleSave() {
    if (!uid || saving) return
    setSaving(true)
    try {
      const toSave = activePlayers.map((name) => ({
        name,
        score: Number(scores[name] ?? startingScore),
      })).sort((a, b) => b.score - a.score)

      const uma = UMA_PRESETS[umaKey]
      const results: PlayerResult[] = await Promise.all(
        toSave.map(async (p, rank) => {
          const existing = players.find((kp) => kp.name.toLowerCase() === p.name.toLowerCase())
          const playerId = existing ? existing.id : (await addPlayer(p.name)).id
          return { playerId, playerName: p.name, score: p.score, rank: rank + 1 }
        }),
      )

      await addRecord({
        date,
        location: location.trim(),
        community: community.trim(),
        memo: '',
        gameType,
        startingScore,
        returnScore,
        uma,
        results,
      })

      // Compute result summary
      const myResult = results.find((r) => r.playerName === myName)!
      const myProfit = calcTotal(myResult.score, returnScore, myResult.rank, uma)

      // Recent avg (last 5 games)
      const myPastRecords = records.slice(0, 5).filter((r) =>
        r.results.some((p) => p.playerName.toLowerCase() === myName.toLowerCase())
      )
      const recentAvg = myPastRecords.length >= 2
        ? myPastRecords.reduce((s, r) => {
            const me = r.results.find((p) => p.playerName.toLowerCase() === myName.toLowerCase())!
            return s + calcTotal(me.score, r.returnScore, me.rank, r.uma)
          }, 0) / myPastRecords.length
        : null

      setResult({ myRank: myResult.rank, myScore: myResult.score, myProfit, recentAvg, gameType })
      setStep(4)
    } finally {
      setSaving(false)
    }
  }

  function handleAgain() {
    setStep(1)
    setDate(today())
    setLocation('')
    setCommunity('')
    setScores({})
    setResult(null)
  }

  const stepLabels = ['ゲーム設定', 'メンバー', '点数入力']

  return (
    <div className="min-h-screen pb-8" style={{ background: '#07101f' }}>
      <header
        className="sticky top-0 backdrop-blur border-b border-[#1e3554] z-10"
        style={{ background: 'rgba(7,16,31,0.95)' }}
      >
        <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => step === 1 ? navigate('/') : setStep((s) => (s - 1) as 1 | 2 | 3)}
              className="text-slate-500 hover:text-white text-sm transition-colors"
              aria-label="戻る"
            >
              ← 戻る
            </button>
            <h1 className="text-base font-semibold text-white tracking-wide">
              {step === 4 ? '記録完了' : stepLabels[step - 1]}
            </h1>
          </div>
          {step < 4 && <StepBar step={step} />}
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-5">
        {step === 1 && (
          <Step1
            gameType={gameType} startingScore={startingScore} returnScore={returnScore}
            umaKey={umaKey} date={date} location={location} community={community}
            recentRecords={recentRecords} allRecords={records}
            setGameType={setGameType} setStartingScore={setStartingScore}
            setReturnScore={setReturnScore} setUmaKey={setUmaKey}
            setDate={setDate} setLocation={setLocation} setCommunity={setCommunity}
            onNext={handleStep1Next}
          />
        )}
        {step === 2 && (
          <Step2
            myName={myName} opponents={opponents} playerCount={playerCount} players={players}
            setOpponents={setOpponents} setPlayerCount={setPlayerCount}
            onNext={handleStep2Next} onBack={() => setStep(1)}
          />
        )}
        {step === 3 && (
          <Step3
            myName={myName} opponents={opponents} playerCount={playerCount}
            startingScore={startingScore} returnScore={returnScore}
            scores={scores} setScores={setScores}
            saving={saving} onSave={handleSave} onBack={() => setStep(2)}
          />
        )}
        {step === 4 && result && (
          <Step4 result={result} onHome={() => navigate('/')} onAgain={handleAgain} />
        )}
      </div>
    </div>
  )
}
