import React from 'react';

export default function MetricCard({ icon: Icon, title, value, caption, badgeText, badgeColor = 'blue' }) {
  const badgeStyles = {
    blue: 'bg-[#EFF6FF] text-[#1E40AF] border-[#DBEAFE]',
    green: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    red: 'bg-[#FFF1F2] text-[#DC2626] border-[#FFE4E6]',
    amber: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
  };

  return (
    <div className="bg-white border border-[#CBD5E1] rounded-[24px] p-6 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-4">
        {Icon && (
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0">
            <Icon className="w-7 h-7" />
          </div>
        )}
        <div>
          <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider">{title}</p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">{value}</h3>
            {badgeText && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${badgeStyles[badgeColor] || badgeStyles.blue}`}>
                {badgeText}
              </span>
            )}
          </div>
          {caption && <p className="text-xs text-[#64748B] mt-1">{caption}</p>}
        </div>
      </div>
    </div>
  );
}
