import React from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  Music,
  ShieldCheck,
  Flame,
  Sparkles,
  MessageSquareHeart,
  Lightbulb,
  Smile,
  Activity,
} from 'lucide-react'
import type { SummaryMetrics, VerdictInfo } from '../types'
import { buildVocalFeedback, type FeedbackTone } from '../utils/vocalFeedback'

interface VerdictBannerProps {
  verdict: VerdictInfo
  summary: SummaryMetrics
}

function getToneClasses(tone: FeedbackTone) {
  switch (tone) {
    case 'emerald':
      return {
        pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        card: 'bg-emerald-50/70 border-emerald-200/80',
        icon: 'text-emerald-600',
        text: 'text-emerald-800',
      }
    case 'amber':
      return {
        pill: 'bg-amber-100 text-amber-800 border-amber-200',
        card: 'bg-amber-50/70 border-amber-200/80',
        icon: 'text-amber-600',
        text: 'text-amber-800',
      }
    case 'rose':
      return {
        pill: 'bg-rose-100 text-rose-800 border-rose-200',
        card: 'bg-rose-50/70 border-rose-200/80',
        icon: 'text-rose-600',
        text: 'text-rose-800',
      }
    case 'red':
      return {
        pill: 'bg-red-100 text-red-800 border-red-200',
        card: 'bg-red-50/70 border-red-200/80',
        icon: 'text-red-600',
        text: 'text-red-800',
      }
    case 'teal':
    default:
      return {
        pill: 'bg-[#E6F0EF] text-[#245D61] border-[#C2DAD7]',
        card: 'bg-[#F3F8F7] border-[#D0E2DF]',
        icon: 'text-[#245D61]',
        text: 'text-[#245D61]',
      }
  }
}

export const VerdictBanner: React.FC<VerdictBannerProps> = ({ verdict, summary }) => {
  const report = buildVocalFeedback(verdict, summary)
  const vonis = verdict.VONIS || (report.hasVoice ? 'HASIL PENGUJIAN' : 'SUARA BELUM TERDETEKSI')
  const isIntune = vonis.includes('IN-TUNE')
  const isFlat = vonis.includes('FLAT')
  const isSharp = vonis.includes('SHARP')

  const badgeColor = !report.hasVoice
    ? 'bg-amber-50/90 border-amber-200 text-amber-950'
    : isIntune
    ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
    : isFlat
    ? 'bg-amber-50/90 border-amber-200 text-amber-950'
    : isSharp
    ? 'bg-rose-50/90 border-rose-200 text-rose-950'
    : 'bg-red-50/90 border-red-200 text-red-950'

  const icon = !report.hasVoice ? (
    <AlertTriangle className="w-8 h-8 text-amber-600" />
  ) : isIntune ? (
    <CheckCircle2 className="w-8 h-8 text-emerald-600" />
  ) : isFlat ? (
    <TrendingDown className="w-8 h-8 text-amber-600" />
  ) : isSharp ? (
    <TrendingUp className="w-8 h-8 text-rose-600" />
  ) : (
    <AlertCircle className="w-8 h-8 text-red-600" />
  )

  const medCent = verdict.median_cent ?? 0
  const medColor = Math.abs(medCent) <= 25 ? 'text-emerald-700' : medCent < 0 ? 'text-amber-700' : 'text-rose-700'

  const intonationTone = getToneClasses(report.intonation.tone)
  const stabilityTone = getToneClasses(report.stability.tone)
  const articulationTone = getToneClasses(report.articulation.tone)
  const overallTone = getToneClasses(report.overallTone)

  return (
    <div className="bg-white/95 border border-[#D8E2DE] rounded-3xl p-6 sm:p-8 shadow-sm shadow-[#245D61]/5 space-y-6">
      {/* Top Banner Verdict */}
      <div className={`p-6 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${badgeColor}`}>
        <div className="flex items-center space-x-4">
          <div className="p-3 rounded-2xl bg-white/90 border border-current/10 shadow-xs shrink-0">
            {icon}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-bold opacity-80">Hasil Evaluasi Vokal</span>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
              <span className="text-xs font-semibold">Target: {summary.target_note}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
              {report.headline}
            </h2>
            <p className="text-xs mt-1 font-semibold opacity-80">
              Klasifikasi Sistem: {vonis}
            </p>
          </div>
        </div>

        {report.hasVoice && (
          <div className="flex items-center space-x-6 border-t md:border-t-0 md:border-l border-current/15 pt-3 md:pt-0 md:pl-6 shrink-0">
            <div>
              <p className="text-xs opacity-75 font-medium">Geser Nada (Median)</p>
              <p className={`text-2xl font-mono font-bold ${medColor}`}>
                {medCent > 0 ? `+${medCent}` : medCent} <span className="text-xs font-normal opacity-80">cent</span>
              </p>
            </div>
            <div>
              <p className="text-xs opacity-75 font-medium">Akurasi Tepat Nada</p>
              <p className="text-2xl font-mono font-bold text-emerald-700">
                {verdict['in_tune_%'] ?? 0}%
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Deskripsi Ramah Vokalis (Mudah Dibaca Pengunjung Pameran) */}
      <div className="rounded-2xl border border-[#CFE0DD] bg-[#F7FAF9] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-[#245D61]">
              <MessageSquareHeart className="w-4 h-4" />
              <span>Penilaian untuk Vokalis</span>
            </div>
            <p className="text-sm sm:text-base text-[#1A3537] leading-relaxed font-medium">
              {report.narrative}
            </p>
            {report.octaveExplanation && (
              <p className="text-xs text-[#245D61] bg-[#E6F0EF] border border-[#C5DCDA] px-3 py-2 rounded-xl mt-2 inline-flex items-center space-x-2">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{report.octaveExplanation}</span>
              </p>
            )}
          </div>

          <span className={`px-3 py-1 rounded-full border text-xs font-bold shrink-0 ${overallTone.pill}`}>
            {report.overallBadge}
          </span>
        </div>

        {/* 3 Pilar Evaluasi Bahasa Awam */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pilar 1: Ketepatan Nada */}
          <div className={`p-4 rounded-2xl border bg-white ${intonationTone.card}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center space-x-2">
                <Music className={`w-4 h-4 ${intonationTone.icon}`} />
                <span className="text-xs font-bold text-[#1A3537]">{report.intonation.title}</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${intonationTone.pill}`}>
                {report.intonation.statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#3C5658] leading-relaxed">{report.intonation.description}</p>
          </div>

          {/* Pilar 2: Kestabilan Suara */}
          <div className={`p-4 rounded-2xl border bg-white ${stabilityTone.card}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center space-x-2">
                <Activity className={`w-4 h-4 ${stabilityTone.icon}`} />
                <span className="text-xs font-bold text-[#1A3537]">{report.stability.title}</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${stabilityTone.pill}`}>
                {report.stability.statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#3C5658] leading-relaxed">{report.stability.description}</p>
          </div>

          {/* Pilar 3: Bukaan Mulut */}
          <div className={`p-4 rounded-2xl border bg-white ${articulationTone.card}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center space-x-2">
                <Smile className={`w-4 h-4 ${articulationTone.icon}`} />
                <span className="text-xs font-bold text-[#1A3537]">{report.articulation.title}</span>
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${articulationTone.pill}`}>
                {report.articulation.statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#3C5658] leading-relaxed">{report.articulation.description}</p>
          </div>
        </div>

        {/* Saran Latihan Singkat */}
        <div className="p-4 rounded-xl bg-white border border-[#D8E5E2] space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-[#245D61]">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>Saran Latihan untuk Dicoba Berikutnya:</span>
          </div>
          <ul className="space-y-1.5 text-xs text-[#355052] list-disc list-inside">
            {report.tips.map((tip, idx) => (
              <li key={idx} className="leading-relaxed">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Grid Metrics Breakdown & Accuracy Bar (Hanya tampil jika ada suara stabil) */}
      {report.hasVoice && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Target vs Acuan */}
            <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3]">
              <div className="flex items-center space-x-2 text-[#546E70] text-xs font-medium mb-1">
                <Music className="w-4 h-4 text-[#245D61]" />
                <span>Target vs Acuan</span>
              </div>
              <p className="text-base font-bold text-[#1A3537] truncate">{verdict.nada_target || '-'}</p>
              <p className="text-xs text-[#245D61] font-medium mt-0.5 truncate">Acuan: {verdict.nada_acuan || '-'}</p>
            </div>

            {/* Stabilitas Goyangan Cent */}
            <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3]">
              <div className="flex items-center space-x-2 text-[#546E70] text-xs font-medium mb-1">
                <Flame className="w-4 h-4 text-teal-600" />
                <span>Goyangan Pitch (Std)</span>
              </div>
              <p className="text-base font-mono font-bold text-[#1A3537]">
                ± {verdict.goyangan_cent ?? 0} <span className="text-xs font-normal text-[#546E70]">cent</span>
              </p>
              <p className="text-xs text-[#546E70] mt-0.5">Makin kecil makin stabil</p>
            </div>

            {/* Durasi Stabil */}
            <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3]">
              <div className="flex items-center space-x-2 text-[#546E70] text-xs font-medium mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Durasi Suara Stabil</span>
              </div>
              <p className="text-base font-mono font-bold text-[#1A3537]">
                {verdict.durasi_stabil_s ?? 0} <span className="text-xs font-normal text-[#546E70]">detik</span>
              </p>
              <p className="text-xs text-[#546E70] mt-0.5">Di luar masa awalan 200ms</p>
            </div>

            {/* Flat vs Sharp Distribution */}
            <div className="p-4 rounded-2xl bg-[#F6F9F8] border border-[#DCE6E3]">
              <div className="flex items-center space-x-2 text-[#546E70] text-xs font-medium mb-1">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Kecenderungan</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-semibold">
                <span className="text-amber-700">Rendah: {verdict['flat_%'] ?? 0}%</span>
                <span className="text-rose-700">Tinggi: {verdict['sharp_%'] ?? 0}%</span>
              </div>
              <p className="text-[11px] text-[#546E70] mt-1">
                Meleset Jauh: {verdict['nada_salah_%'] ?? 0}%
              </p>
            </div>
          </div>

          {/* Accuracy Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-[#526B6D] font-medium">
              <span>Proporsi Ketepatan Nada Sepanjang Rekaman</span>
              <div className="flex flex-wrap gap-3">
                <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /><span>Tepat (In-Tune)</span></span>
                <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-amber-500" /><span>Rendah (Flat)</span></span>
                <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-rose-500" /><span>Tinggi (Sharp)</span></span>
                <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-red-600" /><span>Meleset</span></span>
              </div>
            </div>
            <div className="w-full h-3 rounded-full bg-[#E3EBE8] overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${verdict['in_tune_%'] ?? 0}%` }}
                title={`Tepat (In-Tune): ${verdict['in_tune_%'] ?? 0}%`}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-500"
                style={{ width: `${verdict['flat_%'] ?? 0}%` }}
                title={`Rendah (Flat): ${verdict['flat_%'] ?? 0}%`}
              />
              <div
                className="bg-rose-500 h-full transition-all duration-500"
                style={{ width: `${verdict['sharp_%'] ?? 0}%` }}
                title={`Tinggi (Sharp): ${verdict['sharp_%'] ?? 0}%`}
              />
              <div
                className="bg-red-600 h-full transition-all duration-500"
                style={{ width: `${verdict['nada_salah_%'] ?? 0}%` }}
                title={`Meleset: ${verdict['nada_salah_%'] ?? 0}%`}
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
