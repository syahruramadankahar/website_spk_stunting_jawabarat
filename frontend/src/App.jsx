import React, { useState } from 'react';
import Sidebar from './components/layout/Sidebar';
import TopHeader from './components/layout/TopHeader';
import DashboardPage from './pages/DashboardPage';
import KriteriaPage from './pages/KriteriaPage';
import AlternatifPage from './pages/AlternatifPage';
import AhpPage from './pages/AhpPage';
import TopsisPage from './pages/TopsisPage';
import HasilPemeringkatanPage from './pages/HasilPemeringkatanPage';
import { ToastProvider } from './components/ui/ToastProvider';
import { LoadingProvider } from './components/ui/LoadingOverlay';

export default function App() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <ToastProvider>
      <LoadingProvider>
        <div className="min-h-screen bg-[#F1F5F9] flex justify-center selection:bg-[#DBEAFE] selection:text-[#1E40AF]">
          <div className="w-full max-w-[1680px] mx-auto px-3 py-3 sm:px-5 sm:py-5 lg:p-6 flex flex-row gap-5 lg:gap-6">
            {/* Sidebar (Desktop Persistent & Mobile Slide-Over Drawer) */}
            <Sidebar
              activeMenu={activeMenu}
              setActiveMenu={setActiveMenu}
              mobileOpen={mobileMenuOpen}
              setMobileOpen={setMobileMenuOpen}
            />

            {/* Main Content Area */}
            <main className="flex-1 min-w-0 flex flex-col gap-5 sm:gap-6">
              {/* Top Header Bar Persistent dengan Hamburger Menu */}
              <TopHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />

              {/* Konten Halaman Aktif */}
              <div className="flex-1 min-w-0">
                {activeMenu === 'dashboard' && <DashboardPage setActiveMenu={setActiveMenu} />}
                {activeMenu === 'kriteria' && <KriteriaPage setActiveMenu={setActiveMenu} />}
                {activeMenu === 'alternatif' && <AlternatifPage setActiveMenu={setActiveMenu} />}
                {activeMenu === 'ahp' && <AhpPage setActiveMenu={setActiveMenu} />}
                {activeMenu === 'topsis' && <TopsisPage setActiveMenu={setActiveMenu} />}
                {activeMenu === 'hasil' && <HasilPemeringkatanPage />}
              </div>
            </main>
          </div>
        </div>
      </LoadingProvider>
    </ToastProvider>
  );
}
