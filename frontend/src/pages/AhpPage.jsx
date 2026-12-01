import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Calculator,
  ArrowRight,
  ArrowUp,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { spkApi } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { useLoading } from '../components/ui/LoadingOverlay';
import Tooltip from '../components/ui/Tooltip';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';

const SAATY_OPTIONS = [
  { value: 9.0, label: '9 - Mutlak Lebih Penting' },
  { value: 8.0, label: '8 - Mendekati Mutlak' },
  { value: 7.0, label: '7 - Sangat Nyata Lebih Penting' },
  { value: 6.0, label: '6 - Mendekati Sangat Nyata' },
  { value: 5.0, label: '5 - Lebih Penting' },
  { value: 4.0, label: '4 - Mendekati Lebih Penting' },
  { value: 3.0, label: '3 - Sedikit Lebih Penting' },
  { value: 2.0, label: '2 - Mendekati Sedikit Lebih Penting' },
  { value: 1.0, label: '1 - Sama Penting' },
  { value: 0.5, label: '1/2 (0.500) - Kebalikan 2' },
  { value: 0.3333, label: '1/3 (0.333) - Kebalikan 3' },
  { value: 0.25, label: '1/4 (0.250) - Kebalikan 4' },
  { value: 0.2, label: '1/5 (0.200) - Kebalikan 5' },
  { value: 0.1667, label: '1/6 (0.167) - Kebalikan 6' },
  { value: 0.1429, label: '1/7 (0.143) - Kebalikan 7' },
  { value: 0.125, label: '1/8 (0.125) - Kebalikan 8' },
  { value: 0.1111, label: '1/9 (0.111) - Kebalikan 9' },
];

const DEFAULT_KRITERIA_INFO = [
  { kode: 'C1', nama: 'Prevalensi Stunting' },
  { kode: 'C2', nama: 'ASI Eksklusif' },
  { kode: 'C3', nama: 'Imunisasi Dasar Lengkap' },
  { kode: 'C4', nama: 'TTD Ibu Hamil' },
  { kode: 'C5', nama: 'Akses Sanitasi Layak' },
  { kode: 'C6', nama: 'Akses Air Minum Layak' },
];

function findClosestSaatyValue(val) {
  let closest = SAATY_OPTIONS[8].value; // default 1.0
  let minDiff = Infinity;
  for (const opt of SAATY_OPTIONS) {
    const diff = Math.abs(opt.value - val);
    if (diff < minDiff) {
      minDiff = diff;
      closest = opt.value;
    }
  }
  return minDiff < 0.01 ? closest : val;
}

export default function AhpPage({ setActiveMenu }) {
  const { showToast } = useToast();
  const { withLoading } = useLoading();
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [proceedingTopsis, setProceedingTopsis] = useState(false);
  const [kriteriaInfo, setKriteriaInfo] = useState(DEFAULT_KRITERIA_INFO);
  const [matrix, setMatrix] = useState([
    [1.0, 2.0, 3.0, 3.0, 3.0, 4.0],
    [0.5, 1.0, 2.0, 2.0, 2.0, 3.0],
    [0.3333, 0.5, 1.0, 1.0, 1.0, 2.0],
    [0.3333, 0.5, 1.0, 1.0, 1.0, 1.0],
    [0.3333, 0.5, 1.0, 1.0, 1.0, 1.0],
    [0.25, 0.3333, 0.5, 1.0, 1.0, 1.0],
  ]);
  const [calcResult, setCalcResult] = useState(null);
  const [highlightedCell, setHighlightedCell] = useState({ r: null, c: null });
  const [flashCol, setFlashCol] = useState(null);

  // Refs & Highlight State untuk Guided Flow (Auto Smooth-Scroll)
  const matrixSectionRef = useRef(null);
  const resultsSectionRef = useRef(null);
  const [highlightResults, setHighlightResults] = useState(false);
  const [highlightMatrix, setHighlightMatrix] = useState(false);

  useEffect(() => {
    loadSavedAhpState();
  }, []);

  const loadSavedAhpState = async () => {
    try {
      setLoading(true);
      const res = await spkApi.getAhpDefault();
      if (res.kriteria_info && res.kriteria_info.length > 0) {
        setKriteriaInfo(res.kriteria_info);
      }
      if (res.matrix) setMatrix(res.matrix);
      if (res.calculation) setCalcResult(res.calculation);
    } catch (err) {
      console.error('Error load AHP state:', err);
      showToast('Gagal memuat matriks AHP dari Supabase', 'error');
    } finally {
      setLoading(false);
    }
  };

  const scrollToResultsWithHighlight = () => {
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setHighlightResults(true);
      setTimeout(() => setHighlightResults(false), 1800);
    }, 100);
  };

  const scrollToMatrixWithHighlight = () => {
    matrixSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setHighlightMatrix(true);
    setTimeout(() => setHighlightMatrix(false), 2000);
  };

  const handleCellChange = (r, c, valStr) => {
    const val = parseFloat(valStr);
    const newM = matrix.map((row) => [...row]);
    newM[r][c] = val;
    // Auto resiprokal
    if (val !== 0) {
      newM[c][r] = parseFloat((1.0 / val).toFixed(4));
    }
    setMatrix(newM);

    // Visual feedback highlight pada sel resiprokal dan kolom
    setHighlightedCell({ r: c, c: r });
    setFlashCol(c);
    setTimeout(() => {
      setHighlightedCell({ r: null, c: null });
      setFlashCol(null);
    }, 800);
  };

  const handleCalculate = async () => {
    try {
      setCalculating(true);
      const res = await withLoading(
        async () => {
          return await spkApi.calculateAhp(matrix);
        },
        'Menghitung AHP & Uji Konsistensi...',
        'Algoritma Analytical Hierarchy Process (AHP)',
        450
      );
      setCalcResult(res);

      if (res.is_consistent && res.cr <= 0.1) {
        showToast(
          `Bobot AHP berhasil dikalibrasi (CR = ${res.cr.toFixed(4)} — Konsisten)`,
          'success'
        );
      } else {
        showToast(
          `Peringatan: Matriks AHP Tidak Konsisten (CR = ${res.cr.toFixed(4)} > 0.10)`,
          'warning'
        );
      }

      scrollToResultsWithHighlight();
    } catch (err) {
      showToast(
        'Gagal menghitung AHP: ' + (err.response?.data?.detail || err.message),
        'error'
      );
    } finally {
      setCalculating(false);
    }
  };

  const handleReset = async () => {
    try {
      setResetting(true);
      await withLoading(
        async () => {
          const res = await spkApi.resetAhp();
          if (res.kriteria_info && res.kriteria_info.length > 0) {
            setKriteriaInfo(res.kriteria_info);
          }
          if (res.matrix) setMatrix(res.matrix);
          if (res.calculation) setCalcResult(res.calculation);
        },
        'Mereset Matriks Konsisten Default...',
        'Standar Bappenas No. 42/PRN/2021',
        450
      );
      showToast('Matriks AHP dikembalikan ke matriks konsisten default (CR ≤ 0.10)', 'success');
      scrollToResultsWithHighlight();
    } catch (err) {
      console.error(err);
      showToast('Gagal mereset matriks AHP: ' + (err.response?.data?.detail || err.message), 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleProceedToTopsis = async () => {
    if (!isConsistent) return;
    try {
      setProceedingTopsis(true);
      await withLoading(
        async () => {
          await spkApi.calculateTopsis();
        },
        'Menjalankan Perhitungan TOPSIS Terbaru...',
        'Menerapkan Bobot AHP Valid ke Data Wilayah',
        450
      );
      setActiveMenu('topsis');
    } catch (err) {
      showToast(
        'Gagal memicu perhitungan TOPSIS: ' + (err.response?.data?.detail || err.message),
        'error'
      );
    } finally {
      setProceedingTopsis(false);
    }
  };

  const isConsistent = Boolean(calcResult?.is_consistent) && Number(calcResult?.cr) <= 0.1;

  // Hitung jumlah kolom otomatis sesuai dimensi matriks aktif
  const numCols = matrix.length;
  const colSums = Array.from({ length: numCols }, (_, colIdx) =>
    matrix.reduce((sum, row) => sum + (row[colIdx] || 0), 0)
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#1E40AF]">
            SPK TITIK BUTA STUNTING • METODOLOGI ANALITIK
          </p>
          <h2 className="text-2xl font-bold text-[#0F172A] mt-1">
            Pembobotan Kriteria (Metode AHP)
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Penetapan bobot prioritas {kriteriaInfo.length} kriteria intervensi melalui matriks perbandingan berpasangan Saaty dan uji rasio konsistensi
          </p>
        </div>

        <div className="bg-[#EFF6FF] border border-[#DBEAFE] px-3.5 py-1.5 rounded-full text-xs text-[#1E40AF] font-bold flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Standar Bappenas No. 42/PRN/2021</span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-5">
          <SkeletonTable rows={7} cols={7} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8">
              <SkeletonTable rows={6} cols={5} />
            </div>
            <div className="lg:col-span-4">
              <SkeletonCard />
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* SECTION A: MATRIKS PERBANDINGAN BERPASANGAN */}
          <section
            ref={matrixSectionRef}
            className={`bg-white rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col gap-4 transition-all duration-500 ${
              highlightMatrix
                ? 'border-2 border-[#D97706] ring-4 ring-[#FEF3C7]'
                : 'border border-[#CBD5E1]'
            }`}
          >
            {/* Header Section */}
            <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] text-[#1E40AF] font-extrabold text-xs flex items-center justify-center border border-[#DBEAFE]">
                  1
                </span>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Matriks Perbandingan Berpasangan (Skala Saaty 1–9)
                </h3>
              </div>
              <div className="text-[11px] text-[#64748B] flex items-center gap-3">
                <Tooltip content="Elemen diagonal selalu bernilai 1.00 karena kriteria dibandingkan dengan dirinya sendiri.">
                  <span className="cursor-help underline decoration-dotted">Diagonal = 1.00</span>
                </Tooltip>
                <span>•</span>
                <Tooltip content="Jika kriteria A dinilai k kali lebih penting dari B, maka kriteria B bernilai 1/k dibanding A.">
                  <span className="cursor-help underline decoration-dotted">Segitiga Bawah = Resiprokal (1 / a_ij)</span>
                </Tooltip>
              </div>
            </div>

            {/* Tabel NxN Interaktif */}
            <div className="overflow-x-auto w-full">
              <table className="w-full text-xs text-center border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#CBD5E1] text-[11px] font-bold text-[#475569]">
                    <th className="py-3 px-3 text-left w-36 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KRITERIA</th>
                    {kriteriaInfo.map((k, colIdx) => (
                      <th
                        key={k.kode}
                        className={`py-3 px-2 w-28 transition-colors ${
                          flashCol === colIdx ? 'bg-blue-100/70 text-[#1E40AF]' : ''
                        }`}
                      >
                        <span className="font-mono text-[#1E40AF] font-bold">{k.kode}</span>
                        <span className="block text-[10px] text-[#64748B] font-normal truncate max-w-[100px] mx-auto">
                          {k.nama}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {matrix.map((row, rIdx) => {
                    const rowMeta = kriteriaInfo[rIdx] || { kode: `C${rIdx + 1}`, nama: `Kriteria ${rIdx + 1}` };
                    return (
                      <tr key={rIdx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 text-left font-bold text-[#0F172A] bg-slate-50 border-r border-[#CBD5E1] sticky left-0 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                          <span className="font-mono text-[#1E40AF] mr-1">{rowMeta.kode}:</span>
                          <span>{rowMeta.nama}</span>
                        </td>

                        {row.map((val, cIdx) => {
                          const isDiagonal = rIdx === cIdx;
                          const isUpper = rIdx < cIdx;
                          const isHighlighted =
                            highlightedCell.r === rIdx && highlightedCell.c === cIdx;

                          if (isDiagonal) {
                            return (
                              <td
                                key={cIdx}
                                className="py-2.5 px-2 bg-[#EFF6FF] text-[#1E40AF] font-mono font-bold text-xs"
                              >
                                1.00
                              </td>
                            );
                          }

                          if (isUpper) {
                            const selectVal = findClosestSaatyValue(val);
                            return (
                              <td key={cIdx} className="py-2 px-1">
                                <select
                                  value={selectVal}
                                  onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                                  className="w-full text-center py-1.5 px-1 font-mono text-xs font-semibold bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E40AF] text-[#0F172A] hover:border-[#1E40AF] transition-colors cursor-pointer"
                                >
                                  {SAATY_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.value >= 1 ? opt.value : opt.label.split(' ')[0]}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            );
                          }

                          // Lower Triangle (Resiprokal Terhitung Otomatis)
                          return (
                            <td
                              key={cIdx}
                              className={`py-2.5 px-2 font-mono text-xs tabular-nums transition-colors duration-500 ${
                                isHighlighted
                                  ? 'bg-[#DBEAFE] text-[#1E40AF] font-bold ring-2 ring-[#1E40AF]'
                                  : 'bg-[#F8FAFC] text-[#64748B]'
                              }`}
                            >
                              {val.toFixed(4)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Baris Jumlah Kolom */}
                  <tr className="bg-slate-100/80 font-bold border-t-2 border-[#CBD5E1] text-[#0F172A]">
                    <td className="py-3 px-3 text-left text-xs uppercase tracking-wider text-[#1E40AF] sticky left-0 bg-slate-100 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                      JUMLAH KOLOM (Σ)
                    </td>
                    {colSums.map((sum, i) => (
                      <td
                        key={i}
                        className={`py-3 px-2 font-mono text-xs tabular-nums transition-colors duration-500 ${
                          flashCol === i ? 'bg-blue-100 text-[#1E40AF] font-extrabold' : ''
                        }`}
                      >
                        {sum.toFixed(4)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-[#F1F5F9]">
              <p className="text-xs text-[#64748B]">
                *Mengubah nilai pada segitiga atas otomatis memperbarui nilai resiprokal segitiga bawah.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={resetting || calculating}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resetting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E40AF]" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>{resetting ? 'Mereset...' : 'Reset Standar Saaty'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCalculate}
                  disabled={calculating || resetting}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {calculating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menghitung AHP...</span>
                    </>
                  ) : (
                    <>
                      <Calculator className="w-4 h-4" />
                      <span>Hitung &amp; Validasi Bobot AHP</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* SECTION B: HASIL BOBOT PRIORITAS & UJI KONSISTENSI */}
          {calcResult && (
            <div
              ref={resultsSectionRef}
              className={`flex flex-col gap-5 rounded-2xl transition-all duration-500 ${
                highlightResults ? 'ring-2 ring-[#1E40AF] ring-offset-4 ring-offset-[#F1F5F9]' : ''
              }`}
            >
              {/* Banner Status Konsistensi / Proteksi CR > 0.10 */}
              {isConsistent ? (
                <div className="bg-[#ECFDF5] border border-[#10B981] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-[#059669] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#065F46]">
                        Konsisten (CR ≤ 0.10) — Bobot valid dan tersimpan ke database
                      </p>
                      <p className="text-xs text-[#047857] mt-0.5">
                        Nilai Rasio Konsistensi (CR = <span className="font-mono font-bold">{calcResult.cr.toFixed(4)}</span>) telah memenuhi syarat logis Saaty. Bobot siap diterapkan ke tahap TOPSIS.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleProceedToTopsis}
                    disabled={proceedingTopsis}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {proceedingTopsis ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memproses TOPSIS...</span>
                      </>
                    ) : (
                      <>
                        <span>Lanjut ke Proses TOPSIS →</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="bg-[#FFF1F2] border-2 border-[#EF4444] rounded-2xl p-5 flex flex-col gap-3.5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-extrabold text-[#991B1B]">
                        Matriks Perbandingan Tidak Konsisten — Tahap TOPSIS Dikunci
                      </h4>
                      <p className="text-xs text-[#991B1B] mt-1 leading-relaxed">
                        Rasio Konsistensi (<span className="font-mono font-bold">CR = {calcResult.cr.toFixed(4)}</span>) melebihi ambang batas <span className="font-mono font-bold">0,10</span>. Penilaian perbandingan berpasangan Anda belum konsisten secara logis sehingga belum dapat dilanjutkan ke tahap TOPSIS.
                      </p>
                      <div className="mt-2.5 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl p-3 text-xs text-[#92400E] leading-relaxed">
                        <b>Panduan Perbaikan:</b> Tinjau kembali nilai skala Saaty (1–9) pada <b>Matriks Perbandingan Berpasangan</b> di atas. Pastikan logika transitivitas terpenuhi: misalnya, jika kriteria <b>A &gt; B</b> dan <b>B &gt; C</b>, maka kriteria <b>A seharusnya lebih penting dari C</b> (hindari kontradiksi berbalik arah).
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pl-0 sm:pl-9">
                    <button
                      type="button"
                      onClick={scrollToMatrixWithHighlight}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>↑ Perbaiki Matriks Perbandingan</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={resetting}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0F172A] text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {resetting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E40AF]" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5 text-[#1E40AF]" />
                      )}
                      <span>{resetting ? 'Mereset...' : 'Reset ke Matriks Konsisten Default'}</span>
                    </button>
                  </div>
                </div>
              )}

              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Kiri: Hasil Bobot Prioritas (8 Kolom) */}
                <div className="lg:col-span-8 bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center pb-3 border-b border-[#F1F5F9]">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] text-[#1E40AF] font-extrabold text-xs flex items-center justify-center border border-[#DBEAFE]">
                          2
                        </span>
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          Hasil Bobot Prioritas Kriteria (Wj)
                        </h3>
                      </div>
                      <Tooltip content="Total seluruh bobot kriteria AHP ternormalisasi harus sama persis dengan 1.0000 (100%).">
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 border border-[#CBD5E1] text-[#0F172A] cursor-help">
                          Σ Wj = 1.0000
                        </span>
                      </Tooltip>
                    </div>

                    <div className="overflow-x-auto mt-4">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-slate-50">
                            <th className="py-2.5 px-3 w-16 text-center">KODE</th>
                            <th className="py-2.5 px-3">KRITERIA</th>
                            <th className="py-2.5 px-3 text-right">BOBOT DESIMAL (WJ)</th>
                            <th className="py-2.5 px-3 text-right">PERSENTASE (%)</th>
                            <th className="py-2.5 px-3 w-40">VISUALISASI KONTRIBUSI</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {calcResult.weights.map((w, idx) => {
                            const pct = (w * 100).toFixed(2);
                            const meta = kriteriaInfo[idx] || {
                              kode: calcResult.kriteria_codes?.[idx] || `C${idx + 1}`,
                              nama: `Kriteria ${idx + 1}`,
                            };
                            return (
                              <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3 px-3 text-center">
                                  <span className="font-mono font-bold text-xs bg-[#EFF6FF] text-[#1E40AF] px-2 py-0.5 rounded">
                                    {meta.kode}
                                  </span>
                                </td>
                                <td className="py-3 px-3 font-semibold text-[#0F172A]">
                                  {meta.nama}
                                </td>
                                <td className="py-3 px-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                                  {w.toFixed(4)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono font-bold text-[#1E40AF] tabular-nums">
                                  {pct}%
                                </td>
                                <td className="py-3 px-3">
                                  <div className="w-full bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
                                    <div
                                      className="bg-[#1E40AF] h-full rounded-full transition-all duration-500 ease-out"
                                      style={{ width: `${Math.min(parseFloat(pct) * 2.5, 100)}%` }}
                                    ></div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex justify-between items-center text-xs">
                    <span className="text-[#64748B]">Total Pembobotan: 100.00%</span>
                    {isConsistent ? (
                      <span className="text-[#047857] font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                        Valid &amp; Terkalibrasi
                      </span>
                    ) : (
                      <span className="text-[#BE123C] font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
                        Menunggu Perbaikan Konsistensi
                      </span>
                    )}
                  </div>
                </div>

                {/* Kanan: Uji Konsistensi Rasio (4 Kolom) */}
                <div className="lg:col-span-4 bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5 pb-3 border-b border-[#F1F5F9]">
                      <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] text-[#1E40AF] font-extrabold text-xs flex items-center justify-center border border-[#DBEAFE]">
                        3
                      </span>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        Uji Konsistensi Rasio (CR)
                      </h3>
                    </div>

                    {/* Daftar Parameter Matematis */}
                    <div className="flex flex-col gap-2.5 mt-4 text-xs">
                      <div className="flex justify-between items-center py-1.5 border-b border-[#F1F5F9]">
                        <Tooltip content="Nilai eigen terbesar (Principal Eigenvalue) yang diperoleh dari perkalian matriks dengan vektor bobot prioritas.">
                          <span className="text-[#64748B] cursor-help underline decoration-dotted">
                            Lambda Maks (λ maks)
                          </span>
                        </Tooltip>
                        <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {calcResult.lambda_max.toFixed(4)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-[#F1F5F9]">
                        <Tooltip content={`Indeks konsistensi penyimpangan: CI = (λ maks - n) / (n - 1), di mana n=${matrix.length}.`}>
                          <span className="text-[#64748B] cursor-help underline decoration-dotted">
                            Consistency Index (CI)
                          </span>
                        </Tooltip>
                        <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {calcResult.ci.toFixed(4)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-[#F1F5F9]">
                        <Tooltip content={`Indeks acak matriks Saaty untuk ukuran matriks n=${matrix.length}.`}>
                          <span className="text-[#64748B] cursor-help underline decoration-dotted">
                            Random Index (RI, n={matrix.length})
                          </span>
                        </Tooltip>
                        <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {calcResult.ri.toFixed(2)}
                        </span>
                      </div>

                      {/* Kotak Sorotan CR */}
                      <div className="mt-2 p-4 rounded-xl bg-slate-50 border border-[#CBD5E1] text-center">
                        <Tooltip content="Consistency Ratio: CR = CI / RI. Menunjukkan tingkat konsistensi penilaian pakar.">
                          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider cursor-help">
                            Consistency Ratio (CR)
                          </p>
                        </Tooltip>
                        <p
                          className={`text-3xl font-extrabold font-mono mt-1 tracking-tight ${
                            isConsistent ? 'text-[#0F172A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {calcResult.cr.toFixed(4)}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-1">
                          Batas Maksimal Konsistensi: 0.1000
                        </p>
                      </div>

                      {/* Kotak Status Validasi */}
                      <div
                        className={`p-3 rounded-xl border flex items-center gap-2.5 mt-1 ${
                          isConsistent
                            ? 'bg-[#ECFDF5] border-[#10B981] text-[#047857]'
                            : 'bg-[#FFF1F2] border-[#EF4444] text-[#BE123C]'
                        }`}
                      >
                        {isConsistent ? (
                          <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
                        )}
                        <p className="text-xs font-bold leading-tight">
                          {calcResult.status_label}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tombol Lanjutkan ke TOPSIS (DISABLED jika CR > 0.10) */}
                  <div
                    className="mt-5"
                    title={
                      !isConsistent
                        ? 'Tidak dapat lanjut ke TOPSIS: nilai CR melebihi 0.10. Perbaiki matriks perbandingan terlebih dahulu.'
                        : 'Lanjutkan ke proses normalisasi & perhitungan skor TOPSIS'
                    }
                  >
                    <button
                      type="button"
                      onClick={handleProceedToTopsis}
                      disabled={!isConsistent || proceedingTopsis}
                      className={`w-full font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                        isConsistent
                          ? 'bg-[#1E40AF] hover:bg-[#1D4ED8] text-white cursor-pointer disabled:opacity-50'
                          : 'bg-slate-200 text-slate-500 border border-[#CBD5E1] opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {proceedingTopsis ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Memproses TOPSIS...</span>
                        </>
                      ) : (
                        <>
                          <span>Lanjut ke Proses TOPSIS</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    {!isConsistent && (
                      <p className="text-[11px] text-[#BE123C] text-center mt-2 font-medium">
                        Tombol dinonaktifkan hingga CR ≤ 0.10
                      </p>
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
