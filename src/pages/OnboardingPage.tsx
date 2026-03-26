import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { usePlayers } from '../hooks/useData'
import { saveMyName } from '../components/PlayerSelect'

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="rounded-full transition-all duration-300"
          style={{
            width: i + 1 === current ? 20 : 8,
            height: 8,
            background: i + 1 === current ? '#22d3a8' : '#1e3554',
          }}
        />
      ))}
    </div>
  )
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { uid } = useAuth()
  const { addPlayer } = usePlayers(uid)
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [members, setMembers] = useState(['', '', ''])

  function updateMember(i: number, v: string) {
    setMembers((prev) => prev.map((m, idx) => (idx === i ? v : m)))
  }

  async function handleFinish() {
    const valid = members.filter((m) => m.trim())
    if (valid.length > 0) {
      await Promise.all(valid.map((m) => addPlayer(m.trim())))
    }
    localStorage.setItem('onboarding_complete', '1')
    navigate('/')
  }

  function handleSkipMembers() {
    localStorage.setItem('onboarding_complete', '1')
    navigate('/')
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'linear-gradient(180deg, #07101f 0%, #0b1a30 100%)' }}
    >
      {/* Step 1: Welcome */}
      {step === 1 && (
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
          <div className="mb-8">
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-6"
              style={{ background: 'linear-gradient(135deg, #132038, #0e1a2e)', border: '1px solid #1e3554' }}
            >
              🀄
            </div>
            <h1 className="text-2xl font-black text-white mb-3 tracking-tight">麻雀スコアログ</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              対局の結果を記録して<br />自分の成績を振り返ろう
            </p>
          </div>
          <div className="w-full max-w-xs space-y-4">
            <div className="surface-card p-4 text-left space-y-3">
              {[
                { icon: '📝', text: '対局結果をかんたん記録' },
                { icon: '📊', text: '収支・順位をグラフで確認' },
                { icon: '👥', text: '対戦相手との成績を分析' },
              ].map(({ icon, text }) => (
                <div key={text} className="flex items-center gap-3 text-sm text-slate-300">
                  <span className="text-base">{icon}</span>
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setStep(2)} className="btn-primary">
              はじめる
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Name */}
      {step === 2 && (
        <div className="flex-1 flex flex-col px-6 pt-16 pb-8">
          <div className="mb-8">
            <StepDots current={1} total={2} />
            <h2 className="text-xl font-black text-white mt-4 mb-2">あなたの名前は？</h2>
            <p className="text-slate-500 text-sm">
              記録に自動で入力されます。後から変更できます。
            </p>
          </div>
          <div className="flex-1">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && name.trim()) {
                  saveMyName(name.trim())
                  addPlayer(name.trim())
                  setStep(3)
                }
              }}
              placeholder="例：山田太郎"
              className="input-base text-lg"
              autoFocus
            />
          </div>
          <div className="space-y-3">
            <button
              onClick={() => {
                saveMyName(name.trim())
                addPlayer(name.trim())
                setStep(3)
              }}
              disabled={!name.trim()}
              className="btn-primary disabled:opacity-40"
            >
              次へ
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Members */}
      {step === 3 && (
        <div className="flex-1 flex flex-col px-6 pt-16 pb-8">
          <div className="mb-8">
            <StepDots current={2} total={2} />
            <h2 className="text-xl font-black text-white mt-4 mb-2">よく打つメンバーを登録</h2>
            <p className="text-slate-500 text-sm">
              記録時に名前の入力が楽になります。スキップして後から追加もできます。
            </p>
          </div>
          <div className="flex-1 space-y-3">
            {members.map((m, i) => (
              <div key={i}>
                <label className="text-xs text-slate-500 mb-1.5 block">メンバー {i + 1}</label>
                <input
                  type="text"
                  value={m}
                  onChange={(e) => updateMember(i, e.target.value)}
                  placeholder={`例：${['田中', '佐藤', '鈴木'][i]}`}
                  className="input-base"
                />
              </div>
            ))}
          </div>
          <div className="space-y-3 mt-6">
            <button
              onClick={handleFinish}
              className="btn-primary"
            >
              {members.some((m) => m.trim()) ? '登録してはじめる' : 'スキップしてはじめる'}
            </button>
            <button
              onClick={handleSkipMembers}
              className="w-full text-center text-slate-600 hover:text-slate-400 text-sm py-2 transition-colors"
            >
              スキップ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
