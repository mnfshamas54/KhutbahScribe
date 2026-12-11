/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DalilItem {
  ayatAtauHadis: string;
  kutipanArabAtauLatin: string;
  terjemahan: string;
  konteksKhutbah: string;
}

export interface AmalanItem {
  amalan: string;
  kategori: 'Harian' | 'Hari Jumat' | 'Pekanan' | 'Sosial';
  keterangan: string;
}

export interface StructuredKhutbahSummary {
  temaUtama: string;
  khatibDanWaktu?: string;
  muqaddimah: string;
  wasiatTaqwa: string;
  pembahasanInti: string[];
  dalilRujukan: DalilItem[];
  khutbahKeduaDanDoa: string;
}

export interface JamaahReflectionSummary {
  pesanHati: string;
  pertanyaanMuhasabah: string[];
  amalanPraktisSepekan: AmalanItem[];
  mutiaraHikmah: string;
}

export interface ExecutiveSummary {
  ringkasanCepat: string;
  pesanSentral: string;
  poinKunci: string[];
  kompilasiDalilUtama: DalilItem[];
  rekomendasiTindakLanjut: string;
}

export interface KhutbahSummaries {
  structured: StructuredKhutbahSummary;
  refleksi: JamaahReflectionSummary;
  eksekutif: ExecutiveSummary;
}

export type AppLanguage = 'id' | 'en';

export interface KhutbahRecord {
  id: string;
  title: string;
  date: string;
  duration?: string;
  fileName?: string;
  fileSize?: string;
  audioBlobUrl?: string;
  transcript: string;
  summaries: KhutbahSummaries;
  createdAt: number;
  language?: AppLanguage;
}
