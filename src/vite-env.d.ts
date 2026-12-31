/// <reference types="vite/client" />

type TentacleSettings = {
  interactive: boolean
  darkTheme: boolean
  headRadius: number
  thickness: number
  tentacles: number
  friction: number
  gravity: number
  colour: { h: number; s: number; v: number }
  length: number
  spacing: number
  pulse: boolean
  wind: number
}

type TentacleSketch = {
  autoclear: boolean
  export: () => void
}

interface Window {
  Tentacles?: {
    settings: TentacleSettings
    sketch: TentacleSketch
    defaults: TentacleSettings
    reset: () => void
    setTheme: (dark: boolean) => void
    markModified: () => void
  }
}
