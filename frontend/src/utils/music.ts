// Helper kalkulasi frekuensi nada standar A4 = 440 Hz
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export const COMMON_VOCAL_NOTES = [
  { note: 'C3', name: 'C3 (Low Tenor/Bass)', hz: 130.81 },
  { note: 'E3', name: 'E3 (Baritone/Tenor)', hz: 164.81 },
  { note: 'G3', name: 'G3 (Tenor)', hz: 196.00 },
  { note: 'A3', name: 'A3 (Tenor/Alto)', hz: 220.00 },
  { note: 'C4', name: 'C4 (Middle C)', hz: 261.63 },
  { note: 'D4', name: 'D4 (Vocal Range)', hz: 293.66 },
  { note: 'D#4', name: 'D#4 (Default Test Note)', hz: 311.13 },
  { note: 'E4', name: 'E4 (Mezzo/Tenor High)', hz: 329.63 },
  { note: 'G4', name: 'G4 (Soprano/Tenor Belt)', hz: 392.00 },
  { note: 'A4', name: 'A4 (Concert Pitch)', hz: 440.00 },
  { note: 'C5', name: 'C5 (High Soprano)', hz: 523.25 },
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
