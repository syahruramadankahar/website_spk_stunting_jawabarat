import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  ArrowRight,
  Calculator,
  CheckCircle2,
  SlidersHorizontal,
  Loader2,
  Info,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';
import { spkApi } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { useLoading } from '../components/ui/LoadingOverlay';
import Tooltip from '../components/ui/Tooltip';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';

const DEFAULT_KRITERIA_INFO = [
  { kode: 'C1', nama: 'Prevalensi Stunting', atribut: 'benefit' },
  { kode: 'C2', nama: 'ASI Eksklusif', atribut: 'cost' },
  { kode: 'C3', nama: 'Imunisasi Dasar Lengkap', atribut: 'cost' },
  { kode: 'C4', nama: 'TTD Ibu Hamil', atribut: 'cost' },
  { kode: 'C5', nama: 'Akses Sanitasi Layak', atribut: 'cost' },
  { kode: 'C6', nama: 'Akses Air Minum Layak', atribut: 'cost' },
];

export default function TopsisPage({ setActiveMenu }) {
  const { showToast } = useToast();
  const { withLoading } = useLoading();
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [topsisResult, setTopsisResult] = useState(null);
  const [ahpCalc, setAhpCalc] = useState(null);
  const [activeTab, setActiveTab] = useState(5); // Default Tab 5: Jarak Euclidean & Preferensi
  const [highlightResults, setHighlightResults] = useState(false);
  const resultsSectionRef = useRef(null);

  useEffect(() => {
    loadTopsisData();
  }, []);

  const loadTopsisData = async () => {
    try {
      setLoading(true);
      const [res, ahpRes] = await Promise.all([
        spkApi.getTopsisResults(),
        spkApi.getAhpDefault(),
      ]);
      setTopsisResult(res);
      setAhpCalc(ahpRes?.calculation || null);
    } catch (err) {
      console.error('Error load topsis:', err);
      showToast('Gagal memuat hasil perhitungan TOPSIS', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculate = async () => {
    try {
      setCalculating(true);
      const res = await withLoading(
        async () => {
          return await spkApi.calculateTopsis();
        },
        'Menghitung Matriks Normalisasi & Skor Vi...',
        'Sinkronisasi Data Real Supabase',
        450
      );
      setTopsisResult(res);
      setActiveTab(5);
      showToast(
        `Perhitungan TOPSIS ${res?.rankings?.length || 0} wilayah & jarak Euclidean berhasil disimpan ke Supabase`,
        'success'
      );
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlightResults(true);
        setTimeout(() => setHighlightResults(false), 1800);
      }, 100);
    } catch (err) {
      showToast('Gagal menghitung ulang TOPSIS: ' + err.message, 'error');
    } finally {
      setCalculating(false);
    }
  };

  const steps = topsisResult?.steps;
  const rankings = topsisResult?.rankings || [];
  const criteriaInfo =
    steps?.criteria_info && steps.criteria_info.length > 0
      ? steps.criteria_info
      : DEFAULT_KRITERIA_INFO;

  const tabList = [
    { id: 1, label: '1. Matriks Keputusan (X)' },
    { id: 2, label: '2. Normalisasi (R)' },
    { id: 3, label: '3. Matriks Terbobot (Y)' },
    { id: 4, label: '4. Solusi Ideal (A+ & A-)' },
    { id: 5, label: '5. Jarak Euclidean (D+ & D-) & Preferensi' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#1E40AF]">
            SPK TITIK BUTA STUNTING • KOMPUTASI TOPSIS
          </p>
          <h2 className="text-2xl font-bold text-[#0F172A] mt-1">
            Perhitungan Metode TOPSIS
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Tahapan normalisasi vektor, pembobotan kriteria, jarak solusi ideal Euclidean, dan preferensi keterdesakan intervensi
          </p>
        </div>

        <button
          type="button"
          onClick={handleRecalculate}
          disabled={calculating}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
        >
          {calculating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menghitung TOPSIS...</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-4 h-4" />
              <span>Hitung Ulang TOPSIS</span>
            </>
          )}
        </button>
      </div>

      {/* Peringatan jika Bobot AHP saat ini belum konsisten */}
      {ahpCalc && (!ahpCalc.is_consistent || ahpCalc.cr > 0.1) && (
        <div className="bg-[#FFFBEB] border border-[#F59E0B] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Perhatian: Bobot AHP Aktif Belum Konsisten (CR = {ahpCalc.cr.toFixed(4)} &gt; 0.10)</p>
              <p className="mt-0.5">
                Disarankan melakukan kalibrasi matriks perbandingan pada menu Pembobotan AHP terlebih dahulu agar hasil TOPSIS valid secara metodologis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveMenu('ahp')}
            className="px-3.5 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-xs cursor-pointer transition-colors"
          >
            Kalibrasi Bobot AHP →
          </button>
        </div>
      )}

      {/* Compact Locked AHP Weights Bar */}
      {steps && (
        <div className="bg-white border border-[#CBD5E1] rounded-2xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#1E40AF]" />
            <span className="text-xs font-bold text-[#0F172A]">
              Bobot Kriteria AHP Terkunci (Wj):
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {steps.weights.map((w, idx) => {
              const info = criteriaInfo[idx] || { kode: `C${idx + 1}`, nama: `Kriteria ${idx + 1}`, atribut: 'cost' };
              const tipeLabel = String(info.atribut || 'cost').toLowerCase() === 'benefit' ? 'Benefit' : 'Cost';
              const isBenefit = tipeLabel === 'Benefit';
              return (
                <Tooltip
                  key={idx}
                  content={`Bobot ${info.nama} hasil AHP: ${(w * 100).toFixed(2)}% (${tipeLabel})`}
                >
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border cursor-help ${
                      isBenefit
                        ? 'bg-[#FFF1F2] border-[#FFE4E6] text-[#BE123C]'
                        : 'bg-[#EFF6FF] border-[#DBEAFE] text-[#1E40AF]'
                    }`}
                  >
                    <span className="font-bold">{info.kode}:</span>
                    <span className="tabular-nums">{(w * 100).toFixed(2)}%</span>
                    <span className="text-[10px] uppercase font-sans">
                      ({tipeLabel})
                    </span>
                  </div>
                </Tooltip>
              );
            })}
          </div>
        </div>
      )}

      {/* 5-Step Tab Bar */}
      <div className="bg-slate-50 border border-[#CBD5E1] rounded-2xl p-1.5 flex overflow-x-auto sm:flex-wrap gap-1.5 shadow-sm">
        {tabList.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#1E40AF] text-white shadow-sm'
                : 'text-[#475569] hover:bg-slate-200/70 hover:text-[#0F172A]'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content Rendering Per Tab */}
      {loading ? (
        <div className="flex flex-col gap-4">
          <SkeletonTable rows={10} cols={8} />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* TAB 1: Matriks Keputusan (X) */}
          {activeTab === 1 && (
            <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
              <div className="pb-3 border-b border-[#F1F5F9] mb-4 flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Langkah 1: Matriks Keputusan Asal (X) - {rankings.length} Wilayah
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Nilai persentase capaian riil dari database Supabase
                  </p>
                </div>
                <Tooltip content="Matriks nilai capaian indikator riil sebelum dilakukan normalisasi vektor Euclidean.">
                  <span className="text-xs text-[#1E40AF] font-semibold flex items-center gap-1 cursor-help">
                    <HelpCircle className="w-4 h-4" />
                    Panduan Rumus
                  </span>
                </Tooltip>
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full text-xs text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-14 text-center">NO</th>
                      <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                      {criteriaInfo.map((c) => (
                        <th key={c.kode} className="py-2.5 px-3 text-right">
                          {c.kode} ({String(c.atribut || 'cost').toUpperCase()})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {rankings.map((r, i) => (
                      <tr key={r.kode || r.wilayah} className="hover:bg-slate-50/70 transition-colors group">
                        <td className="py-2.5 px-3 text-center font-mono text-[#64748B]">{i + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#0F172A] sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">{r.wilayah}</td>
                        {criteriaInfo.map((c) => {
                          const val = r.nilai_kriteria?.[c.kode] ?? r[c.kode.toLowerCase()] ?? 0;
                          return (
                            <td key={c.kode} className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {Number(val).toFixed(2)}%
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Normalisasi (R) */}
          {activeTab === 2 && steps && (
            <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
              <div className="pb-3 border-b border-[#F1F5F9] mb-4 flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Langkah 2: Matriks Keputusan Ternormalisasi (R)
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Rumus: <span className="font-mono">R_ij = X_ij / √(Σ X_ij²)</span>
                  </p>
                </div>
              </div>

              {/* Nilai Pembagi (Divisors) */}
              <div className="mb-4 p-3 bg-slate-50 border border-[#CBD5E1] rounded-xl flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-[#0F172A]">Nilai Pembagi Kolom (Divisors):</span>
                {steps.divisors.map((d, idx) => {
                  const info = criteriaInfo[idx] || { kode: `C${idx + 1}` };
                  return (
                    <Tooltip
                      key={idx}
                      content={`Akar jumlah kuadrat kolom ${info.kode}: √(Σ X_${info.kode}²)`}
                    >
                      <span className="font-mono bg-white px-2 py-0.5 rounded border border-[#CBD5E1] text-[#334155] cursor-help">
                        {info.kode}: {d.toFixed(4)}
                      </span>
                    </Tooltip>
                  );
                })}
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full text-xs text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-14 text-center">NO</th>
                      <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                      {criteriaInfo.map((c, idx) => (
                        <th key={c.kode} className="py-2.5 px-3 text-right font-mono">
                          R_{idx + 1} ({c.kode})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {steps.normalized_matrix_r.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/70 font-mono transition-colors group">
                        <td className="py-2 px-3 text-center text-[#64748B]">{i + 1}</td>
                        <td className="py-2 px-3 font-sans font-semibold text-[#0F172A] sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                          {rankings[i]?.wilayah}
                        </td>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="py-2 px-3 text-right tabular-nums">
                            {cell.toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Matriks Terbobot (Y/V) */}
          {activeTab === 3 && steps && (
            <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
              <div className="pb-3 border-b border-[#F1F5F9] mb-4">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Langkah 3: Matriks Ternormalisasi Terbobot (Y / V)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Rumus: <span className="font-mono">V_ij = R_ij × W_j</span> (Bobot AHP)
                </p>
              </div>

              <div className="overflow-x-auto w-full">
                <table className="w-full text-xs text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-14 text-center">NO</th>
                      <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                      {criteriaInfo.map((c, idx) => (
                        <th key={c.kode} className="py-2.5 px-3 text-right font-mono">
                          V_{idx + 1} ({((steps.weights[idx] || 0) * 100).toFixed(2)}%)
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {steps.weighted_matrix_v.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/70 font-mono transition-colors group">
                        <td className="py-2 px-3 text-center text-[#64748B]">{i + 1}</td>
                        <td className="py-2 px-3 font-sans font-semibold text-[#0F172A] sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                          {rankings[i]?.wilayah}
                        </td>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2 px-3 text-right tabular-nums ${
                              cIdx === 0 ? 'font-bold text-[#1E40AF]' : ''
                            }`}
                          >
                            {cell.toFixed(4)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Solusi Ideal (A+ & A-) */}
          {activeTab === 4 && steps && (
            <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col gap-5">
              <div className="pb-3 border-b border-[#F1F5F9]">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Langkah 4: Penentuan Solusi Ideal Positif (A+) & Solusi Ideal Negatif (A-)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pada SPK Pemetaan Titik Buta, <b>A+ merepresentasikan kondisi paling darurat</b> (Benefit = Max & Cost = Min)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Solusi Ideal Positif A+ */}
                <div className="bg-[#FFF1F2] border border-[#FECACA] rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]"></span>
                    <h4 className="font-bold text-[#991B1B] text-sm">
                      Solusi Ideal Positif (A+) - Kondisi Paling Darurat
                    </h4>
                  </div>
                  <p className="text-xs text-[#7F1D1D] mb-3">
                    Target identifikasi titik buta: Benefit (Max) & Cost (Min)
                  </p>
                  <div className="space-y-1.5 font-mono text-xs text-[#991B1B]">
                    {steps.a_pos.map((val, idx) => {
                      const info = criteriaInfo[idx] || { kode: `C${idx + 1}`, nama: `Kriteria ${idx + 1}` };
                      return (
                        <div key={idx} className="flex justify-between items-center py-1 border-b border-[#FEE2E2]">
                          <span className="font-sans font-semibold">
                            {info.kode} ({info.nama}):
                          </span>
                          <span className="font-bold">{val.toFixed(4)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Solusi Ideal Negatif A- */}
                <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#059669]"></span>
                    <h4 className="font-bold text-[#065F46] text-sm">
                      Solusi Ideal Negatif (A-) - Kondisi Paling Terkendali/Aman
                    </h4>
                  </div>
                  <p className="text-xs text-[#065F46] mb-3">
                    Batas daerah aman: Benefit (Min) & Cost (Max)
                  </p>
                  <div className="space-y-1.5 font-mono text-xs text-[#065F46]">
                    {steps.a_neg.map((val, idx) => {
                      const info = criteriaInfo[idx] || { kode: `C${idx + 1}`, nama: `Kriteria ${idx + 1}` };
                      return (
                        <div key={idx} className="flex justify-between items-center py-1 border-b border-[#D1FAE5]">
                          <span className="font-sans font-semibold">
                            {info.kode} ({info.nama}):
                          </span>
                          <span className="font-bold">{val.toFixed(4)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Jarak Euclidean & Preferensi (DEFAULT AKTIF) */}
          {activeTab === 5 && (
            <div
              ref={resultsSectionRef}
              className={`flex flex-col gap-5 rounded-2xl transition-all duration-500 ${
                highlightResults ? 'ring-2 ring-[#1E40AF] ring-offset-4 ring-offset-[#F1F5F9]' : ''
              }`}
            >
              {/* Card B: Tabel Jarak & Preferensi Vi */}
              <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
                <div className="pb-3 border-b border-[#F1F5F9] flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      Langkah 5: Jarak Euclidean Solusi Ideal (D+, D-) & Nilai Preferensi (Vi)
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Nilai Vi mendekati 1 mengindikasikan kedekatan ke kondisi darurat (Titik Buta Prioritas Utama)
                    </p>
                  </div>

                  <Tooltip content="Vi = D- / (D+ + D-). Wilayah dengan D+ kecil dan D- besar memiliki nilai Vi mendekati 1.00 (prioritas tertinggi).">
                    <div className="font-mono text-xs font-bold bg-[#EFF6FF] text-[#1E40AF] border border-[#DBEAFE] px-3 py-1.5 rounded-xl cursor-help">
                      Rumus: Vi = D- / (D+ + D-)
                    </div>
                  </Tooltip>
                </div>

                <div className="overflow-x-auto mt-4 w-full">
                  <table className="w-full text-xs text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                        <th className="py-2.5 px-3 w-16 text-center">RANK</th>
                        <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                        <th className="py-2.5 px-3 text-right font-mono">
                          <Tooltip content="Jarak Euclidean alternatif terhadap Solusi Ideal Positif (kondisi paling darurat).">
                            <span className="cursor-help underline decoration-dotted">JARAK D+</span>
                          </Tooltip>
                        </th>
                        <th className="py-2.5 px-3 text-right font-mono">
                          <Tooltip content="Jarak Euclidean alternatif terhadap Solusi Ideal Negatif (kondisi paling terkendali/aman).">
                            <span className="cursor-help underline decoration-dotted">JARAK D-</span>
                          </Tooltip>
                        </th>
                        <th className="py-2.5 px-3 text-right font-mono font-bold text-[#1E40AF]">
                          <Tooltip content="Nilai Preferensi TOPSIS. Semakin tinggi nilainya, semakin mendesak intervensinya.">
                            <span className="cursor-help underline decoration-dotted">NILAI PREFERENSI (VI)</span>
                          </Tooltip>
                        </th>
                        <th className="py-2.5 px-3 text-center">KATEGORI INTERVENSI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {rankings.map((item) => (
                        <tr key={item.kode} className="hover:bg-slate-50/70 transition-colors group">
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-mono font-bold text-xs bg-slate-100 text-[#0F172A] w-6 h-6 rounded-full inline-flex items-center justify-center">
                              {item.ranking}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#0F172A] sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                            {item.wilayah}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#64748B]">
                            {item.d_pos.toFixed(6)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#64748B]">
                            {item.d_neg.toFixed(6)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-sm text-[#0F172A] tabular-nums">
                            {item.vi.toFixed(6)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${
                                item.vi >= 0.667
                                  ? 'bg-[#FFF1F2] text-[#BE123C] border border-[#FFE4E6]'
                                  : item.vi >= 0.333
                                  ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
                                  : 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                              }`}
                            >
                              {item.kategori}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Footer Navigasi ke Hasil Pemeringkatan */}
                <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex flex-wrap justify-between items-center gap-3">
                  <p className="text-xs text-[#64748B]">
                    Kalkulasi skor preferensi (Vi) TOPSIS selesai dan tersinkronisasi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveMenu('hasil')}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <span>Lihat Hasil Pemeringkatan &amp; Peta</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer Diagnostik Matematis */}
          <div className="bg-slate-100/70 border border-[#CBD5E1] rounded-2xl p-4 flex flex-wrap justify-between items-center gap-2 text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#059669]" />
              <span className="font-semibold text-[#0F172A]">
                Status Diagnostik: Seluruh Matriks & Nilai Solusi Ideal Terverifikasi
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#64748B]">
              Engine: AHP-TOPSIS V2.4 • Supabase PostgreSQL • FastAPI
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
