import React, { useState, useRef, useMemo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { ChartDataPoint } from '../types'
import { useLanguage } from '../utils/i18n'
import {
  Activity,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  AlertCircle,
  Sliders,
} from 'lucide-react'

interface InteractiveChartsProps {
  data: ChartDataPoint[]
  targetNote?: string
}

type ScaleMode = 'detail50' | 'wide250' | 'auto' | 'custom'

export const InteractiveCharts: React.FC<InteractiveChartsProps> = ({ data, targetNote = 'D#4' }) => {
  const { lang } = useLanguage()
  const isEn = lang === 'en'

  const [activeTab, setActiveTab] = useState<'both' | 'pitch' | 'mar'>('both')
  const [scaleMode, setScaleMode] = useState<ScaleMode>('wide250')
  const [customCentLimit, setCustomCentLimit] = useState<number>(250)
  const [isExpandedHeight, setIsExpandedHeight] = useState<boolean>(false)
  const [zoomX, setZoomX] = useState<number>(1)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const points = useMemo(() => data, [data])

  // Hilangkan tooltip saat halaman di-scroll agar tidak tertinggal di posisi lama
  useEffect(() => {
    if (hoverIndex === null) return
    const onScroll = () => {
      setHoverIndex(null)
      setMousePos(null)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [hoverIndex])

  const minT = points && points.length > 0 ? points[0].t : 0
  const maxT = points && points.length > 0 ? points[points.length - 1].t || 1 : 1
  const duration = maxT - minT || 1

  // Kumpulan nilai cent yang stabil
  const centValues = useMemo(() => {
    return (points || [])
      .filter((p) => p.cent !== null && p.stable)
      .map((p) => p.cent as number)
  }, [points])

  const actualMinCent = centValues.length ? Math.min(...centValues) : -50
  const actualMaxCent = centValues.length ? Math.max(...centValues) : 50

  // Tentukan batas min & max cent berdasarkan mode skala yang dipilih
  const { minCent, maxCent } = useMemo(() => {
    if (scaleMode === 'detail50') {
      return { minCent: -50, maxCent: 50 }
    }
    if (scaleMode === 'wide250') {
      return { minCent: -250, maxCent: 250 }
    }
    if (scaleMode === 'custom') {
      return { minCent: -customCentLimit, maxCent: customCentLimit }
    }
    // 'auto' mode: rentang penuh mencakup seluruh outlier
    const calcMin = Math.min(-50, Math.floor(actualMinCent / 25) * 25)
    const calcMax = Math.max(50, Math.ceil(actualMaxCent / 25) * 25)
    return { minCent: calcMin, maxCent: calcMax }
  }, [scaleMode, customCentLimit, actualMinCent, actualMaxCent])

  const centRange = maxCent - minCent || 100

  // Cek apakah ada data yang berada di luar viewport saat ini
  const hasOutliersBelow = actualMinCent < minCent
  const hasOutliersAbove = actualMaxCent > maxCent

  // Hitung range MAR (biasanya 0.0 s/d 1.0)
  const marValues = useMemo(() => {
    return (points || [])
      .filter((p) => p.mar_smooth !== null)
      .map((p) => p.mar_smooth as number)
  }, [points])

  const minMar = 0
  const maxMar = marValues.length ? Math.max(0.6, Math.ceil(Math.max(...marValues) * 10) / 10 + 0.1) : 0.8
  const marRange = maxMar - minMar || 1

  // Dimensi dasar SVG
  const baseWidth = 1000
  const width = baseWidth * zoomX
  const heightPitch = isExpandedHeight ? 380 : 250
  const heightMar = isExpandedHeight ? 200 : 160
  const padL = 72
  const padR = 25
  const padT = 20
  const padB = 32

  const plotW = width - padL - padR
  const plotHPitch = heightPitch - padT - padB
  const plotHMar = heightMar - padT - padB

  // Fungsi konversi koordinat
  const getX = (t: number) => padL + ((t - minT) / duration) * plotW
  const getYCent = (cent: number) => padT + plotHPitch - ((cent - minCent) / centRange) * plotHPitch
  const getYMar = (mar: number) => padT + plotHMar - ((mar - minMar) / marRange) * plotHMar

  // Jalur segmen pitch dengan pewarnaan status
  const pitchSegments = useMemo(() => {
    if (!points || points.length === 0) return []
    const segments: Array<{ points: string; color: string; status: string }> = []
    type Segment = { points: string[]; color: string; status: string }
    let currentSegment: Segment | null = null

    for (const p of points) {
      if (p.cent !== null && p.stable) {
        const x = getX(p.t).toFixed(1)
        const y = getYCent(p.cent).toFixed(1)
        const pointStr = `${x},${y}`

        let color = '#059669' // in-tune (emerald-600)
        if (p.status === 'flat') color = '#d97706' // amber-600
        else if (p.status === 'sharp') color = '#e11d48' // rose-600
        else if (p.status === 'nada-salah') color = '#dc2626' // red-600

        if (!currentSegment || currentSegment.status !== p.status) {
          if (currentSegment && currentSegment.points.length > 1) {
            segments.push({
              points: currentSegment.points.join(' '),
              color: currentSegment.color,
              status: currentSegment.status,
            })
          }
          currentSegment = { points: [pointStr], color, status: p.status }
        } else {
          currentSegment.points.push(pointStr)
        }
      } else {
        if (currentSegment && currentSegment.points.length > 1) {
          segments.push({
            points: currentSegment.points.join(' '),
            color: currentSegment.color,
            status: currentSegment.status,
          })
        }
        currentSegment = null
      }
    }

    if (currentSegment && currentSegment.points.length > 1) {
      segments.push({
        points: currentSegment.points.join(' '),
        color: currentSegment.color,
        status: currentSegment.status,
      })
    }

    return segments
  }, [points, minT, duration, minCent, centRange, width, plotW, plotHPitch])

  // Jalur MAR Smooth
  const marSmoothPath = useMemo(() => {
    if (!points || points.length === 0) return ''
    const pts = points
      .filter((p) => p.mar_smooth !== null)
      .map((p) => `${getX(p.t).toFixed(1)},${getYMar(p.mar_smooth as number).toFixed(1)}`)
    return pts.length > 1 ? `M ${pts.join(' L ')}` : ''
  }, [points, minT, duration, minMar, maxMar, width, plotW, plotHMar])

  // Area under curve MAR
  const marAreaPath = useMemo(() => {
    if (!points || points.length === 0) return ''
    const valid = points.filter((p) => p.mar_smooth !== null)
    if (valid.length < 2) return ''
    const pts = valid.map((p) => `${getX(p.t).toFixed(1)},${getYMar(p.mar_smooth as number).toFixed(1)}`)
    const firstX = getX(valid[0].t).toFixed(1)
    const lastX = getX(valid[valid.length - 1].t).toFixed(1)
    const bottomY = (padT + plotHMar).toFixed(1)
    return `M ${firstX},${bottomY} L ${pts.join(' L ')} L ${lastX},${bottomY} Z`
  }, [points, minT, duration, minMar, maxMar, width, plotW, plotHMar])

  // Generator Ticks Y Axis untuk Cent
  const yCentTicks = useMemo(() => {
    if (scaleMode === 'detail50') {
      return [50, 25, 0, -25, -50]
    }
    if (scaleMode === 'wide250') {
      return [250, 150, 75, 25, 0, -25, -75, -150, -250]
    }
    if (scaleMode === 'custom') {
      const step = customCentLimit <= 60 ? 20 : customCentLimit <= 150 ? 25 : 50
      const ticks: number[] = [0]
      for (let v = step; v <= customCentLimit; v += step) {
        ticks.push(v)
        ticks.push(-v)
      }
      if (!ticks.includes(25)) ticks.push(25)
      if (!ticks.includes(-25)) ticks.push(-25)
      return Array.from(new Set(ticks)).sort((a, b) => b - a)
    }

    // Auto mode
    const ticks: number[] = [maxCent, 50, 25, 0, -25, -50, minCent]
    if (minCent < -200) {
      const step = Math.ceil(Math.abs(minCent) / 4 / 50) * 50
      for (let v = -step; v > minCent; v -= step) {
        ticks.push(v)
      }
    }
    return Array.from(new Set(ticks)).sort((a, b) => b - a)
  }, [scaleMode, customCentLimit, minCent, maxCent])

  // Hitung posisi tooltip agar selalu mengikuti kursor di viewport dan tidak terjepit
  const tooltipStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!mousePos) return undefined
    const offset = 16
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1200
    const winH = typeof window !== 'undefined' ? window.innerHeight : 800
    const placeLeft = mousePos.x > winW * 0.58
    const placeBelow = mousePos.y < 140

    return {
      position: 'fixed',
      left: placeLeft ? 'auto' : `${Math.max(12, mousePos.x + offset)}px`,
      right: placeLeft ? `${Math.max(12, winW - mousePos.x + offset)}px` : 'auto',
      top: placeBelow ? `${mousePos.y + 20}px` : 'auto',
      bottom: placeBelow ? 'auto' : `${Math.max(12, winH - mousePos.y + offset)}px`,
    }
  }, [mousePos])

  if (!points || points.length === 0) {
    return (
      <div className="bg-white/95 border border-[#D8E2DE] rounded-3xl p-8 text-center text-[#546E70] shadow-sm">
        {isEn ? 'No timeline visualization data available.' : 'Belum ada data visualisasi timeline.'}
      </div>
    )
  }

  // Helper untuk hover mouse desktop & tap sentuh di HP
  const updateHoverFromPointer = (svgEl: SVGSVGElement, clientX: number, clientY: number) => {
    const rect = svgEl.getBoundingClientRect()
    const mouseX = clientX - rect.left
    const svgX = (mouseX / rect.width) * width
    if (svgX < padL || svgX > padL + plotW) {
      setHoverIndex(null)
      setMousePos(null)
      return
    }
    const ratio = (svgX - padL) / plotW
    const hoverT = minT + ratio * duration

    let bestIdx = 0
    let bestDiff = Infinity
    points.forEach((p, idx) => {
      const diff = Math.abs(p.t - hoverT)
      if (diff < bestDiff) {
        bestDiff = diff
        bestIdx = idx
      }
    })
    setHoverIndex(bestIdx)
    setMousePos({ x: clientX, y: clientY })
  }

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    updateHoverFromPointer(e.currentTarget, e.clientX, e.clientY)
  }

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    updateHoverFromPointer(e.currentTarget, e.clientX, e.clientY)
  }

  const handleMouseLeave = () => {
    setHoverIndex(null)
    setMousePos(null)
  }

  // Aksi tombol zoom
  const handleZoomIn = () => {
    const currentLimit = scaleMode === 'custom' ? customCentLimit : Math.abs(maxCent)
    const nextLimit = Math.max(30, Math.round(currentLimit * 0.7))
    setCustomCentLimit(nextLimit)
    setScaleMode('custom')
  }

  const handleZoomOut = () => {
    const currentLimit = scaleMode === 'custom' ? customCentLimit : Math.abs(maxCent)
    const nextLimit = Math.min(2000, Math.round(currentLimit * 1.4))
    setCustomCentLimit(nextLimit)
    setScaleMode('custom')
  }

  const handleResetZoom = () => {
    setScaleMode('wide250')
    setCustomCentLimit(250)
    setZoomX(1)
  }

  const hoverPoint = hoverIndex !== null ? points[hoverIndex] : null

  // Batas zona In-Tune (±25 cent)
  const yInTuneTop = getYCent(25)
  const yInTuneBottom = getYCent(-25)

  return (
    <div className="bg-white/95 border border-[#D8E2DE] rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm shadow-[#245D61]/5 space-y-5 sm:space-y-6">
      {/* Header Utama Grafik & Filter Tab */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#1A3537] flex items-center space-x-2">
            <Activity className="w-5 h-5 text-[#245D61] shrink-0" />
            <span>
              {isEn
                ? 'Audio & Visual Synchronization Charts'
                : 'Grafik Sinkronisasi Audio & Visual'}
            </span>
          </h3>
          <p className="text-sm text-[#526B6D] mt-0.5">
            {isEn
              ? 'Green line inside the green band means your pitch is on target · Bottom chart shows mouth opening while singing'
              : 'Garis hijau di dalam zona hijau berarti nadamu pas · Grafik bawah menunjukkan lebar bukaan mulut saat bernyanyi'}
          </p>
        </div>

        {/* Tab Pilih Stream Data */}
        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-[#EFF4F2] p-1 rounded-xl border border-[#D4DFDC] w-full lg:w-auto">
          <button
            onClick={() => setActiveTab('both')}
            className={`px-2 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer text-center ${
              activeTab === 'both' ? 'bg-[#245D61] text-white shadow-xs' : 'text-[#4F6A6C] hover:text-[#1A3537]'
            }`}
          >
            {isEn ? 'All' : 'Semua'}
          </button>
          <button
            onClick={() => setActiveTab('pitch')}
            className={`px-2 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer text-center ${
              activeTab === 'pitch' ? 'bg-[#245D61] text-white shadow-xs' : 'text-[#4F6A6C] hover:text-[#1A3537]'
            }`}
          >
            {isEn ? 'Pitch Offset' : 'Deviasi Pitch'}
          </button>
          <button
            onClick={() => setActiveTab('mar')}
            className={`px-2 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer text-center ${
              activeTab === 'mar' ? 'bg-[#245D61] text-white shadow-xs' : 'text-[#4F6A6C] hover:text-[#1A3537]'
            }`}
          >
            {isEn ? 'Mouth Opening' : 'Bukaan Mulut'}
          </button>
        </div>
      </div>

      {/* Control Bar: Zoom Vertikal (Y-Cent) & Opsi Tampilan */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3] text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#456062] font-semibold flex items-center space-x-1 text-xs uppercase tracking-wider">
            <Sliders className="w-3.5 h-3.5 text-[#245D61]" />
            <span>{isEn ? 'Vertical Scale (Pitch):' : 'Skala Vertikal (Pitch):'}</span>
          </span>

          {/* Preset Buttons */}
          <div className="flex flex-wrap rounded-lg bg-white border border-[#D4DFDC] p-0.5 gap-0.5">
            <button
              onClick={() => setScaleMode('detail50')}
              title={isEn ? 'Fine intonation detail ±50 cents' : 'Detail intonasi presisi ±50 cent'}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${
                scaleMode === 'detail50'
                  ? 'bg-[#245D61] text-white shadow-xs'
                  : 'text-[#526B6D] hover:text-[#1A3537]'
              }`}
            >
              Detail (±50)
            </button>
            <button
              onClick={() => setScaleMode('wide250')}
              title={isEn ? 'Wide range ±250 cents' : 'Rentang luas ±250 cent'}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${
                scaleMode === 'wide250'
                  ? 'bg-[#245D61] text-white shadow-xs'
                  : 'text-[#526B6D] hover:text-[#1A3537]'
              }`}
            >
              {isEn ? 'Wide (±250)' : 'Luas (±250)'}
            </button>
            <button
              onClick={() => setScaleMode('auto')}
              title={isEn ? 'Show all data including far octaves' : 'Tampilkan seluruh data termasuk oktaf jauh'}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-xs sm:text-sm font-medium transition cursor-pointer ${
                scaleMode === 'auto'
                  ? 'bg-[#245D61] text-white shadow-xs'
                  : 'text-[#526B6D] hover:text-[#1A3537]'
              }`}
            >
              {isEn ? 'All (Auto)' : 'Semua (Auto)'}
            </button>
          </div>

          {/* Tombol Perbesar / Perkecil (+ / -) */}
          <div className="inline-flex items-center space-x-1 bg-white border border-[#D4DFDC] p-0.5 rounded-lg">
            <button
              onClick={handleZoomIn}
              title={isEn ? 'Zoom In Vertical Pitch Scale' : 'Perbesar Skala Pitch (Zoom In Vertikal)'}
              className="p-1.5 rounded hover:bg-[#EDF3F2] text-[#355254] hover:text-[#1A3537] transition cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              title={isEn ? 'Zoom Out Vertical Pitch Scale' : 'Perkecil Skala Pitch (Zoom Out Vertikal)'}
              className="p-1.5 rounded hover:bg-[#EDF3F2] text-[#355254] hover:text-[#1A3537] transition cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              title={isEn ? 'Reset Zoom' : 'Reset Zoom ke Default'}
              className="p-1.5 rounded hover:bg-[#EDF3F2] text-[#546E70] hover:text-[#1A3537] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <span className="text-xs font-mono text-[#245D61] bg-[#E6F0EF] border border-[#C0D8D6] px-2.5 py-1 rounded-md font-semibold">
            {isEn ? 'Range:' : 'Rentang:'} {minCent > 0 ? `+${minCent}` : minCent}{' '}
            {isEn ? 'to' : 's/d'} +{maxCent} {isEn ? 'cents' : 'cent'}
          </span>
        </div>

        {/* Timeline Zoom & Height Expander */}
        <div className="flex items-center space-x-2">
          {/* Zoom Horizontal Timeline */}
          <div className="inline-flex items-center space-x-1 bg-white border border-[#D4DFDC] p-0.5 rounded-lg text-xs">
            <span className="px-1.5 text-[#546E70] font-mono">X:</span>
            {[1, 1.5, 2].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setZoomX(lvl)}
                className={`px-2 py-0.5 rounded font-mono transition cursor-pointer ${
                  zoomX === lvl
                    ? 'bg-[#245D61] text-white font-bold'
                    : 'text-[#526B6D] hover:text-[#1A3537]'
                }`}
              >
                {lvl}x
              </button>
            ))}
          </div>

          {/* Toggle Tinggi Kanvas */}
          <button
            onClick={() => setIsExpandedHeight(!isExpandedHeight)}
            className={`px-3 py-1.5 rounded-lg border font-medium flex items-center space-x-1.5 transition cursor-pointer text-sm ${
              isExpandedHeight
                ? 'bg-[#245D61]/12 border-[#245D61]/40 text-[#245D61]'
                : 'bg-white border-[#D4DFDC] text-[#355254] hover:text-[#1A3537]'
            }`}
            title={isEn ? 'Increase chart vertical height' : 'Perbesar tinggi vertikal grafik agar lebih lega'}
          >
            {isExpandedHeight ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>{isEn ? 'Collapse Height' : 'Kecilkan Tinggi'}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                <span>{isEn ? 'Expand Height' : 'Perluas Tinggi'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Outlier Warning Pill */}
      {(hasOutliersBelow || hasOutliersAbove) && scaleMode !== 'auto' && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isEn
                ? `Some notes are outside the current view (${Math.round(actualMinCent)} cents). Scale is focused on the singing range to avoid compression.`
                : `Ada nada di luar tampilan skala (${Math.round(actualMinCent)} cent). Skala saat ini difokuskan ke zona bernyanyi agar tidak dempet.`}
            </span>
          </div>
          <button
            onClick={() => setScaleMode('auto')}
            className="ml-3 px-3 py-1 rounded-md bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-semibold text-xs transition cursor-pointer shrink-0"
          >
            {isEn ? 'View Full Range' : 'Lihat Rentang Lengkap'}
          </button>
        </div>
      )}

      {/* Floating Cursor-Following Tooltip (dirender ke document.body via portal agar tidak terjebak overflow/backdrop-blur) */}
      {hoverPoint && tooltipStyle && typeof document !== 'undefined' &&
        createPortal(
          <div
            style={tooltipStyle}
            className="z-60 bg-white/95 border border-[#C8D7D3] px-4 py-3 rounded-xl shadow-xl backdrop-blur-md pointer-events-none text-sm flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1.5 w-max max-w-[calc(100vw-24px)]"
          >
            <div>
              <span className="text-[#5A7375] block font-mono text-xs">
                {isEn ? 'Time:' : 'Waktu:'}
              </span>
              <span className="font-bold text-[#1A3537] font-mono">{hoverPoint.t.toFixed(2)}s</span>
            </div>
            {hoverPoint.cent !== null && (
              <div>
                <span className="text-[#5A7375] block font-mono text-xs">
                  {isEn ? 'Pitch Offset:' : 'Deviasi Pitch:'}
                </span>
                <span
                  className={`font-bold font-mono ${
                    Math.abs(hoverPoint.cent) <= 25
                      ? 'text-emerald-700'
                      : hoverPoint.cent < 0
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {hoverPoint.cent > 0 ? `+${hoverPoint.cent}` : hoverPoint.cent}{' '}
                  {isEn ? 'cents' : 'cent'}
                </span>
              </div>
            )}
            {hoverPoint.f0 && (
              <div>
                <span className="text-[#5A7375] block font-mono text-xs">Pitch f₀:</span>
                <span className="font-bold text-[#245D61] font-mono">{hoverPoint.f0} Hz</span>
              </div>
            )}
            {hoverPoint.mar_smooth !== null && (
              <div>
                <span className="text-[#5A7375] block font-mono text-xs">
                  {isEn ? 'Mouth MAR:' : 'MAR Mulut:'}
                </span>
                <span className="font-bold text-teal-700 font-mono">
                  {hoverPoint.mar_smooth.toFixed(3)}
                </span>
              </div>
            )}
            <div>
              <span className="text-[#5A7375] block font-mono text-xs">Status:</span>
              <span className="font-semibold uppercase tracking-wider text-xs text-[#1A3537]">
                {hoverPoint.status === 'in-tune'
                  ? isEn
                    ? 'On Pitch (In-Tune)'
                    : 'Tepat (In-Tune)'
                  : hoverPoint.status === 'flat'
                  ? isEn
                    ? 'Low (Flat)'
                    : 'Rendah (Flat)'
                  : hoverPoint.status === 'sharp'
                  ? isEn
                    ? 'High (Sharp)'
                    : 'Tinggi (Sharp)'
                  : hoverPoint.status === 'nada-salah'
                  ? isEn
                    ? 'Off-Pitch'
                    : 'Meleset'
                  : isEn
                  ? 'Pause / Unvoiced'
                  : 'Jeda / Diam'}
              </span>
            </div>
          </div>,
          document.body
        )}

      {/* SVG Canvas Area */}
      <p className="text-xs text-[#546E70] sm:hidden flex items-center justify-end font-medium">
        {isEn
          ? 'Swipe chart sideways to inspect timeline →'
          : 'Geser grafik ke samping untuk melihat detail waktu →'}
      </p>
      <div ref={containerRef} className="relative select-none overflow-x-auto pb-2">
        <div
          className="space-y-4"
          style={{ minWidth: zoomX > 1 ? `${width}px` : undefined }}
        >
          <div className="min-w-145 sm:min-w-full space-y-4">
          {/* Chart 1: Pitch Deviation */}
          {(activeTab === 'both' || activeTab === 'pitch') && (
            <div className="bg-[#FCFDFB] rounded-2xl border border-[#DCE5E1] p-4 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-2">
                <span className="text-sm font-semibold text-[#1A3537] flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                  <span>
                    {isEn
                      ? `Pitch Deviation vs Target (${targetNote})`
                      : `Deviasi Nada Terhadap Target (${targetNote})`}
                  </span>
                </span>
                <div className="flex items-center space-x-3 text-xs text-[#526B6D]">
                  <span className="flex items-center space-x-1">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-500/20 border border-emerald-600/60" />
                    <span>
                      {isEn ? 'In-Tune Zone (±25 cents)' : 'Zona In-Tune (±25 cent)'}
                    </span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <span className="w-3 h-0.5 bg-[#355254]" />
                    <span>{isEn ? 'Reference (0 cents)' : 'Acuan (0 cent)'}</span>
                  </span>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${width} ${heightPitch}`}
                className="w-full h-auto cursor-crosshair overflow-hidden"
                style={{ maxHeight: isExpandedHeight ? '450px' : '300px' }}
                onMouseMove={handleMouseMove}
                onClick={handleSvgClick}
                onMouseLeave={handleMouseLeave}
              >
                <defs>
                  {/* Clip path agar garis data tidak keluar dari kotak plot saat di-zoom */}
                  <clipPath id="pitch-plot-clip">
                    <rect x={padL} y={padT} width={plotW} height={plotHPitch} />
                  </clipPath>
                </defs>

                {/* Background In-Tune Zone (±25 cent) */}
                <g clipPath="url(#pitch-plot-clip)">
                  <rect
                    x={padL}
                    y={Math.min(yInTuneTop, yInTuneBottom)}
                    width={plotW}
                    height={Math.abs(yInTuneBottom - yInTuneTop)}
                    fill="rgba(16, 185, 129, 0.12)"
                    stroke="rgba(5, 150, 105, 0.4)"
                    strokeDasharray="4 4"
                  />
                </g>

                {/* Garis Horizontal Grid & Label Cent */}
                {yCentTicks.map((val) => {
                  const y = getYCent(val)
                  if (y < padT - 5 || y > padT + plotHPitch + 5) return null
                  const isZero = val === 0
                  const isInTuneBoundary = Math.abs(val) === 25

                  return (
                    <g key={val}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke={
                          isZero
                            ? 'rgba(26, 53, 55, 0.45)'
                            : isInTuneBoundary
                            ? 'rgba(5, 150, 105, 0.35)'
                            : 'rgba(26, 53, 55, 0.08)'
                        }
                        strokeWidth={isZero ? 1.5 : 1}
                        strokeDasharray={isInTuneBoundary ? '3 3' : undefined}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        fill={
                          isZero
                            ? '#1A3537'
                            : isInTuneBoundary
                            ? '#059669'
                            : '#5D7678'
                        }
                        fontSize="12"
                        fontWeight={isZero || isInTuneBoundary ? 'bold' : 'normal'}
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {val > 0 ? `+${val}` : val}
                      </text>
                    </g>
                  )
                })}

                {/* Sumbu X Ticks (Waktu / Detik) */}
                {Array.from({ length: 6 * zoomX }).map((_, i) => {
                  const t = minT + (i / (6 * zoomX - 1)) * duration
                  const x = getX(t)
                  return (
                    <g key={i}>
                      <line
                        x1={x}
                        y1={padT + plotHPitch}
                        x2={x}
                        y2={padT + plotHPitch + 5}
                        stroke="rgba(26, 53, 55, 0.25)"
                      />
                      <text
                        x={x}
                        y={padT + plotHPitch + 19}
                        fill="#5D7678"
                        fontSize="12"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {t.toFixed(1)}s
                      </text>
                    </g>
                  )
                })}

                {/* Pitch Data Lines (Di-clip agar tidak tembus keluar area) */}
                <g clipPath="url(#pitch-plot-clip)">
                  {pitchSegments.map((seg, i) => (
                    <polyline
                      key={i}
                      points={seg.points}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isExpandedHeight ? '3' : '2.5'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </g>

                {/* Crosshair Vertikal Indicator */}
                {hoverPoint && (
                  <line
                    x1={getX(hoverPoint.t)}
                    y1={padT}
                    x2={getX(hoverPoint.t)}
                    y2={padT + plotHPitch}
                    stroke="rgba(36, 93, 97, 0.55)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Hover Dot pada Pitch */}
                {hoverPoint && hoverPoint.cent !== null && (
                  <circle
                    cx={getX(hoverPoint.t)}
                    cy={Math.max(padT, Math.min(padT + plotHPitch, getYCent(hoverPoint.cent)))}
                    r="5"
                    fill="#ffffff"
                    stroke={
                      Math.abs(hoverPoint.cent) <= 25
                        ? '#059669'
                        : hoverPoint.cent < 0
                        ? '#d97706'
                        : '#e11d48'
                    }
                    strokeWidth="2.5"
                  />
                )}
              </svg>
            </div>
          )}

          {/* Chart 2: Mouth Aspect Ratio (MAR) */}
          {(activeTab === 'both' || activeTab === 'mar') && (
            <div className="bg-[#FCFDFB] rounded-2xl border border-[#DCE5E1] p-4 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-2">
                <span className="text-sm font-semibold text-[#1A3537] flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#245D61] inline-block animate-pulse" />
                  <span>
                    {isEn
                      ? 'Mouth Opening Dynamics (Mouth Aspect Ratio — MAR)'
                      : 'Dinamika Bukaan Mulut (Mouth Aspect Ratio — MAR)'}
                  </span>
                </span>
                <span className="text-xs text-[#526B6D] font-mono">
                  {isEn
                    ? 'MAR = Inner Lip Vertical / Mouth Corner Horizontal'
                    : 'MAR = Vertikal Bibir Dalam / Horizontal Sudut Bibir'}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${width} ${heightMar}`}
                className="w-full h-auto cursor-crosshair overflow-hidden"
                style={{ maxHeight: isExpandedHeight ? '280px' : '200px' }}
                onMouseMove={handleMouseMove}
                onClick={handleSvgClick}
                onMouseLeave={handleMouseLeave}
              >
                {/* Horizontal Grid lines MAR */}
                {[0, 0.2, 0.4, 0.6, 0.8].map((val) => {
                  if (val > maxMar) return null
                  const y = getYMar(val)
                  return (
                    <g key={val}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke="rgba(26, 53, 55, 0.08)"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        fill="#5D7678"
                        fontSize="12"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {val.toFixed(1)}
                      </text>
                    </g>
                  )
                })}

                {/* Sumbu X Ticks */}
                {Array.from({ length: 6 * zoomX }).map((_, i) => {
                  const t = minT + (i / (6 * zoomX - 1)) * duration
                  const x = getX(t)
                  return (
                    <g key={i}>
                      <line
                        x1={x}
                        y1={padT + plotHMar}
                        x2={x}
                        y2={padT + plotHMar + 5}
                        stroke="rgba(26, 53, 55, 0.25)"
                      />
                      <text
                        x={x}
                        y={padT + plotHMar + 18}
                        fill="#5D7678"
                        fontSize="12"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {t.toFixed(1)}s
                      </text>
                    </g>
                  )
                })}

                {/* MAR Area Fill */}
                {marAreaPath && (
                  <path d={marAreaPath} fill="rgba(36, 93, 97, 0.14)" />
                )}

                {/* MAR Line */}
                {marSmoothPath && (
                  <path
                    d={marSmoothPath}
                    fill="none"
                    stroke="#245D61"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Crosshair indicator */}
                {hoverPoint && (
                  <line
                    x1={getX(hoverPoint.t)}
                    y1={padT}
                    x2={getX(hoverPoint.t)}
                    y2={padT + plotHMar}
                    stroke="rgba(36, 93, 97, 0.55)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}
                {hoverPoint && hoverPoint.mar_smooth !== null && (
                  <circle
                    cx={getX(hoverPoint.t)}
                    cy={getYMar(hoverPoint.mar_smooth)}
                    r="5"
                    fill="#ffffff"
                    stroke="#245D61"
                    strokeWidth="2.5"
                  />
                )}
              </svg>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}
