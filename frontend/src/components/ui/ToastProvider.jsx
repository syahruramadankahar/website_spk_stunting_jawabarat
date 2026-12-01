import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ type = 'info', title, message, duration = 3500 }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    const newToast = { id, type, title, message };

    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', title) => {
      const defaultTitles = {
        sukses: 'Berhasil',
        success: 'Berhasil',
        error: 'Terjadi Kesalahan',
        warning: 'Peringatan',
        peringatan: 'Peringatan',
        info: 'Informasi',
      };
      const normalized = String(type || 'info').toLowerCase();
      addToast({
        type: normalized,
        title: title || defaultTitles[normalized] || 'Informasi',
        message,
      });
    },
    [addToast]
  );

  const toastIcons = {
    sukses: CheckCircle2,
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    peringatan: AlertTriangle,
    info: Info,
  };

  const toastStyles = {
    sukses: {
      border: 'border-[#A7F3D0]',
      bgIcon: 'bg-[#ECFDF5] text-[#059669]',
      title: 'text-[#065F46]',
      indicator: 'bg-[#059669]',
    },
    success: {
      border: 'border-[#A7F3D0]',
      bgIcon: 'bg-[#ECFDF5] text-[#059669]',
      title: 'text-[#065F46]',
      indicator: 'bg-[#059669]',
    },
    error: {
      border: 'border-[#FECACA]',
      bgIcon: 'bg-[#FFF1F2] text-[#DC2626]',
      title: 'text-[#991B1B]',
      indicator: 'bg-[#DC2626]',
    },
    peringatan: {
      border: 'border-[#FDE68A]',
      bgIcon: 'bg-[#FFFBEB] text-[#D97706]',
      title: 'text-[#92400E]',
      indicator: 'bg-[#D97706]',
    },
    warning: {
      border: 'border-[#FDE68A]',
      bgIcon: 'bg-[#FFFBEB] text-[#D97706]',
      title: 'text-[#92400E]',
      indicator: 'bg-[#D97706]',
    },
    info: {
      border: 'border-[#BFDBFE]',
      bgIcon: 'bg-[#EFF6FF] text-[#1E40AF]',
      title: 'text-[#1E40AF]',
      indicator: 'bg-[#1E40AF]',
    },
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast, showToast }}>
      {children}
      {/* Toast Container Top Right */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => {
          const typeKey = toast.type?.toLowerCase() || 'info';
          const style = toastStyles[typeKey] || toastStyles.info;
          const IconComponent = toastIcons[typeKey] || toastIcons.info;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto bg-white border ${style.border} rounded-2xl p-4 shadow-[0_4px_12px_rgba(0,0,0,0.08)] flex items-start gap-3 transition-all duration-300 animate-in slide-in-from-top-3 fade-in`}
            >
              <div className={`w-8 h-8 rounded-xl ${style.bgIcon} flex items-center justify-center shrink-0`}>
                <IconComponent className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="flex-1 min-w-0 pr-1">
                {toast.title && (
                  <h4 className={`text-xs font-bold ${style.title} leading-tight`}>
                    {toast.title}
                  </h4>
                )}
                {toast.message && (
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-[#94A3B8] hover:text-[#0F172A] p-0.5 rounded-lg transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
