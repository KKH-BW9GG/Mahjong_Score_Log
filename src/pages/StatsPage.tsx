import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useRecords } from '../hooks/useData'
import { getMyName, saveMyName } from '../components/PlayerSelect'
import { computeMyStats } from '../lib/statsUtils'
import type { GameRecord } from '../types'
import type { StatsFilters } from '../lib/statsUtils'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return (n >= 0 ? '+' : '') + n.toLocaleString()
}

type Period = '1m' | '3m' | '6m' | '1y' | 'all'

function filterByPeriod(records: GameRecord[], period: Period): GameRecord[] {
  if (period === 'all') return records
  const months = { '1m': 1, '3m': 3, '6m': 6, '1y': 12 }[period]
  const now = new Date()
  const cutoff = new Date(now.getFullYear(), now.getMonth() - months + 1, 1)
  return records.filter((r) => new Date(r.date) >= cutoff)
}

const PERIOD_LABELS: Record<Period, string> = {
  '1m': '1ヶ月', '3m': '3ヶ月', '6m': '6ヶ月', '1y': '1年', all: '全期間',
}

const ALL_FILTERS: StatsFilters = { period: 'all', gameType: 'all', community: 'all' }

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c2f', '#475569']

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-0.5 h-3.5 bg-emerald-600 rounded-full flex-shrink-0" />
      <span className="text-[11px] font-semibold tracking-widest uppercase text-slate-500">{label}</span>
    </div>
  )
}

// ─── Monthly bar chart ────────────────────────────────────────────────────────

function MonthlyChart({ data }: { data: { month: string; profit: number; games: number }[] }) {
  const maxAbs = Math.max(...data.map((d) => Math.abs(d.profit)), 1)
  return (
    <div>
      <div className="relative h-28">
        <div className="absolute inset-x-0 top-1/2 border-t border-[#1e3554]" />
        <div className="absolute inset-0 flex items-stretch gap-0.5">
          {data.map((d) => {
            const ratio = Math.abs(d.profit) / maxAbs
            const heightPct = ratio * 44
            return (
              <div key={d.month} className="flex-1 relative" title={`${d.month}  ${d.games}局  ${d.profit >= 0 ? '+' : ''}${d.profit}`}>
                {d.profit > 0 && (
                  <div className="absolute left-0.5 right-0.5 rounded-t-sm" style={{ bottom: '50%', height: `${heightPct}%`, background: '#4ade80', opacity: 0.85 }} />
                )}
                {d.profit < 0 && (
                  <div className="absolute left-0.5 right-0.5 rounded-b-sm" style={{ top: '50%', height: `${heightPct}%`, background: '#fb7185', opacity: 0.85 }} />
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex gap-0.5 mt-1">
        {data.map((d, i) => (
          <div key={d.month} className="flex-1 text-center">
            <span className="text-[8px] text-slate-600">{i % 3 === 0 ? d.month.slice(5) : ''}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Tab components ───────────────────────────────────────────────────────────

function TabGraph({ myName, records }: { myName: string; records: GameRecord[] }) {
  const stats = computeMyStats(myName, records, ALL_FILTERS)
  if (stats.totalGames === 0) return <EmptyState />
  return (
    <div className="space-y-6">
      <div>
        <SectionHeader label="月別収支（直近12ヶ月）" />
        <div className="surface-card p-4">
          <MonthlyChart data={stats.monthlyProfits} />
        </div>
      </div>
    </div>
  )
}

function TabRank({ myName, records }: { myName: string; records: GameRecord[] }) {
  const stats = computeMyStats(myName, records, ALL_FILTERS)
  if (stats.totalGames === 0) return <EmptyState />
  return (
    <div className="space-y-6">
      <div>
        <SectionHeader label="順位分布" />
        <div className="surface-card p-4 space-y-2.5">
          {RANK_COLORS.map((color, i) => {
            const count = stats.rankCounts[i]
            const pct = stats.totalGames ? Math.round((count / stats.totalGames) * 100) : 0
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-bold w-5 text-center flex-shrink-0" style={{ color }}>{i + 1}位</span>
                <div className="flex-1 bg-[#0a1628] rounded-full h-5 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(pct, pct > 0 ? 3 : 0)}%`, background: color, opacity: 0.8 }} />
                </div>
                <div className="text-xs tabular-nums text-slate-400 w-16 text-right flex-shrink-0">{count}回 ({pct}%)</div>
              </div>
            )
          })}
        </div>
      </div>
      <div>
        <SectionHeader label="記録" />
        <div className="surface-card overflow-hidden">
          {[
            { label: '最高生点', value: stats.bestScore.toLocaleString(), color: '#4ade80' },
            { label: '最低生点', value: stats.worstScore.toLocaleString(), color: '#fb7185' },
            { label: '最長連続トップ', value: `${stats.maxWinStreak}連` },
            { label: '最長連続ラス', value: `${stats.maxLoseStreak}連` },
          ].map(({ label, value, color }, i, arr) => (
            <div key={label} className={`flex items-center justify-between px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
              <span className="text-sm text-slate-400">{label}</span>
              <span className="text-sm font-bold tabular-nums" style={{ color: color ?? '#f0f4ff' }}>{value}</span>
            </div>
          ))}
        </div>
        {stats.currentStreak.type !== 'none' && (
          <div className={`mt-2 px-3 py-2 rounded-xl text-xs flex items-center gap-2 ${stats.currentStreak.type === 'win' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40' : 'bg-red-950/40 text-red-400 border border-red-900/40'}`}>
            <span className="font-semibold">{stats.currentStreak.type === 'win' ? '連続トップ中' : '連続ラス中'}</span>
            <span>{stats.currentStreak.count}連続</span>
          </div>
        )}
      </div>
      <div>
        <SectionHeader label="種別成績" />
        <div className="grid grid-cols-2 gap-3">
          {(['hanchan', 'tonpuu'] as const).map((gt) => {
            const s = stats.gameTypeStats[gt]
            return (
              <div key={gt} className="surface-card p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-300">{gt === 'hanchan' ? '半荘' : '東風'}</p>
                {s.games === 0 ? (
                  <p className="text-xs text-slate-600">記録なし</p>
                ) : (
                  <div className="space-y-1.5">
                    {[
                      { label: '対局数', value: `${s.games}局` },
                      { label: 'トップ率', value: `${s.winRate}%`, color: s.winRate >= 25 ? '#4ade80' : undefined },
                      { label: '平均順位', value: s.avgRank.toFixed(2) },
                      { label: '収支', value: fmt(s.profit), color: s.profit >= 0 ? '#4ade80' : '#fb7185' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="flex justify-between text-xs">
                        <span className="text-slate-500">{label}</span>
                        <span className="tabular-nums" style={{ color: color ?? '#f0f4ff' }}>{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function TabOpponent({ myName, records }: { myName: string; records: GameRecord[] }) {
  const stats = computeMyStats(myName, records, ALL_FILTERS)
  const [selected, setSelected] = useState('')
  const opponents = Object.keys(stats.headToHead).sort()
  const data = selected ? stats.headToHead[selected] : null

  if (opponents.length === 0) return <EmptyState />

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 flex-wrap">
        {opponents.map((name) => (
          <button
            key={name}
            onClick={() => setSelected(selected === name ? '' : name)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${selected === name ? 'bg-emerald-700 text-white' : 'bg-[#132038] text-slate-400 hover:text-white border border-[#1e3554]'}`}
          >
            {name}
          </button>
        ))}
      </div>
      {data && (
        <div className="surface-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#1e3554]/60">
            <span className="text-xs text-slate-500">{selected}と同卓したときの自分の成績</span>
          </div>
          {[
            { label: '同卓数', value: `${data.total}局`, color: undefined },
            { label: '相手より上位', value: `${data.wins}回 (${Math.round(data.wins / data.total * 100)}%)`, color: data.wins / data.total >= 0.5 ? '#4ade80' : '#fb7185' },
            { label: '平均順位', value: data.myAvgRank.toFixed(2), color: data.myAvgRank <= 2.5 ? '#4ade80' : data.myAvgRank >= 3 ? '#fb7185' : undefined },
            { label: '収支合計', value: fmt(data.myProfit), color: data.myProfit >= 0 ? '#4ade80' : '#fb7185' },
          ].map(({ label, value, color }, i, arr) => (
            <div key={label} className={`flex items-center justify-between px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
              <span className="text-sm text-slate-400">{label}</span>
              <span className="text-sm font-bold tabular-nums" style={{ color: color ?? '#f0f4ff' }}>{value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TabVenue({ myName, records }: { myName: string; records: GameRecord[] }) {
  const stats = computeMyStats(myName, records, ALL_FILTERS)
  if (stats.venueStats.length === 0) return <EmptyState message="場所を記録すると表示されます" />
  return (
    <div className="surface-card overflow-hidden">
      {stats.venueStats.map((v, i, arr) => (
        <div key={v.location} className={`px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm text-white font-medium truncate">{v.location}</span>
            <span className="text-xs text-slate-500 ml-2 flex-shrink-0">{v.games}局</span>
          </div>
          <div className="flex gap-4 text-xs text-slate-500">
            <span>トップ率 <span className="text-slate-300">{v.winRate}%</span></span>
            <span>平均 <span className="text-slate-300">{v.avgRank.toFixed(2)}</span></span>
            <span>収支 <span className="tabular-nums" style={{ color: v.profit >= 0 ? '#4ade80' : '#fb7185' }}>{fmt(v.profit)}</span></span>
          </div>
        </div>
      ))}
    </div>
  )
}

function TabGroup({ myName, records }: { myName: string; records: GameRecord[] }) {
  const communities = [...new Set(records.map((r) => r.community ?? '').filter(Boolean))]
  if (communities.length === 0) return <EmptyState message="グループを記録すると表示されます" />

  return (
    <div className="surface-card overflow-hidden">
      {communities.map((c, i, arr) => {
        const filtered = records.filter((r) => (r.community ?? '') === c)
        const stats = computeMyStats(myName, filtered, ALL_FILTERS)
        return (
          <div key={c} className={`px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#1e3554]/60' : ''}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-white font-medium">{c}</span>
              <span className="text-xs text-slate-500">{stats.totalGames}局</span>
            </div>
            {stats.totalGames > 0 && (
              <div className="flex gap-4 text-xs text-slate-500">
                <span>トップ率 <span className="text-slate-300">{stats.winRate}%</span></span>
                <span>平均 <span className="text-slate-300">{stats.avgRank.toFixed(2)}</span></span>
                <span>収支 <span className="tabular-nums" style={{ color: stats.totalProfit >= 0 ? '#4ade80' : '#fb7185' }}>{fmt(stats.totalProfit)}</span></span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function EmptyState({ message = '記録がありません' }: { message?: string }) {
  return (
    <div className="surface-card p-8 text-center">
      <p className="text-slate-500 text-sm">{message}</p>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

type TabKey = 'graph' | 'rank' | 'opponent' | 'venue' | 'group'
const TABS: { key: TabKey; label: string }[] = [
  { key: 'graph', label: 'グラフ' },
  { key: 'rank', label: '順位' },
  { key: 'opponent', label: '対戦相手' },
  { key: 'venue', label: '場所' },
  { key: 'group', label: 'グループ' },
]

export default function StatsPage() {
  const { uid, loading: authLoading } = useAuth()
  const { records, loading: recordsLoading } = useRecords(uid)
  const [myName, setMyName] = useState(getMyName)
  const [nameInput, setNameInput] = useState('')
  const [period, setPeriod] = useState<Period>('3m')
  const [activeTab, setActiveTab] = useState<TabKey>('graph')

  if (authLoading || recordsLoading) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-slate-500 text-sm">読み込み中...</p></div>
  }

  // All-time stats (not period-filtered)
  const allTimeStats = myName ? computeMyStats(myName, records, ALL_FILTERS) : null

  // Period-filtered stats
  const periodRecords = filterByPeriod(records, period)
  const periodStats = myName ? computeMyStats(myName, periodRecords, ALL_FILTERS) : null

  function handleSaveName() {
    const n = nameInput.trim()
    if (!n) return
    saveMyName(n)
    setMyName(n)
  }

  return (
    <div className="min-h-screen" style={{ background: '#07101f' }}>
      <header className="sticky top-0 backdrop-blur border-b border-[#1e3554] z-10" style={{ background: 'rgba(7,16,31,0.95)' }}>
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <h1 className="text-base font-semibold text-white tracking-wide">統計</h1>
          {myName && <span className="ml-auto text-xs text-slate-500 truncate max-w-24">{myName}</span>}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">
        {/* MyName prompt */}
        {!myName ? (
          <div className="surface-card p-5 text-center space-y-3">
            <p className="text-white text-sm font-medium">自分の名前を設定してください</p>
            <p className="text-slate-500 text-xs leading-relaxed">記録に含まれるあなたのプレイヤー名を入力すると統計が表示されます</p>
            <div className="flex gap-2 pt-1">
              <input type="text" value={nameInput} onChange={(e) => setNameInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveName()} placeholder="例：山田太郎" className="input-base flex-1 text-sm" />
              <button onClick={handleSaveName} disabled={!nameInput.trim()} className="btn-primary px-4 disabled:opacity-40" style={{ width: 'auto', paddingTop: 0, paddingBottom: 0 }}>設定</button>
            </div>
          </div>
        ) : (
          <>
            {/* Period selector */}
            <div className="flex gap-1.5">
              {(['1m', '3m', '6m', '1y', 'all'] as Period[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${period === p ? 'bg-emerald-700 text-white' : 'bg-[#132038] text-slate-400 hover:text-white border border-[#1e3554]'}`}
                >
                  {PERIOD_LABELS[p]}
                </button>
              ))}
            </div>

            {/* 4 stat boxes */}
            <div className="grid grid-cols-2 gap-3">
              {/* 通算収支 */}
              <div className="surface-card p-4">
                <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-1">通算収支</p>
                <p className="text-2xl font-black tabular-nums" style={{ color: (allTimeStats?.totalProfit ?? 0) >= 0 ? '#4ade80' : '#fb7185' }}>
                  {allTimeStats ? fmt(allTimeStats.totalProfit) : '—'}
                </p>
              </div>
              {/* 期間収支 */}
              <div className="surface-card p-4">
                <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-1">{PERIOD_LABELS[period]}収支</p>
                <p className="text-2xl font-black tabular-nums" style={{ color: (periodStats?.totalProfit ?? 0) >= 0 ? '#4ade80' : '#fb7185' }}>
                  {periodStats ? fmt(periodStats.totalProfit) : '—'}
                </p>
              </div>
              {/* 通算トップ率 */}
              <div className="surface-card p-4">
                <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-1">通算トップ率</p>
                <p className="text-2xl font-black" style={{ color: (allTimeStats?.winRate ?? 0) >= 25 ? '#4ade80' : '#f0f4ff' }}>
                  {allTimeStats ? `${allTimeStats.winRate}%` : '—'}
                </p>
                {allTimeStats && <p className="text-[10px] text-slate-600 mt-0.5">{allTimeStats.totalGames}局</p>}
              </div>
              {/* 期間トップ率 */}
              <div className="surface-card p-4">
                <p className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 mb-1">{PERIOD_LABELS[period]}トップ率</p>
                <p className="text-2xl font-black" style={{ color: (periodStats?.winRate ?? 0) >= 25 ? '#4ade80' : '#f0f4ff' }}>
                  {periodStats ? `${periodStats.winRate}%` : '—'}
                </p>
                {periodStats && <p className="text-[10px] text-slate-600 mt-0.5">{periodStats.totalGames}局</p>}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#1e3554]">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`flex-1 py-2.5 text-xs font-medium transition-colors ${activeTab === t.key ? 'text-emerald-400 border-b-2 border-emerald-500 -mb-px' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div>
              {activeTab === 'graph' && <TabGraph myName={myName} records={records} />}
              {activeTab === 'rank' && <TabRank myName={myName} records={records} />}
              {activeTab === 'opponent' && <TabOpponent myName={myName} records={records} />}
              {activeTab === 'venue' && <TabVenue myName={myName} records={records} />}
              {activeTab === 'group' && <TabGroup myName={myName} records={records} />}
            </div>

            {/* Reset */}
            <div className="pt-2 text-center pb-4">
              <button onClick={() => { saveMyName(''); setMyName('') }} className="text-xs text-slate-600 hover:text-slate-400 transition-colors">
                自分の名前を変更する
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
