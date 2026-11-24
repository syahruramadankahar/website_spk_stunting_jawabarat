import React from 'react';

/**
 * BrandLogo SVG - Konsep 3B (Rising Insight: Tangga Grafik & Figur Anak Tumbuh)
 * Merepresentasikan integrasi data analitik multisektoral dengan tujuan intervensi
 * penurunan stunting bagi tumbuh kembang anak Jawa Tengah.
 *
 * @param {'primary' | 'light'} variant - 'primary' (latar terang) atau 'light' (latar royal blue)
 * @param {number} size - Ukuran lebar dan tinggi dalam pixel (default 24)
 * @param {string} className - Kelas CSS tambahan
 */
export default function BrandLogo({ variant = 'primary', size = 24, className = '' }) {
  const isLight = variant === 'light';

  // Palet Warna Semantik
  const colors = isLight
    ? {
        bar1: '#DBEAFE',
        bar2: '#EFF6FF',
        bar3: '#FFFFFF',
        curve: '#FFFFFF',
        arm: '#A7F3D0',
        head: '#A7F3D0',
      }
    : {
        bar1: '#60A5FA',
        bar2: '#2563EB',
        bar3: '#1E40AF',
        curve: '#1E40AF',
        arm: '#2563EB',
        head: '#059669',
      };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Logo SPK Stunting Jawa Tengah"
    >
      {/* 3 Batang Grafik Naik di Kiri-Bawah (Rising Data Insights) */}
      <rect
        x="5"
        y="28"
        width="5.5"
        height="14"
        rx="2"
        fill={colors.bar1}
      />
      <rect
        x="13.5"
        y="20"
        width="5.5"
        height="22"
        rx="2"
        fill={colors.bar2}
      />
      <rect
        x="22"
        y="13"
        width="5.5"
        height="29"
        rx="2"
        fill={colors.bar3}
      />

      {/* Lengkungan Figur Anak / Tunas Tumbuh (Growth Silhouette) */}
      <path
        d="M 28 42 C 32 38 35 30 37 20 C 37.8 16 38.5 13.5 39.5 12 C 38.5 15 36.5 22 33 29 C 30 35 27 39 24 42 Z"
        fill={colors.curve}
      />

      {/* Lengan / Cabang Tunas Mencapai Potensi Maksimal */}
      <path
        d="M 33 24 C 36 21 40 18 43 17 C 42 20 38 25 35 28 Z"
        fill={colors.arm}
      />

      {/* Titik Kepala / Bintang Masa Depan Sehat */}
      <circle
        cx="39"
        cy="8"
        r="4.5"
        fill={colors.head}
      />
    </svg>
  );
}
