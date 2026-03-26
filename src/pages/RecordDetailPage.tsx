import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useRecords } from '../hooks/useData'

const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c2f', '#475569']
const RANK_BG    = ['#2d1f00', '#1a2535', '#2a1a08', '#141e2d']

function calcTotal(score: number, returnScore: number, rank: number, uma: [number, number, number, number]) {
  return Math.round((score - returnScore) / 1000) + uma[rank - 1]
}

function formatTotal(n: number) {
  return (n >= 0 ? '+' : '') + n + '千点'
}

export default function RecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { uid, loading: authLoading } = useAuth()
  const { records, loading: recordsLoading, deleteRecord } = useRecords(uid)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (authLoading || recordsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500 text-sm">読み込み中...</p>
      </div>
    )
  }

  const record = records.find((r) => r.id === id)

  if (!record) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center px-6">
        <div>
          <p className="text-slate-400 mb-4">記録が見つかりません</p>
          <button onClick={() => navigate('/')} className="text-emerald-400 text-sm">
            ← ホームへ戻る
          </button>
        </div>
      </div>
    )
  }

  async function handleDelete() {
    await deleteRecord(id!)
    navigate('/')
  }

  const sorted = [...record.results].sort((a, b) => a.rank - b.rank)

  return (
    <div className="min-h-screen pb-10">
      {/* Header */}
      <header className="sticky top-0 backdrop-blur border-b border-[#1e3554] z-10" style={{ background: 'rgba(8,15,30,0.95)' }}>
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-white text-sm">
            ← 戻る
          </button>
          <h1 className="text-base font-semibold text-white">記録詳細</h1>
          <button
            onClick={() => navigate(`/edit/${id}`)}
            className="ml-auto text-slate-400 hover:text-white text-sm px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 transition-colors"
          >
            編集
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">
        {/* Meta */}
        <div className="flex flex-wrap gap-3 text-sm text-slate-400">
          <span>{record.date.replace(/-/g, '/')}</span>
          {record.location && <span>📍 {record.location}</span>}
          <span>{record.gameType === 'hanchan' ? '半荘' : '東風'}</span>
        </div>

        {/* Results table */}
        <div className="surface-card overflow-hidden">
          {/* Table header */}
          <div className="flex items-center px-4 py-2.5 border-b border-slate-700/50">
            <div className="w-10" />
            <div className="flex-1 text-xs text-slate-500">プレイヤー</div>
            <div className="w-20 text-right text-xs text-slate-500">点数</div>
            <div className="w-16 text-right text-xs text-slate-500">ウマ</div>
            <div className="w-20 text-right text-xs text-slate-500">精算</div>
          </div>

          {sorted.map((r) => {
            const uma = record.uma[r.rank - 1]
            const total = calcTotal(r.score, record.returnScore, r.rank, record.uma)
            return (
              <div
                key={r.playerId}
                className="flex items-center px-4 py-3 border-b border-slate-700/30 last:border-0"
              >
                <div className="w-10">
                  <div
                    className="rank-badge text-xs"
                    style={{ color: RANK_COLORS[r.rank - 1], background: RANK_BG[r.rank - 1] }}
                  >
                    {r.rank}
                  </div>
                </div>
                <div className="flex-1 text-white text-sm font-medium">{r.playerName}</div>
                <div className="w-20 text-right text-slate-300 text-sm tabular-nums">
                  {r.score.toLocaleString()}
                </div>
                <div className="w-16 text-right text-slate-400 text-sm tabular-nums">
                  {uma >= 0 ? '+' : ''}{uma}
                </div>
                <div
                  className="w-20 text-right text-sm font-semibold tabular-nums"
                  style={{ color: total >= 0 ? '#34d399' : '#f87171' }}
                >
                  {formatTotal(total)}
                </div>
              </div>
            )
          })}
        </div>

        {/* Settings summary */}
        <div className="text-xs text-slate-600 flex gap-4">
          <span>配給点 {record.startingScore.toLocaleString()}</span>
          <span>返し点 {record.returnScore.toLocaleString()}</span>
          <span>ウマ [{record.uma.join(', ')}]</span>
        </div>

        {/* Memo */}
        {record.memo && (
          <div className="bg-[#132038] rounded-2xl p-4">
            <p className="text-xs text-slate-500 mb-1">メモ</p>
            <p className="text-slate-200 text-sm whitespace-pre-wrap">{record.memo}</p>
          </div>
        )}

        {/* Delete */}
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-red-500/60 hover:text-red-400 text-sm transition-colors mt-6 block"
          >
            この記録を削除
          </button>
        ) : (
          <div className="bg-[#132038] rounded-2xl p-4 space-y-3">
            <p className="text-slate-300 text-sm">この記録を削除しますか？</p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl text-sm font-medium transition-colors"
              >
                削除する
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-2.5 rounded-xl text-sm font-medium transition-colors"
              >
                キャンセル
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
