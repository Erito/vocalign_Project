import type { SummaryMetrics, VerdictInfo } from '../types'
import type { Language } from './i18n'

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
  classifiedVerdict: string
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
 * oleh penyanyi maupun pengunjung pameran dalam bahasa Inggris (default) atau Indonesia.
 */
export function buildVocalFeedback(
  verdict: VerdictInfo,
  summary: SummaryMetrics,
  lang: Language = 'en'
): VocalCoachReport {
  const isEn = lang === 'en'
  const targetNote = summary.target_note || 'Target'
  const refNote = summary.ref_note || targetNote
  const marMedian = summary.mar_median

  // Kondisi bila suara tidak cukup terdengar / tidak ada frame stabil
  if (verdict.pesan || !verdict.VONIS || summary.stable_samples === 0) {
    return {
      hasVoice: false,
      headline: isEn ? 'Voice Not Clearly Detected Yet' : 'Suara Belum Terdeteksi Jelas',
      classifiedVerdict: isEn ? 'INSUFFICIENT VOICE SIGNAL' : 'SUARA BELUM TERDETEKSI',
      overallBadge: isEn ? 'Try Recording Again' : 'Perlu Rekam Ulang',
      overallTone: 'amber',
      narrative: isEn
        ? 'The system has not captured a steady singing tone long enough to evaluate. Try singing one clear note slightly louder for 2–4 seconds.'
        : verdict.pesan ||
          'Sistem belum menangkap suara bernyanyi yang cukup panjang atau stabil. Coba nyanyikan satu nada dengan suara lebih mantap selama 2–4 detik.',
      octaveExplanation: null,
      intonation: {
        title: isEn ? 'Pitch Accuracy' : 'Ketepatan Nada',
        statusLabel: isEn ? 'Not Detected' : 'Belum Terbaca',
        tone: 'amber',
        description: isEn
          ? 'Vocal volume was too soft or the note was too short to measure pitch accuracy.'
          : 'Volume vokal terlalu pelan atau durasi suara terlalu singkat untuk diukur kejelasan nadanya.',
      },
      stability: {
        title: isEn ? 'Vocal Stability' : 'Kestabilan Suara',
        statusLabel: isEn ? 'Not Detected' : 'Belum Terbaca',
        tone: 'amber',
        description: isEn
          ? 'Hold one clear vowel sound (like "Aaa..." or "Laaa...") steadily for at least 2 seconds so the model can analyze it.'
          : 'Tahan satu nada vokal (misalnya "Aaa..." atau "Laaa...") dengan stabil minimal 2 detik agar sistem bisa menganalisis.',
      },
      articulation: buildArticulationPillar(marMedian, lang),
      tips: isEn
        ? [
            'Keep the microphone 15–30 cm from your mouth and avoid noisy surroundings.',
            'Click "Listen to Note" first, then match the pitch with a clear sustained vowel ("Aaa...").',
          ]
        : [
            'Dekatkan mikrofon sekitar 15–30 cm dari mulut dan pastikan ruangan tidak terlalu bising.',
            'Klik tombol "Dengarkan Nada" terlebih dahulu, lalu ikuti nadanya dengan suara vokal yang jelas ("Aaa...").',
          ],
    }
  }

  const vonis = verdict.VONIS
  const isIntune = vonis.includes('IN-TUNE')
  const isFlat = vonis.includes('FLAT')
  const isSharp = vonis.includes('SHARP')

  const classifiedVerdict = isEn
    ? isIntune
      ? 'IN-TUNE (On Pitch)'
      : isFlat
      ? 'FLAT (Too Low)'
      : isSharp
      ? 'SHARP (Too High)'
      : 'OFF-PITCH (> 1 Semitone Off)'
    : vonis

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
      : isEn
      ? `You sang ${Math.abs(shift)} octave(s) ${
          shift < 0 ? 'lower' : 'higher'
        } (${refNote}) than target ${targetNote}. This is completely natural for different vocal ranges, so you are still evaluated fairly.`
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
      headline = isEn
        ? 'Awesome! Your Pitch Is Spot-On'
        : 'Luar Biasa! Pitch Suaramu Sangat Tepat'
      overallBadge = isEn ? 'Highly Accurate' : 'Sangat Akurat'
      narrative = isEn
        ? `Your voice locked onto ${refNote} with ${inTunePct}% of your singing right in the accurate zone. Your pitch ear and breath control are very strong.`
        : `Suaramu menempel sangat presisi pada nada ${refNote} dengan ${inTunePct}% bagian suara tepat di zona akurat. Kontrol pendengaran nada (pitch ear) dan napasmu sudah sangat baik.`
    } else if (inTunePct >= 55) {
      headline = isEn
        ? 'Great Job! On Pitch (In-Tune)'
        : 'Bagus! Nada Sudah Tepat (In-Tune)'
      overallBadge = isEn ? 'In-Tune' : 'Tepat Nada'
      const lean = isEn
        ? flatPct > sharpPct + 5
          ? 'dipping slightly low in a few moments'
          : sharpPct > flatPct + 5
          ? 'rising slightly high in a few moments'
          : 'gentle natural vibrato'
        : flatPct > sharpPct + 5
        ? 'sedikit turun di beberapa titik'
        : sharpPct > flatPct + 5
        ? 'sedikit naik di beberapa titik'
        : 'dinamika vibrato ringan'
      narrative = isEn
        ? `Overall your voice stayed right around ${refNote} (${inTunePct}% in-tune), with ${lean}.`
        : `Secara keseluruhan suaramu sudah berada di jalur nada ${refNote} (${inTunePct}% tepat nada), dengan ${lean}.`
    } else {
      headline = isEn
        ? 'Centered on Target, Slightly Unsteady'
        : 'Rata-Rata Tepat, Namun Masih Naik-Turun'
      overallBadge = isEn ? 'Fairly Accurate' : 'Cukup Tepat'
      narrative = isEn
        ? `Your average pitch centered right around ${refNote}, though it drifted slightly sharp or flat along the way (${inTunePct}% consistent in-tune).`
        : `Titik tengah suaramu sudah menyentuh nada ${refNote}, tetapi sepanjang nyanyian pitch masih sempat bergeser naik atau turun sehingga akurasi konsistennya di angka ${inTunePct}%.`
    }
  } else if (isFlat) {
    overallTone = 'amber'
    headline = isEn
      ? 'Pitch Tends Slightly Low (Flat)'
      : 'Nada Cenderung Sedikit Rendah (Flat)'
    overallBadge = isEn ? 'Slightly Flat' : 'Agak Rendah'
    const level = isEn
      ? Math.abs(medCent) <= 50
        ? 'a bit low'
        : 'noticeably low'
      : Math.abs(medCent) <= 50
      ? 'sedikit turun'
      : 'cukup turun'
    narrative = isEn
      ? `Your voice sounded ${level} by about ${Math.abs(medCent)} cents below ${refNote}. This often happens when breath support relaxes or tone feels heavy.`
      : `Suaramu terdengar ${level} sekitar ${Math.abs(medCent)} cent di bawah nada ${refNote}. Ini sering terjadi saat dukungan napas mulai mengendur atau posisi suara terasa berat.`
  } else if (isSharp) {
    overallTone = 'rose'
    headline = isEn
      ? 'Pitch Tends Slightly High (Sharp)'
      : 'Nada Cenderung Sedikit Tinggi (Sharp)'
    overallBadge = isEn ? 'Slightly Sharp' : 'Agak Tinggi'
    const level = isEn
      ? Math.abs(medCent) <= 50
        ? 'a bit high'
        : 'noticeably pushed high'
      : Math.abs(medCent) <= 50
      ? 'sedikit naik'
      : 'cukup terdorong naik'
    narrative = isEn
      ? `Your voice sounded ${level} by about +${Math.abs(medCent)} cents above ${refNote}. Usually this comes from extra air pressure or mild throat tension.`
      : `Suaramu terdengar ${level} sekitar +${Math.abs(medCent)} cent di atas nada ${refNote}. Biasanya muncul karena dorongan udara berlebih atau ketegangan ringan di tenggorokan.`
  } else {
    overallTone = 'red'
    headline = isEn
      ? 'Pitch Is Off Target'
      : 'Nada Masih Meleset dari Target'
    overallBadge = isEn ? 'Needs Adjustment' : 'Perlu Penyesuaian'
    const direction = isEn
      ? medCent < 0
        ? 'lower'
        : 'higher'
      : medCent < 0
      ? 'lebih rendah'
      : 'lebih tinggi'
    narrative = isEn
      ? `Your pitch was more than one piano key away (about ${Math.abs(medCent)} cents ${direction}) from ${refNote}. Play the reference tone first and ease into the note.`
      : `Pitch suaramu masih meleset lebih dari 1 tuts piano (sekitar ${Math.abs(medCent)} cent ${direction}) dari acuan ${refNote}. Dengarkan dulu bunyi nada targetnya, lalu coba bidik ulang perlahan.`
  }

  // 2. Pilar Intonasi
  const intonation: FeedbackPillar = isIntune
    ? {
        title: isEn ? 'Pitch Accuracy' : 'Ketepatan Nada (Intonasi)',
        statusLabel: isEn
          ? inTunePct >= 75
            ? 'Very Accurate'
            : 'Good'
          : inTunePct >= 75
          ? 'Sangat Akurat'
          : 'Baik',
        tone: 'emerald',
        description: isEn
          ? `${inTunePct}% of your sung note stayed accurately on ${refNote} (median offset only ${
              medCent > 0 ? `+${medCent}` : medCent
            } cents).`
          : `${inTunePct}% dari durasi nyanyianmu tepat di nada ${refNote} (rata-rata geser hanya ${
              medCent > 0 ? `+${medCent}` : medCent
            } cent).`,
      }
    : isFlat
    ? {
        title: isEn ? 'Pitch Accuracy' : 'Ketepatan Nada (Intonasi)',
        statusLabel: isEn ? 'Tends Flat (Low)' : 'Cenderung Flat (Rendah)',
        tone: 'amber',
        description: isEn
          ? `${flatPct}% of your singing dipped below ${refNote}, while ${inTunePct}% hit the target accurately.`
          : `${flatPct}% bagian suaramu berada di bawah nada ${refNote}, sementara ${inTunePct}% sudah masuk tepat sasaran.`,
      }
    : isSharp
    ? {
        title: isEn ? 'Pitch Accuracy' : 'Ketepatan Nada (Intonasi)',
        statusLabel: isEn ? 'Tends Sharp (High)' : 'Cenderung Sharp (Tinggi)',
        tone: 'rose',
        description: isEn
          ? `${sharpPct}% of your singing went slightly above ${refNote}, while ${inTunePct}% stayed right on target.`
          : `${sharpPct}% bagian suaramu sedikit melewati batas atas nada ${refNote}, sementara ${inTunePct}% sudah tepat sasaran.`,
      }
    : {
        title: isEn ? 'Pitch Accuracy' : 'Ketepatan Nada (Intonasi)',
        statusLabel: isEn ? 'Off Target' : 'Belum Masuk Nada Target',
        tone: 'red',
        description: isEn
          ? `${wrongPct}% of your singing shifted more than 1 semitone away from ${refNote}. Match the starting note before recording.`
          : `${wrongPct}% bagian suaramu bergeser lebih dari 1 semitone dari acuan ${refNote}. Coba cocokkan nada awal sebelum merekam.`,
      }

  // 3. Pilar Kestabilan Suara
  let stability: FeedbackPillar
  if (stdCent <= 15) {
    stability = {
      title: isEn ? 'Vocal Stability' : 'Kestabilan Suara',
      statusLabel: isEn ? 'Rock Steady' : 'Sangat Stabil',
      tone: 'emerald',
      description: isEn
        ? 'Your tone stayed smooth, steady, and well-controlled throughout the sustained note with minimal wobble.'
        : 'Aliran suaramu terdengar lurus, mantap, dan terkontrol sepanjang nada ditahan tanpa goyangan berlebih.',
    }
  } else if (stdCent <= 30) {
    stability = {
      title: isEn ? 'Vocal Stability' : 'Kestabilan Suara',
      statusLabel: isEn ? 'Fairly Steady' : 'Cukup Stabil',
      tone: 'teal',
      description: isEn
        ? 'Your pitch held well. Slight variations look like natural gentle vibrato.'
        : 'Nada suaramu terjaga dengan baik. Goyangan ringan yang muncul masih tergolong natural seperti vibrato halus.',
    }
  } else if (stdCent <= 55) {
    stability = {
      title: isEn ? 'Vocal Stability' : 'Kestabilan Suara',
      statusLabel: isEn ? 'Slightly Wobbly' : 'Agak Goyah',
      tone: 'amber',
      description: isEn
        ? 'Pitch drifted up and down mid-note. Steady diaphragmatic airflow will help flatten the line.'
        : 'Nada masih sedikit naik-turun di tengah tarikan suara. Menahan aliran napas dari diafragma bisa membuat nada lebih rata.',
    }
  } else {
    stability = {
      title: isEn ? 'Vocal Stability' : 'Kestabilan Suara',
      statusLabel: isEn ? 'Unsteady' : 'Masih Berubah-Ubah',
      tone: 'rose',
      description: isEn
        ? 'Pitch shifted noticeably during the clip. Try holding one single steady note without breaking airflow.'
        : 'Pitch suaramu sempat melompat atau bergeser cukup lebar selama rekaman. Coba nyanyikan satu nada datar tanpa memutus suara.',
    }
  }

  // 4. Pilar Bukaan Mulut (Artikulasi)
  const articulation = buildArticulationPillar(marMedian, lang)

  // 5. Saran Latihan Praktis untuk Vokalis
  const tips: string[] = []

  if (isFlat) {
    tips.push(
      isEn
        ? 'Lift your tone slightly with a light upper-cheek smile and keep steady breath support so the pitch does not sag.'
        : 'Angkat sedikit posisi suara dengan senyum tipis di pipi atas dan dorong napas lebih stabil agar nada tidak turun di akhir kalimat.'
    )
  } else if (isSharp) {
    tips.push(
      isEn
        ? 'Relax your jaw, shoulders, and neck before singing. Avoid pushing too much volume so the pitch does not overshoot.'
        : 'Rilekskan rahang, bahu, dan leher sebelum bernyanyi. Hindari memaksa volume suara terlalu keras agar nada tidak terdorong ketinggian.'
    )
  } else if (!isIntune) {
    tips.push(
      isEn
        ? `Click "Listen to Note ${targetNote}", hum it gently ("Mmm...") until it locks in, then open into a clear vowel ("Aaa...").`
        : `Klik tombol "Dengarkan Nada ${targetNote}", senandungkan perlahan ("Mmm...") sampai pas, baru buka suara ("Aaa...") saat merekam.`
    )
  }

  if (stdCent > 30) {
    tips.push(
      isEn
        ? 'Practice diaphragmatic breathing (inhale low into the belly, exhale steadily) to keep the note smooth without wobble.'
        : 'Latih pernapasan diafragma (tarik napas ke perut, tahan hembusan perlahan) supaya nada tetap lurus dan tidak bergetar.'
    )
  }

  if (marMedian !== null && marMedian < 0.2) {
    tips.push(
      isEn
        ? 'Your mouth opening was quite narrow. Drop your lower jaw more on "Ah" or "Oh" vowels for a warmer, clearer sound.'
        : 'Bukaan mulutmu masih relatif kecil. Coba turunkan rahang bawah lebih lega saat membidik vokal "A" atau "O" supaya suara lebih lantang dan bulat.'
    )
  } else if (marMedian === null) {
    tips.push(
      isEn
        ? 'Face the camera straight-on in good lighting so the system can also evaluate your mouth opening.'
        : 'Posisikan wajah lurus menghadap kamera dengan pencahayaan cukup supaya sistem juga bisa mengevaluasi bukaan mulutmu.'
    )
  }

  if (tips.length === 0) {
    tips.push(
      isEn
        ? 'Great breath control and mouth posture! Challenge yourself by trying a higher target note (like G4 or A4).'
        : 'Pertahankan kontrol napas dan bukaan mulutmu! Kamu bisa tantang dirimu mencoba nada lebih tinggi (seperti G4 atau A4) untuk menguji konsistensi.'
    )
  }

  return {
    hasVoice: true,
    headline,
    classifiedVerdict,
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

function buildArticulationPillar(marMedian: number | null, lang: Language): FeedbackPillar {
  const isEn = lang === 'en'

  if (marMedian === null) {
    return {
      title: isEn ? 'Mouth Opening & Articulation' : 'Bukaan Mulut & Artikulasi',
      statusLabel: isEn ? 'Face Not Detected' : 'Wajah Belum Terlihat',
      tone: 'amber',
      description: isEn
        ? 'The camera could not track your lips consistently. Face the camera directly with good lighting.'
        : 'Kamera belum mendeteksi bibir secara konsisten. Pastikan wajah menghadap kamera dan area mulut terlihat terang.',
    }
  }

  if (marMedian < 0.18) {
    return {
      title: isEn ? 'Mouth Opening & Articulation' : 'Bukaan Mulut & Artikulasi',
      statusLabel: isEn ? 'Quite Closed' : 'Cenderung Tertutup',
      tone: 'amber',
      description: isEn
        ? `Mouth opening was narrow (MAR ${marMedian}). Opening your jaw slightly wider helps produce a clearer, fuller tone.`
        : `Bukaan mulut terukur cukup rapat (MAR ${marMedian}). Membuka rahang lebih lega membantu suara keluar lebih jelas dan tidak mendem.`,
    }
  }

  if (marMedian < 0.35) {
    return {
      title: isEn ? 'Mouth Opening & Articulation' : 'Bukaan Mulut & Artikulasi',
      statusLabel: isEn ? 'Moderate / Natural' : 'Sedang / Natural',
      tone: 'teal',
      description: isEn
        ? `Mouth opening is moderate (MAR ${marMedian}), great for relaxed notes. Opening vertically a bit more helps sustain higher notes.`
        : `Bukaan mulut berada di level sedang (MAR ${marMedian}), pas untuk nada santai. Untuk nada tinggi, buka rahang sedikit lebih vertikal.`,
    }
  }

  if (marMedian <= 0.55) {
    return {
      title: isEn ? 'Mouth Opening & Articulation' : 'Bukaan Mulut & Artikulasi',
      statusLabel: isEn ? 'Ideal Opening' : 'Terbuka Ideal',
      tone: 'emerald',
      description: isEn
        ? `Your mouth articulation is well-proportioned and open (MAR ${marMedian}), supporting clear, resonant vocal tone.`
        : `Artikulasi bukaan mulutmu sangat ideal dan proporsional (MAR ${marMedian}), mendukung resonansi suara yang bulat dan jernih.`,
    }
  }

  return {
    title: isEn ? 'Mouth Opening & Articulation' : 'Bukaan Mulut & Artikulasi',
    statusLabel: isEn ? 'Wide & Expressive' : 'Sangat Lebar & Ekspresif',
    tone: 'emerald',
    description: isEn
      ? `You opened your mouth wide and expressively while singing (MAR ${marMedian}), great for strong vocal projection.`
      : `Kamu membuka mulut sangat lebar saat bernyanyi (MAR ${marMedian}), sangat mendukung proyeksi suara kuat dan bertenaga.`,
  }
}
