import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { GlassButton } from './components/liquid-glass/glass-button'
import { GlassCard } from './components/liquid-glass/glass-card'
import { GlassTabs } from './components/liquid-glass/glass-tabs'
import { GlassSurfaceProvider } from './components/liquid-glass/glass-surface'
import { RangeSlider } from './components/liquid-glass/controls/RangeSlider'
import { Switch } from './components/liquid-glass/controls/Switch'
import { CloseIcon, MoonIcon, PauseIcon, PlayIcon, ResetIcon, SlidersIcon, SunIcon } from './icons'

type ThemeName = 'light' | 'dark'

const DEFAULTS = {
  interactive: false,
  darkTheme: true,
  headRadius: 60,
  thickness: 18,
  tentacles: 40,
  friction: 0.02,
  gravity: 0.5,
  colour: { h: 0, s: 0, v: 0.8 },
  length: 70,
  spacing: 1,
  pulse: true,
  wind: -0.5,
}

function readTheme(): ThemeName {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function applyTheme(theme: ThemeName) {
  const dark = theme === 'dark'
  document.documentElement.dataset.theme = theme
  document.documentElement.classList.toggle('dark', dark)
  try {
    localStorage.setItem('nothing-theme', theme)
  } catch {
    /* ignore quota / private mode */
  }
  window.Tentacles?.setTheme(dark)
}

function snapshot() {
  const s = window.Tentacles?.settings
  if (!s) return { ...DEFAULTS, colour: { ...DEFAULTS.colour } }
  return {
    interactive: s.interactive,
    darkTheme: s.darkTheme,
    headRadius: s.headRadius,
    thickness: s.thickness,
    tentacles: s.tentacles,
    friction: s.friction,
    gravity: s.gravity,
    colour: { ...s.colour },
    length: s.length,
    spacing: s.spacing,
    pulse: s.pulse,
    wind: s.wind,
  }
}

export default function App() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [theme, setTheme] = useState<ThemeName>(readTheme)
  const [panelOpen, setPanelOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [needsGesture, setNeedsGesture] = useState(false)
  const [params, setParams] = useState(snapshot)
  const [autoclear, setAutoclear] = useState(true)

  const syncFromEngine = useCallback(() => {
    setParams(snapshot())
    if (window.Tentacles) setAutoclear(window.Tentacles.sketch.autoclear)
  }, [])

  useEffect(() => {
    applyTheme(theme)
    syncFromEngine()
  }, [theme, syncFromEngine])

  useEffect(() => {
    const onInteractive = () => syncFromEngine()
    document.addEventListener('tentacles-interactive', onInteractive)
    return () => document.removeEventListener('tentacles-interactive', onInteractive)
  }, [syncFromEngine])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.loop = true
    audio.volume = 0.7
    const tryPlay = async () => {
      try {
        await audio.play()
        setPlaying(true)
        setNeedsGesture(false)
      } catch {
        setPlaying(false)
        setNeedsGesture(true)
      }
    }
    void tryPlay()
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
    }
  }, [])

  const toggleAudio = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      try {
        await audio.play()
        setNeedsGesture(false)
      } catch {
        setNeedsGesture(true)
      }
    } else {
      audio.pause()
    }
  }

  const patch = (partial: Partial<typeof params>) => {
    const engine = window.Tentacles
    if (!engine) return
    engine.markModified()
    const next = { ...params, ...partial, colour: partial.colour ? { ...params.colour, ...partial.colour } : params.colour }
    Object.assign(engine.settings, {
      ...partial,
      colour: next.colour,
    })
    setParams(next)
  }

  const reset = () => {
    window.Tentacles?.reset()
    syncFromEngine()
  }

  const motionLabel = params.interactive ? '跟随' : '巡游'
  const themeLabel = theme === 'dark' ? '深色' : '浅色'

  const sliders = useMemo(
    () =>
      [
        { key: 'headRadius', label: '头部半径', min: 0, max: 100, step: 1 },
        { key: 'tentacles', label: '触手数量', min: 1, max: 100, step: 1 },
        { key: 'thickness', label: '粗细', min: 1, max: 40, step: 0.5 },
        { key: 'length', label: '长度', min: 10, max: 100, step: 1 },
        { key: 'spacing', label: '间距', min: 0.2, max: 2, step: 0.05 },
        { key: 'gravity', label: '重力', min: -3, max: 3, step: 0.05 },
        { key: 'wind', label: '风力', min: -3, max: 3, step: 0.05 },
        { key: 'friction', label: '摩擦', min: 0, max: 1, step: 0.01 },
        { key: 'hue', label: '色相', min: 0, max: 360, step: 1 },
        { key: 'sat', label: '饱和度', min: 0, max: 1, step: 0.01 },
        { key: 'val', label: '明度', min: 0, max: 1, step: 0.01 },
      ] as const,
    [],
  )

  const sliderValue = (key: (typeof sliders)[number]['key']) => {
    if (key === 'hue') return params.colour.h
    if (key === 'sat') return params.colour.s
    if (key === 'val') return params.colour.v
    return params[key]
  }

  const onSlider = (key: (typeof sliders)[number]['key'], value: number) => {
    if (key === 'hue') patch({ colour: { ...params.colour, h: value } })
    else if (key === 'sat') patch({ colour: { ...params.colour, s: value } })
    else if (key === 'val') patch({ colour: { ...params.colour, v: value } })
    else patch({ [key]: value } as Partial<typeof params>)
  }

  return (
    <GlassSurfaceProvider surface="hybrid">
      <audio ref={audioRef} src="./music/about.mp3" preload="auto" />

      <div className="hud-layer pointer-events-none fixed inset-0 z-10">
        <header className="absolute top-[max(16px,env(safe-area-inset-top))] right-[max(16px,env(safe-area-inset-right))] left-[max(16px,env(safe-area-inset-left))] flex items-start justify-between gap-3">
          <GlassCard live surface="frosted" tintAmount="tinted" className="hud-hit title-card max-w-[min(100%,18rem)] overflow-hidden p-0">
            <div className="glass-readable px-4 py-3">
              <p className="m-0 text-[15px] leading-snug font-semibold tracking-wide">热爱生活，知足常乐！</p>
            </div>
          </GlassCard>

          <div className="hud-hit flex items-center gap-2">
            <GlassButton
              size="md"
              className="w-10 !px-0"
              aria-label={playing ? '暂停音乐' : '播放音乐'}
              icon={playing ? <PauseIcon /> : <PlayIcon />}
              onClick={() => void toggleAudio()}
            />
            <GlassButton
              size="md"
              className="w-10 !px-0"
              aria-label={theme === 'dark' ? '切换到浅色' : '切换到深色'}
              icon={theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            />
            <GlassButton
              size="md"
              className="w-10 !px-0"
              aria-label={panelOpen ? '收起设置' : '打开设置'}
              icon={panelOpen ? <CloseIcon /> : <SlidersIcon />}
              onClick={() => setPanelOpen((open) => !open)}
            />
          </div>
        </header>

        {needsGesture && !playing && !panelOpen && (
          <div className="hud-hit absolute bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2">
            <GlassButton size="md" onClick={() => void toggleAudio()}>
              播放音乐
            </GlassButton>
          </div>
        )}

        {panelOpen && (
        <aside
          className="panel-motion hud-hit absolute right-[max(12px,env(safe-area-inset-right))] bottom-[max(12px,env(safe-area-inset-bottom))] left-[max(12px,env(safe-area-inset-left))] md:left-auto md:w-[min(360px,calc(100vw-24px))]"
        >
          <GlassCard live surface="frosted" tintAmount="tinted" className="settings-card flex max-h-[min(72vh,640px)] flex-col overflow-hidden p-0">
            <div className="glass-readable flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
              <h2 className="m-0 text-[15px] font-semibold text-neutral-900 dark:text-white">触手设置</h2>
              <GlassButton size="sm" className="w-8 !px-0" aria-label="收起设置" icon={<CloseIcon />} onClick={() => setPanelOpen(false)} />
            </div>

            <div className="panel-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <div className="mb-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-neutral-900 dark:text-white">运动方式</span>
                  <GlassTabs
                    aria-label="运动方式"
                    size="sm"
                    value={params.interactive ? 'follow' : 'wander'}
                    onValueChange={(value) => patch({ interactive: value === 'follow' })}
                    options={[
                      { value: 'wander', label: '巡游' },
                      { value: 'follow', label: '跟随' },
                    ]}
                  />
                </div>
                <Switch size="sm" label="脉动" checked={params.pulse} onChange={(pulse) => patch({ pulse })} theme={theme} />
                <Switch
                  size="sm"
                  label="清空画布"
                  checked={autoclear}
                  onChange={(next) => {
                    if (window.Tentacles) window.Tentacles.sketch.autoclear = next
                    setAutoclear(next)
                  }}
                  theme={theme}
                />
              </div>

              <div className="flex flex-col gap-3">
                {sliders.map((item) => (
                  <RangeSlider
                    key={item.key}
                    size="sm"
                    label={item.label}
                    min={item.min}
                    max={item.max}
                    step={item.step}
                    value={sliderValue(item.key)}
                    onChange={(value) => onSlider(item.key, value)}
                    theme={theme}
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <GlassButton size="md" icon={<ResetIcon />} onClick={reset}>
                  重置
                </GlassButton>
                <GlassButton size="md" onClick={() => window.Tentacles?.sketch.export()}>
                  导出
                </GlassButton>
              </div>
              <p className="hint-copy mt-3 mb-0 text-[12px] leading-relaxed">
                当前为{motionLabel}，主题为{themeLabel}。点按画面可改为跟随指针。
              </p>
            </div>
            </div>
          </GlassCard>
        </aside>
        )}
      </div>
    </GlassSurfaceProvider>
  )
}
