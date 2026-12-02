import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Building2,
  SlidersHorizontal,
  CalendarRange,
  AlertTriangle,
  Info,
  MapPin,
  Scale,
  Calculator,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { alternatifApi, kriteriaApi, spkApi } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';
import Tooltip from '../components/ui/Tooltip';
import WilayahDetailModal from '../components/ui/WilayahDetailModal';
import JatengMap from '../components/ui/JatengMap';
import { useLoading } from '../components/ui/LoadingOverlay';

export default function DashboardPage({ setActiveMenu }) {
  const { withLoading } = useLoading();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [topsisData, setTopsisData] = useState(null);
  const [alternatifList, setAlternatifList] = useState([]);
  const [kriteriaList, setKriteriaList] = useState([]);
  const [ahpCalculation, setAhpCalculation] = useState(null);
  const [selectedWilayah, setSelectedWilayah] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      await withLoading(
        async () => {
          const [altRes, kritRes, topsisRes, ahpRes] = await Promise.all([
            alternatifApi.getAll(),
            kriteriaApi.getAll(),
            spkApi.getTopsisResults(),
            spkApi.getAhpDefault(),
          ]);
          setAlternatifList(altRes || []);
          setKriteriaList(kritRes || []);
          setTopsisData(topsisRes || null);
          setAhpCalculation(ahpRes?.calculation || null);
        },
        'Memuat Dashboard SPK...',
        'Sinkronisasi Data Real Supabase'
      );
    } catch (err) {
      console.error('Error load dashboard:', err);
      setError(
        err.response?.data?.detail ||
          'Gagal memuat data dari server. Pastikan backend FastAPI dan koneksi Supabase aktif.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Metrik Dinamis Card 1: Alternatif / Wilayah
  const totalWilayah = alternatifList.length;
  const kabCount = alternatifList.filter((a) =>
    String(a.wilayah || '').toLowerCase().includes('kabupaten')
  ).length;
  const kotaCount = alternatifList.filter((a) =>
    String(a.wilayah || '').toLowerCase().includes('kota')
  ).length;
  const customWilayahCount = Math.max(0, totalWilayah - kabCount - kotaCount);

  const summary = topsisData?.summary || {
    total_wilayah: totalWilayah,
    total_kritis: 0,
    total_sedang: 0,
    total_terkendali: 0,
  };

  const wilayahSubtext =
    customWilayahCount === 0 && (kabCount > 0 || kotaCount > 0)
      ? `${kabCount} Kab • ${kotaCount} Kota Madya`
      : `${summary.total_kritis} Kritis • ${summary.total_sedang} Sedang • ${summary.total_terkendali} Terkendali`;

  // Metrik Dinamis Card 2: Kriteria & Status AHP
  const totalKriteria = kriteriaList.length;
  const benefitCount = kriteriaList.filter(
    (k) => String(k.atribut || '').toLowerCase() === 'benefit'
  ).length;
  const costCount = kriteriaList.filter(
    (k) => String(k.atribut || '').toLowerCase() === 'cost'
  ).length;

  const crVal = ahpCalculation?.cr;
  const isAhpConsistent = ahpCalculation?.is_consistent;
  const ahpBadgeText =
    typeof crVal === 'number'
      ? `CR ${crVal.toFixed(4)} • ${isAhpConsistent ? 'Valid' : 'Revisi'}`
      : 'Belum Dikalibrasi';

  // Metrik Dinamis Card 3: Status Intervensi & Waktu Pembaruan Terakhir
  const computedAt = topsisData?.computed_at || '-';

  const top5 = topsisData?.rankings?.slice(0, 5) || [];
  const allRankings = topsisData?.rankings || [];

  const workflowSteps = [
    {
      step: 1,
      id: 'kriteria',
      title: 'Kelola Kriteria',
      desc: 'Tinjau 6 kriteria standar & sesuaikan atribut (Benefit/Cost)',
      icon: SlidersHorizontal,
    },
    {
      step: 2,
      id: 'alternatif',
      title: 'Kelola Alternatif',
      desc: 'Input/Import data wilayah',
      icon: MapPin,
    },
    {
      step: 3,
      id: 'ahp',
      title: 'Pembobotan AHP',
      desc: 'Bandingkan kriteria & uji CR ≤ 0.1',
      icon: Scale,
    },
    {
      step: 4,
      id: 'topsis',
      title: 'TOPSIS & Peringkatan',
      desc: 'Lihat hasil skor Vi & peta prioritas',
      icon: Calculator,
    },
  ];

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* 1. Bagian Pengenalan Sistem & Alur Kerja (Hero & Onboarding Card) */}
      <section className="bg-[#1E40AF] border border-[#1D4ED8] rounded-[24px] p-5 sm:p-8 text-white shadow-sm flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <span className="inline-block bg-[#1D4ED8] text-[#A7F3D0] border border-white/25 rounded-full px-3 py-1 text-[11px] sm:text-xs font-semibold tracking-wide">
              Dashboard SPK Stunting • Pemetaan Titik Buta Intervensi Jawa Tengah
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white mt-2.5 sm:mt-3 leading-tight tracking-tight">
              Sistem Pendukung Keputusan Titik Buta Stunting
            </h2>
            <p className="text-xs sm:text-sm lg:text-[15px] text-[#EFF6FF] mt-2 sm:mt-2.5 max-w-4xl leading-relaxed">
              Sistem ini dirancang untuk membantu memetakan daerah <b>&quot;titik buta&quot;</b> intervensi stunting di Provinsi Jawa Tengah (wilayah dengan beban stunting tinggi namun cakupan intervensi kesehatan &amp; sanitasi masih rendah) menggunakan metode hibrida <b>AHP-TOPSIS</b>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveMenu('kriteria')}
              className="bg-white text-[#1E40AF] hover:bg-slate-100 font-bold px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm flex items-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <span>Mulai Langkah 1</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveMenu('hasil')}
              className="bg-[#1D4ED8] hover:bg-[#1E3A8A] border border-white/25 text-white font-semibold px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm transition-all cursor-pointer"
            >
              Lihat Peringkat &amp; Peta
            </button>
          </div>
        </div>

        {/* 4 Langkah Alur Penggunaan Sistem (Horizontal Interactive Stepper) */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#CBD5E1] text-[#0F172A]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E40AF]">
              Alur Penggunaan Sistem (4 Langkah Terpandu)
            </p>
            <span className="text-[11px] text-[#64748B]">
              Klik salah satu langkah di bawah untuk langsung menuju halaman terkait
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {workflowSteps.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMenu(item.id)}
                  className="group text-left bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#CBD5E1] hover:border-[#1E40AF] rounded-xl p-3.5 transition-all flex items-start gap-3 cursor-pointer relative"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#1E40AF] text-white flex items-center justify-center font-mono font-bold text-xs shrink-0 shadow-sm">
                    {item.step}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#1E40AF] transition-colors truncate">
                        {item.title}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#1E40AF] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-[11px] text-[#475569] mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#1E40AF]">
                      <IconComp className="w-3 h-3" />
                      <span>Buka Menu {idx + 1}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Kotak Klaim & Batasan Sistem (Scope & Disclaimer) */}
      <section className="bg-white border border-[#CBD5E1] rounded-[24px] p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-3 pb-3.5 border-b border-[#F1F5F9]">
          <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
              Klaim &amp; Batasan Sistem
            </h3>
            <p className="text-xs text-[#64748B]">
              Ruang lingkup metodologi, sumber dataset, serta batasan interpretasi hasil pemeringkatan
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-4 text-xs">
          <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3.5 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#1E40AF] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <div>
              <p className="font-bold text-[#0F172A]">Sumber &amp; Periode Data</p>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Dataset bawaan merupakan data sekunder dari SSGI, SKI, Profil Kesehatan Dinas Kesehatan Provinsi Jawa Tengah, dan BPS Provinsi Jawa Tengah (Agregasi Rata-Rata 2021–2024) untuk 35 Kabupaten/Kota di Jawa Tengah.
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3.5 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#1E40AF] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <div>
              <p className="font-bold text-[#0F172A]">Sifat Rekomendasi (Decision Support)</p>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Hasil pemeringkatan bersifat pendukung keputusan (<i>decision support</i>) untuk prioritas alokasi intervensi, bukan keputusan mutlak—tetap memerlukan verifikasi lapangan pemangku kebijakan.
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3.5 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#1E40AF] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <div>
              <p className="font-bold text-[#0F172A]">Sensitivitas Bobot</p>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Peringkat sangat dipengaruhi oleh bobot kriteria dari penilaian pakar/pengguna pada matriks AHP (wajib memenuhi rasio konsistensi <span className="font-mono font-semibold text-[#0F172A]">CR ≤ 0.10</span>).
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3.5 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-[#1E40AF] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              4
            </span>
            <div>
              <p className="font-bold text-[#0F172A]">Keterbatasan Faktor</p>
              <p className="text-[#475569] mt-1 leading-relaxed">
                Analisis hanya mencakup kriteria kuantitatif yang terdaftar dalam sistem dan belum memasukkan faktor kualitatif seperti kondisi geografis ekstrem atau kendala anggaran lokal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Card Ringkasan Data Real (3 Statistic Cards) */}
      {loading ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Total Wilayah / Alternatif */}
          <div className="bg-white border border-[#CBD5E1] rounded-[24px] p-5 sm:p-6 flex items-center gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0">
              <Building2 className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-[#64748B] uppercase tracking-wider">
                TOTAL KABUPATEN/KOTA
              </p>
              <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] font-mono tabular-nums tracking-tight">
                  {totalWilayah}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-[#DBEAFE]">
                  {totalWilayah > 0 ? '100% Terpetakan' : 'Data Kosong'}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">{wilayahSubtext}</p>
            </div>
          </div>

          {/* Card 2: Total Kriteria */}
          <div className="bg-white border border-[#CBD5E1] rounded-[24px] p-5 sm:p-6 flex items-center gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0">
              <SlidersHorizontal className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-[#64748B] uppercase tracking-wider">
                TOTAL KRITERIA
              </p>
              <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] font-mono tabular-nums tracking-tight">
                  {totalKriteria}
                </h3>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono ${
                    typeof crVal === 'number' && !isAhpConsistent
                      ? 'bg-[#FFF1F2] text-[#BE123C] border-[#FFE4E6]'
                      : 'bg-[#EFF6FF] text-[#1E40AF] border-[#DBEAFE]'
                  }`}
                >
                  {ahpBadgeText}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                {benefitCount} Benefit (Beban) • {costCount} Cost (Supply)
              </p>
            </div>
          </div>

          {/* Card 3: Status Lokus Kritis & Pembaruan Terakhir */}
          <div className="bg-white border border-[#CBD5E1] rounded-[24px] p-5 sm:p-6 flex items-center gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)] sm:col-span-2 xl:col-span-1">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FFF1F2] border border-[#FFE4E6] flex items-center justify-center text-[#DC2626] shrink-0">
              <CalendarRange className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <p className="text-[11px] sm:text-xs font-bold text-[#64748B] uppercase tracking-wider">
                LOKUS KRITIS (VI ≥ 0.667)
              </p>
              <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#991B1B] font-mono tabular-nums tracking-tight">
                  {summary.total_kritis}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFF1F2] text-[#BE123C] border border-[#FFE4E6]">
                  Periode 2021–2024
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1 truncate max-w-[260px]" title={`Pembaruan TOPSIS: ${computedAt}`}>
                Sedang: {summary.total_sedang} • Terkendali: {summary.total_terkendali}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 4. Peta Sebaran Titik Buta Interaktif Jawa Tengah */}
      {!loading && !error && (
        <JatengMap
          rankings={allRankings}
          onSelectWilayah={setSelectedWilayah}
          heightClass="h-[380px] sm:h-[440px]"
        />
      )}

      {/* 5. Tabel Card: Top 5 Lokus Prioritas */}
      <section className="bg-white border border-[#CBD5E1] rounded-[24px] p-4 sm:p-6 lg:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap justify-between items-center gap-3 pb-4 sm:pb-5 border-b border-[#F1F5F9]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Top 5 Lokus Titik Buta Intervensi Stunting
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Prioritas wilayah dengan korelasi beban tinggi dan ketercukupan layanan intervensi paling rendah • Update: <span className="font-mono">{computedAt}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveMenu('hasil')}
            className="bg-[#EFF6FF] text-[#1E40AF] hover:bg-[#DBEAFE] border border-[#DBEAFE] text-xs font-bold px-3.5 sm:px-4 py-2 rounded-full flex items-center gap-1.5 transition-all shadow-sm cursor-pointer ml-auto"
          >
            <span>Lihat Semua {totalWilayah} Wilayah</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="py-4">
            <SkeletonTable rows={5} cols={5} />
          </div>
        ) : error ? (
          <div className="py-8 px-4 my-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : (
          <div className="overflow-x-auto mt-4 w-full">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 px-3 w-16 sm:w-20 text-center">PERINGKAT</th>
                  <th className="py-3 px-3">KABUPATEN / KOTA</th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="vi" showIcon>
                      <span>NILAI PREFERENSI (VI)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-center">STATUS TITIK BUTA</th>
                  <th className="py-3 px-3 w-48 sm:w-64">INDIKATOR KETERDESAKAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {top5.map((item) => {
                  const viVal = item.vi;
                  const isKritis = viVal >= 0.667;
                  const pct = Math.min(Math.round(viVal * 100), 100);

                  return (
                    <tr
                      key={item.kode || item.wilayah}
                      onClick={() => setSelectedWilayah(item)}
                      title="Klik untuk melihat perbandingan indikator"
                      className="hover:bg-blue-50/40 cursor-pointer transition-colors group"
                    >
                      {/* Peringkat */}
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-extrabold ${
                            item.ranking === 1
                              ? 'bg-[#1E40AF] text-white shadow-sm'
                              : item.ranking === 2
                              ? 'bg-blue-100 text-[#1E40AF]'
                              : item.ranking === 3
                              ? 'bg-blue-50 text-[#1E40AF]'
                              : 'bg-slate-100 text-[#475569]'
                          }`}
                        >
                          {item.ranking}
                        </span>
                      </td>

                      {/* Kabupaten / Kota */}
                      <td className="py-3.5 px-3 font-semibold text-[#0F172A] group-hover:text-[#1E40AF] transition-colors">
                        {item.wilayah}
                        {item.kode && (
                          <span className="ml-2 font-mono text-[11px] font-normal text-[#64748B]">
                            ({item.kode})
                          </span>
                        )}
                      </td>

                      {/* Nilai Vi */}
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                        {viVal.toFixed(6)}
                      </td>

                      {/* Status Titik Buta */}
                      <td className="py-3.5 px-3 text-center">
                        <StatusBadge vi={viVal} />
                      </td>

                      {/* Indikator Keterdesakan (Progress Bar) */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-full bg-[#E2E8F0] h-2.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ease-out ${
                                isKritis
                                  ? 'bg-gradient-to-r from-[#F43F5E] to-[#F59E0B]'
                                  : 'bg-gradient-to-r from-[#F59E0B] to-[#14B8A6]'
                              }`}
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#475569] w-9 text-right shrink-0">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Detail Wilayah */}
      <WilayahDetailModal
        isOpen={!!selectedWilayah}
        onClose={() => setSelectedWilayah(null)}
        wilayahData={selectedWilayah}
        allWilayahList={allRankings}
        criteriaInfo={topsisData?.steps?.criteria_info}
      />
    </div>
  );
}
