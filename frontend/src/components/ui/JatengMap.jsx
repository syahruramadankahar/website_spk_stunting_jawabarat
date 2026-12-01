import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Info, Eye } from 'lucide-react';

// Kamus koordinat fallback (lat, lng) untuk 35 Kabupaten/Kota di Provinsi Jawa Tengah
export const JATENG_COORDINATES = {
  'kabupaten banjarnegara': [-7.3965, 109.6956],
  'kabupaten banyumas': [-7.4243, 109.2391],
  'kabupaten batang': [-6.9086, 109.7294],
  'kabupaten blora': [-6.9698, 111.4186],
  'kabupaten boyolali': [-7.532, 110.5957],
  'kabupaten brebes': [-6.8731, 109.0422],
  'kabupaten cilacap': [-7.7188, 109.0154],
  'kabupaten demak': [-6.8944, 110.6384],
  'kabupaten grobogan': [-7.0869, 110.9163],
  'kabupaten jepara': [-6.5888, 110.6684],
  'kabupaten karanganyar': [-7.5964, 110.9507],
  'kabupaten kebumen': [-7.6709, 109.654],
  'kabupaten kendal': [-6.9195, 110.2036],
  'kabupaten klaten': [-7.7058, 110.6061],
  'kabupaten kudus': [-6.8048, 110.8405],
  'kabupaten magelang': [-7.5588, 110.2178],
  'kabupaten pati': [-6.7556, 111.0383],
  'kabupaten pekalongan': [-7.0268, 109.5913],
  'kabupaten pemalang': [-6.8906, 109.3808],
  'kabupaten purbalingga': [-7.3886, 109.3631],
  'kabupaten purworejo': [-7.7126, 110.0086],
  'kabupaten rembang': [-6.7086, 111.3414],
  'kabupaten semarang': [-7.1407, 110.407],
  'kabupaten sragen': [-7.4265, 111.0222],
  'kabupaten sukoharjo': [-7.6833, 110.8375],
  'kabupaten tegal': [-6.9803, 109.1376],
  'kabupaten temanggung': [-7.3164, 110.1753],
  'kabupaten wonogiri': [-7.8134, 110.9234],
  'kabupaten wonosobo': [-7.3632, 109.9001],
  'kota magelang': [-7.4797, 110.2177],
  'kota pekalongan': [-6.8898, 109.6746],
  'kota salatiga': [-7.3305, 110.5084],
  'kota semarang': [-6.9932, 110.4203],
  'kota surakarta': [-7.5755, 110.8243],
  'kota tegal': [-6.8694, 109.1402],
};

// Pencocokan nama wilayah fleksibel & case-insensitive (untuk kamus fallback Jateng)
export function resolveWilayahCoordinates(wilayahName) {
  if (!wilayahName || typeof wilayahName !== 'string') return null;

  const normalized = wilayahName
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bkab\.\s*/g, 'kabupaten ')
    .replace(/\bkab\s+/g, 'kabupaten ')
    .replace(/\bsolo\b/g, 'surakarta')
    .replace(/\bpurwokerto\b/g, 'banyumas')
    .replace(/\bslawi\b/g, 'tegal')
    .replace(/\bungaran\b/g, 'semarang')
    .replace(/\bpurwodadi\b/g, 'grobogan')
    .replace(/\bmungkid\b/g, 'magelang')
    .replace(/\bkajen\b/g, 'pekalongan');

  if (JATENG_COORDINATES[normalized]) {
    return JATENG_COORDINATES[normalized];
  }

  const withoutPrefix = normalized.replace(/^(kabupaten|kota)\s+/, '');
  if (!normalized.startsWith('kabupaten ') && !normalized.startsWith('kota ')) {
    if (JATENG_COORDINATES[`kabupaten ${withoutPrefix}`]) {
      return JATENG_COORDINATES[`kabupaten ${withoutPrefix}`];
    }
    if (JATENG_COORDINATES[`kota ${withoutPrefix}`]) {
      return JATENG_COORDINATES[`kota ${withoutPrefix}`];
    }
  }

  const keys = Object.keys(JATENG_COORDINATES);
  const partialMatch = keys.find((key) => {
    if (normalized.startsWith('kota ') && !key.startsWith('kota ')) return false;
    if (normalized.startsWith('kabupaten ') && !key.startsWith('kabupaten ')) return false;
    return key.includes(withoutPrefix) || normalized.includes(key);
  });

  return partialMatch ? JATENG_COORDINATES[partialMatch] : null;
}

// Validasi koordinat angka real (-90 <= lat <= 90, -180 <= lng <= 180)
function parseValidCoords(item) {
  if (
    item?.latitude === null ||
    item?.latitude === undefined ||
    item?.latitude === '' ||
    item?.longitude === null ||
    item?.longitude === undefined ||
    item?.longitude === ''
  ) {
    return null;
  }
  const lat = Number(item.latitude);
  const lng = Number(item.longitude);
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  ) {
    return [lat, lng];
  }
  return null;
}

// Prioritas sumber koordinat: (1) DB latitude/longitude -> (2) Fallback 35 Jateng -> (3) null
export function resolveItemCoordinates(item) {
  const dbCoords = parseValidCoords(item);
  if (dbCoords) {
    return { coords: dbCoords, source: 'database' };
  }
  const fallbackCoords = resolveWilayahCoordinates(item?.wilayah);
  if (fallbackCoords) {
    return { coords: fallbackCoords, source: 'fallback' };
  }
  return { coords: null, source: null };
}

export function getStatusMeta(item) {
  const vi = typeof item?.vi === 'number' ? item.vi : 0;
  const kat = String(item?.kategori || '').toLowerCase();

  if (vi >= 0.667 || kat.includes('kritis')) {
    return {
      key: 'kritis',
      label: 'Kritis (Prioritas Utama)',
      shortLabel: 'Kritis',
      color: '#DC2626',
      strokeColor: '#991B1B',
      radius: 11,
      fillOpacity: 0.86,
      badgeBg: 'bg-[#FFF1F2] text-[#BE123C] border-[#FFE4E6]',
    };
  }
  if ((vi >= 0.333 && vi < 0.667) || kat.includes('sedang')) {
    return {
      key: 'sedang',
      label: 'Sedang (Dipertimbangkan)',
      shortLabel: 'Sedang',
      color: '#D97706',
      strokeColor: '#92400E',
      radius: 8.5,
      fillOpacity: 0.82,
      badgeBg: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    };
  }
  return {
    key: 'terkendali',
    label: 'Terkendali',
    shortLabel: 'Terkendali',
    color: '#059669',
    strokeColor: '#065F46',
    radius: 7.5,
    fillOpacity: 0.78,
    badgeBg: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  };
}

// Helper Auto-Fit Kamera setiap kali titik yang tampil berubah
function MapAutoFitController({ markers }) {
  const map = useMap();

  const boundsSignature = useMemo(
    () =>
      markers
        .map((m) => `${m.coords[0].toFixed(5)},${m.coords[1].toFixed(5)}`)
        .join('|'),
    [markers]
  );

  useEffect(() => {
    if (!map) return;

    if (markers.length >= 2) {
      const bounds = L.latLngBounds(markers.map((m) => m.coords));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12, animate: true });
    } else if (markers.length === 1) {
      map.setView(markers[0].coords, 10, { animate: true });
    } else {
      // 0 titik memiliki koordinat: arahkan ke tampilan default Indonesia
      map.setView([-2.5, 118.0], 5, { animate: true });
    }
  }, [map, boundsSignature, markers.length]);

  return null;
}

export default function JatengMap({
  rankings = [],
  onSelectWilayah = null,
  heightClass = 'h-[400px] sm:h-[460px]',
  title,
  subtitle,
}) {
  const [statusFilter, setStatusFilter] = useState('semua'); // 'semua' | 'kritis' | 'sedang' | 'terkendali'

  const { mappedItems, missingCoordsCount, counts, hasExternalRegions } = useMemo(() => {
    const mapped = [];
    let missingCount = 0;
    const tally = { semua: 0, kritis: 0, sedang: 0, terkendali: 0 };
    let externalDetected = false;

    for (const item of rankings) {
      const { coords } = resolveItemCoordinates(item);
      const status = getStatusMeta(item);
      if (!coords) {
        missingCount += 1;
        continue;
      }
      // Deteksi titik di luar rentang geografis Jawa Tengah (lat -8.3 s.d. -6.2, lng 108.4 s.d. 111.8)
      const [lat, lng] = coords;
      if (lat < -8.3 || lat > -6.2 || lng < 108.4 || lng > 111.8) {
        externalDetected = true;
      }
      tally.semua += 1;
      tally[status.key] += 1;
      mapped.push({ item, coords, status });
    }

    return {
      mappedItems: mapped,
      missingCoordsCount: missingCount,
      counts: tally,
      hasExternalRegions: externalDetected,
    };
  }, [rankings]);

  const visibleMarkers = useMemo(() => {
    if (statusFilter === 'semua') return mappedItems;
    return mappedItems.filter((m) => m.status.key === statusFilter);
  }, [mappedItems, statusFilter]);

  const adaptiveTitle =
    title ||
    (hasExternalRegions
      ? 'Peta Sebaran Titik Buta Intervensi Stunting (Lintas Wilayah)'
      : 'Peta Sebaran Titik Buta Intervensi Stunting Jawa Tengah');

  const adaptiveSubtitle =
    subtitle ||
    `Visualisasi spasial ${counts.semua} wilayah terpetakan berdasarkan klasifikasi skor preferensi TOPSIS (Vi)`;

  const filterButtons = [
    { id: 'semua', label: 'Semua', count: counts.semua, dot: 'bg-[#1E40AF]' },
    { id: 'kritis', label: 'Kritis', count: counts.kritis, dot: 'bg-[#DC2626]' },
    { id: 'sedang', label: 'Sedang', count: counts.sedang, dot: 'bg-[#D97706]' },
    { id: 'terkendali', label: 'Terkendali', count: counts.terkendali, dot: 'bg-[#059669]' },
  ];

  return (
    <section className="bg-white border border-[#CBD5E1] rounded-[24px] p-4 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex flex-col gap-4">
      {/* Header & Filter Cepat */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#1E40AF] shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-tight">
              {adaptiveTitle}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">{adaptiveSubtitle}</p>
          </div>
        </div>

        {/* Filter Cepat Status Titik Buta */}
        <div
          className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl border border-[#CBD5E1] text-xs gap-1 self-start lg:self-auto"
          role="group"
          aria-label="Filter Status Peta"
        >
          {filterButtons.map((btn) => {
            const isActive = statusFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setStatusFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#1E40AF] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/60'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : btn.dot}`}
                ></span>
                <span>{btn.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.2 rounded-md ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-[#334155]'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Container Peta Leaflet dengan Isolasi Stacking Context */}
      <div className={`relative z-0 isolate w-full ${heightClass} rounded-2xl overflow-hidden border border-[#CBD5E1] bg-[#F8FAFC]`}>
        <MapContainer
          center={[-2.5, 118.0]}
          zoom={5}
          minZoom={2}
          maxZoom={16}
          scrollWheelZoom={false}
          className="w-full h-full z-0"
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          />
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
          />

          <MapAutoFitController markers={visibleMarkers} />

          {visibleMarkers.map(({ item, coords, status }) => {
            const c1Val = item.nilai_kriteria?.C1 ?? item.c1 ?? 0;
            const c2Val = item.nilai_kriteria?.C2 ?? item.c2 ?? 0;
            const c5Val = item.nilai_kriteria?.C5 ?? item.c5 ?? 0;
            const c6Val = item.nilai_kriteria?.C6 ?? item.c6 ?? 0;

            return (
              <CircleMarker
                key={item.kode || item.wilayah}
                center={coords}
                radius={status.radius}
                pathOptions={{
                  color: status.strokeColor,
                  weight: status.key === 'kritis' ? 2.5 : 2,
                  fillColor: status.color,
                  fillOpacity: status.fillOpacity,
                }}
                eventHandlers={{
                  mouseover: (e) => {
                    e.target.openPopup();
                  },
                  click: (e) => {
                    e.target.openPopup();
                  },
                }}
              >
                <Popup minWidth={240} maxWidth={290}>
                  <div className="font-sans text-[#0F172A] py-0.5">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2 mb-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#1E40AF]">
                          Peringkat #{item.ranking} • {item.kode || '-'}
                        </p>
                        <h4 className="text-sm font-bold text-[#0F172A] leading-snug mt-0.5">
                          {item.wilayah}
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[#0F172A] shrink-0">
                        Vi: {Number(item.vi || 0).toFixed(4)}
                      </span>
                    </div>

                    <div className="mb-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${status.badgeBg}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: status.color }}
                        ></span>
                        {status.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-2">
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Stunting (C1)</span>
                        <span className="font-mono font-bold text-[#0F172A]">
                          {Number(c1Val).toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">ASI Eksklusif (C2)</span>
                        <span className="font-mono font-bold text-[#0F172A]">
                          {Number(c2Val).toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Sanitasi Layak (C5)</span>
                        <span className="font-mono font-bold text-[#0F172A]">
                          {Number(c5Val).toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Air Minum (C6)</span>
                        <span className="font-mono font-bold text-[#0F172A]">
                          {Number(c6Val).toFixed(2)}%
                        </span>
                      </div>
                    </div>

                    {onSelectWilayah && (
                      <button
                        type="button"
                        onClick={() => onSelectWilayah(item)}
                        className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Rincian Indikator</span>
                      </button>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legenda Peta & Catatan */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold text-[#475569] uppercase tracking-wider text-[11px]">
            Legenda Status:
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-[#DC2626] border-2 border-[#991B1B] inline-block"></span>
            <span className="font-semibold text-[#0F172A]">Kritis (Prioritas Utama)</span>
            <span className="text-[#64748B] font-mono text-[11px]">(Vi ≥ 0.667)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#D97706] border-2 border-[#92400E] inline-block"></span>
            <span className="font-semibold text-[#0F172A]">Sedang (Dipertimbangkan)</span>
            <span className="text-[#64748B] font-mono text-[11px]">(0.333 ≤ Vi &lt; 0.667)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669] border-2 border-[#065F46] inline-block"></span>
            <span className="font-semibold text-[#0F172A]">Terkendali</span>
            <span className="text-[#64748B] font-mono text-[11px]">(Vi &lt; 0.333)</span>
          </div>
        </div>

        <span className="text-[11px] text-[#64748B]">
          Arahkan kursor atau klik titik wilayah untuk melihat detail skor
        </span>
      </div>

      {missingCoordsCount > 0 && (
        <div className="flex items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] rounded-xl px-3.5 py-2 text-[11px]">
          <Info className="w-4 h-4 text-[#D97706] shrink-0" />
          <span>
            Catatan: <b>{missingCoordsCount}</b> wilayah belum memiliki koordinat spasial sehingga tidak ditampilkan di peta, namun tetap masuk dalam perhitungan AHP-TOPSIS.
          </span>
        </div>
      )}
    </section>
  );
}
