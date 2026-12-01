import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Upload,
  Search,
  Edit2,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Building2,
  FileSpreadsheet,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Download,
  ArrowRight,
  MapPin,
  LocateFixed,
} from 'lucide-react';
import { alternatifApi } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { useLoading } from '../components/ui/LoadingOverlay';
import ConfirmModal from '../components/ui/ConfirmModal';
import { SkeletonTable } from '../components/ui/Skeleton';
import Tooltip from '../components/ui/Tooltip';

export default function AlternatifPage({ setActiveMenu = () => {} }) {
  const { addToast } = useToast();
  const { withLoading } = useLoading();
  const [alternatifList, setAlternatifList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // File Upload Ref
  const fileInputRef = useRef(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeHint, setGeocodeHint] = useState(null);
  const [formData, setFormData] = useState({
    kode: '',
    wilayah: '',
    c1: 0,
    c2: 0,
    c3: 0,
    c4: 0,
    c5: 0,
    c6: 0,
    latitude: '',
    longitude: '',
  });

  // Confirm Modal States
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    fetchData(true);
  }, []);

  const fetchData = async (useOverlay = false) => {
    try {
      setLoading(true);
      const doFetch = async () => {
        const data = await alternatifApi.getAll();
        setAlternatifList(data);
      };
      if (useOverlay) {
        await withLoading(doFetch, 'Memuat Data Alternatif...', 'Sinkronisasi Data Wilayah dari Supabase');
      } else {
        await doFetch();
      }
    } catch (err) {
      console.error('Error fetching alternatif:', err);
      addToast({
        type: 'error',
        title: 'Gagal Memuat Alternatif',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await withLoading(
        () => alternatifApi.downloadTemplate(),
        'Menyiapkan Template Excel...',
        'Format Data Alternatif 6 Kriteria',
        450
      );
      addToast({
        type: 'sukses',
        title: 'Template Berhasil Diunduh',
        message: 'File Template_Import_Alternatif_Stunting.xlsx siap digunakan.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Mengunduh Template',
        message: err.message || 'Terjadi kesalahan saat mengunduh template.',
      });
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      const res = await withLoading(
        () => alternatifApi.importExcel(file),
        'Mengimpor Dataset Alternatif...',
        'Sinkronisasi 6 Kriteria Multisektoral'
      );
      addToast({
        type: 'sukses',
        title: 'Import Excel Berhasil',
        message: res.message || 'Dataset berhasil disinkronkan ke sistem.',
      });
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Import Excel',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmReset = async () => {
    try {
      setResetting(true);
      await withLoading(
        () => alternatifApi.resetDefault(),
        'Mereset 35 Kabupaten/Kota Jateng...',
        'Memuat Ulang Dataset Baseline Riset'
      );
      addToast({
        type: 'sukses',
        title: 'Reset Baseline Berhasil',
        message: 'Data berhasil dikembalikan ke 35 Kabupaten/Kota baseline Jawa Tengah.',
      });
      setConfirmResetOpen(false);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Reset Data',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await withLoading(
        () => alternatifApi.delete(deleteTarget.kode),
        'Menghapus Data Wilayah...',
        `${deleteTarget.wilayah} (${deleteTarget.kode})`
      );
      addToast({
        type: 'sukses',
        title: 'Wilayah Dihapus',
        message: `${deleteTarget.wilayah} (${deleteTarget.kode}) berhasil dihapus.`,
      });
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menghapus Wilayah',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenModal = (item = null) => {
    setGeocodeHint(null);
    if (item) {
      setEditingItem(item);
      setFormData({
        kode: item.kode,
        wilayah: item.wilayah,
        c1: item.c1,
        c2: item.c2,
        c3: item.c3,
        c4: item.c4,
        c5: item.c5,
        c6: item.c6,
        latitude: item.latitude !== null && item.latitude !== undefined ? String(item.latitude) : '',
        longitude: item.longitude !== null && item.longitude !== undefined ? String(item.longitude) : '',
      });
    } else {
      setEditingItem(null);
      setFormData({
        kode: `A${String(alternatifList.length + 1).padStart(2, '0')}`,
        wilayah: '',
        c1: 20.0,
        c2: 70.0,
        c3: 90.0,
        c4: 85.0,
        c5: 88.0,
        c6: 92.0,
        latitude: '',
        longitude: '',
      });
    }
    setModalOpen(true);
  };

  const handleAutoGeocode = async () => {
    const namaWilayah = String(formData.wilayah || '').trim();
    if (!namaWilayah) {
      setGeocodeHint({
        type: 'warning',
        text: 'Isi terlebih dahulu Nama Wilayah / Daerah sebelum mencari koordinat.',
      });
      addToast({
        type: 'peringatan',
        title: 'Nama Wilayah Kosong',
        message: 'Masukkan nama wilayah terlebih dahulu untuk mencari koordinat otomatis.',
      });
      return;
    }

    try {
      setGeocoding(true);
      setGeocodeHint(null);
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(namaWilayah)}`;
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
        const lat = parseFloat(data[0].lat).toFixed(6);
        const lon = parseFloat(data[0].lon).toFixed(6);
        setFormData((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lon,
        }));
        setGeocodeHint({
          type: 'sukses',
          text: `Koordinat ditemukan (${lat}, ${lon}) — ${data[0].display_name}`,
        });
        addToast({
          type: 'sukses',
          title: 'Koordinat Ditemukan',
          message: `Lokasi "${namaWilayah}" berhasil dipetakan (${lat}, ${lon}).`,
        });
      } else {
        setGeocodeHint({
          type: 'warning',
          text: `Koordinat untuk "${namaWilayah}" tidak ditemukan otomatis. Anda dapat mengisinya secara manual atau membiarkannya kosong.`,
        });
        addToast({
          type: 'peringatan',
          title: 'Koordinat Tidak Ditemukan',
          message: 'Silakan isi Latitude & Longitude secara manual atau biarkan kosong.',
        });
      }
    } catch (err) {
      console.error('Nominatim geocode error:', err);
      setGeocodeHint({
        type: 'warning',
        text: 'Gagal terhubung ke layanan Nominatim. Silakan isi koordinat manual atau biarkan kosong.',
      });
      addToast({
        type: 'peringatan',
        title: 'Pencarian Koordinat Gagal',
        message: 'Layanan geocoding tidak dapat dijangkau. Anda tetap dapat menyimpan wilayah tanpa koordinat.',
      });
    } finally {
      setGeocoding(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const parsedLat =
      formData.latitude !== '' && formData.latitude !== null && formData.latitude !== undefined
        ? parseFloat(formData.latitude)
        : null;
    const parsedLng =
      formData.longitude !== '' && formData.longitude !== null && formData.longitude !== undefined
        ? parseFloat(formData.longitude)
        : null;

    if (parsedLat !== null && (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90)) {
      addToast({
        type: 'error',
        title: 'Koordinat Tidak Valid',
        message: 'Nilai Latitude harus berada di antara -90 dan 90.',
      });
      return;
    }
    if (parsedLng !== null && (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180)) {
      addToast({
        type: 'error',
        title: 'Koordinat Tidak Valid',
        message: 'Nilai Longitude harus berada di antara -180 dan 180.',
      });
      return;
    }

    try {
      setSaving(true);
      await withLoading(
        async () => {
          if (editingItem) {
            await alternatifApi.update(editingItem.kode, {
              wilayah: formData.wilayah,
              c1: parseFloat(formData.c1),
              c2: parseFloat(formData.c2),
              c3: parseFloat(formData.c3),
              c4: parseFloat(formData.c4),
              c5: parseFloat(formData.c5),
              c6: parseFloat(formData.c6),
              latitude: parsedLat,
              longitude: parsedLng,
            });
          } else {
            await alternatifApi.create({
              kode: formData.kode,
              wilayah: formData.wilayah,
              c1: parseFloat(formData.c1),
              c2: parseFloat(formData.c2),
              c3: parseFloat(formData.c3),
              c4: parseFloat(formData.c4),
              c5: parseFloat(formData.c5),
              c6: parseFloat(formData.c6),
              latitude: parsedLat,
              longitude: parsedLng,
            });
          }
        },
        editingItem ? 'Menyimpan Perubahan Wilayah...' : 'Menambahkan Alternatif Baru...',
        'Sinkronisasi Database Supabase'
      );
      addToast({
        type: 'sukses',
        title: editingItem ? 'Data Disimpan' : 'Wilayah Ditambahkan',
        message: editingItem
          ? `Data ${formData.wilayah} (${editingItem.kode}) berhasil diperbarui.`
          : `${formData.wilayah} (${formData.kode}) berhasil disimpan ke database.`,
      });
      setModalOpen(false);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan Data',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  // Kalkulasi statistik ringkas
  const totalWilayah = alternatifList.length;
  const avgStunting =
    totalWilayah > 0
      ? (alternatifList.reduce((acc, cur) => acc + (cur.c1 || 0), 0) / totalWilayah).toFixed(2)
      : '0.00';

  // Filter & Pagination
  const filteredList = alternatifList.filter((item) =>
    item.wilayah.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.kode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const paginatedData = filteredList.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx, .xls"
        className="hidden"
      />

      {/* Breadcrumb & Title */}
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#1E40AF]">
          SPK TITIK BUTA STUNTING • BASIS DATA ALTERNATIF
        </p>
        <h2 className="text-2xl sm:text-[30px] font-bold text-[#0F172A] mt-1 tracking-tight">
          Kelola Data Alternatif ({totalWilayah} Wilayah)
        </h2>
        <p className="text-xs text-[#475569] mt-0.5">
          Basis data agregasi capaian indikator kesehatan spesifik dan sensitif periode 2021–2024
        </p>
      </div>

      {/* 4 Context Metric Mini Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white border border-[#CBD5E1] rounded-xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">TOTAL ENTITAS</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-extrabold text-[#0F172A]">{totalWilayah} Kab/Kota</span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5">Provinsi Jawa Tengah</p>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">STATUS VALIDASI</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669]"></span>
            <span className="text-base font-bold text-[#059669]">Terverifikasi</span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5">Sesuai Riset Baseline</p>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">RERATA STUNTING JATENG</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-extrabold text-[#0F172A] font-mono tabular-nums">{avgStunting}%</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#1E40AF]">
              Rerata 4 Thn
            </span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5">Indikator Kriteria C1</p>
        </div>

        <div className="bg-white border border-[#CBD5E1] rounded-xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">METODE PENGUJIAN</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-extrabold text-[#1E3A8A]">AHP-TOPSIS</span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-0.5">Kombinasi Multi-Kriteria</p>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Wilayah</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            disabled={downloadingTemplate}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-[#1E40AF] hover:bg-[#EFF6FF] text-xs font-bold transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {downloadingTemplate ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#1E40AF]" />
            ) : (
              <Download className="w-4 h-4 text-[#1E40AF]" />
            )}
            <span>{downloadingTemplate ? 'Mengunduh...' : 'Unduh Template (.xlsx)'}</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-bold text-[#0F172A] transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-[#059669]" />
            )}
            <span>{uploading ? 'Mengimpor dataset...' : 'Import Excel (.xlsx)'}</span>
          </button>

          <button
            onClick={() => setConfirmResetOpen(true)}
            disabled={resetting}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {resetting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#1E40AF]" />
            ) : (
              <RotateCcw className="w-4 h-4 text-[#64748B]" />
            )}
            <span>{resetting ? 'Mereset data...' : 'Reset 35 Jateng'}</span>
          </button>
        </div>

        <p className="text-xs text-[#64748B]">
          Format Excel mendukung multi-sheet tahunan (2021–2024) atau single sheet
        </p>
      </div>

      {/* Main Data Table Container */}
      {loading ? (
        <SkeletonTable rows={10} cols={9} />
      ) : (
        <div className="bg-white border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
          {/* Header Toolbar */}
          <div className="flex flex-wrap justify-between items-center gap-3 pb-4 border-b border-[#F1F5F9]">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Matriks Data Alternatif ({alternatifList.length} Wilayah)
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
                Data Agregasi Tersinkron
              </span>
            </div>

            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama kabupaten/kota..."
                className="pl-9 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-xl w-full sm:w-60 focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
              />
            </div>
          </div>

          {/* Tabel Alternatif */}
          <div className="overflow-x-auto mt-4 w-full">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-slate-50/80">
                  <th className="py-3 px-3 w-14 text-center">NO</th>
                  <th className="py-3 px-3 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">KABUPATEN / KOTA</th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="benefit" showIcon>
                      <span>C1 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="cost" showIcon>
                      <span>C2 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="cost" showIcon>
                      <span>C3 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="cost" showIcon>
                      <span>C4 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="cost" showIcon>
                      <span>C5 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <Tooltip term="cost" showIcon>
                      <span>C6 (%)</span>
                    </Tooltip>
                  </th>
                  <th className="py-3 px-3 w-24 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-[#64748B]">
                      Tidak ada wilayah yang sesuai dengan kata kunci pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((item, index) => {
                    const rowNumber = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                      <tr key={item.kode} className="hover:bg-slate-50/70 transition-colors group">
                        <td className="py-3 px-3 text-center font-mono text-[#64748B]">
                          {rowNumber}
                        </td>
                        <td className="py-3 px-3 font-semibold text-[#0F172A] sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                          {item.wilayah}
                          <span className="ml-2 font-mono text-[11px] text-[#64748B] font-normal">
                            ({item.kode})
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                          {Number(item.c1).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(item.c2).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(item.c3).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(item.c4).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(item.c5).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[#334155] tabular-nums">
                          {Number(item.c6).toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenModal(item)}
                              title="Edit Nilai Indikator"
                              className="p-1.5 rounded-lg border border-[#CBD5E1] text-[#1E40AF] hover:bg-[#EFF6FF] transition-all"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Wilayah"
                              className="p-1.5 rounded-lg border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FFF1F2] transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
              <span className="font-bold text-[#0F172A]">{Math.min(currentPage * itemsPerPage, filteredList.length)}</span> dari{' '}
              <span className="font-bold text-[#0F172A]">{filteredList.length}</span> entitas
            </p>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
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
                className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guided Next Step Navigation */}
      <div className="bg-white border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 flex flex-wrap justify-between items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E40AF]">
            LANGKAH SELANJUTNYA (ALUR 3 DARI 4)
          </p>
          <p className="text-xs text-[#475569] mt-0.5">
            Setelah data wilayah dan nilai indikator lengkap, lanjutkan ke pembobotan kriteria dan uji konsistensi AHP.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveMenu('ahp')}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm cursor-pointer ml-auto"
        >
          <span>Lanjut ke Pembobotan AHP</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Tambah / Edit Alternatif */}
      {modalOpen && (
        <div className="fixed inset-0 z-[1150] flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-xl w-[94vw] sm:w-full max-w-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-[#F1F5F9]">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editingItem ? `Edit Data ${editingItem.wilayah}` : 'Tambah Alternatif Baru'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-[#64748B] hover:text-[#0F172A] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-4 mt-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-[#475569] mb-1">Kode</label>
                  <input
                    type="text"
                    value={formData.kode}
                    disabled={!!editingItem}
                    onChange={(e) => setFormData({ ...formData, kode: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-xl bg-slate-50 text-[#0F172A]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#475569] mb-1">Nama Wilayah / Daerah</label>
                  <input
                    type="text"
                    required
                    value={formData.wilayah}
                    onChange={(e) => setFormData({ ...formData, wilayah: e.target.value })}
                    placeholder="Misal: Kabupaten Banyumas / Kota Makassar"
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
                  />
                </div>
              </div>

              {/* Bagian Koordinat Peta Spasial (Opsional & Auto-Geocode Nominatim) */}
              <div className="border-t border-[#F1F5F9] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1E40AF]" />
                    <p className="text-xs font-bold text-[#1E40AF]">
                      Koordinat Peta Spasial (Opsional):
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoGeocode}
                    disabled={geocoding || saving}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {geocoding ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Mencari...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>Cari Koordinat Otomatis</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                      placeholder="-7.1509"
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                      placeholder="110.1402"
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
                    />
                  </div>
                </div>

                {geocodeHint ? (
                  <p
                    className={`mt-2 text-[11px] leading-snug px-2.5 py-1.5 rounded-lg border ${
                      geocodeHint.type === 'sukses'
                        ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                    }`}
                  >
                    {geocodeHint.text}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[#64748B]">
                    Biarkan kosong untuk memakai koordinat bawaan 35 Kab/Kota Jateng, atau klik <b>Cari Koordinat Otomatis</b> untuk wilayah Indonesia/dunia lainnya.
                  </p>
                )}
              </div>

              <div className="border-t border-[#F1F5F9] pt-3">
                <p className="text-xs font-bold text-[#1E40AF] mb-2.5">
                  Nilai Capaian 6 Indikator Kriteria (%):
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C1: Stunting (Benefit)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c1}
                      onChange={(e) => setFormData({ ...formData, c1: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C2: ASI Eksklusif (Cost)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c2}
                      onChange={(e) => setFormData({ ...formData, c2: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C3: Imunisasi (Cost)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c3}
                      onChange={(e) => setFormData({ ...formData, c3: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C4: TTD Bumil (Cost)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c4}
                      onChange={(e) => setFormData({ ...formData, c4: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C5: Sanitasi Layak (Cost)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c5}
                      onChange={(e) => setFormData({ ...formData, c5: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475569] mb-1">C6: Air Minum Layak (Cost)</label>
                    <input
                      type="number"
                      step="0.0001"
                      required
                      value={formData.c6}
                      onChange={(e) => setFormData({ ...formData, c6: e.target.value })}
                      className="w-full px-3 py-1.5 font-mono border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm flex items-center gap-2 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? 'Menyimpan...' : 'Simpan Wilayah'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Entitas Alternatif"
        message={`Apakah Anda yakin ingin menghapus data ${deleteTarget?.wilayah} (${deleteTarget?.kode})? Tindakan ini akan menghapus data dari Supabase.`}
        confirmText="Hapus Wilayah"
        loadingText="Menghapus..."
        confirmType="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Reset Modal */}
      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Reset ke 35 Kabupaten/Kota Baseline"
        message="Apakah Anda yakin ingin mereset seluruh data alternatif ke data awal 35 Kabupaten/Kota Provinsi Jawa Tengah?"
        confirmText="Reset Baseline"
        loadingText="Mereset..."
        confirmType="primary"
        loading={resetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
