import React, { useState } from 'react'
import { Activity, Cpu, Music2, Info, Sparkles, CheckCircle2, X, Globe } from 'lucide-react'
import { useLanguage } from '../utils/i18n'

interface HeaderProps {
  backendConnected: boolean
}

export const Header: React.FC<HeaderProps> = ({ backendConnected }) => {
  const [showInfo, setShowInfo] = useState(false)
  const { lang, setLang } = useLanguage()
  const isEn = lang === 'en'

  return (
    <>
      <header className="border-b border-[#DCE4E0] bg-white/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-linear-to-tr from-[#1D4E51] via-[#28666A] to-[#5B9B99] flex items-center justify-center shadow-md shadow-[#245D61]/20 shrink-0">
              <Music2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-lg sm:text-xl text-[#245D61] tracking-tight whitespace-nowrap">
                  Vocalign AI
                </h1>
                <span className="hidden sm:inline-flex text-xs uppercase font-semibold px-2.5 py-0.5 rounded-full bg-[#245D61]/10 text-[#245D61] border border-[#245D61]/25 whitespace-nowrap">
                  Deep Learning
                </span>
              </div>
              <p className="text-sm text-[#546E70] hidden md:block">
                {isEn
                  ? 'CREPE Pitch Estimation & YOLOv8 Lip Pose Tracking'
                  : 'Estimasi Pitch CREPE & Tracking Pose Bibir YOLOv8'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#F4F7F6] border border-[#D4E0DC] text-xs sm:text-sm whitespace-nowrap">
              <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-[#2D4A4C] font-medium">
                {backendConnected ? (
                  <>
                    <span className="sm:hidden">{isEn ? 'Ready' : 'Siap'}</span>
                    <span className="hidden sm:inline">{isEn ? 'Engine Ready' : 'Mesin Siap'}</span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">{isEn ? 'Connecting...' : 'Menghubungkan...'}</span>
                    <span className="hidden sm:inline">{isEn ? 'Connecting to Engine...' : 'Menghubungkan ke Engine...'}</span>
                  </>
                )}
              </span>
            </div>

            <button
              onClick={() => setShowInfo(true)}
              className="p-2 sm:px-3.5 rounded-lg bg-white hover:bg-[#EDF3F2] border border-[#CFDCD8] text-[#245D61] hover:text-[#183E40] transition flex items-center space-x-1.5 text-sm font-semibold shadow-xs cursor-pointer whitespace-nowrap"
              title={isEn ? 'Model Architecture & Language' : 'Informasi Arsitektur Model & Bahasa'}
            >
              <Info className="w-4 h-4 text-[#245D61]" />
              <span className="hidden sm:inline">{isEn ? 'Model Info' : 'Info Model'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Info Modal */}
      {showInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#152B2D]/45 backdrop-blur-sm p-4"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="bg-white border border-[#D8E2DE] rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-[#5A7375] hover:text-[#1A3537] p-1 rounded-lg hover:bg-[#EFF4F3] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4 pr-8">
              <div className="p-2.5 rounded-xl bg-[#245D61]/10 border border-[#245D61]/20 text-[#245D61] shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-[#1A3537]">
                  {isEn ? 'Vocalign Deep Learning Pipeline' : 'Arsitektur Pipeline Deep Learning Vocalign'}
                </h3>
                <p className="text-sm text-[#546E70]">
                  {isEn
                    ? 'Multi-Modal Audio & Visual Tracking Synchronization'
                    : 'Sinkronisasi Audio Multi-Modal & Visual Tracking'}
                </p>
              </div>
            </div>

            {/* Fitur Ganti Bahasa (Indonesia / English) */}
            <div className="mb-4 p-3.5 rounded-xl bg-[#EEF4F2] border border-[#CFE0DD] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2 text-sm font-semibold text-[#1A3537]">
                <Globe className="w-4 h-4 text-[#245D61]" />
                <span>Language / Bahasa</span>
              </div>
              <div className="inline-flex items-center bg-white p-1 rounded-xl border border-[#D0DFDC]">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#245D61] text-white shadow-xs'
                      : 'text-[#4F6A6C] hover:text-[#1A3537]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    lang === 'id'
                      ? 'bg-[#245D61] text-white shadow-xs'
                      : 'text-[#4F6A6C] hover:text-[#1A3537]'
                  }`}
                >
                  Indonesia
                </button>
              </div>
            </div>

            <div className="space-y-4 text-base text-[#2E484A]">
              <div className="p-4 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-[#245D61] flex items-center space-x-2 mb-1.5">
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>1. Audio Stream: CREPE CNN Pitch Estimation</span>
                </h4>
                <p className="text-sm text-[#4B6466] leading-relaxed">
                  {isEn ? (
                    <>
                      Audio is extracted to mono 16 kHz PCM via FFmpeg. The deep convolutional <strong>CREPE</strong> model predicts fundamental frequency (<span className="font-mono font-medium text-[#245D61]">f<sub>0</sub></span>) every 10 ms (100 Hz). Unvoiced frames are filtered out using a confidence threshold &ge; 0.6. Vibrato is smoothed with a 220 ms median filter, and octaves are normalized globally so singers performing 1 octave higher or lower are evaluated fairly.
                    </>
                  ) : (
                    <>
                      Audio diekstrak menjadi mono 16 kHz PCM menggunakan FFmpeg. Model deep convolutional <strong>CREPE</strong> memprediksi frekuensi dasar (<span className="font-mono font-medium text-[#245D61]">f<sub>0</sub></span>) setiap interval 10 ms (100 Hz). Frame tak bersuara disaring melalui threshold confidence &ge; 0.6. Vibrato dinormalisasi dengan median filter 220 ms. Oktaf target disesuaikan secara global sehingga penyanyi yang bernyanyi 1 oktaf lebih rendah/tinggi tetap terhitung adil.
                    </>
                  )}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-emerald-700 flex items-center space-x-2 mb-1.5">
                  <Cpu className="w-4 h-4 shrink-0" />
                  <span>2. Visual Stream: YOLOv8 Face Detection &amp; Lip-Pose Tracking</span>
                </h4>
                <p className="text-sm text-[#4B6466] leading-relaxed">
                  {isEn ? (
                    <>
                      Video is normalized to a constant 30 FPS. YOLOv8 WIDER FACE detects the primary singer&apos;s face and stabilizes bounding-box motion via rolling mean interpolation. The custom pose model <strong>lip-pose.pt</strong> tracks 4 lip keypoints: <em>left corner</em>, <em>right corner</em>, <em>inner top</em>, and <em>inner bottom</em>.
                    </>
                  ) : (
                    <>
                      Video dinormalisasi ke 30 FPS konstan. Model YOLOv8 WIDER FACE mendeteksi wajah penyanyi terbesar dan menstabilkan pergerakan crop wajah melalui interpolasi rolling mean. Model pose kustom <strong>lip-pose.pt</strong> mendeteksi 4 titik bibir presisi: <em>sudut kiri</em>, <em>sudut kanan</em>, <em>dalam atas</em>, dan <em>dalam bawah</em>.
                    </>
                  )}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-teal-700 flex items-center space-x-2 mb-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>3. Mouth Aspect Ratio (MAR) &amp; Audio-Visual Sync</span>
                </h4>
                <p className="text-sm text-[#4B6466] leading-relaxed">
                  {isEn ? (
                    <>
                      Mouth opening is measured as a scale-invariant ratio: <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">MAR = Vertical / Horizontal</code>. MAR values are interpolated onto CREPE&apos;s 10 ms audio time-grid and smoothed to align vocal pitch offset directly with lip articulation.
                    </>
                  ) : (
                    <>
                      Bukaan mulut dihitung rasio tanpa satuan: <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">MAR = Vertical / Horizontal</code>. Nilai MAR diinterpolasi ke time-grid audio 10 ms CREPE dan dihaluskan, memungkinkan perbandingan langsung antara deviasi nada suara dan gerakan artikulasi bibir.
                    </>
                  )}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#EDF5F4] border border-[#C6DCD9]">
                <h4 className="font-semibold text-[#245D61] text-xs uppercase tracking-wider mb-1">
                  {isEn ? 'Copyright & Development Team' : 'Hak Cipta & Tim Pengembang'}
                </h4>
                <p className="text-sm font-medium text-[#1E3B3D] leading-relaxed">
                  Titus Ericson Bianto - Bryan Valleryan Alvonso - Muhammad Daniel Azmi - Muhammad Nabil Firdiansyah - Muhandis Jundi Rabbani
                </p>
                <p className="text-xs text-[#546E70] mt-1">
                  © {new Date().getFullYear()} Vocalign. {isEn ? 'All rights reserved.' : 'Seluruh hak cipta dilindungi.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowInfo(false)}
                className="px-4 py-2 bg-[#245D61] hover:bg-[#1C494C] text-white rounded-xl text-sm font-medium transition cursor-pointer shadow-xs"
              >
                {isEn ? 'Close' : 'Tutup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
