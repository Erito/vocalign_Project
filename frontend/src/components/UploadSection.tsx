import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Upload,
  Film,
  PlayCircle,
  Loader2,
  Music,
  Check,
  ArrowRight,
  Video,
  Camera,
  Mic,
  Square,
  RotateCcw,
  Volume2,
  AlertCircle,
  Radio,
} from 'lucide-react'
import {
  COMMON_VOCAL_NOTES,
  CHROMATIC_VOCAL_NOTES,
  getApproxHz,
  playReferenceTone,
} from '../utils/music'
import { apiUrl } from '../utils/api'
import { useLanguage } from '../utils/i18n'

interface UploadSectionProps {
  onAnalyze: (file: File | null, targetNote: string, useSample: boolean) => Promise<void>
  isAnalyzing: boolean
  hasSampleVideo: boolean
  sampleVideoName?: string | null
}

type InputMode = 'record' | 'upload'
type CameraState = 'idle' | 'starting' | 'ready' | 'countdown' | 'recording' | 'recorded'

const ANALYSIS_STEPS_BY_LANG = {
  en: [
    'Loading deep learning models & lip-pose.pt weights...',
    'Extracting 16 kHz mono audio & normalizing video to constant 30 FPS...',
    'Running CREPE Small Pitch Estimation (10 ms resolution)...',
    'Detecting face & stabilizing face crop tracking...',
    'Inferring 4 lip keypoints (YOLOv8 Pose) & computing MAR...',
    'Synchronizing pitch offset (cents) with mouth opening (MAR)...',
  ],
  id: [
    'Memuat model deep learning & bobot lip-pose.pt...',
    'Memisahkan audio mono 16 kHz & menormalkan video ke 30 FPS konstan...',
    'Menjalankan CREPE Small Pitch Estimation (resolusi 10 ms)...',
    'Mendeteksi wajah & tracking crop stabil...',
    'Inferensi titik bibir (YOLOv8 Pose) & kalkulasi MAR...',
    'Menyinkronkan deviasi cent terhadap bukaan mulut...',
  ],
}

const DURATION_OPTIONS_BY_LANG = {
  en: [
    { seconds: 5, label: '5s (Quick)' },
    { seconds: 8, label: '8s (Ideal)' },
  ],
  id: [
    { seconds: 5, label: '5 detik (Cepat)' },
    { seconds: 8, label: '8 detik (Ideal)' },
  ],
}

function getSupportedRecorderMimeType(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: '.webm' }
  }
  const candidates = [
    { mimeType: 'video/webm;codecs=vp8,opus', ext: '.webm' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: '.webm' },
    { mimeType: 'video/webm', ext: '.webm' },
    { mimeType: 'video/mp4', ext: '.mp4' },
  ]
  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mimeType)) {
      return item
    }
  }
  return { mimeType: '', ext: '.webm' }
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onAnalyze,
  isAnalyzing,
  hasSampleVideo,
  sampleVideoName,
}) => {
  const { lang } = useLanguage()
  const isEn = lang === 'en'
  const analysisSteps = ANALYSIS_STEPS_BY_LANG[lang]
  const durationOptions = DURATION_OPTIONS_BY_LANG[lang]

  const [inputMode, setInputMode] = useState<InputMode>('record')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isRecordedFile, setIsRecordedFile] = useState<boolean>(false)
  const [useSample, setUseSample] = useState<boolean>(false)
  const [targetNote, setTargetNote] = useState<string>('D#4')
  const [customNote, setCustomNote] = useState<string>('D#4')
  const [showSharps, setShowSharps] = useState<boolean>(false)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<boolean>(false)
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // State untuk live recording kamera & mikrofon
  const [cameraState, setCameraState] = useState<CameraState>('idle')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [recordDurationSec, setRecordDurationSec] = useState<number>(8)
  const [countdownVal, setCountdownVal] = useState<number>(3)
  const [elapsedSec, setElapsedSec] = useState<number>(0)
  const [recordedDurationActual, setRecordedDurationActual] = useState<number>(0)
  const [micLevel, setMicLevel] = useState<number>(0)
  const [isPlayingTone, setIsPlayingTone] = useState<boolean>(false)

  const liveVideoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const audioCtxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)
  const countdownTimerRef = useRef<number | null>(null)
  const recordTimerRef = useRef<number | null>(null)
  const stopToneRef = useRef<(() => void) | null>(null)
  const recordStartTimeRef = useRef<number>(0)
  const cancelledRef = useRef<boolean>(false)

  // Hentikan meter mikrofon & AudioContext
  const stopMicMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    setMicLevel(0)
  }, [])

  // Hentikan seluruh timer countdown & rekaman
  const clearRecordTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current)
      countdownTimerRef.current = null
    }
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current)
      recordTimerRef.current = null
    }
  }, [])

  // Matikan kamera & mikrofon sepenuhnya
  const stopCameraStream = useCallback(() => {
    clearRecordTimers()
    stopMicMeter()
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      cancelledRef.current = true
      try {
        recorderRef.current.stop()
      } catch {
        // ignore
      }
    }
    recorderRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null
    }
  }, [clearRecordTimers, stopMicMeter])

  // Cleanup saat komponen unmount
  useEffect(() => {
    return () => {
      stopCameraStream()
      stopToneRef.current?.()
    }
  }, [stopCameraStream])

  // Hubungkan stream ke elemen <video> begitu elemennya ter-mount
  useEffect(() => {
    if (
      inputMode === 'record' &&
      (cameraState === 'ready' || cameraState === 'countdown' || cameraState === 'recording') &&
      liveVideoRef.current &&
      streamRef.current
    ) {
      if (liveVideoRef.current.srcObject !== streamRef.current) {
        liveVideoRef.current.srcObject = streamRef.current
      }
      liveVideoRef.current.play().catch(() => {})
    }
  }, [inputMode, cameraState])

  // Interval animasi progres step saat analisis berjalan
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined
    if (isAnalyzing) {
      setCurrentStepIndex(0)
      timer = setInterval(() => {
        setCurrentStepIndex((prev) =>
          prev < analysisSteps.length - 1 ? prev + 1 : prev
        )
      }, 3500)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [isAnalyzing, analysisSteps.length])

  // Mulai membaca level volume mikrofon secara live
  const startMicMeter = (stream: MediaStream) => {
    stopMicMeter()
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx || stream.getAudioTracks().length === 0) return

    try {
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)

      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const updateLevel = () => {
        analyser.getByteTimeDomainData(dataArray)
        let sumSq = 0
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128
          sumSq += norm * norm
        }
        const rms = Math.sqrt(sumSq / dataArray.length)
        const pct = Math.min(100, Math.round(rms * 320))
        setMicLevel(pct)
        rafRef.current = requestAnimationFrame(updateLevel)
      }
      rafRef.current = requestAnimationFrame(updateLevel)
    } catch {
      // Fallback bila AudioContext gagal
    }
  }

  // Aktifkan kamera & mic
  const handleEnableCamera = async () => {
    setCameraError(null)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        isEn
          ? 'Your browser does not support direct camera/microphone access, or the page is not served over HTTPS / localhost.'
          : 'Browser Anda tidak mendukung akses kamera/mikrofon langsung, atau halaman belum dibuka via HTTPS / localhost.'
      )
      return
    }

    setCameraState('starting')
    try {
      // Matikan noiseSuppression agar nada vokal berkelanjutan tidak terpotong oleh filter telepon
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      }

      if (stream.getAudioTracks().length === 0) {
        stream.getTracks().forEach((t) => t.stop())
        setCameraError(
          isEn
            ? 'No microphone detected. Please connect or enable a microphone to record your voice.'
            : 'Mikrofon tidak terdeteksi. Pastikan mikrofon aktif agar suara nyanyian dapat terekam.'
        )
        setCameraState('idle')
        return
      }

      streamRef.current = stream
      setUseSample(false)
      setSelectedFile(null)
      setIsRecordedFile(false)
      if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreviewUrl)
      }
      setVideoPreviewUrl(null)

      startMicMeter(stream)
      setCameraState('ready')
    } catch (err: unknown) {
      const e = err as { name?: string }
      if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
        setCameraError(
          isEn
            ? 'Camera or microphone permission was denied. Click the lock/camera icon in your browser address bar to allow access.'
            : 'Izin kamera atau mikrofon ditolak. Klik ikon gembok/kamera di address bar browser untuk mengizinkan.'
        )
      } else if (e?.name === 'NotFoundError' || e?.name === 'DevicesNotFoundError') {
        setCameraError(
          isEn
            ? 'No camera or microphone found on this device.'
            : 'Kamera atau mikrofon tidak ditemukan pada perangkat ini.'
        )
      } else {
        setCameraError(
          isEn
            ? 'Failed to access camera/microphone. Make sure no other app is currently using it.'
            : 'Gagal mengakses kamera/mikrofon. Pastikan tidak sedang dipakai aplikasi lain.'
        )
      }
      setCameraState('idle')
    }
  }

  // Mulai proses rekaman setelah countdown selesai
  const beginMediaRecording = useCallback(() => {
    const stream = streamRef.current
    if (!stream) {
      setCameraState('idle')
      return
    }

    const { mimeType, ext } = getSupportedRecorderMimeType()
    chunksRef.current = []
    cancelledRef.current = false

    let recorder: MediaRecorder
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
    } catch {
      setCameraError(
        isEn
          ? 'This browser does not support MediaRecorder video capture.'
          : 'Browser tidak mendukung perekaman video MediaRecorder.'
      )
      setCameraState('ready')
      return
    }

    recorderRef.current = recorder
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data)
      }
    }

    recorder.onstop = () => {
      clearRecordTimers()
      if (cancelledRef.current) {
        chunksRef.current = []
        return
      }

      const finalMime = recorder.mimeType || mimeType || 'video/webm'
      const finalExt = finalMime.includes('mp4') ? '.mp4' : ext
      const blob = new Blob(chunksRef.current, { type: finalMime })
      chunksRef.current = []

      if (blob.size < 1000) {
        setCameraError(
          isEn
            ? 'Recorded clip was empty. Please try recording again slightly longer.'
            : 'Hasil rekaman kosong. Coba rekam ulang sedikit lebih lama.'
        )
        setCameraState('ready')
        return
      }

      const actualSec = Math.max(
        1,
        Math.round(((Date.now() - recordStartTimeRef.current) / 1000) * 10) / 10
      )
      const file = new File([blob], `live_vocal_${Date.now()}${finalExt}`, { type: finalMime })

      setSelectedFile(file)
      setIsRecordedFile(true)
      setUseSample(false)
      setRecordedDurationActual(actualSec)
      setVideoPreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev)
        return URL.createObjectURL(blob)
      })

      // Matikan kamera setelah selesai rekam supaya ringan saat preview & analisis
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      stopMicMeter()
      setCameraState('recorded')
    }

    recordStartTimeRef.current = Date.now()
    setElapsedSec(0)
    setCameraState('recording')
    recorder.start(250)

    recordTimerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - recordStartTimeRef.current) / 1000
      setElapsedSec(elapsed)
      if (elapsed >= recordDurationSec) {
        if (recorder.state === 'recording') {
          recorder.stop()
        }
      }
    }, 100)
  }, [clearRecordTimers, isEn, recordDurationSec, stopMicMeter])

  // Tombol "Mulai Rekam" -> Countdown 3..2..1 -> Rekam
  const handleStartCountdown = () => {
    setCameraError(null)
    clearRecordTimers()
    setCountdownVal(3)
    setCameraState('countdown')

    let current = 3
    countdownTimerRef.current = window.setInterval(() => {
      current -= 1
      if (current <= 0) {
        clearRecordTimers()
        beginMediaRecording()
      } else {
        setCountdownVal(current)
      }
    }, 850)
  }

  const handleCancelCountdown = () => {
    clearRecordTimers()
    setCameraState('ready')
  }

  const handleStopRecordingEarly = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop()
    }
  }

  const handleRetakeRecording = () => {
    setSelectedFile(null)
    setIsRecordedFile(false)
    if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoPreviewUrl)
    }
    setVideoPreviewUrl(null)
    handleEnableCamera()
  }

  const handleSwitchMode = (mode: InputMode) => {
    if (mode === inputMode) return
    if (mode === 'upload') {
      stopCameraStream()
      setCameraState('idle')
      setCameraError(null)
      if (isRecordedFile) {
        setSelectedFile(null)
        setIsRecordedFile(false)
        if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(videoPreviewUrl)
        }
        setVideoPreviewUrl(null)
      }
    }
    setInputMode(mode)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      stopCameraStream()
      setCameraState('idle')
      setSelectedFile(file)
      setIsRecordedFile(false)
      setUseSample(false)
      if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreviewUrl)
      }
      setVideoPreviewUrl(URL.createObjectURL(file))
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file && (file.type.includes('video') || file.name.match(/\.(mp4|mov|webm)$/i))) {
      stopCameraStream()
      setCameraState('idle')
      setSelectedFile(file)
      setIsRecordedFile(false)
      setUseSample(false)
      if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoPreviewUrl)
      }
      setVideoPreviewUrl(URL.createObjectURL(file))
    }
  }

  const handleSelectSample = () => {
    stopCameraStream()
    setCameraState('idle')
    setSelectedFile(null)
    setIsRecordedFile(false)
    setUseSample(true)
    if (videoPreviewUrl && videoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoPreviewUrl)
    }
    setVideoPreviewUrl(apiUrl('/api/sample-video'))
  }

  const handleNoteSelect = (note: string) => {
    setTargetNote(note)
    setCustomNote(note)
    stopToneRef.current?.()
    setIsPlayingTone(false)
  }

  const handleCustomNoteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase()
    setCustomNote(val)
    setTargetNote(val)
    stopToneRef.current?.()
    setIsPlayingTone(false)
  }

  const handleTogglePlayTone = () => {
    if (isPlayingTone) {
      stopToneRef.current?.()
      stopToneRef.current = null
      setIsPlayingTone(false)
      return
    }
    const freq = getApproxHz(targetNote)
    if (!freq) return
    setIsPlayingTone(true)
    stopToneRef.current = playReferenceTone(freq, 1.8, () => {
      setIsPlayingTone(false)
      stopToneRef.current = null
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if ((!selectedFile && !useSample) || cameraState === 'recording' || cameraState === 'countdown') {
      return
    }
    onAnalyze(selectedFile, targetNote, useSample)
  }

  const hz = getApproxHz(targetNote)

  return (
    <div className="bg-white/95 border border-[#D8E2DE] rounded-2xl sm:rounded-3xl p-4 sm:p-8 backdrop-blur-xl shadow-sm shadow-[#245D61]/5">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Pilih Sumber Video (Rekam Langsung / Upload / Sample) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <label className="text-base font-semibold text-[#1A3537] flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-[#245D61]/12 text-[#245D61] text-xs flex items-center justify-center font-bold shrink-0">1</span>
              <span>
                {isEn
                  ? 'Record Live or Upload a Singing Video'
                  : 'Rekam Langsung atau Unggah Video Bernyanyi'}
              </span>
            </label>

            {/* Tab Switcher: Rekam Langsung vs Upload File */}
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center bg-[#EFF4F2] p-1 rounded-xl border border-[#D4DFDC]">
              <button
                type="button"
                onClick={() => handleSwitchMode('record')}
                className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  inputMode === 'record'
                    ? 'bg-[#245D61] text-white shadow-xs'
                    : 'text-[#4F6A6C] hover:text-[#1A3537]'
                }`}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Record Live' : 'Rekam Langsung'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('upload')}
                className={`px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  inputMode === 'upload'
                    ? 'bg-[#245D61] text-white shadow-xs'
                    : 'text-[#4F6A6C] hover:text-[#1A3537]'
                }`}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Upload Video' : 'Upload File Video'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Panel Kiri: Live Recorder ATAU Drag & Drop Upload */}
            <div className="lg:col-span-8">
              {inputMode === 'record' ? (
                <div className="rounded-2xl border-2 border-[#D2DFDB] bg-[#F8FAF8] p-4 sm:p-5 space-y-4">
                  {/* Error Kamera */}
                  {cameraError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{cameraError}</span>
                    </div>
                  )}

                  {/* State: Idle (Kamera belum dinyalakan) */}
                  {cameraState === 'idle' && (
                    <div className="flex flex-col items-center justify-center text-center py-6 sm:py-8 space-y-4">
                      <div className="p-4 rounded-2xl bg-[#245D61]/10 text-[#245D61]">
                        <Camera className="w-9 h-9" />
                      </div>
                      <div className="space-y-1.5 max-w-md">
                        <h4 className="text-base font-bold text-[#1A3537]">
                          {isEn
                            ? 'Try Singing Live on Camera!'
                            : 'Coba Nyanyi Langsung di Depan Kamera!'}
                        </h4>
                        <p className="text-sm text-[#546E70] leading-relaxed">
                          {isEn
                            ? 'Record your voice and lip movement for a few seconds to instantly check if your pitch is on target.'
                            : 'Rekam suara & gerakan bibirmu selama beberapa detik untuk melihat langsung apakah nadamu sudah pas.'}
                        </p>
                      </div>

                      {/* Pilihan Durasi Rekaman (5 dan 8 detik) */}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <span className="text-xs font-semibold text-[#546E70]">
                          {isEn ? 'Duration:' : 'Durasi Rekam:'}
                        </span>
                        {durationOptions.map((opt) => (
                          <button
                            key={opt.seconds}
                            type="button"
                            onClick={() => setRecordDurationSec(opt.seconds)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                              recordDurationSec === opt.seconds
                                ? 'bg-[#245D61] text-white shadow-xs'
                                : 'bg-white border border-[#D4DFDC] text-[#3B5658] hover:bg-[#EDF3F2]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleEnableCamera}
                        className="px-5 py-3 rounded-xl bg-[#245D61] hover:bg-[#1B484B] text-white text-sm font-semibold shadow-sm shadow-[#245D61]/25 flex items-center space-x-2 transition cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {isEn
                            ? 'Enable Camera & Microphone'
                            : 'Aktifkan Kamera & Mikrofon'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* State: Sedang Memulai Kamera */}
                  {cameraState === 'starting' && (
                    <div className="flex flex-col items-center justify-center py-12 space-y-3 text-[#245D61]">
                      <Loader2 className="w-8 h-8 animate-spin" />
                      <p className="text-sm font-semibold">
                        {isEn
                          ? 'Preparing camera and microphone...'
                          : 'Menyiapkan kamera dan mikrofon...'}
                      </p>
                    </div>
                  )}

                  {/* State: Live Preview (Ready / Countdown / Recording) */}
                  {(cameraState === 'ready' || cameraState === 'countdown' || cameraState === 'recording') && (
                    <div className="space-y-3">
                      <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-4/3 sm:aspect-video border border-[#C6D5D1] shadow-inner">
                        <video
                          ref={liveVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className="w-full h-full object-cover -scale-x-100"
                        />

                        {/* Guide Wajah Halus */}
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="w-36 h-48 sm:w-48 sm:h-60 rounded-full border-2 border-dashed border-white/30" />
                        </div>

                        {/* Badge Status Kiri Atas */}
                        <div className="absolute top-3 left-3 flex items-center space-x-2">
                          {cameraState === 'recording' ? (
                            <span className="px-3 py-1 rounded-full bg-red-600 text-white text-sm font-bold flex items-center space-x-1.5 shadow-lg">
                              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                              <span>REC {elapsedSec.toFixed(1)}s / {recordDurationSec}s</span>
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-semibold flex items-center space-x-1.5 border border-white/15">
                              <Radio className="w-3.5 h-3.5 text-emerald-400" />
                              <span>
                                {isEn
                                  ? `Camera Ready · Target ${targetNote}`
                                  : `Kamera Siap · Target ${targetNote}`}
                              </span>
                            </span>
                          )}
                        </div>

                        {/* Overlay Countdown 3.. 2.. 1.. */}
                        {cameraState === 'countdown' && (
                          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] flex flex-col items-center justify-center text-white space-y-2">
                            <span className="text-sm uppercase tracking-widest font-semibold text-teal-200">
                              {isEn
                                ? `Get Ready to Sing ${targetNote}`
                                : `Siap Bernyanyi Nada ${targetNote}`}
                            </span>
                            <span className="text-6xl font-extrabold font-mono drop-shadow-lg">
                              {countdownVal}
                            </span>
                          </div>
                        )}

                        {/* Progress Bar Durasi Rekam */}
                        {cameraState === 'recording' && (
                          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/50">
                            <div
                              className="h-full bg-red-500 transition-all duration-100"
                              style={{ width: `${Math.min(100, (elapsedSec / recordDurationSec) * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Bar Level Mikrofon & Kontrol Rekam */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#DCE5E1] rounded-xl p-3.5">
                        <div className="flex items-center space-x-2.5 flex-1">
                          <Mic className={`w-4 h-4 shrink-0 ${micLevel > 12 ? 'text-emerald-600' : 'text-[#5A7375]'}`} />
                          <div className="flex-1 space-y-1">
                            <div className="flex justify-between text-xs font-semibold text-[#546E70]">
                              <span>{isEn ? 'Mic Input Level' : 'Level Suara Mikrofon'}</span>
                              <span>
                                {micLevel > 8
                                  ? isEn
                                    ? 'Voice Detected'
                                    : 'Suara Terdeteksi'
                                  : isEn
                                  ? 'Say something...'
                                  : 'Coba bersuara...'}
                              </span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-[#E5ECE9] overflow-hidden">
                              <div
                                className={`h-full transition-all duration-75 rounded-full ${
                                  micLevel > 75 ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${micLevel}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 justify-stretch sm:justify-end">
                          {cameraState === 'ready' && (
                            <>
                              <select
                                value={recordDurationSec}
                                onChange={(e) => setRecordDurationSec(Number(e.target.value))}
                                className="px-3 py-2 rounded-lg border border-[#CFDCD8] bg-[#F8FAF8] text-sm font-semibold text-[#1A3537] cursor-pointer"
                                title={isEn ? 'Recording duration' : 'Durasi rekaman'}
                              >
                                {durationOptions.map((opt) => (
                                  <option key={opt.seconds} value={opt.seconds}>
                                    {opt.seconds} {isEn ? 'sec' : 'detik'}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={handleStartCountdown}
                                className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center justify-center space-x-1.5 shadow-sm transition cursor-pointer"
                              >
                                <span className="w-2.5 h-2.5 rounded-full bg-white" />
                                <span>{isEn ? 'Start Recording' : 'Mulai Rekam'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  stopCameraStream()
                                  setCameraState('idle')
                                }}
                                className="px-3.5 py-2 rounded-xl bg-[#EFF4F2] hover:bg-[#E1EAE7] text-[#3B5658] text-sm font-semibold transition cursor-pointer"
                              >
                                {isEn ? 'Close' : 'Tutup'}
                              </button>
                            </>
                          )}

                          {cameraState === 'countdown' && (
                            <button
                              type="button"
                              onClick={handleCancelCountdown}
                              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#EFF4F2] hover:bg-[#E1EAE7] text-[#1A3537] text-sm font-semibold transition cursor-pointer"
                            >
                              {isEn ? 'Cancel' : 'Batalkan'}
                            </button>
                          )}

                          {cameraState === 'recording' && (
                            <button
                              type="button"
                              disabled={elapsedSec < 1.5}
                              onClick={handleStopRecordingEarly}
                              className={`w-full sm:w-auto px-4 py-2 rounded-xl text-sm font-bold flex items-center justify-center space-x-1.5 transition ${
                                elapsedSec < 1.5
                                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                  : 'bg-[#1A3537] hover:bg-[#245D61] text-white cursor-pointer shadow-sm'
                              }`}
                            >
                              <Square className="w-4 h-4 fill-current" />
                              <span>
                                {elapsedSec < 1.5
                                  ? isEn
                                    ? 'Min 1.5s...'
                                    : 'Rekam min. 1.5s...'
                                  : isEn
                                  ? 'Finish Recording'
                                  : 'Selesai Rekam'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* State: Rekaman Selesai */}
                  {cameraState === 'recorded' && selectedFile && isRecordedFile && (
                    <div className="flex flex-col items-center justify-center text-center py-6 sm:py-8 space-y-4">
                      <div className="p-4 rounded-2xl bg-emerald-100 text-emerald-700">
                        <Check className="w-8 h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-base font-bold text-emerald-900">
                          {isEn
                            ? 'Live Recording Ready to Analyze!'
                            : 'Rekaman Live Siap Dianalisis!'}
                        </h4>
                        <p className="text-sm text-emerald-800/80 font-mono">
                          {isEn ? 'Duration:' : 'Durasi:'} {recordedDurationActual}{' '}
                          {isEn ? 'sec' : 'detik'} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                        <p className="text-sm text-[#546E70] pt-1">
                          {isEn ? (
                            <>
                              You can preview your video on the right, or click <strong>Start Vocal Analysis</strong> below.
                            </>
                          ) : (
                            <>
                              Kamu bisa memutar preview videomu di sebelah kanan, atau langsung klik tombol <strong>Mulai Analisis Vokal</strong> di bawah.
                            </>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetakeRecording}
                        className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#EEF4F3] border border-[#C6D6D2] text-[#245D61] text-sm font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-xs"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>{isEn ? 'Record Again' : 'Rekam Ulang'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Panel Drag & Drop Upload File */
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`h-full min-h-55 border-2 border-dashed rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center cursor-pointer transition relative overflow-hidden group ${
                    dragOver
                      ? 'border-[#245D61] bg-[#245D61]/8'
                      : selectedFile && !isRecordedFile
                      ? 'border-emerald-500/60 bg-emerald-50/70'
                      : 'border-[#C6D5D1] hover:border-[#245D61]/70 bg-[#F8FAF8] hover:bg-[#EEF4F3]/70'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,.mov,.mp4,.webm"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  <div className="flex flex-col items-center text-center space-y-3">
                    <div className={`p-4 rounded-2xl transition ${
                      selectedFile && !isRecordedFile
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-[#245D61]/10 text-[#245D61] group-hover:scale-110'
                    }`}>
                      {selectedFile && !isRecordedFile ? <Film className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
                    </div>

                    {selectedFile && !isRecordedFile ? (
                      <div>
                        <p className="font-semibold text-base text-emerald-800">{selectedFile.name}</p>
                        <p className="text-sm text-emerald-700/80 mt-1">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB ·{' '}
                          {isEn ? 'Click to change file' : 'Klik untuk ganti file'}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-base text-[#1E3B3D]">
                          {isEn ? (
                            <>
                              Drag &amp; drop a video here, or <span className="text-[#245D61] underline font-semibold">click to browse</span>
                            </>
                          ) : (
                            <>
                              Tarik &amp; letakkan video di sini, atau <span className="text-[#245D61] underline font-semibold">klik untuk telusuri</span>
                            </>
                          )}
                        </p>
                        <p className="text-sm text-[#5A7375] mt-1">
                          {isEn
                            ? 'Formats: .MOV, .MP4, .WEBM (5–10 sec recommended)'
                            : 'Format: .MOV, .MP4, .WEBM (5–10 detik direkomendasikan)'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Panel Kanan: Quick Sample Option & Mini Preview */}
            <div className="lg:col-span-4 flex flex-col justify-between space-y-3">
              {hasSampleVideo && (
                <div
                  onClick={handleSelectSample}
                  className={`p-4 rounded-2xl border cursor-pointer transition flex items-start space-x-3 ${
                    useSample
                      ? 'border-[#245D61] bg-[#245D61]/8 ring-1 ring-[#245D61]/40'
                      : 'border-[#DCE4E0] bg-[#F8FAF8] hover:border-[#B8CBC6] hover:bg-[#EFF5F4]'
                  }`}
                >
                  <div className="p-2 rounded-xl bg-[#245D61]/12 text-[#245D61] mt-0.5">
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#1A3537]">
                        {isEn ? 'Built-in Sample' : 'Sample Bawaan'}
                      </span>
                      {useSample && <Check className="w-4 h-4 text-[#245D61]" />}
                    </div>
                    <p className="text-xs text-[#546E70] truncate mt-0.5">
                      {sampleVideoName || 'VIDEO-2026-11-12-12-33-23.mov'}
                    </p>
                    <p className="text-xs text-[#245D61] font-semibold mt-1">
                      {isEn ? '1-click quick test' : 'Uji cepat 1-klik'}
                    </p>
                  </div>
                </div>
              )}

              {/* Video Player Preview */}
              {videoPreviewUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-[#D4DFDC] bg-slate-900 aspect-video flex items-center justify-center shadow-xs">
                  <video
                    src={videoPreviewUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D4DFDC] bg-[#F8FAF8] aspect-video flex flex-col items-center justify-center text-center p-4 text-sm text-[#6B8385]">
                  <Film className="w-6 h-6 mb-1.5 opacity-60" />
                  <span>
                    {isEn
                      ? 'Recorded or sample video preview will appear here'
                      : 'Preview video rekaman atau sample akan tampil di sini'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Target Note Selection */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label className="text-base font-semibold text-[#1A3537] flex items-center space-x-2">
              <span className="w-6 h-6 rounded-full bg-[#245D61]/12 text-[#245D61] text-xs flex items-center justify-center font-bold">2</span>
              <span>
                {isEn
                  ? 'Select Target Note (With Octave)'
                  : 'Tentukan Nada Target (Beserta Oktaf)'}
              </span>
            </label>

            {hz && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-mono font-semibold px-3 py-1 rounded-lg bg-[#245D61]/10 text-[#245D61] border border-[#245D61]/20">
                  {isEn ? 'Reference Frequency:' : 'Frekuensi Acuan:'} {hz} Hz
                </span>
                <button
                  type="button"
                  onClick={handleTogglePlayTone}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold border transition flex items-center space-x-1.5 cursor-pointer ${
                    isPlayingTone
                      ? 'bg-[#245D61] text-white border-[#245D61] shadow-xs'
                      : 'bg-white hover:bg-[#EDF3F2] text-[#245D61] border-[#C6DAD7]'
                  }`}
                  title={
                    isEn
                      ? 'Play target note tone before singing'
                      : 'Putar contoh bunyi nada target sebelum bernyanyi'
                  }
                >
                  <Volume2 className={`w-4 h-4 ${isPlayingTone ? 'animate-pulse' : ''}`} />
                  <span>
                    {isPlayingTone
                      ? isEn
                        ? 'Playing Tone...'
                        : 'Memutar Nada...'
                      : isEn
                      ? `Listen to ${targetNote}`
                      : `Dengarkan Nada ${targetNote}`}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {/* Toggle opsi nada natural vs pakai # (kres) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-[#546E70]">
                {isEn ? 'Quick Pick (C3 – C4):' : 'Pilih Cepat (C3 – C4):'}
              </span>
              <div className="inline-flex items-center bg-[#EFF4F2] p-0.5 rounded-xl border border-[#D4DFDC] text-xs sm:text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setShowSharps(false)}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    !showSharps
                      ? 'bg-[#245D61] text-white shadow-xs'
                      : 'text-[#4F6A6C] hover:text-[#1A3537]'
                  }`}
                >
                  {isEn ? 'Without #' : 'Tanpa #'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSharps(true)}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    showSharps
                      ? 'bg-[#245D61] text-white shadow-xs'
                      : 'text-[#4F6A6C] hover:text-[#1A3537]'
                  }`}
                >
                  {isEn ? 'With # (Sharp)' : 'Pakai # (Kres)'}
                </button>
              </div>
            </div>

            {/* Quick Pills */}
            <div className="flex flex-wrap gap-2">
              {(showSharps ? CHROMATIC_VOCAL_NOTES : COMMON_VOCAL_NOTES).map((item) => {
                const isSelected = targetNote === item.note
                const isSharp = item.note.includes('#')
                return (
                  <button
                    key={item.note}
                    type="button"
                    onClick={() => handleNoteSelect(item.note)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition flex items-center space-x-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#245D61] text-white shadow-sm shadow-[#245D61]/25'
                        : isSharp
                        ? 'bg-[#E8F0EE] text-[#1D484B] hover:bg-[#DAE7E4] border border-[#C3D7D3]'
                        : 'bg-[#F3F6F4] text-[#2B484A] hover:bg-[#E4ECEA] border border-[#D4DFDC]'
                    }`}
                  >
                    <span>{item.note}</span>
                    <span className="text-xs opacity-75 font-normal">({item.hz} Hz)</span>
                  </button>
                )
              })}
            </div>

            {/* Custom Input */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 pt-1">
              <div className="relative w-full sm:max-w-xs">
                <Music className="w-4 h-4 text-[#5A7375] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customNote}
                  onChange={handleCustomNoteChange}
                  placeholder={
                    isEn ? 'Custom note, e.g. D#4, C4, A3' : 'Ketik nada custom, misal: D#4, C4, A3'
                  }
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F9FBFA] border border-[#C9D7D3] rounded-xl text-base text-[#1A3537] placeholder-[#829A9C] focus:outline-none focus:ring-2 focus:ring-[#245D61] uppercase font-mono"
                />
              </div>
              <p className="text-xs sm:text-sm text-[#546E70]">
                {isEn
                  ? 'Automatically octave-tolerant (e.g. singing D#3 for a D#4 target).'
                  : 'Sistem otomatis toleran oktaf (misal suara pria menyanyi D#3 untuk target D#4).'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Button & Progress */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={
              (!selectedFile && !useSample) ||
              isAnalyzing ||
              cameraState === 'recording' ||
              cameraState === 'countdown'
            }
            className={`w-full py-4 rounded-2xl font-bold text-base transition shadow-md flex items-center justify-center space-x-2 ${
              (!selectedFile && !useSample) ||
              isAnalyzing ||
              cameraState === 'recording' ||
              cameraState === 'countdown'
                ? 'bg-[#E5EBE8] text-[#879E9C] cursor-not-allowed border border-[#D4DFDC] shadow-none'
                : 'bg-linear-to-r from-[#1F5356] via-[#2A6C70] to-[#245D61] hover:from-[#174144] hover:to-[#1F5356] text-white shadow-[#245D61]/25 cursor-pointer hover:scale-[1.005]'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-teal-100" />
                <span>
                  {isEn
                    ? 'Running Vocal & Face Analysis...'
                    : 'Menjalankan Analisis Vokal & Wajah...'}
                </span>
              </>
            ) : (
              <>
                <PlayCircle className="w-5 h-5" />
                <span>{isEn ? 'Start Vocal Analysis' : 'Mulai Analisis Vokal'}</span>
                <ArrowRight className="w-5 h-5 ml-1" />
              </>
            )}
          </button>

          {/* Stepper Status When Analyzing */}
          {isAnalyzing && (
            <div className="mt-4 p-4 rounded-2xl bg-[#EDF5F4] border border-[#C2DAD7] text-sm">
              <div className="flex items-center space-x-2 text-[#245D61] font-semibold mb-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {isEn
                    ? 'Computation Stage in Progress:'
                    : 'Tahap Komputasi Sedang Berlangsung:'}
                </span>
              </div>
              <p className="text-[#274446] font-medium pl-6">
                {analysisSteps[currentStepIndex]}
              </p>
              <div className="w-full bg-[#D1E2DF] h-1.5 rounded-full mt-3 overflow-hidden">
                <div
                  className="bg-linear-to-r from-[#245D61] to-[#4F9694] h-full transition-all duration-500 rounded-full"
                  style={{ width: `${((currentStepIndex + 1) / analysisSteps.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  )
}
