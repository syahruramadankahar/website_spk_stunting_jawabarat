import React, { createContext, useContext, useState, useCallback } from 'react';
import BrandLogo from './BrandLogo';

const LoadingContext = createContext({
  isLoading: false,
  title: '',
  subtitle: '',
  showLoading: () => {},
  hideLoading: () => {},
  withLoading: async (fn) => fn(),
});

export function LoadingProvider({ children }) {
  const [loadingState, setLoadingState] = useState({
    isLoading: false,
    title: 'Memproses...',
    subtitle: 'SPK Stunting Jawa Tengah',
  });

  const showLoading = useCallback((title = 'Memproses...', subtitle = 'SPK Stunting Jawa Tengah') => {
    setLoadingState({
      isLoading: true,
      title,
      subtitle,
    });
  }, []);

  const hideLoading = useCallback(() => {
    setLoadingState((prev) => ({
      ...prev,
      isLoading: false,
    }));
  }, []);

  const withLoading = useCallback(
    async (fn, title = 'Memproses...', subtitle = 'SPK Stunting Jawa Tengah', minDurationMs = 450) => {
      showLoading(title, subtitle);
      const start = Date.now();
      try {
        const result = await fn();
        const elapsed = Date.now() - start;
        if (elapsed < minDurationMs) {
          await new Promise((resolve) => setTimeout(resolve, minDurationMs - elapsed));
        }
        return result;
      } finally {
        hideLoading();
      }
    },
    [showLoading, hideLoading]
  );

  return (
    <LoadingContext.Provider value={{ ...loadingState, showLoading, hideLoading, withLoading }}>
      {children}
      {loadingState.isLoading && (
        <LoadingOverlay
          title={loadingState.title}
          subtitle={loadingState.subtitle}
        />
      )}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
}

export default function LoadingOverlay({ title, subtitle }) {
  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/35 select-none animate-in fade-in duration-150"
      role="status"
      aria-live="polite"
    >
      <div className="bg-white border border-[#CBD5E1] rounded-2xl px-8 py-6 shadow-xl flex flex-col items-center gap-3.5 min-w-[260px] max-w-[90vw] animate-in zoom-in-95 duration-150">
        {/* Ikon Logo Beranimasi */}
        <div className="relative w-16 h-16 flex items-center justify-center">
          {/* Ring Spinner Tipis Berputar */}
          <div className="absolute inset-0 rounded-full border-2 border-[#DBEAFE] border-t-[#1E40AF] animate-spin" />
          {/* Wadah BrandLogo di Tengah */}
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] flex items-center justify-center border border-[#DBEAFE] shadow-sm">
            <BrandLogo variant="primary" size={28} />
          </div>
        </div>

        {/* Teks Status Dinamis */}
        <div className="text-center">
          <h4 className="text-[14px] font-bold text-[#0F172A] tracking-tight leading-snug">
            {title || 'Memproses Data...'}
          </h4>
          <p className="text-[12px] text-[#64748B] mt-1">
            {subtitle || 'SPK Stunting Jawa Tengah'}
          </p>
        </div>
      </div>
    </div>
  );
}
