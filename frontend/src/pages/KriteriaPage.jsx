import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Info,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { kriteriaApi, spkApi } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { useLoading } from '../components/ui/LoadingOverlay';
import ConfirmModal from '../components/ui/ConfirmModal';
import { SkeletonTable } from '../components/ui/Skeleton';
import Tooltip from '../components/ui/Tooltip';

export default function KriteriaPage() {
  const { addToast } = useToast();
  const { withLoading } = useLoading();
  const [kriteriaList, setKriteriaList] = useState([]);
  const [ahpInfo, setAhpInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAtribut, setFilterAtribut] = useState('semua');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    satuan: '%',
    atribut: 'cost',
    deskripsi: '',
  });

  // Confirm Modal State
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData(true);
  }, []);

  const fetchData = async (useOverlay = false) => {
    try {
      setLoading(true);
      const doFetch = async () => {
        const [kData, aData] = await Promise.all([
          kriteriaApi.getAll(),
          spkApi.getAhpDefault(),
        ]);
        setKriteriaList(kData);
        setAhpInfo(aData.calculation);
      };

      if (useOverlay) {
        await withLoading(doFetch, 'Memuat Data Kriteria...', 'Sinkronisasi Kriteria dari Supabase');
      } else {
        await doFetch();
      }
    } catch (err) {
      console.error('Error fetching kriteria:', err);
      addToast({
        type: 'error',
        title: 'Gagal Memuat Kriteria',
        message: 'Tidak dapat mengambil data dari backend. Pastikan server aktif.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        kode: item.kode,
        nama: item.nama,
        satuan: item.satuan || '%',
        atribut: item.atribut,
        deskripsi: item.deskripsi || '',
      });
    } else {
      setEditingItem(null);
      // Tentukan kode berikutnya yang belum terpakai
      const existingNums = kriteriaList
        .map((k) => parseInt(String(k.kode).replace(/\D/g, ''), 10))
        .filter((n) => !isNaN(n));
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : kriteriaList.length + 1;
      setFormData({
        kode: `C${nextNum}`,
        nama: '',
        satuan: '%',
        atribut: 'cost',
        deskripsi: '',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await withLoading(
        async () => {
          if (editingItem) {
            await kriteriaApi.update(editingItem.kode, {
              nama: formData.nama,
              satuan: formData.satuan,
              atribut: formData.atribut,
              deskripsi: formData.deskripsi,
            });
          } else {
            await kriteriaApi.create({
              kode: formData.kode.trim().toUpperCase(),
              nama: formData.nama.trim(),
              satuan: formData.satuan.trim() || '%',
              atribut: formData.atribut,
              deskripsi: formData.deskripsi.trim(),
            });
          }
        },
        editingItem ? 'Menyimpan Perubahan Kriteria...' : 'Menambahkan Kriteria Baru...',
        `Kriteria ${editingItem?.kode || formData.kode.toUpperCase()} (${formData.nama})`
      );
      addToast({
        type: 'sukses',
        title: editingItem ? 'Kriteria Diperbarui' : 'Kriteria Ditambahkan',
        message: `Kriteria ${editingItem?.kode || formData.kode.toUpperCase()} (${formData.nama}) berhasil disimpan ke Supabase.`,
      });
      setModalOpen(false);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await withLoading(
        () => kriteriaApi.delete(deleteTarget.kode),
        'Menghapus Kriteria...',
        `${deleteTarget.kode} - ${deleteTarget.nama}`
      );
      addToast({
        type: 'sukses',
        title: 'Kriteria Dihapus',
        message: `Kriteria ${deleteTarget.kode} (${deleteTarget.nama}) berhasil dihapus dari Supabase.`,
      });
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menghapus Kriteria',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmReset = async () => {
    try {
      setResetting(true);
      await withLoading(
        () => kriteriaApi.resetDefault(),
        'Mereset Standar Kriteria...',
        'Standar Bappenas No. 42/PRN/2021'
      );
      addToast({
        type: 'sukses',
        title: 'Reset Kriteria Berhasil',
        message: '6 Kriteria berhasil dikembalikan ke standar awal yang di-ACC dosen.',
      });
      setConfirmResetOpen(false);
      fetchData();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Reset Kriteria',
        message: err.response?.data?.detail || err.message,
      });
    } finally {
      setResetting(false);
    }
  };

  const filteredKriteria = kriteriaList.filter((k) => {
    const matchesSearch =
      k.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      k.kode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (k.deskripsi && k.deskripsi.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesAtribut =
      filterAtribut === 'semua' || k.atribut.toLowerCase() === filterAtribut.toLowerCase();

    return matchesSearch && matchesAtribut;
  });

  const crValue = ahpInfo ? ahpInfo.cr.toFixed(4) : '0.0096';
  const totalBobotPct = (
    kriteriaList.reduce((acc, k) => acc + (parseFloat(k.bobot_ahp) || 0), 0) * 100
  ).toFixed(1);

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Title */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#1E40AF]">
            SPK TITIK BUTA STUNTING • PARAMETER & KONFIGURASI
          </p>
          <h2 className="text-2xl font-bold text-[#0F172A] mt-1">
            Kelola Data Kriteria Penilaian ({kriteriaList.length} Kriteria)
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Konfigurasi indikator multisektoral, tipe atribut matriks TOPSIS, dan integrasi bobot hasil perbandingan AHP
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setConfirmResetOpen(true)}
            disabled={resetting}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
          >
            {resetting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#1E40AF]" />
            ) : (
              <RotateCcw className="w-4 h-4 text-[#64748B]" />
            )}
            <span>{resetting ? 'Mereset...' : 'Reset Standar'}</span>
          </button>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kriteria</span>
          </button>
        </div>
      </div>

      {/* Info Callout Box */}
      <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 flex items-start gap-3.5 text-xs text-[#1E3A8A] leading-relaxed shadow-sm">
        <Info className="w-5 h-5 text-[#1E40AF] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-[#1E40AF]">Panduan Atribut Kriteria TOPSIS:</p>
          <p className="mt-0.5 text-[#334155]">
            • <b>Benefit (C1 - Prevalensi Stunting):</b> Semakin tinggi angkanya, semakin tinggi urgensi intervensi (kondisi paling darurat = target solusi ideal positif A+).<br />
            • <b>Cost (C2 s.d. C6 - Layanan Intervensi Kesehatan & Sanitasi):</b> Semakin rendah capaian layanan, semakin kritis titik butanya (cakupan rendah = target solusi ideal positif A+).
          </p>
        </div>
      </div>

      {/* Main Table Card */}
      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : (
        <div className="bg-white border border-[#CBD5E1] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
          {/* Table Toolbar */}
          <div className="p-4 sm:p-5 border-b border-[#CBD5E1] flex flex-wrap justify-between items-center gap-3 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Daftar Kriteria Aktif ({kriteriaList.length} Kriteria)
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
                Total Bobot: {totalBobotPct}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari kriteria..."
                  className="pl-9 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-xl w-48 sm:w-60 focus:outline-none focus:border-[#1E40AF] bg-white text-[#0F172A]"
                />
              </div>

              {/* Filter Pills */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-[#CBD5E1] text-xs">
                <button
                  onClick={() => setFilterAtribut('semua')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    filterAtribut === 'semua'
                      ? 'bg-[#1E40AF] text-white shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Semua
                </button>
                <button
                  onClick={() => setFilterAtribut('benefit')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    filterAtribut === 'benefit'
                      ? 'bg-[#1E40AF] text-white shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Benefit
                </button>
                <button
                  onClick={() => setFilterAtribut('cost')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    filterAtribut === 'cost'
                      ? 'bg-[#1E40AF] text-white shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Cost
                </button>
              </div>
            </div>
          </div>

          {/* Tabel Kriteria */}
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#CBD5E1] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-slate-50/80">
                  <th className="py-3.5 px-4 w-16 text-center">KODE</th>
                  <th className="py-3.5 px-4 w-52 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">NAMA KRITERIA</th>
                  <th className="py-3.5 px-4">DEFINISI OPERASIONAL</th>
                  <th className="py-3.5 px-4 w-32 text-center">
                    <Tooltip text="Tipe optimasi matriks TOPSIS (Benefit / Cost)" showIcon>
                      <span>ATRIBUT TOPSIS</span>
                    </Tooltip>
                  </th>
                  <th className="py-3.5 px-4 w-44 text-right">
                    <Tooltip term="cr" showIcon>
                      <span>BOBOT AHP</span>
                    </Tooltip>
                  </th>
                  <th className="py-3.5 px-4 w-24 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredKriteria.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-[#64748B]">
                      Tidak ada kriteria yang sesuai filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredKriteria.map((item) => {
                    const isBenefit = item.atribut.toLowerCase() === 'benefit';
                    const weightPct = ((item.bobot_ahp || 0) * 100).toFixed(2);

                    return (
                      <tr key={item.kode} className="hover:bg-slate-50/70 transition-colors group">
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-mono font-bold text-xs bg-[#EFF6FF] text-[#1E40AF] border border-[#DBEAFE] px-2.5 py-1 rounded-md inline-block">
                            {item.kode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#0F172A] text-sm sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_4px_rgba(0,0,0,0.04)]">
                          {item.nama}
                          <span className="ml-1 text-xs font-normal text-[#64748B]">
                            ({item.satuan})
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569] leading-relaxed max-w-md">
                          {item.deskripsi || '-'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Tooltip term={item.atribut}>
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border cursor-help ${
                                isBenefit
                                  ? 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]'
                                  : 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]'
                              }`}
                            >
                              {item.atribut}
                            </span>
                          </Tooltip>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-mono font-bold text-xs text-[#0F172A] tabular-nums">
                              {weightPct}%
                            </span>
                            <div className="w-28 bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-[#1D4ED8] h-full rounded-full transition-all duration-700 ease-out"
                                style={{ width: `${Math.min(parseFloat(weightPct) * 2.5, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenModal(item)}
                              title="Edit Kriteria"
                              className="p-1.5 rounded-lg border border-[#CBD5E1] text-[#1E40AF] hover:bg-[#EFF6FF] transition-all cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Kriteria"
                              disabled={kriteriaList.length <= 1}
                              className="p-1.5 rounded-lg border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FFF1F2] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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

          {/* Card Footer */}
          <div className="p-4 bg-[#F8FAFC] border-t border-[#CBD5E1] flex flex-wrap justify-between items-center gap-2 text-xs text-[#475569]">
            <p>
              Menampilkan <span className="font-bold text-[#0F172A]">{filteredKriteria.length}</span> dari{' '}
              <span className="font-bold text-[#0F172A]">{kriteriaList.length}</span> Kriteria
            </p>
            {ahpInfo?.is_consistent !== false ? (
              <div className="flex items-center gap-1.5 text-[#047857] font-semibold bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                <span>Status Pembobotan AHP: Konsisten (CR = {crValue} ≤ 0.10)</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[#BE123C] font-semibold bg-[#FFF1F2] border border-[#FFE4E6] px-3 py-1 rounded-full">
                <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
                <span>Status Pembobotan AHP: Tidak Konsisten (CR = {crValue} &gt; 0.10)</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Edit / Tambah Kriteria */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-xl w-[94vw] sm:w-full max-w-md p-5 sm:p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-[#F1F5F9]">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editingItem ? `Edit Kriteria ${editingItem.kode}` : 'Tambah Kriteria Baru'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-[#64748B] hover:text-[#0F172A] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">Kode Kriteria</label>
                <input
                  type="text"
                  required
                  value={formData.kode}
                  disabled={!!editingItem}
                  onChange={(e) => setFormData({ ...formData, kode: e.target.value.toUpperCase() })}
                  placeholder="Misal: C7"
                  className={`w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-xl text-[#0F172A] ${
                    editingItem ? 'bg-slate-50' : 'bg-white focus:outline-none focus:border-[#1E40AF]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">Nama Indikator</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Misal: Prevalensi Stunting"
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">Atribut TOPSIS</label>
                <select
                  value={formData.atribut}
                  onChange={(e) => setFormData({ ...formData, atribut: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A] bg-white"
                >
                  <option value="benefit">Benefit (Makin Tinggi = Makin Darurat/Urgensi)</option>
                  <option value="cost">Cost (Makin Rendah Layanan = Makin Kritis)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">Definisi Operasional</label>
                <textarea
                  rows="3"
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  placeholder="Deskripsi singkat indikator..."
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF] text-[#0F172A]"
                ></textarea>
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
                  <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Reset Kriteria ke Standar Riset"
        message="Apakah Anda yakin ingin mengembalikan bobot dan atribut 6 kriteria ke baseline riset yang telah di-ACC dosen?"
        confirmText="Reset Standar"
        confirmType="primary"
        loading={resetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Kriteria Penilaian"
        message={`Apakah Anda yakin ingin menghapus kriteria ${deleteTarget?.kode} (${deleteTarget?.nama})? Matriks AHP dan hasil pemeringkatan TOPSIS akan dihitung ulang secara otomatis.`}
        confirmText="Hapus Kriteria"
        confirmType="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
