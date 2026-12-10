import type { SummaryMetrics, VerdictInfo } from '../types'

export type FeedbackTone = 'emerald' | 'amber' | 'rose' | 'red' | 'teal'

export interface FeedbackPillar {
  title: string
  statusLabel: string
  tone: FeedbackTone
  description: string
}

export interface VocalCoachReport {
  hasVoice: boolean
  headline: string
  overallBadge: string
  overallTone: FeedbackTone
  narrative: string
  octaveExplanation: string | null
  intonation: FeedbackPillar
  stability: FeedbackPillar
  articulation: FeedbackPillar
  tips: string[]
}

/**
 * Mengubah metrik teknis (cent, std, MAR) menjadi evaluasi vokal yang mudah dipahami
 * oleh penyanyi maupun pengunjung pameran.
 */
export function buildVocalFeedback(
  verdict: VerdictInfo,
  summary: SummaryMetrics
): VocalCoachReport {
  const targetNote = summary.target_note || 'Target'
  const refNote = summary.ref_note || targetNote
  const marMedian = summary.mar_median

  // Kondisi bila suara tidak cukup terdengar / tidak ada frame stabil
  if (verdict.pesan || !verdict.VONIS || summary.stable_samples === 0) {
    return {
      hasVoice: false,
      headline: 'Suara Belum Terdeteksi Jelas',
      overallBadge: 'Perlu Rekam Ulang',
      overallTone: 'amber',
      narrative:
        verdict.pesan ||
        'Sistem belum menangkap suara bernyanyi yang cukup panjang atau stabil. Coba nyanyikan satu nada dengan suara lebih mantap selama 2–4 detik.',
      octaveExplanation: null,
      intonation: {
        title: 'Ketepatan Nada',
        statusLabel: 'Belum Terbaca',
        tone: 'amber',
        description:
          'Volume vokal terlalu pelan atau durasi suara terlalu singkat untuk diukur kejelasan nadanya.',
      },
      stability: {
        title: 'Kestabilan Suara',
        statusLabel: 'Belum Terbaca',
        tone: 'amber',
        description:
          'Tahan satu nada vokal (misalnya "Aaa..." atau "Laaa...") dengan stabil minimal 2 detik agar sistem bisa menganalisis.',
      },
      articulation: buildArticulationPillar(marMedian),
      tips: [
        'Dekatkan mikrofon sekitar 15–30 cm dari mulut dan pastikan ruangan tidak terlalu bising.',
        'Klik tombol "Dengarkan Nada" terlebih dahulu, lalu ikuti nadanya dengan suara vokal yang jelas ("Aaa...").',
      ],
    }
  }

  const vonis = verdict.VONIS
  const isIntune = vonis.includes('IN-TUNE')
  const isFlat = vonis.includes('FLAT')
  const isSharp = vonis.includes('SHARP')

  const inTunePct = verdict['in_tune_%'] ?? 0
  const flatPct = verdict['flat_%'] ?? 0
  const sharpPct = verdict['sharp_%'] ?? 0
  const wrongPct = verdict['nada_salah_%'] ?? 0
  const medCent = verdict.median_cent ?? 0
  const stdCent = verdict.goyangan_cent ?? 0

  const shift = summary.octave_shift
  const octaveExplanation =
    shift === 0
      ? null
      : `Kamu menyanyikan nada ${Math.abs(shift)} oktaf lebih ${
          shift < 0 ? 'rendah' : 'tinggi'
        } (${refNote}) dari target ${targetNote}. Ini wajar untuk karakter suara yang berbeda, sehingga tetap dinilai akurat oleh sistem.`

  // 1. Headline & Narasi Utama
  let headline = ''
  let overallBadge = ''
  let overallTone: FeedbackTone = 'emerald'
  let narrative = ''

  if (isIntune) {
    overallTone = 'emerald'
    if (inTunePct >= 80) {
      headline = 'Luar Biasa! Pitch Suaramu Sangat Tepat'
      overallBadge = 'Sangat Akurat'
      narrative = `Suaramu menempel sangat presisi pada nada ${refNote} dengan ${inTunePct}% bagian suara tepat di zona akurat. Kontrol pendengaran nada (pitch ear) dan napasmu sudah sangat baik.`
    } else if (inTunePct >= 55) {
      headline = 'Bagus! Nada Sudah Tepat (In-Tune)'
      overallBadge = 'Tepat Nada'
      const lean =
        flatPct > sharpPct + 5
          ? 'sedikit turun di beberapa titik'
          : sharpPct > flatPct + 5
          ? 'sedikit naik di beberapa titik'
          : 'dinamika vibrato ringan'
      narrative = `Secara keseluruhan suaramu sudah berada di jalur nada ${refNote} (${inTunePct}% tepat nada), dengan ${lean}.`
    } else {
      headline = 'Rata-Rata Tepat, Namun Masih Naik-Turun'
      overallBadge = 'Cukup Tepat'
      narrative = `Titik tengah suaramu sudah menyentuh nada ${refNote}, tetapi sepanjang nyanyian pitch masih sempat bergeser naik atau turun sehingga akurasi konsistennya di angka ${inTunePct}%.`
    }
  } else if (isFlat) {
    overallTone = 'amber'
    headline = 'Nada Cenderung Sedikit Rendah (Flat)'
    overallBadge = 'Agak Rendah'
    const level = Math.abs(medCent) <= 50 ? 'sedikit turun' : 'cukup turun'
    narrative = `Suaramu terdengar ${level} sekitar ${Math.abs(medCent)} cent di bawah nada ${refNote}. Ini sering terjadi saat dukungan napas mulai mengendur atau posisi suara terasa berat.`
  } else if (isSharp) {
    overallTone = 'rose'
    headline = 'Nada Cenderung Sedikit Tinggi (Sharp)'
    overallBadge = 'Agak Tinggi'
    const level = Math.abs(medCent) <= 50 ? 'sedikit naik' : 'cukup terdorong naik'
    narrative = `Suaramu terdengar ${level} sekitar +${Math.abs(medCent)} cent di atas nada ${refNote}. Biasanya muncul karena dorongan udara berlebih atau ketegangan ringan di tenggorokan.`
  } else {
    overallTone = 'red'
    headline = 'Nada Masih Meleset dari Target'
    overallBadge = 'Perlu Penyesuaian'
    const direction = medCent < 0 ? 'lebih rendah' : 'lebih tinggi'
    narrative = `Pitch suaramu masih meleset lebih dari 1 tuts piano (sekitar ${Math.abs(medCent)} cent ${direction}) dari acuan ${refNote}. Dengarkan dulu bunyi nada targetnya, lalu coba bidik ulang perlahan.`
  }

  // 2. Pilar Intonasi
  const intonation: FeedbackPillar = isIntune
    ? {
        title: 'Ketepatan Nada (Intonasi)',
        statusLabel: inTunePct >= 75 ? 'Sangat Akurat' : 'Baik',
        tone: 'emerald',
        description: `${inTunePct}% dari durasi nyanyianmu tepat di nada ${refNote} (rata-rata geser hanya ${
          medCent > 0 ? `+${medCent}` : medCent
        } cent).`,
      }
    : isFlat
    ? {
        title: 'Ketepatan Nada (Intonasi)',
        statusLabel: 'Cenderung Flat (Rendah)',
        tone: 'amber',
        description: `${flatPct}% bagian suaramu berada di bawah nada ${refNote}, sementara ${inTunePct}% sudah masuk tepat sasaran.`,
      }
    : isSharp
    ? {
        title: 'Ketepatan Nada (Intonasi)',
        statusLabel: 'Cenderung Sharp (Tinggi)',
        tone: 'rose',
        description: `${sharpPct}% bagian suaramu sedikit melewati batas atas nada ${refNote}, sementara ${inTunePct}% sudah tepat sasaran.`,
      }
    : {
        title: 'Ketepatan Nada (Intonasi)',
        statusLabel: 'Belum Masuk Nada Target',
        tone: 'red',
        description: `${wrongPct}% bagian suaramu bergeser lebih dari 1 semitone dari acuan ${refNote}. Coba cocokkan nada awal sebelum merekam.`,
      }

  // 3. Pilar Kestabilan Suara
  let stability: FeedbackPillar
  if (stdCent <= 15) {
    stability = {
      title: 'Kestabilan Suara',
      statusLabel: 'Sangat Stabil',
      tone: 'emerald',
      description:
        'Aliran suaramu terdengar lurus, mantap, dan terkontrol sepanjang nada ditahan tanpa goyangan berlebih.',
    }
  } else if (stdCent <= 30) {
    stability = {
      title: 'Kestabilan Suara',
      statusLabel: 'Cukup Stabil',
      tone: 'teal',
      description:
        'Nada suaramu terjaga dengan baik. Goyangan ringan yang muncul masih tergolong natural seperti vibrato halus.',
    }
  } else if (stdCent <= 55) {
    stability = {
      title: 'Kestabilan Suara',
      statusLabel: 'Agak Goyah',
      tone: 'amber',
      description:
        'Nada masih sedikit naik-turun di tengah tarikan suara. Menahan aliran napas dari diafragma bisa membuat nada lebih rata.',
    }
  } else {
    stability = {
      title: 'Kestabilan Suara',
      statusLabel: 'Masih Berubah-Ubah',
      tone: 'rose',
      description:
        'Pitch suaramu sempat melompat atau bergeser cukup lebar selama rekaman. Coba nyanyikan satu nada datar tanpa memutus suara.',
    }
  }

  // 4. Pilar Bukaan Mulut (Artikulasi)
  const articulation = buildArticulationPillar(marMedian)

  // 5. Saran Latihan Praktis untuk Vokalis
  const tips: string[] = []

  if (isFlat) {
    tips.push(
      'Angkat sedikit posisi suara dengan senyum tipis di pipi atas dan dorong napas lebih stabil agar nada tidak turun di akhir kalimat.'
    )
  } else if (isSharp) {
    tips.push(
      'Rilekskan rahang, bahu, dan leher sebelum bernyanyi. Hindari memaksa volume suara terlalu keras agar nada tidak terdorong ketinggian.'
    )
  } else if (!isIntune) {
    tips.push(
      `Klik tombol "Dengarkan Nada ${targetNote}", senandungkan perlahan ("Mmm...") sampai pas, baru buka suara ("Aaa...") saat merekam.`
    )
  }

  if (stdCent > 30) {
    tips.push(
      'Latih pernapasan diafragma (tarik napas ke perut, tahan hembusan perlahan) supaya nada tetap lurus dan tidak bergetar.'
    )
  }

  if (marMedian !== null && marMedian < 0.2) {
    tips.push(
      'Bukaan mulutmu masih relatif kecil. Coba turunkan rahang bawah lebih lega saat membidik vokal "A" atau "O" supaya suara lebih lantang dan bulat.'
    )
  } else if (marMedian === null) {
    tips.push(
      'Posisikan wajah lurus menghadap kamera dengan pencahayaan cukup supaya sistem juga bisa mengevaluasi bukaan mulutmu.'
    )
  }

  if (tips.length === 0) {
    tips.push(
      'Pertahankan kontrol napas dan bukaan mulutmu! Kamu bisa tantang dirimu mencoba nada lebih tinggi (seperti G4 atau A4) untuk menguji konsistensi.'
    )
  }

  return {
    hasVoice: true,
    headline,
    overallBadge,
    overallTone,
    narrative,
    octaveExplanation,
    intonation,
    stability,
    articulation,
    tips,
  }
}

function buildArticulationPillar(marMedian: number | null): FeedbackPillar {
  if (marMedian === null) {
    return {
      title: 'Bukaan Mulut & Artikulasi',
      statusLabel: 'Wajah Belum Terlihat',
      tone: 'amber',
      description:
        'Kamera belum mendeteksi bibir secara konsisten. Pastikan wajah menghadap kamera dan area mulut terlihat terang.',
    }
  }

  if (marMedian < 0.18) {
    return {
      title: 'Bukaan Mulut & Artikulasi',
      statusLabel: 'Cenderung Tertutup',
      tone: 'amber',
      description: `Bukaan mulut terukur cukup rapat (MAR ${marMedian}). Membuka rahang lebih lega membantu suara keluar lebih jelas dan tidak mendem.`,
    }
  }

  if (marMedian < 0.35) {
    return {
      title: 'Bukaan Mulut & Artikulasi',
      statusLabel: 'Sedang / Natural',
      tone: 'teal',
      description: `Bukaan mulut berada di level sedang (MAR ${marMedian}), pas untuk nada santai. Untuk nada tinggi, buka rahang sedikit lebih vertikal.`,
    }
  }

  if (marMedian <= 0.55) {
    return {
      title: 'Bukaan Mulut & Artikulasi',
      statusLabel: 'Terbuka Ideal',
      tone: 'emerald',
      description: `Artikulasi bukaan mulutmu sangat ideal dan proporsional (MAR ${marMedian}), mendukung resonansi suara yang bulat dan jernih.`,
    }
  }

  return {
    title: 'Bukaan Mulut & Artikulasi',
    statusLabel: 'Sangat Lebar & Ekspresif',
    tone: 'emerald',
    description: `Kamu membuka mulut sangat lebar saat bernyanyi (MAR ${marMedian}), sangat mendukung proyeksi suara kuat dan bertenaga.`,
  }
}
