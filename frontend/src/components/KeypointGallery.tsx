import React, { useState, useEffect, useRef } from 'react'
import type { PreviewFrame } from '../types'
import { useLanguage } from '../utils/i18n'
import {
  Camera,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Focus,
} from 'lucide-react'

interface KeypointGalleryProps {
  previews: PreviewFrame[]
  marMedian?: number | null
}

export const KeypointGallery: React.FC<KeypointGalleryProps> = ({ previews, marMedian }) => {
  const { lang } = useLanguage()
  const isEn = lang === 'en'

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [modalZoom, setModalZoom] = useState<number>(1)
  const viewportRef = useRef<HTMLDivElement>(null)

  const selectedItem =
    selectedIndex !== null && previews && previews[selectedIndex]
      ? previews[selectedIndex]
      : null

  // Navigasi keyboard di lightbox (Esc, panah kiri/kanan)
  useEffect(() => {
    if (selectedIndex === null || !previews || previews.length === 0) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null)
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + previews.length) % previews.length
        )
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % previews.length
        )
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedIndex, previews])

  const openModal = (idx: number) => {
    setSelectedIndex(idx)
    setModalZoom(1)
  }

  const closeModal = () => {
    setSelectedIndex(null)
    setModalZoom(1)
  }

  // Fokus otomatis ke bagian bawah wajah (area bibir) saat diperbesar
  const focusOnMouth = () => {
    setModalZoom(2.5)
    setTimeout(() => {
      const el = viewportRef.current
      if (!el) return
      el.scrollTo({
        left: Math.max(0, (el.scrollWidth - el.clientWidth) / 2),
        top: Math.max(0, (el.scrollHeight - el.clientHeight) * 0.85),
        behavior: 'smooth',
      })
    }, 60)
  }

  return (
    <>
      <div className="bg-white/95 border border-[#D8E2DE] rounded-2xl sm:rounded-3xl p-4 sm:p-8 backdrop-blur-xl shadow-sm shadow-[#245D61]/5 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#1A3537] flex items-center space-x-2">
              <Camera className="w-5 h-5 text-[#245D61] shrink-0" />
              <span>
                {isEn
                  ? 'Lip Landmark Visualization (YOLOv8 Pose)'
                  : 'Visualisasi Landmark Bibir (YOLOv8 Pose)'}
              </span>
            </h3>
            <p className="text-sm text-[#526B6D] mt-0.5">
              {isEn ? (
                <>
                  4 lip keypoints detected by <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">lip-pose.pt</code> to compute MAR · <span className="text-[#245D61] font-semibold">Click any image to enlarge</span>
                </>
              ) : (
                <>
                  4 titik bibir yang dideteksi oleh model <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">lip-pose.pt</code> untuk menghitung MAR · <span className="text-[#245D61] font-semibold">Klik gambar untuk memperbesar</span>
                </>
              )}
            </p>
          </div>

          {marMedian !== undefined && marMedian !== null && (
            <div className="px-4 py-2 rounded-xl bg-[#245D61]/10 border border-[#245D61]/20 text-sm font-semibold text-[#245D61]">
              {isEn ? 'Overall Median MAR:' : 'Median MAR Keseluruhan:'}{' '}
              <span className="text-[#163638] font-mono">{marMedian}</span>
            </div>
          )}
        </div>

        {/* Legend & Formula Bar */}
        <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3] flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-[#456062] font-semibold">
              {isEn ? 'Keypoint Legend:' : 'Legenda Titik:'}
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-blue-500 border border-white ring-1 ring-black/15" />
              <span className="text-[#274446] font-medium">
                {isEn ? 'Left Corner' : 'Sudut Kiri'}
              </span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-red-500 border border-white ring-1 ring-black/15" />
              <span className="text-[#274446] font-medium">
                {isEn ? 'Right Corner' : 'Sudut Kanan'}
              </span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white ring-1 ring-black/15" />
              <span className="text-[#274446] font-medium">
                {isEn ? 'Inner Top' : 'Dalam Atas'}
              </span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 border border-white ring-1 ring-black/15" />
              <span className="text-[#274446] font-medium">
                {isEn ? 'Inner Bottom' : 'Dalam Bawah'}
              </span>
            </span>
          </div>

          <div className="text-[#3C5759] font-mono text-xs bg-white px-3 py-1.5 rounded-lg border border-[#D4DFDC]">
            {isEn
              ? 'MAR = Vertical (Top-Bottom) / Horizontal (Left-Right)'
              : 'MAR = Vertikal (Atas-Bawah) / Horizontal (Kiri-Kanan)'}
          </div>
        </div>

        {/* Frame Gallery Grid */}
        {previews && previews.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {previews.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => openModal(idx)}
                className="text-left bg-white border border-[#DCE5E1] rounded-2xl overflow-hidden group hover:border-[#245D61] transition shadow-xs hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#245D61]"
                title={isEn ? 'Click to open & zoom image' : 'Klik untuk membuka & memperbesar gambar'}
              >
                <div className="aspect-square relative overflow-hidden bg-slate-950 flex items-center justify-center">
                  <img
                    src={item.image}
                    alt={item.caption}
                    className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-xs font-mono text-white border border-white/15">
                    Frame #{item.frame}
                  </div>
                  <div className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/55 backdrop-blur-md text-white opacity-80 group-hover:opacity-100 group-hover:bg-[#245D61] transition border border-white/15">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 py-1.5 bg-black/65 backdrop-blur-xs text-xs text-white font-medium text-center opacity-0 group-hover:opacity-100 transition">
                    {isEn ? 'Click to enlarge lip points' : 'Klik untuk perbesar titik bibir'}
                  </div>
                </div>
                <div className="p-3 text-center border-t border-[#E3EBE7] bg-[#FBFDFB]">
                  <p className="text-sm font-semibold text-[#1A3537]">{item.caption}</p>
                  <p className="text-xs text-[#546E70] mt-0.5 font-mono">
                    t = {item.t}s · MAR = {item.mar}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-[#546E70] border border-dashed border-[#C7D6D2] rounded-2xl bg-[#F8FAF8]">
            {isEn
              ? 'No frames with valid MAR keypoints detected yet.'
              : 'Belum ada frame dengan MAR valid yang terdeteksi.'}
          </div>
        )}
      </div>

      {/* Lightbox Modal untuk Melihat Gambar Besar & Zoom Area Bibir */}
      {selectedItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F21]/80 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white border border-[#D4DFDC] rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#DCE5E1] bg-[#F6F9F8] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center space-x-2.5 sm:space-x-3">
                <span className="px-2.5 py-1 rounded-lg bg-[#245D61] text-white text-xs sm:text-sm font-mono font-semibold shrink-0">
                  Frame #{selectedItem.frame}
                </span>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#1A3537]">{selectedItem.caption}</h4>
                  <p className="text-xs text-[#546E70] font-mono">
                    t = {selectedItem.t}s · MAR = {selectedItem.mar}
                  </p>
                </div>
              </div>

              {/* Controls: Fokus Bibir + Zoom + Close */}
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={focusOnMouth}
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#245D61] hover:bg-[#1B494C] text-white text-xs sm:text-sm font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-xs"
                  title={isEn ? 'Zoom directly onto the mouth area' : 'Perbesar langsung ke bagian bibir'}
                >
                  <Focus className="w-4 h-4" />
                  <span>
                    {isEn ? 'Focus Lips' : 'Fokus Bibir'} <span className="hidden sm:inline">(2.5x)</span>
                  </span>
                </button>

                <div className="inline-flex items-center bg-white border border-[#D4DFDC] rounded-lg p-0.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setModalZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                    className="p-1.5 rounded hover:bg-[#EFF4F2] text-[#2B484A] cursor-pointer"
                    title={isEn ? 'Zoom Out' : 'Perkecil'}
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-mono font-semibold text-[#1A3537] text-xs">
                    {modalZoom}x
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalZoom((z) => Math.min(4, +(z + 0.5).toFixed(1)))}
                    className="p-1.5 rounded hover:bg-[#EFF4F2] text-[#2B484A] cursor-pointer"
                    title={isEn ? 'Zoom In' : 'Perbesar'}
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalZoom(1)}
                    className="p-1.5 rounded hover:bg-[#EFF4F2] text-[#546E70] cursor-pointer"
                    title={isEn ? 'Reset Zoom (1x)' : 'Reset Ukuran (1x)'}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 rounded-lg text-[#546E70] hover:text-[#1A3537] hover:bg-[#E7EEEC] transition cursor-pointer"
                  title={isEn ? 'Close (Esc)' : 'Tutup (Esc)'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Image Viewport */}
            <div className="relative flex-1 bg-slate-950 min-h-[55vh] max-h-[68vh] flex items-center justify-center">
              {previews.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIndex((selectedIndex - 1 + previews.length) % previews.length)
                    setModalZoom(1)
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/60 hover:bg-[#245D61] text-white border border-white/20 transition cursor-pointer shadow-lg"
                  title={isEn ? 'Previous Frame (←)' : 'Frame Sebelumnya (←)'}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div
                ref={viewportRef}
                className="w-full h-full max-h-[68vh] overflow-auto flex p-4"
              >
                <img
                  src={selectedItem.image}
                  alt={selectedItem.caption}
                  style={{
                    width: modalZoom === 1 ? 'auto' : `${modalZoom * 420}px`,
                    maxHeight: modalZoom === 1 ? '62vh' : 'none',
                    maxWidth: modalZoom === 1 ? '100%' : 'none',
                  }}
                  className="m-auto shrink-0 rounded-xl shadow-2xl object-contain transition-all duration-200 select-none"
                />
              </div>

              {previews.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIndex((selectedIndex + 1) % previews.length)
                    setModalZoom(1)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/60 hover:bg-[#245D61] text-white border border-white/20 transition cursor-pointer shadow-lg"
                  title={isEn ? 'Next Frame (→)' : 'Frame Berikutnya (→)'}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Modal Footer Legend */}
            <div className="px-5 py-3 border-t border-[#DCE5E1] bg-[#F6F9F8] flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-[#456062] font-semibold">
                  {isEn ? 'Keypoint Legend:' : 'Legenda Titik:'}
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-500 border border-white ring-1 ring-black/15" />
                  <span className="text-[#1A3537] font-medium">
                    {isEn ? 'Left Corner' : 'Sudut Kiri'}
                  </span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-red-500 border border-white ring-1 ring-black/15" />
                  <span className="text-[#1A3537] font-medium">
                    {isEn ? 'Right Corner' : 'Sudut Kanan'}
                  </span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white ring-1 ring-black/15" />
                  <span className="text-[#1A3537] font-medium">
                    {isEn ? 'Inner Top' : 'Dalam Atas'}
                  </span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 border border-white ring-1 ring-black/15" />
                  <span className="text-[#1A3537] font-medium">
                    {isEn ? 'Inner Bottom' : 'Dalam Bawah'}
                  </span>
                </span>
              </div>

              <span className="text-xs text-[#546E70] font-mono">
                {selectedIndex + 1} / {previews.length} ·{' '}
                {isEn
                  ? 'Scroll or click Focus Lips for details'
                  : 'Scroll atau klik Fokus Bibir untuk detail'}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
