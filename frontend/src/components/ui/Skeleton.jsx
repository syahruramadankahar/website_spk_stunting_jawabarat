import React from 'react';

export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`bg-slate-200 animate-pulse rounded-md ${className}`}></div>;
}

export function SkeletonCard({ className = 'h-32' }) {
  return (
    <div className={`bg-white border border-[#CBD5E1] rounded-[24px] p-6 shadow-sm flex flex-col justify-between ${className}`}>
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-200 animate-pulse shrink-0"></div>
        <div className="flex-1 space-y-2">
          <div className="h-3.5 bg-slate-200 animate-pulse rounded w-1/3"></div>
          <div className="h-7 bg-slate-200 animate-pulse rounded w-1/2"></div>
          <div className="h-3 bg-slate-200 animate-pulse rounded w-2/3"></div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 6 }) {
  return (
    <div className="w-full bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-sm">
      <div className="flex justify-between items-center pb-4 border-b border-[#F1F5F9] mb-4">
        <div className="space-y-1.5 w-1/3">
          <div className="h-4 bg-slate-200 animate-pulse rounded w-3/4"></div>
          <div className="h-3 bg-slate-200 animate-pulse rounded w-1/2"></div>
        </div>
        <div className="h-8 bg-slate-200 animate-pulse rounded-xl w-48"></div>
      </div>

      <div className="space-y-3">
        {/* Table Header Placeholder */}
        <div className="h-10 bg-slate-100 rounded-xl flex items-center px-4 gap-4">
          {Array.from({ length: cols }).map((_, i) => (
            <div key={i} className="h-3 bg-slate-200 animate-pulse rounded flex-1"></div>
          ))}
        </div>

        {/* Table Rows Placeholder */}
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="h-12 border-b border-[#F1F5F9] flex items-center px-4 gap-4">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <div
                key={cIdx}
                className="h-3.5 bg-slate-200 animate-pulse rounded flex-1"
                style={{ opacity: 0.6 + (cIdx % 3) * 0.15 }}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
