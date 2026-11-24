import React from 'react';

export default function StatusBadge({ kategori, vi }) {
  let isKritis = false;
  let isSedang = false;
  let isTerkendali = false;

  if (typeof vi === 'number') {
    if (vi >= 0.667) isKritis = true;
    else if (vi >= 0.333) isSedang = true;
    else isTerkendali = true;
  } else if (typeof kategori === 'string') {
    const k = kategori.toLowerCase();
    if (k.includes('kritis')) isKritis = true;
    else if (k.includes('sedang')) isSedang = true;
    else isTerkendali = true;
  }

  if (isKritis) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF1F2] border border-[#FFE4E6] text-[#BE123C]">
        <span className="w-2 h-2 rounded-full bg-[#F43F5E] animate-pulse shrink-0"></span>
        <span>Kritis (Prioritas Utama)</span>
      </span>
    );
  }

  if (isSedang) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
        <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0"></span>
        <span>Sedang (Dipertimbangkan)</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
      <span className="w-2 h-2 rounded-full bg-[#059669] shrink-0"></span>
      <span>Terkendali (Aman)</span>
    </span>
  );
}
