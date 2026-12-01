import React from 'react';
import {
  LayoutDashboard,
  SlidersHorizontal,
  MapPin,
  Scale,
  Calculator,
  Trophy,
  CheckCircle2,
  X,
} from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';

export default function Sidebar({
  activeMenu,
  setActiveMenu,
  mobileOpen = false,
  setMobileOpen = () => {},
}) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'kriteria', label: 'Kelola Kriteria', icon: SlidersHorizontal },
    { id: 'alternatif', label: 'Kelola Alternatif', icon: MapPin },
    { id: 'ahp', label: 'Pembobotan AHP', icon: Scale },
    { id: 'topsis', label: 'Proses TOPSIS', icon: Calculator },
    { id: 'hasil', label: 'Hasil Pemeringkatan', icon: Trophy },
  ];

  const handleMenuClick = (id) => {
    setActiveMenu(id);
    setMobileOpen(false);
  };

  // Komponen Navigasi yang digunakan bersama (Desktop & Mobile)
  const renderNavContent = (isMobile = false) => (
    <>
      {/* Bagian Atas: Brand & Navigasi */}
      <div className="flex flex-col gap-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-3.5">
            <div className="w-[44px] h-[44px] rounded-2xl bg-[#1E40AF] flex items-center justify-center text-white shadow-sm shrink-0">
              <BrandLogo variant="light" size={26} />
            </div>
            <div>
              <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#1E40AF] leading-none">
                SPK TITIK BUTA
              </p>
              <h1 className="text-[18px] font-bold text-[#0F172A] tracking-tight mt-1 leading-tight">
                Stunting Jateng
              </h1>
            </div>
          </div>

          {/* Tombol Tutup X khusus Mobile Drawer */}
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Period Badge */}
        <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl px-4 py-2 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#1E40AF]"></span>
            <span className="font-semibold text-[#1E40AF]">Dataset Agregasi</span>
          </div>
          <span className="font-bold text-[#1E293B] font-mono">2021 - 2024</span>
        </div>

        {/* 6 Menu Navigasi */}
        <nav className="flex flex-col gap-1.5 mt-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id)}
                className={`flex items-center gap-3.5 h-[44px] px-4 rounded-xl text-sm transition-all duration-150 text-left w-full cursor-pointer ${
                  isActive
                    ? 'bg-[#1E40AF] text-white font-semibold shadow-sm'
                    : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A] font-medium'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#64748B]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bagian Bawah: Bottom Status Widget */}
      <div className="border-t border-[#F1F5F9] pt-4 mt-6">
        <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#1E40AF] shrink-0 animate-ping"></span>
            <div>
              <p className="text-[11px] font-bold text-[#1E40AF] tracking-wide">
                V2.4 AHP-TOPSIS AKTIF
              </p>
              <p className="text-[11px] text-[#64748B]">Provinsi Jawa Tengah</p>
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-[#1E40AF] shrink-0" />
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* 1. Desktop Persistent Sidebar (Tampil di Layar lg ke atas) */}
      <aside className="hidden lg:flex w-[272px] xl:w-[288px] shrink-0 bg-white border border-[#CBD5E1] rounded-[24px] p-5 flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.05)] sticky top-6 h-[calc(100vh-48px)]">
        {renderNavContent(false)}
      </aside>

      {/* 2. Mobile Backdrop (Layar < lg) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-[1100] lg:hidden transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 3. Mobile Slide-Over Drawer (Layar < lg) */}
      <div
        className={`fixed inset-y-0 left-0 w-[288px] max-w-[85vw] bg-white z-[1110] shadow-2xl p-5 flex flex-col justify-between overflow-y-auto transform transition-transform duration-300 ease-in-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(true)}
      </div>
    </>
  );
}
