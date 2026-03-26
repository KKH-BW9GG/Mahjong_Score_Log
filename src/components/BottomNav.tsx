import { useNavigate, useLocation } from 'react-router-dom'

export default function BottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#1e3554]"
      style={{ background: 'rgba(7,16,31,0.97)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="max-w-lg mx-auto flex items-center h-16">
        {/* 記録一覧 */}
        <button
          onClick={() => navigate('/')}
          aria-label="記録一覧"
          className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
            pathname === '/' ? 'text-emerald-400' : 'text-slate-600 hover:text-slate-400'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>記録一覧</span>
        </button>

        {/* ＋ 新規（中央FAB） */}
        <div className="flex-shrink-0 flex items-center justify-center w-20">
          <button
            onClick={() => navigate('/new')}
            aria-label="新しい記録を追加"
            className="w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl font-light transition-all active:scale-95 -mt-5"
            style={{
              background: 'linear-gradient(135deg, #22d3a8 0%, #0ea57e 100%)',
              boxShadow: '0 2px 20px rgba(34,211,168,0.4)',
            }}
          >
            ＋
          </button>
        </div>

        {/* 統計 */}
        <button
          onClick={() => navigate('/stats')}
          aria-label="統計"
          className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
            pathname === '/stats' ? 'text-emerald-400' : 'text-slate-600 hover:text-slate-400'
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          <span>統計</span>
        </button>
      </div>
    </nav>
  )
}
