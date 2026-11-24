import React from 'react';
import { Menu } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';

export default function TopHeader({ onOpenMobileMenu = () => {} }) {
  return (
    <header className="bg-white border border-[#CBD5E1] rounded-[24px] px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap justify-between items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] w-full">
      {/* Sisi Kiri: Hamburger Menu Mobile + Judul Aplikasi */}
      <div className="flex items-center gap-3">
        {/* Tombol Hamburger (Hanya Tampil di Layar < lg) */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-[#CBD5E1] bg-white text-[#1E40AF] hover:bg-[#EFF6FF] transition-colors shrink-0 shadow-sm cursor-pointer"
          aria-label="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="w-[36px] h-[36px] rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] hidden xs:flex sm:flex items-center justify-center shrink-0">
          <BrandLogo variant="primary" size={22} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm sm:text-[16px] font-bold text-[#0F172A] leading-tight truncate sm:whitespace-normal">
            SPK Titik Buta Intervensi Stunting Jawa Tengah
          </h2>
          <p className="text-[11px] sm:text-[12px] text-[#334155] mt-0.5 line-clamp-1">
            Bappeda & Dinas Kesehatan Prov. Jateng • Multi-Criteria Spatial Engine
          </p>
        </div>
      </div>

      {/* Sisi Kanan: Status & Profil Pengguna */}
      <div className="flex items-center gap-2.5 sm:gap-4 ml-auto">
        {/* Pill Status Data */}
        <div className="hidden sm:flex items-center gap-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-full px-3.5 py-1.5 text-xs text-[#334155]">
          <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
          <span className="font-semibold">Data Agregasi 2021–2024</span>
        </div>

        {/* Divider Vertikal */}
        <div className="h-6 w-px bg-[#CBD5E1] hidden sm:block"></div>

        {/* Profil Bappeda */}
        <div className="flex items-center gap-2.5">
          <div className="w-[34px] h-[34px] sm:w-[36px] sm:h-[36px] rounded-full bg-[#1E40AF] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm font-mono">
            BP
          </div>
          <div className="hidden md:block text-left">
            <p className="text-xs font-bold text-[#0F172A] leading-none">Tim Riset Bappeda</p>
            <p className="text-[11px] text-[#64748B] mt-0.5 leading-none">Analis Kebijakan</p>
          </div>
        </div>
      </div>
    </header>
  );
}
