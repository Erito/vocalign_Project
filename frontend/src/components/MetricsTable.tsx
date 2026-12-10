import React from 'react'
import type { SummaryMetrics } from '../types'
import { apiUrl } from '../utils/api'
import { Download, Table, FileSpreadsheet } from 'lucide-react'

interface MetricsTableProps {
  summary: SummaryMetrics
  downloadId: string
}

export const MetricsTable: React.FC<MetricsTableProps> = ({ summary, downloadId }) => {
  const rows = [
    { label: 'Nada Target', value: summary.target_note },
    { label: 'Nada Acuan Setelah Oktaf', value: summary.ref_note },
    { label: 'Pergeseran Oktaf', value: summary.octave_shift === 0 ? '0 (Sesuai)' : `${summary.octave_shift} Oktaf` },
    { label: 'Durasi Video', value: `${summary.video_duration_s} detik` },
    { label: 'Durasi Audio', value: `${summary.audio_duration_s} detik` },
    { label: 'Total Frame Video (30 FPS)', value: summary.total_frames.toLocaleString() },
    { label: 'Wajah Terdeteksi (YOLO Face)', value: `${summary.faces_detected} frame (${summary.total_frames > 0 ? Math.round((summary.faces_detected / summary.total_frames) * 100) : 0}%)` },
    { label: 'Bibir Terdeteksi (lip-pose.pt)', value: `${summary.lips_detected} frame (${summary.total_frames > 0 ? Math.round((summary.lips_detected / summary.total_frames) * 100) : 0}%)` },
    { label: 'Frame MAR Valid', value: `${summary.valid_mar_frames} frame` },
    { label: 'Sampel Pitch CREPE (10 ms)', value: summary.crepe_samples.toLocaleString() },
    { label: 'Sampel Vokal Stabil', value: `${summary.stable_samples} sampel` },
    { label: 'Sampel Stabil & Tepat (In-Tune)', value: `${summary.stable_in_tune_samples} sampel` },
    { label: 'Sampel Tersinkronisasi Pitch & MAR', value: `${summary.synced_samples} sampel` },
    { label: 'Median Bukaan Mulut (MAR)', value: summary.mar_median ?? '-' },
    { label: 'Waktu Komputasi Total', value: `${summary.processing_time_s} detik` },
  ]

  const handleDownload = () => {
    window.location.href = apiUrl(`/api/download/${downloadId}`)
  }

  return (
    <div className="bg-white/95 border border-[#D8E2DE] rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-sm shadow-[#245D61]/5 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[#1A3537] flex items-center space-x-2">
            <Table className="w-5 h-5 text-[#245D61]" />
            <span>Tabel Ringkasan Pengukuran Teknis</span>
          </h3>
          <p className="text-xs text-[#526B6D] mt-0.5">
            Data statistik komputasi model audio (CREPE) dan visual (YOLO Face &amp; Pose)
          </p>
        </div>

        <button
          onClick={handleDownload}
          className="px-4 py-2.5 bg-linear-to-r from-[#1F5356] to-[#327578] hover:from-[#174144] hover:to-[#245D61] text-white rounded-xl text-xs font-semibold transition shadow-md shadow-[#245D61]/20 flex items-center space-x-2 cursor-pointer hover:scale-[1.02]"
        >
          <Download className="w-4 h-4" />
          <span>Download Hasil CSV (.ZIP)</span>
        </button>
      </div>

      <div className="border border-[#D8E2DE] rounded-2xl overflow-hidden bg-white">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#EEF4F2] border-b border-[#D8E2DE] text-[#245D61] font-semibold">
              <th className="py-3 px-4">Parameter Pengukuran</th>
              <th className="py-3 px-4 text-right">Hasil Komputasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EEEC]">
            {rows.map((row, index) => (
              <tr
                key={index}
                className={index % 2 === 0 ? 'bg-white hover:bg-[#F3F8F7]' : 'bg-[#F8FAF9] hover:bg-[#ECF3F2]'}
              >
                <td className="py-2.5 px-4 text-[#3B5658] font-medium">{row.label}</td>
                <td className="py-2.5 px-4 text-right text-[#183537] font-mono font-semibold">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3] flex items-center justify-between text-xs text-[#4C6668]">
        <div className="flex items-center space-x-2">
          <FileSpreadsheet className="w-4 h-4 text-[#245D61] shrink-0" />
          <span>
            Arsip ZIP berisi 4 berkas CSV:{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">pitch.csv</code>,{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">faces.csv</code>,{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">mar.csv</code>, dan{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">pitch_mar_sync.csv</code>.
          </span>
        </div>
      </div>
    </div>
  )
}
