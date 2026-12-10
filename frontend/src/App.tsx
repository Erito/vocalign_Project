import { useState, useEffect, useRef } from 'react'
import { Header } from './components/Header'
import { UploadSection } from './components/UploadSection'
import { VerdictBanner } from './components/VerdictBanner'
import { InteractiveCharts } from './components/InteractiveCharts'
import { KeypointGallery } from './components/KeypointGallery'
import { MetricsTable } from './components/MetricsTable'
import type { AnalysisResponse } from './types'
import { apiFetch } from './utils/api'
import { AlertCircle, RotateCcw, Sparkles, CheckCircle2 } from 'lucide-react'

export function App() {
  const [backendConnected, setBackendConnected] = useState<boolean>(false)
  const [hasSampleVideo, setHasSampleVideo] = useState<boolean>(false)
  const [sampleVideoName, setSampleVideoName] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resultsRef = useRef<HTMLDivElement>(null)

  // Cek status kesehatan backend API
  const checkHealth = async () => {
    try {
      const res = await apiFetch('/api/health')
      if (res.ok) {
        const data = await res.json()
        setBackendConnected(true)
        setHasSampleVideo(Boolean(data.has_sample_video))
        setSampleVideoName(data.sample_video_name || null)
      } else {
        setBackendConnected(false)
      }
    } catch {
      setBackendConnected(false)
    }
  }

  useEffect(() => {
    checkHealth()
    const interval = setInterval(checkHealth, 8000)
    return () => clearInterval(interval)
  }, [])

  const handleAnalyze = async (file: File | null, targetNote: string, useSample: boolean) => {
    setIsAnalyzing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('target_note', targetNote)
      formData.append('use_sample', String(useSample))
      if (file) {
        formData.append('video', file)
      }

      const res = await apiFetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        let errMessage = 'Gagal memproses analisis vokal.'
        try {
          const errData = await res.json()
          errMessage = errData.detail || errMessage
        } catch {
          // fallback
        }
        throw new Error(errMessage)
      }

      const data: AnalysisResponse = await res.json()
      setAnalysisResult(data)

      // Scroll halus ke bagian hasil
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 200)
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem saat inferensi model.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleReset = () => {
    setAnalysisResult(null)
    setError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#F4F5EF] text-[#1A3537] flex flex-col relative overflow-x-clip">
      {/* Dekorasi Latar Belakang Selaras Tema Presentasi PPT */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
        <svg
          className="absolute -top-12 -right-12 w-105 h-105 text-[#245D61] opacity-[0.16]"
          viewBox="0 0 400 400"
          fill="none"
        >
          <defs>
            <linearGradient id="pptWaveTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#245D61" />
              <stop offset="60%" stopColor="#5D9293" />
              <stop offset="100%" stopColor="#A6C1BF" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d="M 270 -20 C 175 35, 165 145, 240 165 C 315 185, 360 80, 415 125 C 455 158, 415 260, 345 275 C 295 285, 325 355, 395 360"
            stroke="url(#pptWaveTop)"
            strokeWidth="22"
            strokeLinecap="round"
          />
        </svg>

        <svg
          className="absolute -bottom-16 -left-16 w-96 h-96 text-[#245D61] opacity-[0.10]"
          viewBox="0 0 400 400"
          fill="none"
        >
          <path
            d="M 20 390 C 60 270, 140 250, 180 315 C 220 380, 290 365, 340 270"
            stroke="#5D9293"
            strokeWidth="18"
            strokeLinecap="round"
          />
          {Array.from({ length: 7 }).map((_, row) =>
            Array.from({ length: 7 - row }).map((__, col) => (
              <circle
                key={`${row}-${col}`}
                cx={24 + col * 18}
                cy={380 - row * 18}
                r={2.5}
                fill="#245D61"
              />
            ))
          )}
        </svg>
      </div>

      <Header backendConnected={backendConnected} />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#245D61]/10 border border-[#245D61]/20 text-[#245D61] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#245D61]" />
            <span>AI Vocal Training &amp; Landmark Alignment</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#183537]">
            Sinkronisasi Pitch Vokal &amp;{' '}
            <span className="bg-linear-to-r from-[#245D61] via-[#357A7E] to-[#569896] bg-clip-text text-transparent">
              Artikulasi Bibir
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#526B6D] max-w-2xl mx-auto">
            Rekam suaramu langsung di depan kamera atau unggah video bernyanyi untuk mendapatkan evaluasi intonasi nada dan bukaan mulut secara otomatis.
          </p>
        </div>

        {/* Upload & Parameter Input */}
        <UploadSection
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          hasSampleVideo={hasSampleVideo}
          sampleVideoName={sampleVideoName}
        />

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm flex items-start space-x-3 shadow-sm">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <h4 className="font-semibold text-red-950">Analisis Belum Berhasil</h4>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {analysisResult && (
          <div ref={resultsRef} className="space-y-8 pt-4">
            <div className="flex items-center justify-between border-b border-[#D8E2DE] pb-4">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-[#1A3537]">Hasil Analisis Model Deep Learning</h3>
              </div>
              <button
                onClick={handleReset}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#EAF2F1] text-[#245D61] hover:text-[#173F42] text-xs font-semibold flex items-center space-x-1.5 transition border border-[#CBDAD6] shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Uji Video Lain</span>
              </button>
            </div>

            {/* 1. Verdict Banner & Vocalist Feedback */}
            <VerdictBanner
              verdict={analysisResult.verdict}
              summary={analysisResult.summary}
            />

            {/* 2. Interactive Pitch & MAR Charts */}
            <InteractiveCharts
              data={analysisResult.charts}
              targetNote={analysisResult.summary.target_note}
            />

            {/* 3. Lip Landmark Visualizer Gallery */}
            <KeypointGallery
              previews={analysisResult.previews}
              marMedian={analysisResult.summary.mar_median}
            />

            {/* 4. Complete Technical Measurements Table & Download */}
            <MetricsTable
              summary={analysisResult.summary}
              downloadId={analysisResult.download_id}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#DCE4E0] bg-[#ECEEE6]/85 backdrop-blur-sm py-8 text-xs text-[#546E70]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="font-semibold text-[#1E3B3D]">
              © {new Date().getFullYear()} Vocalign Project. All Rights Reserved.
            </p>
            <div className="flex items-center space-x-3 text-[#355557] font-mono text-[11px]">
              <span>FastAPI Backend</span>
              <span>•</span>
              <span>React 19 + Tailwind v4</span>
              <span>•</span>
              <span>PyTorch &amp; CREPE</span>
            </div>
          </div>

          <div className="border-t border-[#D6DFDB] pt-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#526B6D]">
            <span className="font-semibold text-[#245D61]">Hak Cipta &amp; Tim Pengembang:</span>
            <p className="text-center sm:text-right leading-relaxed text-[#2F484A] font-medium">
              Titus Ericson Bianto - Bryan Valleryan Alvonso - Muhammad Daniel Azmi - Muhammad Nabil Firdiansyah - Muhandis Jundi Rabbani
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
