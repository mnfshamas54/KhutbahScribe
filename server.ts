import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Set payload limit for large audio file uploads (up to 50MB binary audio ~ 67MB base64)
app.use(express.json({ limit: '85mb' }));
app.use(express.urlencoded({ extended: true, limit: '85mb' }));

// Initialize GoogleGenAI client (User-Agent header required by skill)
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY tidak ditemukan di environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// 1. Endpoint: Transcribe Audio using 'gemini-3.5-transcribe'
app.post('/api/khutbah/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType = 'audio/mp3', title } = req.body;

    if (!audioBase64) {
      res.status(400).json({ error: 'Data berkas audio (base64) wajib disertakan.' });
      return;
    }

    const ai = getAiClient();

    // Clean base64 string if data URI scheme was included
    const cleanBase64 = audioBase64.includes(',')
      ? audioBase64.split(',')[1]
      : audioBase64;

    const audioPart = {
      inlineData: {
        mimeType: mimeType || 'audio/mp3',
        data: cleanBase64,
      },
    };

    const promptText = `Anda adalah transcriber audio khutbah dan ceramah Islam profesional. 
Tugas Anda adalah mentranskripsikan rekaman khutbah ini ke dalam bahasa Indonesia secara verbatim, presisi, dan akurat.
Aturan penting:
1. Pertahankan lafal keagamaan Islam dengan ejaan baku yang benar (misalnya: Alhamdulillah, Shalawat, Bismillah, Taqwa, Rasulullah, Hadits, Surah, Ayat, dsb.).
2. Jika ada kutipan ayat Al-Qur'an atau Hadits berbahasa Arab, tuliskan dengan transliterasi atau lafal Arab yang jelas diikuti terjemahan yang dibacakan oleh khatib.
3. Pisahkan teks ke dalam paragraf-paragraf yang rapi dan logis (misalnya: Muqaddimah/Puji-pujian, Shalawat, Wasiat Taqwa, Isi Pembahasan Utama, Dalil, dan Doa Penutup).
4. Berikan hanya teks hasil transkripsi lengkap tanpa kalimat pembuka atau penutup dari Anda.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [audioPart, { text: promptText }],
      },
    });

    let transcript = '';
    if (response.text) {
      transcript = response.text.trim();
    }

    // gemini-3.5-transcribe returns text inside part.audioTranscription.text
    if (!transcript && response.candidates?.[0]?.content?.parts) {
      const parts = response.candidates[0].content.parts as any[];
      const collected: string[] = [];
      for (const part of parts) {
        if (part.audioTranscription?.text) {
          collected.push(part.audioTranscription.text);
        } else if (part.text) {
          collected.push(part.text);
        }
      }
      transcript = collected.join('\n').trim();
    }

    if (!transcript) {
      res.status(422).json({
        error: 'Tidak terdeteksi suara vokal khutbah yang cukup jelas di dalam audio ini. Harap pastikan suara penceramah terdengar jelas.',
      });
      return;
    }

    res.json({
      success: true,
      transcript,
      title: title || 'Rekaman Khutbah',
    });
  } catch (error: any) {
    console.error('Error saat mentranskripsikan audio khutbah:', error);
    res.status(500).json({
      error: error.message || 'Terjadi kesalahan saat memproses transkripsi audio khutbah.',
    });
  }
});

// 2. Endpoint: Generate 3 Summary Options using 'gemini-3.8-flash'
app.post('/api/khutbah/summarize', async (req: Request, res: Response) => {
  try {
    const { transcript, title, language = 'id' } = req.body;

    if (!transcript || transcript.trim().length === 0) {
      res.status(400).json({ error: 'Teks transkrip wajib disertakan untuk menghasilkan ringkasan.' });
      return;
    }

    const ai = getAiClient();

    const isEnglish = language === 'en';
    const systemInstruction = isEnglish
      ? `You are an expert Islamic sermon and Friday khutbah scholar and religious curator.
Analyze the following sermon transcript and generate 3 structured summary variations in elegant, fluent English enriched with spiritual wisdom:

1. 'structured': Chronological sermon structure following the traditional pillars of the Friday khutbah (Core Theme, Muqaddimah & Praise/Tahmid, Admonition to Taqwa, In-depth Core Discussion Points, Authentic Quran & Hadith citations with English translations and context, and Second Sermon & Concluding Dua).
2. 'refleksi': Congregation heart reflection and soul-purifying insights (Tazkiyatun Nafs, 3-5 personal introspection questions, 4-6 practical weekly action deeds, and an inspirational pearl of wisdom quote from the preacher).
3. 'eksekutif': Quick 2-minute executive summary (Dense 2-paragraph summary, central takeaway message, 3-5 key points, primary scripture compilation with translations, and actionable follow-up recommendations).

Preserve authentic Arabic terms (e.g. Taqwa, Rasulullah, Hadith, Surah, Ayah) with clear English translations and high scholarly fidelity.`
      : `Anda adalah pakar ilmu khutbah Islam dan kurator materi ceramah keagamaan.
Analisis transkrip khutbah berikut dan hasilkan 3 variasi ringkasan terstruktur dalam bahasa Indonesia yang kaya hikmah:

1. 'structured': Format struktur khutbah berurutan sesuai rukun khutbah Jumat (Tema Utama, Muqaddimah, Wasiat Taqwa, Poin-poin Pembahasan Inti yang mendalam, Daftar Dalil Al-Qur'an & Hadis rujukan, serta Khutbah Kedua & Doa Penutup).
2. 'refleksi': Format refleksi batin jamaah (Sentuhan hati, 3-5 pertanyaan muhasabah diri, 4-6 panduan amalan praktis sepekan, dan kutipan mutiara hikmah dari pesan khatib).
3. 'eksekutif': Format ringkasan eksekutif cepat (Ringkasan kilat 2 paragraf padat, pesan sentral, poin kunci esensial, kompilasi dalil utama, dan rekomendasi tindak lanjut).

Pastikan seluruh hasil dalam bahasa Indonesia yang fasih, santun, dan sarat nilai spiritual.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: `Judul Khutbah: ${title || 'Khutbah Jumat'}\nLanguage Requested: ${language}\n\nTeks Transkrip Khutbah:\n${transcript}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            structured: {
              type: Type.OBJECT,
              properties: {
                temaUtama: { type: Type.STRING, description: 'Tema pokok bahasan khutbah' },
                khatibDanWaktu: { type: Type.STRING, description: 'Konteks khatib atau waktu jika terdeteksi' },
                muqaddimah: { type: Type.STRING, description: 'Rangkuman pembukaan, tahmid, dan shalawat' },
                wasiatTaqwa: { type: Type.STRING, description: 'Pesan ajakan meningkatkan taqwa' },
                pembahasanInti: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Poin-poin isi khutbah secara berurutan dan mendalam',
                },
                dalilRujukan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      ayatAtauHadis: { type: Type.STRING, description: 'Nama surah/ayat atau riwayat hadis' },
                      kutipanArabAtauLatin: { type: Type.STRING, description: 'Teks kutipan Arab atau transliterasi' },
                      terjemahan: { type: Type.STRING, description: 'Terjemahan bahasa Indonesia' },
                      konteksKhutbah: { type: Type.STRING, description: 'Pelajaran yang dipetik dalam khutbah' },
                    },
                    required: ['ayatAtauHadis', 'kutipanArabAtauLatin', 'terjemahan', 'konteksKhutbah'],
                  },
                },
                khutbahKeduaDanDoa: { type: Type.STRING, description: 'Intisari khutbah kedua dan permohonan doa penutup' },
              },
              required: ['temaUtama', 'muqaddimah', 'wasiatTaqwa', 'pembahasanInti', 'dalilRujukan', 'khutbahKeduaDanDoa'],
            },
            refleksi: {
              type: Type.OBJECT,
              properties: {
                pesanHati: { type: Type.STRING, description: 'Sentuhan batin dan hikmah tazkiyatun nafs' },
                pertanyaanMuhasabah: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Pertanyaan renungan untuk mengevaluasi diri jamaah',
                },
                amalanPraktisSepekan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      amalan: { type: Type.STRING, description: 'Nama tindakan atau amalan' },
                      kategori: { type: Type.STRING, description: 'Harian, Hari Jumat, Pekanan, atau Sosial' },
                      keterangan: { type: Type.STRING, description: 'Cara praktis melaksanakannya' },
                    },
                    required: ['amalan', 'kategori', 'keterangan'],
                  },
                },
                mutiaraHikmah: { type: Type.STRING, description: 'Kutipan berharga atau quote inspiratif khutbah' },
              },
              required: ['pesanHati', 'pertanyaanMuhasabah', 'amalanPraktisSepekan', 'mutiaraHikmah'],
            },
            eksekutif: {
              type: Type.OBJECT,
              properties: {
                ringkasanCepat: { type: Type.STRING, description: 'Ringkasan padat 150-250 kata' },
                pesanSentral: { type: Type.STRING, description: 'Satu kalimat inti pesan yang harus diingat' },
                poinKunci: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3-5 poin kunci utama' },
                kompilasiDalilUtama: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      ayatAtauHadis: { type: Type.STRING },
                      kutipanArabAtauLatin: { type: Type.STRING },
                      terjemahan: { type: Type.STRING },
                      konteksKhutbah: { type: Type.STRING },
                    },
                    required: ['ayatAtauHadis', 'kutipanArabAtauLatin', 'terjemahan', 'konteksKhutbah'],
                  },
                },
                rekomendasiTindakLanjut: { type: Type.STRING, description: 'Langkah nyata setelah mendengarkan khutbah' },
              },
              required: ['ringkasanCepat', 'pesanSentral', 'poinKunci', 'kompilasiDalilUtama', 'rekomendasiTindakLanjut'],
            },
          },
          required: ['structured', 'refleksi', 'eksekutif'],
        },
      },
    });

    const rawJson = response.text?.trim() || '{}';
    const parsedSummaries = JSON.parse(rawJson);

    res.json({
      success: true,
      summaries: parsedSummaries,
    });
  } catch (error: any) {
    console.error('Error saat menyusun ringkasan khutbah:', error);
    res.status(500).json({
      error: error.message || 'Terjadi kesalahan saat membuat ringkasan khutbah.',
    });
  }
});

// 3. Endpoint: Generate Sample Audio Speech via TTS (gemini-3.8-flash-lite-tts) for immediate testing
app.post('/api/khutbah/generate-sample-audio', async (req: Request, res: Response) => {
  try {
    const { sampleId } = req.body;
    const ai = getAiClient();

    let sampleScript = '';
    let sampleTitle = '';

    if (sampleId === 'amanah') {
      sampleTitle = 'Khutbah: Menjaga Amanah dan Integritas di Setiap Langkah Kehidupan';
      sampleScript = `Alhamdulillahi rabbil 'alamin. Asyhadu alla ilaha illallah, wa asyhadu anna Muhammadan 'abduhu wa rasuluh. 
Kaum muslimin jamaah Jumat rahimakumullah, marilah kita senantiasa meningkatkan ketaqwaan kepada Allah Subhanahu wa Ta'ala. 
Allah berfirman dalam Surah Al-Anfal ayat 27: 'Wahai orang-orang yang beriman, janganlah kamu mengkhianati Allah dan Rasul-Nya, dan janganlah kamu mengkhianati amanah-amanah yang dipercayakan kepadamu, sedang kamu mengetahui.'
Amanah bukan sekadar titipan harta, namun setiap tanggung jawab di tempat kerja, kepemimpinan keluarga, hingga tutur kata lisan kita. Orang yang menjaga amanah akan dinaungi kemuliaan di dunia dan akhirat. 
Mari kita jadikan sepekan ke depan sebagai momentum memperbaiki integritas dan komitmen ibadah kita. Barakallahu li walakum fil Qur'anil 'azhim.`;
    } else {
      sampleTitle = 'Khutbah: Keutamaan Kesabaran dan Kelapangan Hati Menghadapi Ujian';
      sampleScript = `Alhamdulillahilladzi bini'matihi tatimmush shalihat. Shalawat dan salam semoga tercurah kepada baginda Nabi Muhammad Shallallahu 'Alaihi Wasallam.
Sidang Jumat yang dirahmati Allah, taqwa adalah sebaik-baik bekal kehidupan. Allah berfirman dalam Surah Al-Baqarah ayat 153: 'Wahai orang-orang yang beriman, mohonlah pertolongan kepada Allah dengan sabar dan shalat, sesungguhnya Allah beserta orang-orang yang sabar.'
Sabar bukan berarti berdiam diri dalam keluh kesah, melainkan keteguhan hati mengendalikan hawa nafsu dan tawakkal kepada ketetapan Ilahi. Mari luaskan pintu maaf dan perbanyak istighfar dalam setiap langkah kita. Rabbana atina fid-dunya hasanah wa fil akhirati hasanah wa qina 'adzaban-nar.`;
    }

    const ttsResponse = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: sampleScript,
              speechMetadata: {
                style: 'Tenang, khidmat, berwibawa, dan fasih seperti khatib khutbah Jumat',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Charon' },
          },
        },
      },
    });

    const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      res.status(502).json({ error: 'Gagal membuat audio sampel khutbah.' });
      return;
    }

    res.json({
      success: true,
      title: sampleTitle,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      sampleScript,
    });
  } catch (error: any) {
    console.error('Error saat membuat sampel audio TTS:', error);
    res.status(500).json({
      error: error.message || 'Gagal membuat audio sampel khutbah.',
    });
  }
});

// Express error handler for body parser / payload issues
app.use((err: any, _req: Request, res: Response, next: any) => {
  if (err) {
    console.error('Express error caught:', err);
    if (err.type === 'entity.too.large') {
      res.status(413).json({
        error: 'Ukuran berkas audio melebihi batas yang dapat diproses server (maksimal 50MB). Harap kompres audio atau potong durasi khutbah.',
      });
      return;
    }
    res.status(err.status || 500).json({
      error: err.message || 'Terjadi kesalahan sistem pada server.',
    });
    return;
  }
  next();
});

// Vite middleware in dev or static files in production
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`KhutbahScribe server berjalan di http://0.0.0.0:${PORT}`);
});
