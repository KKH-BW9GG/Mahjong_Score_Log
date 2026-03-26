import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useRecords } from '../hooks/useData'
import type { GameRecord } from '../types'

function exportCSV(records: GameRecord[]) {
  const headers = ['record_id', 'date', 'game_type', 'location', 'community', 'memo', 'starting_score', 'return_score', 'uma', 'player_name', 'score', 'rank', 'profit']
  const rows: string[][] = []
  for (const r of records) {
    for (const p of r.results) {
      const profit = Math.round((p.score - r.returnScore) / 1000) + r.uma[p.rank - 1]
      rows.push([
        r.id, r.date, r.gameType, r.location, r.community ?? '', r.memo,
        String(r.startingScore), String(r.returnScore), r.uma.join('|'),
        p.playerName, String(p.score), String(p.rank), String(profit),
      ])
    }
  }
  const csv = [headers, ...rows].map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mahjong_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function calcTotal(score: number, returnScore: number, rank: number, uma: number[]) {
  return Math.round((score - returnScore) / 1000) + (uma[rank - 1] ?? 0)
}

function formatTotal(n: number) {
  return (n >= 0 ? '+' : '') + n
}

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c2f', '#475569']
const RANK_BG = ['#2d1f00', '#1a2535', '#2a1a08', '#141e2d']

function RecordCard({ record, onClick }: { record: GameRecord; onClick: () => void }) {
  const sorted = [...record.results].sort((a, b) => a.rank - b.rank)
  const dateStr = record.date.slice(5).replace('-', '/')  // MM/DD

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-[#132038] border border-[#1e3554] rounded-2xl p-4 active:scale-[0.98] transition-transform"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-300 text-sm font-medium">{dateStr}</span>
        <div className="flex items-center gap-2">
          {record.location && <span className="text-slate-500 text-xs truncate max-w-24">{record.location}</span>}
          <span className="text-xs text-slate-600 border border-slate-700 rounded px-1.5 py-0.5">
            {record.gameType === 'hanchan' ? '半荘' : '東風'}
          </span>
        </div>
      </div>
      <div className="space-y-1.5">
        {sorted.map((r) => {
          const total = calcTotal(r.score, record.returnScore, r.rank, record.uma)
          return (
            <div key={r.playerId} className="flex items-center gap-2">
              <div
                className="rank-badge"
                style={{ color: RANK_COLORS[r.rank - 1], background: RANK_BG[r.rank - 1] }}
              >
                {r.rank}
              </div>
              <span className="flex-1 text-sm text-white truncate">{r.playerName}</span>
              <span className="text-slate-500 text-xs tabular-nums">{r.score.toLocaleString()}</span>
              <span className={`text-sm tabular-nums w-12 text-right ${total >= 0 ? 'profit-positive' : 'profit-negative'}`}>
                {formatTotal(total)}
              </span>
            </div>
          )
        })}
      </div>
      {record.memo && <p className="mt-3 text-slate-500 text-xs line-clamp-1">{record.memo}</p>}
    </button>
  )
}

function formatMonthLabel(key: string) {
  const [y, m] = key.split('-')
  return `${y}年${parseInt(m)}月`
}

export default function HomePage() {
  const navigate = useNavigate()
  const { uid, loading: authLoading } = useAuth()
  const { records, loading: recordsLoading } = useRecords(uid)

  if (authLoading || recordsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 text-sm">読み込み中...</p>
      </div>
    )
  }

  // Group by month
  const grouped: Record<string, GameRecord[]> = {}
  for (const r of records) {
    const key = r.date.slice(0, 7)
    ;(grouped[key] ??= []).push(r)
  }
  const months = Object.keys(grouped).sort().reverse()

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 backdrop-blur border-b border-[#1e3554] z-10" style={{ background: 'rgba(8,15,30,0.95)' }}>
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-white">麻雀スコアログ</h1>
          {records.length > 0 && (
            <button
              onClick={() => exportCSV(records)}
              className="text-slate-500 hover:text-slate-300 transition-colors text-xs"
              title="CSVでエクスポート"
            >
              CSV↓
            </button>
          )}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4">
        {records.length === 0 ? (
          <div className="text-center pt-20 pb-8">
            <div className="text-5xl mb-4">🀄</div>
            <p className="text-slate-400 mb-2">まだ記録がありません</p>
            <p className="text-slate-600 text-sm">右下の ＋ ボタンから記録を追加しましょう</p>
          </div>
        ) : (
          <div className="space-y-6">
            {months.map((month) => (
              <div key={month}>
                <div className="flex items-center gap-2 px-1 pb-3">
                  <div className="w-0.5 h-3.5 bg-emerald-600 rounded-full flex-shrink-0" />
                  <span className="text-[11px] font-semibold tracking-widest uppercase text-slate-500">{formatMonthLabel(month)}</span>
                  <span className="text-[11px] text-slate-700 ml-auto">{grouped[month].length}局</span>
                </div>
                <div className="space-y-3">
                  {grouped[month].map((r) => (
                    <RecordCard key={r.id} record={r} onClick={() => navigate(`/record/${r.id}`)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <button
        onClick={() => navigate('/new')}
        className="fixed bottom-8 right-5 w-14 h-14 bg-emerald-500 hover:bg-emerald-400 rounded-full flex items-center justify-center text-white text-2xl font-light transition-colors active:scale-95"
        style={{ boxShadow: '0 4px 24px rgba(16,185,129,0.4)' }}
      >
        ＋
      </button>
    </div>
  )
}
