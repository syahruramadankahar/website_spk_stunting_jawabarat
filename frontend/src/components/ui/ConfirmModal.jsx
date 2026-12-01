import React from 'react';
import { AlertTriangle, Trash2, RotateCcw, X, Loader2 } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title = 'Konfirmasi Aksi',
  message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  warningText = '',
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  confirmType = 'danger', // 'danger' | 'primary' | 'warning'
  loading = false,
  loadingText = 'Memproses...',
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  const styleConfig = {
    danger: {
      icon: Trash2,
      iconBg: 'bg-[#FFF1F2] text-[#DC2626]',
      btnBg: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
    },
    warning: {
      icon: AlertTriangle,
      iconBg: 'bg-[#FFFBEB] text-[#D97706]',
      btnBg: 'bg-[#D97706] hover:bg-[#B45309] text-white',
    },
    primary: {
      icon: RotateCcw,
      iconBg: 'bg-[#EFF6FF] text-[#1E40AF]',
      btnBg: 'bg-[#1E40AF] hover:bg-[#1D4ED8] text-white',
    },
  };

  const currentStyle = styleConfig[confirmType] || styleConfig.danger;
  const IconComponent = currentStyle.icon;

  return (
    <div className="fixed inset-0 z-[1150] flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-2xl w-[94vw] sm:w-full max-w-md p-5 sm:p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Header Icon + Title */}
        <div className="flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-xl ${currentStyle.iconBg} flex items-center justify-center shrink-0`}>
            <IconComponent className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0 pr-1">
            <h3 className="text-base font-bold text-[#0F172A] leading-tight">{title}</h3>
            <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{message}</p>
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="text-[#94A3B8] hover:text-[#0F172A] p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {warningText && (
          <div className="mt-4 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl p-3 text-[11px] text-[#92400E] leading-relaxed flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <span>{warningText}</span>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-[#F1F5F9]">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 transition-all disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed ${currentStyle.btnBg}`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{loading ? loadingText : confirmText}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
