import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Search,
  Download,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
  Info,
  MapPin,
  Table2,
  LayoutGrid,
} from 'lucide-react';
import { spkApi } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/ToastProvider';
import { useLoading } from '../components/ui/LoadingOverlay';
import Tooltip from '../components/ui/Tooltip';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';
import WilayahDetailModal from '../components/ui/WilayahDetailModal';
import JatengMap from '../components/ui/JatengMap';

// Helper deteksi indikator intervensi (Cost) terendah
function getBlindSpotIndicators(item) {
  const indicators = [
    { name: 'ASI Eksklusif', value: item.c2, unit: '%' },
    { name: 'Imunisasi', value: item.c3, unit: '%' },
    { name: 'TTD Bumil', value: item.c4, unit: '%' },
    { name: 'Sanitasi', value: item.c5, unit: '%' },
    { name: 'Air Minum', value: item.c6, unit: '%' },
  ];

  // Urutkan nilai paling rendah
  indicators.sort((a, b) => a.value - b.value);
  const lowest = indicators[0];
  const secondLowest = indicators[1];

  return `${lowest.name} (${lowest.value.toFixed(1)}%), ${secondLowest.name} (${secondLowest.value.toFixed(1)}%)`;
}

export default function HasilPemeringkatanPage() {
  const { showToast } = useToast();
  const { withLoading } = useLoading();
  const [loading, setLoading] = useState(true);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [topsisData, setTopsisData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('semua'); // 'semua' | 'kritis' | 'sedang' | 'terkendali'
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // State untuk tab tampilan ('semua' | 'peta' | 'tabel')
  const [viewMode, setViewMode] = useState('semua');

  // State untuk modal audit capaian detail wilayah
  const [selectedWilayah, setSelectedWilayah] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await withLoading(
        async () => {
          const res = await spkApi.getTopsisResults();
          setTopsisData(res);
        },
        'Memuat Hasil Pemeringkatan...',
        'Sinkronisasi Skor TOPSIS & Peta Jawa Tengah',
        400
      );
    } catch (err) {
      console.error('Error load topsis results:', err);
      showToast('Gagal memuat data hasil pemeringkatan', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setDownloadingExcel(true);
      await withLoading(
        async () => {
          await spkApi.downloadExcel();
        },
        'Menyiapkan File Excel Hasil Pemeringkatan...',
        'Format Resmi Bappeda Jawa Tengah',
        450
      );
      showToast('Dataset laporan Excel (.xlsx) berhasil diunduh', 'success');
    } catch (err) {
      showToast('Gagal mengunduh file Excel: ' + err.message, 'error');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setDownloadingPdf(true);
      await withLoading(
        async () => {
          await spkApi.downloadPdf();
        },
        'Menyusun Laporan Eksekutif PDF...',
        'Format Dokumen Resmi Cetak',
        450
      );
      showToast('Laporan eksekutif cetak PDF berhasil diunduh', 'success');
    } catch (err) {
      showToast(
        'Gagal mengunduh file PDF: ' + (err.response?.data?.detail || err.message),
        'error'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const rankings = topsisData?.rankings || [];
  const summary = topsisData?.summary || {
    total_wilayah: rankings.length,
    total_kritis: 0,
    total_sedang: 0,
    total_terkendali: 0,
  };

  // Filter Data
  const filteredData = rankings.filter((item) => {
    const matchesSearch =
      item.wilayah.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.kode.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesFilter = true;
    if (filterCategory === 'kritis') matchesFilter = item.kategori.toLowerCase().includes('kritis');
    else if (filterCategory === 'sedang') matchesFilter = item.kategori.toLowerCase().includes('sedang');
    else if (filterCategory === 'terkendali') matchesFilter = item.kategori.toLowerCase().includes('terkendali');

    return matchesSearch && matchesFilter;
  });

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleRowClick = (item) => {
    setSelectedWilayah(item);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Header */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#1E40AF]">
          SPK TITIK BUTA STUNTING • KEPUTUSAN & REKOMENDASI AKHIR
        </p>
      </div>

      {/* Page Header Card */}
      <section className="bg-white border border-[#CBD5E1] rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            Hasil Pemeringkatan & Klasifikasi Titik Buta
          </h2>
          <p className="text-xs text-[#475569] mt-1 max-w-2xl leading-relaxed">
            Daftar prioritas intervensi penanganan stunting di {rankings.length} wilayah Provinsi Jawa Tengah berdasarkan kedekatan terhadap kondisi paling darurat (Solusi Ideal Positif A+)
          </p>
        </div>

        {/* Action Buttons: Export Excel & PDF */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportExcel}
            disabled={downloadingExcel}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-bold text-[#0F172A] transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {downloadingExcel ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
                <span>Menyiapkan Excel...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4 text-[#059669]" />
                <span>Export Excel (.xlsx)</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportPdf}
            disabled={downloadingPdf}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {downloadingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Membuat Laporan PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 text-white" />
                <span>Cetak Laporan (PDF)</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* 3 Kartu Ringkasan Klasifikasi */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Kritis */}
          <div className="bg-[#FFF1F2] border border-[#FFE4E6] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <Tooltip content="Wilayah dengan Vi ≥ 0.667: Prioritas 1 alokasi intervensi spesifik darurat & penganggaran fiskal APBD.">
                <span className="text-[11px] font-bold text-[#BE123C] uppercase tracking-wider cursor-help underline decoration-dotted">
                  WILAYAH KRITIS (Vi ≥ 0.667)
                </span>
              </Tooltip>
              <span className="w-3 h-3 rounded-full bg-[#F43F5E] animate-pulse"></span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-3xl font-extrabold text-[#991B1B] font-mono">
                {summary.total_kritis}
              </h3>
              <span className="text-xs font-bold text-[#BE123C]">Kabupaten / Kota</span>
            </div>
            <p className="text-xs text-[#BE123C]/90 mt-1">
              Prioritas intervensi darurat & alokasi fiskal khusus lokus stunting
            </p>
          </div>

          {/* Sedang */}
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <Tooltip content="Wilayah dengan 0.333 ≤ Vi < 0.667: Memerlukan akselerasi intervensi pada indikator layanan dasar yang tertinggal.">
                <span className="text-[11px] font-bold text-[#92400E] uppercase tracking-wider cursor-help underline decoration-dotted">
                  WILAYAH SEDANG (0.333 ≤ Vi &lt; 0.667)
                </span>
              </Tooltip>
              <span className="w-3 h-3 rounded-full bg-[#F59E0B]"></span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-3xl font-extrabold text-[#78350F] font-mono">
                {summary.total_sedang}
              </h3>
              <span className="text-xs font-bold text-[#92400E]">Kabupaten / Kota</span>
            </div>
            <p className="text-xs text-[#92400E]/90 mt-1">
              Dipertimbangkan untuk penguatan cakupan program intervensi spesifik
            </p>
          </div>

          {/* Terkendali */}
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <Tooltip content="Wilayah dengan Vi < 0.333: Cakupan layanan sanitasi, air minum, imunisasi, dan gizi tinggi serta stunting rendah.">
                <span className="text-[11px] font-bold text-[#047857] uppercase tracking-wider cursor-help underline decoration-dotted">
                  WILAYAH TERKENDALI (Vi &lt; 0.333)
                </span>
              </Tooltip>
              <span className="w-3 h-3 rounded-full bg-[#059669]"></span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-3xl font-extrabold text-[#065F46] font-mono">
                {summary.total_terkendali}
              </h3>
              <span className="text-xs font-bold text-[#047857]">Kabupaten / Kota</span>
            </div>
            <p className="text-xs text-[#047857]/90 mt-1">
              Capaian intervensi tinggi & prevalensi stunting relatif terkendali
            </p>
          </div>
        </section>
      )}

      {/* Tab Navigasi Tampilan: Peta Sebaran Prioritas & Tabel */}
      <div className="bg-white border border-[#CBD5E1] rounded-2xl p-1.5 flex flex-wrap items-center gap-1.5 shadow-sm self-start">
        <button
          type="button"
          onClick={() => setViewMode('semua')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            viewMode === 'semua'
              ? 'bg-[#1E40AF] text-white shadow-sm'
              : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Peta &amp; Tabel Peringkat</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('peta')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            viewMode === 'peta'
              ? 'bg-[#1E40AF] text-white shadow-sm'
              : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Peta Sebaran Prioritas</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('tabel')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            viewMode === 'tabel'
              ? 'bg-[#1E40AF] text-white shadow-sm'
              : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
          }`}
        >
          <Table2 className="w-3.5 h-3.5" />
          <span>Daftar Peringkat Lengkap</span>
        </button>
      </div>

      {/* Peta Sebaran Prioritas Jawa Tengah */}
      {!loading && (viewMode === 'semua' || viewMode === 'peta') && (
        <JatengMap
          rankings={rankings}
          onSelectWilayah={handleRowClick}
          heightClass={viewMode === 'peta' ? 'h-[480px] sm:h-[560px]' : 'h-[380px] sm:h-[440px]'}
          title="Peta Sebaran Prioritas Intervensi Stunting Jawa Tengah"
          subtitle="Klik atau arahkan kursor ke titik kabupaten/kota untuk melihat peringkat, nilai preferensi (Vi), dan ringkasan indikator"
        />
      )}

      {/* Main Final Ranking Table Card */}
      {(viewMode === 'semua' || viewMode === 'tabel') && (
      <section className="bg-white border border-[#CBD5E1] rounded-2xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        {/* Table Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pb-4 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Daftar Peringkat Prioritas Intervensi ({rankings.length} Wilayah)
              </h3>
              <span className="text-[11px] bg-[#EFF6FF] text-[#1E40AF] px-2 py-0.5 rounded font-medium border border-[#DBEAFE]">
                Klik baris untuk rincian
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Urutan berdasarkan nilai preferensi TOPSIS tertinggi (Peringkat 1 = Kondisi paling mendesak)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari wilayah..."
                className="pl-9 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-xl w-full sm:w-56 focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-[#CBD5E1] text-xs">
              <button
                onClick={() => {
                  setFilterCategory('semua');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterCategory === 'semua'
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => {
                  setFilterCategory('kritis');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterCategory === 'kritis'
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Kritis
              </button>
              <button
                onClick={() => {
                  setFilterCategory('sedang');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterCategory === 'sedang'
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Sedang
              </button>
              <button
                onClick={() => {
                  setFilterCategory('terkendali');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterCategory === 'terkendali'
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Terkendali
              </button>
            </div>
          </div>
        </div>

        {/* Ranking Table */}
        <div className="overflow-x-auto mt-4 w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-slate-50">
                <th className="py-3 px-3 w-20 text-center">PERINGKAT</th>
                <th className="py-3 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                <th className="py-3 px-3 text-right">
                  <Tooltip content="Prevalensi stunting hasil agregasi survei kesehatan (Benefit: nilai lebih tinggi berarti lebih mendesak).">
                    <span className="cursor-help underline decoration-dotted">STUNTING (C1)</span>
                  </Tooltip>
                </th>
                <th className="py-3 px-3">
                  <Tooltip content="Dua indikator intervensi dengan capaian persentase paling rendah (titik buta yang terabaikan).">
                    <span className="cursor-help underline decoration-dotted">INDIKATOR TITIK BUTA UTAMA</span>
                  </Tooltip>
                </th>
                <th className="py-3 px-3 text-right">
                  <Tooltip content="Nilai Preferensi TOPSIS (Vi). Skala 0 s.d 1. Semakin tinggi nilainya, semakin darurat prioritasnya.">
                    <span className="cursor-help underline decoration-dotted">NILAI PREFERENSI (VI)</span>
                  </Tooltip>
                </th>
                <th className="py-3 px-3 text-center">
                  <Tooltip content="Klasifikasi status prioritas: Kritis (Vi ≥ 0.667), Sedang (0.333 ≤ Vi < 0.667), Terkendali (Vi < 0.333).">
                    <span className="cursor-help underline decoration-dotted">KATEGORI INTERVENSI</span>
                  </Tooltip>
                </th>
                <th className="py-3 px-2 w-12 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-0">
                    <SkeletonTable rows={10} cols={7} />
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-[#64748B]">
                    Tidak ada wilayah yang sesuai kriteria pencarian / filter.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => {
                  const isKritis = item.vi >= 0.667;
                  const isSedang = item.vi >= 0.333 && item.vi < 0.667;
                  const blindSpots = getBlindSpotIndicators(item);

                  return (
                    <tr
                      key={item.kode}
                      onClick={() => handleRowClick(item)}
                      className="hover:bg-blue-50/50 cursor-pointer transition-colors group"
                      title="Klik untuk melihat audit capaian detail"
                    >
                      {/* Peringkat Badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-mono font-bold text-xs ${
                            isKritis
                              ? 'bg-[#BE123C] text-white shadow-sm'
                              : isSedang
                              ? 'bg-[#FDE68A] text-[#92400E]'
                              : 'bg-[#A7F3D0] text-[#047857]'
                          }`}
                        >
                          {item.ranking}
                        </span>
                      </td>

                      {/* Kabupaten / Kota */}
                      <td className="py-3 px-3 font-bold text-[#0F172A] text-sm group-hover:text-[#1E40AF] transition-colors sticky left-0 bg-white group-hover:bg-blue-50/50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                        {item.wilayah}
                        <span className="ml-2 font-mono text-[11px] font-normal text-[#64748B]">
                          ({item.kode})
                        </span>
                      </td>

                      {/* Stunting (C1) */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-xs text-[#0F172A] tabular-nums">
                        {item.c1.toFixed(2)}%
                      </td>

                      {/* Indikator Titik Buta Utama */}
                      <td className="py-3 px-3 text-[#475569] text-xs">
                        <span className="font-semibold text-[#0F172A]">{blindSpots}</span>
                      </td>

                      {/* Nilai Preferensi (Vi) */}
                      <td className="py-3 px-3 text-right font-mono font-extrabold text-sm text-[#0F172A] tabular-nums">
                        {item.vi.toFixed(6)}
                      </td>

                      {/* Kategori Intervensi */}
                      <td className="py-3 px-3 text-center">
                        <StatusBadge vi={item.vi} />
                      </td>

                      {/* Tombol Aksi Detail */}
                      <td className="py-3 px-2 text-center">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#64748B] group-hover:bg-[#EFF6FF] group-hover:text-[#1E40AF] transition-all">
                          <Eye className="w-4 h-4" />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer & Pagination */}
        <div className="pt-4 mt-2 border-t border-[#F1F5F9] flex flex-wrap justify-between items-center gap-3 text-xs text-[#64748B]">
          <p>
            Menampilkan baris <span className="font-bold text-[#0F172A]">{(currentPage - 1) * itemsPerPage + 1}</span> s.d.{' '}
            <span className="font-bold text-[#0F172A]">{Math.min(currentPage * itemsPerPage, filteredData.length)}</span> dari{' '}
            <span className="font-bold text-[#0F172A]">{filteredData.length}</span> wilayah
          </p>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  currentPage === page
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#475569] hover:bg-slate-100 border border-transparent'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
      )}

      {/* Modal Detail Wilayah vs Rata-rata Jawa Tengah */}
      <WilayahDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        wilayahData={selectedWilayah}
        allWilayahList={rankings}
        criteriaInfo={topsisData?.steps?.criteria_info}
      />
    </div>
  );
}
