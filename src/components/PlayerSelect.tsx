import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { KnownPlayer } from '../types'

const MY_NAME_KEY = 'my_player_name'

export function getMyName(): string {
  return localStorage.getItem(MY_NAME_KEY) ?? ''
}

export function saveMyName(name: string) {
  localStorage.setItem(MY_NAME_KEY, name.trim())
}

interface DropdownPos {
  top?: number
  bottom?: number
  left: number
  width: number
}

interface Props {
  value: string
  onChange: (name: string) => void
  players: KnownPlayer[]
  placeholder?: string
}

export function PlayerSelect({ value, onChange, players, placeholder }: Props) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [myName, setMyName] = useState(getMyName)
  const [dropPos, setDropPos] = useState<DropdownPos | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function openDropdown() {
    if (!inputRef.current) return
    const rect = inputRef.current.getBoundingClientRect()
    const dropdownHeight = 240
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top

    if (spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove) {
      setDropPos({ top: rect.bottom + 6, left: rect.left, width: Math.max(rect.width, 220) })
    } else {
      setDropPos({ bottom: window.innerHeight - rect.top + 6, left: rect.left, width: Math.max(rect.width, 220) })
    }
    setOpen(true)
  }

  const filtered = players.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()),
  )
  const hasExactMatch = players.some(
    (p) => p.name.toLowerCase() === search.trim().toLowerCase(),
  )
  const showAdd = search.trim() !== '' && !hasExactMatch

  const sorted = [
    ...filtered.filter((p) => p.name === myName),
    ...filtered.filter((p) => p.name !== myName),
  ]

  function select(name: string) {
    onChange(name)
    setOpen(false)
    setSearch('')
  }

  function handleSetMyName(name: string) {
    saveMyName(name)
    setMyName(name)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setSearch(v)
    onChange(v)
    if (!open) openDropdown()
  }

  const dropdown = open && dropPos ? (
    <div
      style={{
        position: 'fixed',
        top: dropPos.top,
        bottom: dropPos.bottom,
        left: dropPos.left,
        width: dropPos.width,
        zIndex: 9999,
      }}
      className="bg-[#111d33] border border-[#1a2d4a] rounded-2xl shadow-2xl overflow-hidden"
    >
      {showAdd && (
        <button
          onMouseDown={(e) => { e.preventDefault(); select(search.trim()) }}
          className="w-full flex items-center gap-2 px-3 py-3 text-sm text-emerald-400 hover:bg-white/5 text-left border-b border-[#1a2d4a]"
        >
          <span className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs font-bold flex-shrink-0">＋</span>
          <span className="truncate">「{search.trim()}」を追加</span>
        </button>
      )}
      <div className="max-h-52 overflow-y-auto">
        {sorted.length === 0 && !showAdd ? (
          <p className="px-3 py-3 text-xs text-slate-500">
            {search ? '該当なし' : 'プレイヤーがいません'}
          </p>
        ) : (
          sorted.map((p) => {
            const isMe = p.name === myName
            const isSelected = p.name === value
            return (
              <div key={p.id} className="flex items-center group">
                <button
                  onMouseDown={(e) => { e.preventDefault(); select(p.name) }}
                  className={`flex-1 flex items-center gap-2 px-3 py-2.5 text-sm text-left hover:bg-white/5 transition-colors ${isSelected ? 'text-emerald-400' : 'text-white'}`}
                >
                  {isMe && (
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 rounded-md px-1.5 py-0.5 flex-shrink-0">
                      自分
                    </span>
                  )}
                  <span className="truncate">{p.name}</span>
                </button>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSetMyName(isMe ? '' : p.name)
                  }}
                  className={`px-2.5 py-2.5 text-xs transition-colors flex-shrink-0 ${
                    isMe
                      ? 'text-emerald-500 hover:text-red-400'
                      : 'text-slate-600 hover:text-slate-400 opacity-0 group-hover:opacity-100'
                  }`}
                  title={isMe ? '自分の設定を解除' : '自分として設定'}
                >
                  {isMe ? '★' : '☆'}
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  ) : null

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <input
        ref={inputRef}
        type="text"
        value={open ? search : value}
        onChange={handleInputChange}
        onFocus={() => {
          setSearch(value)
          openDropdown()
        }}
        placeholder={placeholder ?? 'プレイヤー名'}
        className="w-full bg-transparent text-white placeholder-slate-600 text-sm outline-none"
      />
      {dropdown && createPortal(dropdown, document.body)}
    </div>
  )
}
