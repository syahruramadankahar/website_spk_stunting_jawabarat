import axios from 'axios';

// Penentuan API Base URL yang dinamis untuk mendukung akses multi-device (HP, Tablet, LAN, Domain) & Deployment (Vercel)
export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;

  // 1. Prioritaskan VITE_API_BASE_URL jika diset secara eksplisit
  // Menghapus trailing slash ganda agar rute API selalu bersih
  if (envUrl && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/+$/, '');
  }

  // 2. Jika berjalan di production (Vercel fullstack), gunakan baseURL = "" agar otomatis memanggil /api/... pada domain yang sama
  if (import.meta.env.PROD) {
    return '';
  }

  // 3. Deteksi otomatis hostname dari browser untuk development multi-device LAN (HP/Tablet via IP: misal 192.168.x.x:5173 -> 192.168.x.x:8000)
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`;
    }
  }

  // 4. Fallback default local development
  return 'http://localhost:8000';
}

const API_BASE_URL = getApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// =============================================================================
// API KRITERIA
// =============================================================================
export const kriteriaApi = {
  getAll: async () => {
    const res = await apiClient.get('/api/kriteria');
    return res.data;
  },
  getByKode: async (kode) => {
    const res = await apiClient.get(`/api/kriteria/${kode}`);
    return res.data;
  },
  create: async (data) => {
    const res = await apiClient.post('/api/kriteria', data);
    return res.data;
  },
  update: async (kode, data) => {
    const res = await apiClient.put(`/api/kriteria/${kode}`, data);
    return res.data;
  },
  delete: async (kode) => {
    const res = await apiClient.delete(`/api/kriteria/${kode}`);
    return res.data;
  },
  resetDefault: async () => {
    const res = await apiClient.post('/api/kriteria/reset-default');
    return res.data;
  },
};

// =============================================================================
// API ALTERNATIF (35 KABUPATEN/KOTA)
// =============================================================================
export const alternatifApi = {
  getAll: async () => {
    const res = await apiClient.get('/api/alternatif');
    return res.data;
  },
  getByKode: async (kode) => {
    const res = await apiClient.get(`/api/alternatif/${kode}`);
    return res.data;
  },
  create: async (data) => {
    const res = await apiClient.post('/api/alternatif', data);
    return res.data;
  },
  update: async (kode, data) => {
    const res = await apiClient.put(`/api/alternatif/${kode}`, data);
    return res.data;
  },
  delete: async (kode) => {
    const res = await apiClient.delete(`/api/alternatif/${kode}`);
    return res.data;
  },
  resetDefault: async () => {
    const res = await apiClient.post('/api/alternatif/reset-default');
    return res.data;
  },
  downloadTemplate: async () => {
    const response = await apiClient.get('/api/alternatif/template-excel', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Template_Import_Alternatif_Stunting.xlsx');
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
  importExcel: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/api/alternatif/import-excel', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
};

// =============================================================================
// API SPK (AHP & TOPSIS)
// =============================================================================
export const spkApi = {
  getAhpDefault: async () => {
    const res = await apiClient.get('/api/spk/ahp/default-matrix');
    return res.data;
  },
  resetAhp: async () => {
    const res = await apiClient.post('/api/spk/ahp/reset-default');
    return res.data;
  },
  calculateAhp: async (matrix) => {
    const res = await apiClient.post('/api/spk/ahp/calculate', { matrix });
    return res.data;
  },
  getTopsisResults: async () => {
    const res = await apiClient.get('/api/spk/topsis/results');
    return res.data;
  },
  calculateTopsis: async (payload = {}) => {
    const res = await apiClient.post('/api/spk/topsis/calculate', payload);
    return res.data;
  },
  downloadExcel: async () => {
    const response = await apiClient.get('/api/spk/export/excel', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Laporan_SPK_Stunting_Jateng_AHP_TOPSIS.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
  downloadPdf: async () => {
    const response = await apiClient.get('/api/spk/export/pdf', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Laporan_SPK_Stunting_Jateng_AHP_TOPSIS.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};
