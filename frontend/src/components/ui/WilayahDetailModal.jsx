import React from 'react';
import { X, Building2, MapPin, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import StatusBadge from './StatusBadge';

const DEFAULT_KRITERIA_META = [
  { kode: 'C1', nama: 'Prevalensi Stunting', atribut: 'benefit' },
  { kode: 'C2', nama: 'ASI Eksklusif', atribut: 'cost' },
  { kode: 'C3', nama: 'Imunisasi Dasar Lengkap', atribut: 'cost' },
  { kode: 'C4', nama: 'TTD Ibu Hamil', atribut: 'cost' },
  { kode: 'C5', nama: 'Akses Sanitasi Layak', atribut: 'cost' },
  { kode: 'C6', nama: 'Akses Air Minum Layak', atribut: 'cost' },
];

export default function WilayahDetailModal({
  isOpen,
  onClose,
  wilayahData,
  allWilayahList = [],
  criteriaInfo = null,
}) {
  if (!isOpen || !wilayahData) return null;

  const activeCriteria =
    criteriaInfo && criteriaInfo.length > 0 ? criteriaInfo : DEFAULT_KRITERIA_META;

  const getVal = (item, kode) => {
    const kUpper = kode.toUpperCase();
    const kLower = kode.toLowerCase();
    if (item?.nilai_kriteria && item.nilai_kriteria[kUpper] !== undefined) {
      return Number(item.nilai_kriteria[kUpper]) || 0;
    }
    return Number(item?.[kLower]) || 0;
  };

  // Hitung rerata Jateng untuk seluruh kriteria aktif
  const total = allWilayahList.length || 1;
  const avgStats = {};
  for (const c of activeCriteria) {
    avgStats[c.kode] =
      allWilayahList.reduce((acc, cur) => acc + getVal(cur, c.kode), 0) / total;
  }

  const isKritis = wilayahData.vi >= 0.667;
  const isSedang = wilayahData.vi >= 0.333 && wilayahData.vi < 0.667;

  return (
    <div className="fixed inset-0 z-[1150] flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-2xl w-[94vw] sm:w-full max-w-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Header Modal */}
        <div className="flex justify-between items-start pb-4 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0 font-bold text-lg font-mono">
              #{wilayahData.ranking}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-[#0F172A] leading-tight">
                  {wilayahData.wilayah}
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-[#64748B]">
                  {wilayahData.kode}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                Provinsi Jawa Tengah • Profil Analisis Titik Buta Intervensi
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#0F172A] p-1.5 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metrik Utama (Vi, D+, D-, Status) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
          <div className="bg-slate-50 border border-[#CBD5E1] rounded-xl p-3 text-center">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Nilai Preferensi (Vi)</p>
            <p className="text-xl font-extrabold font-mono text-[#0F172A] mt-0.5">
              {wilayahData.vi.toFixed(4)}
            </p>
          </div>
          <div className="bg-slate-50 border border-[#CBD5E1] rounded-xl p-3 text-center">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Jarak Ideal (D+)</p>
            <p className="text-sm font-bold font-mono text-[#64748B] mt-1.5">
              {wilayahData.d_pos ? wilayahData.d_pos.toFixed(4) : '-'}
            </p>
          </div>
          <div className="bg-slate-50 border border-[#CBD5E1] rounded-xl p-3 text-center">
            <p className="text-[10px] font-bold text-[#64748B] uppercase">Jarak Ideal (D-)</p>
            <p className="text-sm font-bold font-mono text-[#64748B] mt-1.5">
              {wilayahData.d_neg ? wilayahData.d_neg.toFixed(4) : '-'}
            </p>
          </div>
          <div className="bg-slate-50 border border-[#CBD5E1] rounded-xl p-3 flex flex-col items-center justify-center">
            <p className="text-[10px] font-bold text-[#64748B] uppercase mb-1">Status Kategori</p>
            <StatusBadge vi={wilayahData.vi} />
          </div>
        </div>

        {/* Visual Komparasi C1-C6 vs Rerata Provinsi Jateng */}
        <div className="mt-5">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 sm:gap-3 mb-3">
            <h4 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Komparasi Indikator Terhadap Rerata Provinsi Jawa Tengah:
            </h4>
            <span className="text-[11px] text-[#64748B]">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#1E40AF] mr-1"></span>Wilayah vs{' '}
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-300 mr-1"></span>Rerata Jateng
            </span>
          </div>

          <div className="space-y-3.5">
            {activeCriteria.map((meta) => {
              const valWilayah = getVal(wilayahData, meta.kode);
              const valAvg = avgStats[meta.kode] || 0;
              const isCost = String(meta.atribut || 'cost').toLowerCase() === 'cost';
              // Jika cost dan nilai wilayah lebih rendah dari rerata -> Titik Buta!
              const isDeficit = isCost ? valWilayah < valAvg : valWilayah > valAvg;

              return (
                <div key={meta.kode} className="bg-slate-50/70 border border-[#CBD5E1] rounded-xl p-3 text-xs">
                  <div className="flex justify-between items-center mb-1.5">
                    <div>
                      <span className="font-bold text-[#0F172A]">{meta.kode}: {meta.nama}</span>
                      <span className="text-[#64748B] ml-1.5 text-[11px]">({isCost ? 'Cost' : 'Benefit'})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                        {valWilayah.toFixed(2)}%
                      </span>
                      <span className="text-[11px] text-[#64748B] font-mono">
                        (Rerata: {valAvg.toFixed(2)}%)
                      </span>
                      {isDeficit ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF1F2] text-[#BE123C] border border-[#FFE4E6]">
                          {isCost ? 'Defisit Intervensi' : 'Beban Tinggi'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                          Memadai
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Visual Bar Komparasi */}
                  <div className="space-y-1 mt-2">
                    {/* Bar Wilayah */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#64748B] w-12 shrink-0">Wilayah</span>
                      <div className="flex-1 bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isDeficit ? 'bg-[#DC2626]' : 'bg-[#1E40AF]'
                          }`}
                          style={{ width: `${Math.min(valWilayah, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    {/* Bar Rerata Jateng */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#64748B] w-12 shrink-0">Jateng</span>
                      <div className="flex-1 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full"
                          style={{ width: `${Math.min(valAvg, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rekomendasi Presisi Kebijakan */}
        <div className="mt-5 p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] leading-relaxed">
          <p className="font-bold flex items-center gap-1.5 text-[#1E40AF] mb-1">
            <TrendingUp className="w-4 h-4" />
            Rekomendasi Kebijakan Lokus {wilayahData.wilayah}:
          </p>
          <p className="text-[#334155]">
            Wilayah ini menempati peringkat <b>#{wilayahData.ranking}</b> prioritas intervensi. Fokus alokasi anggaran dan tim pendamping keluarga (TPK) disarankan memprioritaskan indikator layanan dengan capaian terendah untuk mempersempit kesenjangan titik buta stunting.
          </p>
        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-[#F1F5F9] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-all shadow-sm"
          >
            Tutup Ringkasan
          </button>
        </div>
      </div>
    </div>
  );
}
