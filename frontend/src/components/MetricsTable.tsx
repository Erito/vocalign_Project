import React from 'react'
import type { SummaryMetrics } from '../types'
import { apiUrl } from '../utils/api'
import { useLanguage } from '../utils/i18n'
import { Download, Table, FileSpreadsheet } from 'lucide-react'

interface MetricsTableProps {
  summary: SummaryMetrics
  downloadId: string
}

export const MetricsTable: React.FC<MetricsTableProps> = ({ summary, downloadId }) => {
  const { lang } = useLanguage()
  const isEn = lang === 'en'

  const facePct =
    summary.total_frames > 0 ? Math.round((summary.faces_detected / summary.total_frames) * 100) : 0
  const lipPct =
    summary.total_frames > 0 ? Math.round((summary.lips_detected / summary.total_frames) * 100) : 0

  const rows = isEn
    ? [
        { label: 'Target Note', value: summary.target_note },
        { label: 'Octave-Adjusted Reference Note', value: summary.ref_note },
        {
          label: 'Octave Shift',
          value:
            summary.octave_shift === 0
              ? '0 (Matched)'
              : `${summary.octave_shift} Octave(s)`,
        },
        { label: 'Video Duration', value: `${summary.video_duration_s} sec` },
        { label: 'Audio Duration', value: `${summary.audio_duration_s} sec` },
        { label: 'Total Video Frames (30 FPS)', value: summary.total_frames.toLocaleString() },
        {
          label: 'Faces Detected (YOLO Face)',
          value: `${summary.faces_detected} frames (${facePct}%)`,
        },
        {
          label: 'Lips Detected (lip-pose.pt)',
          value: `${summary.lips_detected} frames (${lipPct}%)`,
        },
        { label: 'Valid MAR Frames', value: `${summary.valid_mar_frames} frames` },
        { label: 'CREPE Pitch Samples (10 ms)', value: summary.crepe_samples.toLocaleString() },
        { label: 'Stable Vocal Samples', value: `${summary.stable_samples} samples` },
        {
          label: 'Stable & In-Tune Samples',
          value: `${summary.stable_in_tune_samples} samples`,
        },
        { label: 'Pitch & MAR Synced Samples', value: `${summary.synced_samples} samples` },
        { label: 'Median Mouth Opening (MAR)', value: summary.mar_median ?? '-' },
        { label: 'Total Processing Time', value: `${summary.processing_time_s} sec` },
      ]
    : [
        { label: 'Nada Target', value: summary.target_note },
        { label: 'Nada Acuan Setelah Oktaf', value: summary.ref_note },
        {
          label: 'Pergeseran Oktaf',
          value:
            summary.octave_shift === 0 ? '0 (Sesuai)' : `${summary.octave_shift} Oktaf`,
        },
        { label: 'Durasi Video', value: `${summary.video_duration_s} detik` },
        { label: 'Durasi Audio', value: `${summary.audio_duration_s} detik` },
        { label: 'Total Frame Video (30 FPS)', value: summary.total_frames.toLocaleString() },
        {
          label: 'Wajah Terdeteksi (YOLO Face)',
          value: `${summary.faces_detected} frame (${facePct}%)`,
        },
        {
          label: 'Bibir Terdeteksi (lip-pose.pt)',
          value: `${summary.lips_detected} frame (${lipPct}%)`,
        },
        { label: 'Frame MAR Valid', value: `${summary.valid_mar_frames} frame` },
        { label: 'Sampel Pitch CREPE (10 ms)', value: summary.crepe_samples.toLocaleString() },
        { label: 'Sampel Vokal Stabil', value: `${summary.stable_samples} sampel` },
        {
          label: 'Sampel Stabil & Tepat (In-Tune)',
          value: `${summary.stable_in_tune_samples} sampel`,
        },
        { label: 'Sampel Tersinkronisasi Pitch & MAR', value: `${summary.synced_samples} sampel` },
        { label: 'Median Bukaan Mulut (MAR)', value: summary.mar_median ?? '-' },
        { label: 'Waktu Komputasi Total', value: `${summary.processing_time_s} detik` },
      ]

  const handleDownload = () => {
    window.location.href = apiUrl(`/api/download/${downloadId}`)
  }

  return (
    <div className="bg-white/95 border border-[#D8E2DE] rounded-2xl sm:rounded-3xl p-4 sm:p-8 backdrop-blur-xl shadow-sm shadow-[#245D61]/5 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#1A3537] flex items-center space-x-2">
            <Table className="w-5 h-5 text-[#245D61] shrink-0" />
            <span>
              {isEn ? 'Technical Measurements Table' : 'Tabel Ringkasan Pengukuran Teknis'}
            </span>
          </h3>
          <p className="text-sm text-[#526B6D] mt-0.5">
            {isEn
              ? 'Computational telemetry from audio (CREPE) and visual (YOLO Face & Pose) models'
              : 'Data statistik komputasi model audio (CREPE) dan visual (YOLO Face & Pose)'}
          </p>
        </div>

        <button
          onClick={handleDownload}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-linear-to-r from-[#1F5356] to-[#327578] hover:from-[#174144] hover:to-[#245D61] text-white rounded-xl text-sm font-semibold transition shadow-md shadow-[#245D61]/20 flex items-center space-x-2 cursor-pointer hover:scale-[1.02]"
        >
          <Download className="w-4 h-4" />
          <span>{isEn ? 'Download CSV Results (.ZIP)' : 'Download Hasil CSV (.ZIP)'}</span>
        </button>
      </div>

      <div className="border border-[#D8E2DE] rounded-2xl overflow-hidden bg-white">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="bg-[#EEF4F2] border-b border-[#D8E2DE] text-[#245D61] font-semibold">
              <th className="py-3 px-3 sm:px-4">
                {isEn ? 'Measurement Parameter' : 'Parameter Pengukuran'}
              </th>
              <th className="py-3 px-3 sm:px-4 text-right">
                {isEn ? 'Computed Result' : 'Hasil Komputasi'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EEEC]">
            {rows.map((row, index) => (
              <tr
                key={index}
                className={index % 2 === 0 ? 'bg-white hover:bg-[#F3F8F7]' : 'bg-[#F8FAF9] hover:bg-[#ECF3F2]'}
              >
                <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-[#3B5658] font-medium">{row.label}</td>
                <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-right text-[#183537] font-mono font-semibold whitespace-nowrap">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3] text-xs sm:text-sm text-[#4C6668]">
        <div className="flex items-start sm:items-center space-x-2.5">
          <FileSpreadsheet className="w-4 h-4 text-[#245D61] shrink-0 mt-0.5 sm:mt-0" />
          <span className="leading-relaxed">
            {isEn ? 'ZIP archive includes 4 CSV files:' : 'Arsip ZIP berisi 4 berkas CSV:'}{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">pitch.csv</code>,{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">faces.csv</code>,{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">mar.csv</code>,{' '}
            {isEn ? 'and' : 'dan'}{' '}
            <code className="text-[#245D61] bg-[#245D61]/10 px-1.5 py-0.5 rounded font-mono">pitch_mar_sync.csv</code>.
          </span>
        </div>
      </div>
    </div>
  )
}
