// Helper kalkulasi frekuensi nada standar A4 = 440 Hz
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export const COMMON_VOCAL_NOTES = [
  { note: 'C3', name: 'C3 (Do)', hz: 130.81 },
  { note: 'D3', name: 'D3 (Re)', hz: 146.83 },
  { note: 'E3', name: 'E3 (Mi)', hz: 164.81 },
  { note: 'F3', name: 'F3 (Fa)', hz: 174.61 },
  { note: 'G3', name: 'G3 (Sol)', hz: 196.00 },
  { note: 'A3', name: 'A3 (La)', hz: 220.00 },
  { note: 'B3', name: 'B3 (Si)', hz: 246.94 },
  { note: 'C4', name: 'C4 (Do Tinggi)', hz: 261.63 },
]

export const CHROMATIC_VOCAL_NOTES = [
  { note: 'C3', name: 'C3', hz: 130.81 },
  { note: 'C#3', name: 'C#3', hz: 138.59 },
  { note: 'D3', name: 'D3', hz: 146.83 },
  { note: 'D#3', name: 'D#3', hz: 155.56 },
  { note: 'E3', name: 'E3', hz: 164.81 },
  { note: 'F3', name: 'F3', hz: 174.61 },
  { note: 'F#3', name: 'F#3', hz: 185.00 },
  { note: 'G3', name: 'G3', hz: 196.00 },
  { note: 'G#3', name: 'G#3', hz: 207.65 },
  { note: 'A3', name: 'A3', hz: 220.00 },
  { note: 'A#3', name: 'A#3', hz: 233.08 },
  { note: 'B3', name: 'B3', hz: 246.94 },
  { note: 'C4', name: 'C4', hz: 261.63 },
]

export function getApproxHz(note: string): number | null {
  try {
    const match = note.trim().match(/^([A-Ga-g])(#|b)?(-?\d+)$/)
    if (!match) return null

    const step = match[1].toUpperCase()
    const accidental = match[2] || ''
    const octave = parseInt(match[3], 10)

    let noteIndex = NOTE_NAMES.indexOf(step)
    if (noteIndex === -1) return null

    if (accidental === '#') {
      noteIndex = (noteIndex + 1) % 12
    } else if (accidental === 'b') {
      noteIndex = (noteIndex - 1 + 12) % 12
    }

    // Semitones from A4 (A4 is noteIndex 9 in octave 4)
    const midi = (octave + 1) * 12 + noteIndex
    const a4Midi = 69
    const hz = 440 * Math.pow(2, (midi - a4Midi) / 12)
    return Math.round(hz * 100) / 100
  } catch {
    return null
  }
}

/** Memutar nada acuan lembut via Web Audio API agar vokalis bisa mendengar pitch target sebelum merekam. */
export function playReferenceTone(hz: number, durationSec = 1.6, onEnded?: () => void): () => void {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioCtx) {
    onEnded?.()
    return () => {}
  }

  const ctx = new AudioCtx()
  const now = ctx.currentTime

  const masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(0.0001, now)
  masterGain.gain.exponentialRampToValueAtTime(0.22, now + 0.06)
  masterGain.gain.setValueAtTime(0.22, now + Math.max(0.1, durationSec - 0.3))
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
  masterGain.connect(ctx.destination)

  // Nada dasar murni (sine) + sedikit harmonik kedua lembut (triangle) agar mudah didengar di speaker laptop
  const oscMain = ctx.createOscillator()
  oscMain.type = 'sine'
  oscMain.frequency.setValueAtTime(hz, now)
  oscMain.connect(masterGain)

  const oscHarmonic = ctx.createOscillator()
  const harmonicGain = ctx.createGain()
  oscHarmonic.type = 'triangle'
  oscHarmonic.frequency.setValueAtTime(hz * 2, now)
  harmonicGain.gain.setValueAtTime(0.14, now)
  oscHarmonic.connect(harmonicGain)
  harmonicGain.connect(masterGain)

  oscMain.start(now)
  oscHarmonic.start(now)
  oscMain.stop(now + durationSec + 0.05)
  oscHarmonic.stop(now + durationSec + 0.05)

  let stopped = false
  const cleanup = () => {
    if (stopped) return
    stopped = true
    try {
      oscMain.stop()
      oscHarmonic.stop()
    } catch {
      // already stopped
    }
    ctx.close().catch(() => {})
    onEnded?.()
  }

  const timer = window.setTimeout(cleanup, (durationSec + 0.08) * 1000)

  return () => {
    window.clearTimeout(timer)
    cleanup()
  }
}
