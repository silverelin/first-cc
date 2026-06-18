import { useState, useEffect, useRef } from 'react'
import './App.css'

const MODES = {
  work:       { label: '专注',   color: '#f38ba8', seconds: 25 * 60 },
  shortBreak: { label: '短休息', color: '#a6e3a1', seconds: 5  * 60 },
  longBreak:  { label: '长休息', color: '#89b4fa', seconds: 15 * 60 },
}

const RADIUS = 110
const CIRC = 2 * Math.PI * RADIUS

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatTime(secs) {
  return `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`
}

export default function App() {
  const [mode, setMode] = useState('work')
  const [settings, setSettings] = useState({
    work:       25 * 60,
    shortBreak: 5  * 60,
    longBreak:  15 * 60,
  })
  const [timeLeft, setTimeLeft]   = useState(settings.work)
  const [running, setRunning]     = useState(false)
  const [count, setCount]         = useState(0)
  const [showSettings, setShowSettings] = useState(false)

  const modeRef     = useRef(mode)
  const settingsRef = useRef(settings)
  const countRef    = useRef(count)
  useEffect(() => { modeRef.current     = mode     }, [mode])
  useEffect(() => { settingsRef.current = settings }, [settings])
  useEffect(() => { countRef.current    = count    }, [count])

  // Timer tick
  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => {
      setTimeLeft(prev => {
        if (prev <= 1) return 0
        return prev - 1
      })
    }, 1000)
    return () => clearTimeout(id)
  }, [running, timeLeft])

  // Timer completion — fires when timeLeft hits 0 while running
  useEffect(() => {
    if (timeLeft !== 0 || !running) return

    setRunning(false)

    const currentMode = modeRef.current
    const currentSettings = settingsRef.current
    const currentCount = countRef.current

    if (currentMode === 'work') {
      const newCount = currentCount + 1
      setCount(newCount)
      window.electronAPI?.notify(
        '番茄钟完成！🍅',
        `第 ${newCount} 个番茄钟完成${newCount % 4 === 0 ? '，休息久一点吧！' : '，稍微休息一下！'}`
      )
      const next = newCount % 4 === 0 ? 'longBreak' : 'shortBreak'
      setMode(next)
      setTimeLeft(currentSettings[next])
    } else {
      window.electronAPI?.notify('休息结束！', '准备开始下一个番茄钟了吗？')
      setMode('work')
      setTimeLeft(currentSettings.work)
    }
  }, [timeLeft, running])

  // Update document title while running
  useEffect(() => {
    const label = MODES[mode]?.label ?? ''
    document.title = running
      ? `${formatTime(timeLeft)} · ${label} — 番茄钟`
      : '番茄钟'
  }, [timeLeft, running, mode])

  const accent = MODES[mode].color
  const total = settings[mode]
  const elapsed = total - timeLeft
  const progress = total > 0 ? elapsed / total : 0
  const dashOffset = CIRC * (1 - progress)

  function switchMode(m) {
    setRunning(false)
    setMode(m)
    setTimeLeft(settings[m])
  }

  function toggleTimer() {
    setRunning(r => !r)
  }

  function resetTimer() {
    setRunning(false)
    setTimeLeft(settings[mode])
  }

  function applySettings(newSettings) {
    setSettings(newSettings)
    setRunning(false)
    setTimeLeft(newSettings[mode])
    setShowSettings(false)
  }

  return (
    <div className="app">
      {/* Title bar — draggable */}
      <div className="titlebar">
        <span className="app-title">🍅 番茄钟</span>
        <div className="win-btns">
          <button className="win-btn minimize" onClick={() => window.electronAPI?.minimize()}>–</button>
          <button className="win-btn close"    onClick={() => window.electronAPI?.close()}>×</button>
        </div>
      </div>

      {/* Mode tabs */}
      <div className="tabs">
        {Object.entries(MODES).map(([key, cfg]) => (
          <button
            key={key}
            className={`tab ${mode === key ? 'active' : ''}`}
            style={mode === key ? { background: cfg.color, color: '#1e1e2e' } : {}}
            onClick={() => switchMode(key)}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* Circular timer */}
      <div className="ring-wrap">
        <svg width="260" height="260" viewBox="0 0 260 260">
          <circle
            cx="130" cy="130" r={RADIUS}
            fill="none" stroke="rgba(205,214,244,0.07)" strokeWidth="10"
          />
          <circle
            cx="130" cy="130" r={RADIUS}
            fill="none"
            stroke={accent}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 130 130)"
            style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.4s ease' }}
          />
        </svg>
        <div className="ring-inner">
          <span className="time">{formatTime(timeLeft)}</span>
          <span className="mode-name" style={{ color: accent }}>{MODES[mode].label}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="controls">
        <button className="btn-icon" onClick={resetTimer} title="重置">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>

        <button
          className="btn-main"
          style={{ background: accent }}
          onClick={toggleTimer}
        >
          {running ? '暂停' : (timeLeft < settings[mode] ? '继续' : '开始')}
        </button>

        <button className="btn-icon" onClick={() => setShowSettings(true)} title="设置">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>

      {/* Pomodoro dots */}
      <div className="dots">
        {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
          <span key={i} className="dot">🍅</span>
        ))}
        {count > 8 && <span className="dot-extra">+{count - 8}</span>}
        {count === 0 && (
          <span className="dot-hint">完成专注后会记录在这里</span>
        )}
      </div>

      {/* Settings modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={applySettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}

function SettingsModal({ settings, onSave, onClose }) {
  const [vals, setVals] = useState({
    work:       settings.work       / 60,
    shortBreak: settings.shortBreak / 60,
    longBreak:  settings.longBreak  / 60,
  })

  function handleSave() {
    onSave({
      work:       Math.max(1, vals.work)       * 60,
      shortBreak: Math.max(1, vals.shortBreak) * 60,
      longBreak:  Math.max(1, vals.longBreak)  * 60,
    })
  }

  const rows = [
    { key: 'work',       label: '专注时长' },
    { key: 'shortBreak', label: '短休息时长' },
    { key: 'longBreak',  label: '长休息时长' },
  ]

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">设置</h3>
        {rows.map(({ key, label }) => (
          <div key={key} className="setting-row">
            <span className="setting-label">{label}</span>
            <div className="setting-input-wrap">
              <input
                type="number"
                min="1"
                max="99"
                value={vals[key]}
                onChange={e => setVals(v => ({ ...v, [key]: Number(e.target.value) }))}
                className="setting-input"
              />
              <span className="setting-unit">分钟</span>
            </div>
          </div>
        ))}
        <div className="modal-actions">
          <button className="btn-cancel" onClick={onClose}>取消</button>
          <button className="btn-save" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  )
}
