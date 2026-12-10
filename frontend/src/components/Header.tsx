import React, { useState } from 'react'
import { Activity, Cpu, Music2, Info, Sparkles, CheckCircle2, X } from 'lucide-react'

interface HeaderProps {
  backendConnected: boolean
}

export const Header: React.FC<HeaderProps> = ({ backendConnected }) => {
  const [showInfo, setShowInfo] = useState(false)

  return (
    <>
      <header className="border-b border-[#DCE4E0] bg-white/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-[#1D4E51] via-[#28666A] to-[#5B9B99] flex items-center justify-center shadow-md shadow-[#245D61]/20">
              <Music2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-lg text-[#245D61] tracking-tight">Vocalign AI</h1>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#245D61]/10 text-[#245D61] border border-[#245D61]/25">
                  Deep Learning
                </span>
              </div>
              <p className="text-xs text-[#546E70]">CREPE Pitch Estimation &amp; YOLOv8 Lip Pose Tracking</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#F4F7F6] border border-[#D4E0DC] text-xs">
              <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-[#2D4A4C] font-medium">
                {backendConnected ? 'Engine Ready' : 'Connecting to Engine...'}
              </span>
            </div>

            <button
              onClick={() => setShowInfo(true)}
              className="p-2 px-3 rounded-lg bg-white hover:bg-[#EDF3F2] border border-[#CFDCD8] text-[#245D61] hover:text-[#183E40] transition flex items-center space-x-1.5 text-xs font-semibold shadow-xs cursor-pointer"
              title="Informasi Arsitektur Model"
            >
              <Info className="w-4 h-4 text-[#245D61]" />
              <span className="hidden sm:inline">Info Model</span>
            </button>
          </div>
        </div>
      </header>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#152B2D]/45 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#D8E2DE] rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-[#5A7375] hover:text-[#1A3537] p-1 rounded-lg hover:bg-[#EFF4F3] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-xl bg-[#245D61]/10 border border-[#245D61]/20 text-[#245D61]">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#1A3537]">Arsitektur Pipeline Deep Learning Vocalign</h3>
                <p className="text-xs text-[#546E70]">Sinkronisasi Audio Multi-Modal &amp; Visual Tracking</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#2E484A]">
              <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-[#245D61] flex items-center space-x-2 mb-1.5">
                  <Activity className="w-4 h-4" />
                  <span>1. Audio Stream: CREPE CNN Pitch Estimation</span>
                </h4>
                <p className="text-xs text-[#4B6466] leading-relaxed">
                  Audio diekstrak menjadi mono 16 kHz PCM menggunakan FFmpeg. Model deep convolutional <strong>CREPE</strong> memprediksi frekuensi dasar (<span className="font-mono font-medium text-[#245D61]">f<sub>0</sub></span>) setiap interval 10 ms (100 Hz). Frame tak bersuara disaring melalui threshold confidence &ge; 0.6. Vibrato dinormalisasi dengan median filter 220 ms. Oktaf target disesuaikan secara global sehingga penyanyi yang bernyanyi 1 oktaf lebih rendah/tinggi tetap terhitung adil.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-emerald-700 flex items-center space-x-2 mb-1.5">
                  <Cpu className="w-4 h-4" />
                  <span>2. Visual Stream: YOLOv8 Face Detection &amp; Lip-Pose Tracking</span>
                </h4>
                <p className="text-xs text-[#4B6466] leading-relaxed">
                  Video dinormalisasi ke 30 FPS konstan. Model YOLOv8 WIDER FACE mendeteksi wajah penyanyi terbesar dan menstabilkan pergerakan crop wajah melalui interpolasi rolling mean. Model pose kustom <strong>lip-pose.pt</strong> mendeteksi 4 titik bibir presisi: <em>sudut kiri</em>, <em>sudut kanan</em>, <em>dalam atas</em>, dan <em>dalam bawah</em>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-[#DCE6E3]">
                <h4 className="font-semibold text-teal-700 flex items-center space-x-2 mb-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>3. Mouth Aspect Ratio (MAR) &amp; Audio-Visual Sync</span>
                </h4>
                <p className="text-xs text-[#4B6466] leading-relaxed">
                  Bukaan mulut dihitung rasio tanpa satuan: <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">MAR = Vertical / Horizontal</code>. Nilai MAR diinterpolasi ke time-grid audio 10 ms CREPE dan dihaluskan, memungkinkan perbandingan langsung antara deviasi nada suara dan gerakan artikulasi bibir.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#EDF5F4] border border-[#C6DCD9]">
                <h4 className="font-semibold text-[#245D61] text-xs uppercase tracking-wider mb-1">
                  Hak Cipta &amp; Tim Pengembang
                </h4>
                <p className="text-xs font-medium text-[#1E3B3D] leading-relaxed">
                  Titus Ericson Bianto - Bryan Valleryan Alvonso - Muhammad Daniel Azmi - Muhammad Nabil Firdiansyah - Muhandis Jundi Rabbani
                </p>
                <p className="text-[11px] text-[#546E70] mt-1">
                  © {new Date().getFullYear()} Vocalign. Seluruh hak cipta dilindungi.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowInfo(false)}
                className="px-4 py-2 bg-[#245D61] hover:bg-[#1C494C] text-white rounded-xl text-sm font-medium transition cursor-pointer shadow-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
