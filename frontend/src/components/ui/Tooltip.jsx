import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export const SPK_TERMS = {
  benefit: 'Indikator beban masalah (C1). Semakin tinggi angkanya, semakin darurat kondisi wilayah dan semakin mendesak intervensinya.',
  cost: 'Indikator layanan/intervensi kesehatan (C2–C6). Semakin rendah capaiannya, semakin kritis titik buta intervensi wilayah tersebut.',
  cr: 'Rasio Konsistensi AHP (CR = CI / RI). Matriks Saaty dinyatakan valid dan konsisten jika nilai CR ≤ 0.1000 (≤ 10%).',
  ci: 'Indeks Konsistensi (CI = (λ_max - n) / (n - 1)). Mengukur deviasi konsistensi matriks Saaty.',
  lambda: 'Nilai Eigen Maksimum (λ maks). Digunakan untuk menghitung Consistency Index (CI).',
  ideal: 'A+ (Solusi Ideal Positif) mewakili kondisi paling darurat (beban tinggi, layanan rendah). A- mewakili kondisi paling aman/terkendali.',
  jarak: 'Jarak Euclidean multidimensi antara posisi indikator wilayah terhadap kondisi darurat (D+) dan kondisi aman (D-).',
  vi: 'Nilai Preferensi TOPSIS: Vi = D- / (D+ + D-). Rentang 0 s/d 1. Semakin mendekati 1, semakin mendesak prioritas titik buta intervensinya.',
};

export default function Tooltip({ text, content: contentProp, term, children, showIcon = false }) {
  const [visible, setVisible] = useState(false);
  const content = text || contentProp || (term && SPK_TERMS[term.toLowerCase()]) || '';

  if (!content) return children || null;

  return (
    <span
      className="relative inline-flex items-center gap-1 cursor-help"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {showIcon && <HelpCircle className="w-3.5 h-3.5 text-[#94A3B8] hover:text-[#1E40AF]" />}

      {visible && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-[#0F172A] text-white text-[11px] leading-relaxed rounded-xl shadow-xl border border-slate-700 z-[9999] pointer-events-none text-left animate-in fade-in zoom-in-95 duration-150">
          {content}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0F172A]"></span>
        </span>
      )}
    </span>
  );
}
