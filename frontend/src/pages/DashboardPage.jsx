import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Building2,
  SlidersHorizontal,
  CalendarRange,
  AlertTriangle,
} from 'lucide-react';
import { alternatifApi, kriteriaApi, spkApi } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';
import Tooltip from '../components/ui/Tooltip';
import WilayahDetailModal from '../components/ui/WilayahDetailModal';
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

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Hero Banner Card */}
      <section className="bg-[#1E40AF] border border-[#1D4ED8] rounded-[24px] p-5 sm:p-8 text-white shadow-sm flex flex-col gap-4 sm:gap-5">
        <div>
          <span className="inline-block bg-white/15 text-[#A7F3D0] border border-white/20 rounded-full px-3 py-1 text-[11px] sm:text-xs font-semibold tracking-wide">
            Dashboard SPK Stunting • Pemetaan Titik Buta Intervensi di Jawa Tengah
          </span>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white mt-2.5 sm:mt-3 leading-tight tracking-tight">
            Analisis Titik Buta Intervensi Multisektor
          </h2>
          <p className="text-xs sm:text-sm lg:text-[15px] text-[#F1F5F9] mt-2 sm:mt-2.5 max-w-4xl leading-relaxed">
            Sistem mengidentifikasi daerah dengan beban stunting tinggi namun intervensi spesifik-sensitif masih rendah menggunakan pendekatan hibrida AHP-TOPSIS, memberikan rekomendasi presisi bagi intervensi fiskal dan lokus prioritas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
          <button
            onClick={() => setActiveMenu('hasil')}
            className="bg-white text-[#1E40AF] hover:bg-slate-100 font-bold px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm flex items-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <span>Lihat Laporan Penuh</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveMenu('ahp')}
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm transition-all cursor-pointer"
          >
            Periksa Bobot AHP
          </button>
        </div>
      </section>

      {/* 3 Statistic Cards (100% Data Real dari API & Supabase) */}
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

      {/* Tabel Card: Top 5 Lokus Titik Buta */}
      <section className="bg-white border border-[#CBD5E1] rounded-[24px] p-4 sm:p-6 lg:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap justify-between items-center gap-3 pb-4 sm:pb-5 border-b border-[#F1F5F9]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">Top 5 Lokus Titik Buta Intervensi Stunting</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Prioritas wilayah dengan korelasi beban tinggi dan ketercukupan layanan intervensi paling rendah • Update: <span className="font-mono">{computedAt}</span>
            </p>
          </div>
          <button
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
