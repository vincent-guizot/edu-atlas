import React from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Directory, Region, School, University } from '../hooks/useDashboard';

const snapshot = { period: '2026', snapshotDate: '2026-01-20', source: 'EduAtlas Demo Dataset', isDemoData: true };
const regions: Region[] = [
  ['Jawa Barat', 'Jawa'], ['DKI Jakarta', 'Jawa'], ['Jawa Timur', 'Jawa'], ['DI Yogyakarta', 'Jawa'],
  ['Bali', 'Bali & Nusa Tenggara'], ['Sumatera Utara', 'Sumatera'], ['Sulawesi Selatan', 'Sulawesi'], ['Banten', 'Jawa'],
].map(([name, island], index) => ({
  id: name.toLowerCase().replace(/ /g, '-'), name, island, totalSchools: 1000 - index * 100,
  totalStudents: (8 - index) * 20000, totalTeachers: 500, totalUniversities: 5,
  latitude: -6.8, longitude: 107.6, capital: name, avgPerformanceScore: 85,
  accreditationA: 200, accreditationB: 150, accreditationC: 50,
}));

function location(index: number, city: string) {
  const region = regions[index];
  return { city, regionId: region.id, regionName: region.name, accreditation: 'A',
    latitude: region.latitude, longitude: region.longitude };
}

const schools: School[] = Array.from({ length: 26 }, (_, i) => ({
  id: 's' + i, name: 'Sekolah ' + i, npsn: '200' + i, educationLevel: 'SMA', ownership: 'Negeri',
  studentCount: 800, teacherCount: 40, facilitiesScore: 80, ...location(i % 8, 'Kota ' + i),
}));
Object.assign(schools[0], location(0, 'Kota Bandung'), { name: 'SMA Negeri 1 Bandung' });
Object.assign(schools[1], location(2, 'Kota Surabaya'), { name: 'SMAN 5 Surabaya' });
Object.assign(schools[2], location(2, 'Kota Surabaya'), { name: 'SMPN 1 Surabaya' });
Object.assign(schools[3], location(1, 'Jakarta'), { name: 'SMAN 8 Jakarta', npsn: '20100107' });
Object.assign(schools[4], location(1, 'Jakarta'), { name: 'SD Negeri Menteng 01', educationLevel: 'SD' });
Object.assign(schools[5], location(1, 'Jakarta'), { name: 'SMA Kanisius Jakarta', ownership: 'Swasta' });
Object.assign(schools[6], location(3, 'Kota Yogyakarta'));
const universities: University[] = [
  'Universitas Indonesia', 'Institut Teknologi Bandung', 'Universitas Gadjah Mada', 'Universitas Brawijaya',
  'Universitas Pendidikan Indonesia',
].map((name, i) => ({
  id: 'u' + i, name, code: 'U' + i, type: 'PTN', lecturerCount: 900, nationalRank: i + 1,
  facultyCount: 8, programCount: 30, studentCount: i === 2 ? 52400 : 23000, ...location(i, 'Kota ' + i),
}));
export const directory: Directory = { schools, universities, regions };

const calendar = {
  'academic-calendar': [
    { id: 'a', title: 'Libur Tahun Baru 2026', startDate: '2026-01-01', endDate: '2026-01-01',
      category: 'Libur', targetAudience: 'Semua', color: '#FF0000', description: 'Hari libur nasional' },
    { id: 'b', title: 'Seminar Pendidikan', startDate: '2026-01-20', endDate: '2026-01-21',
      category: 'Akademik', targetAudience: 'Sekolah', color: '#00FF00', description: 'Seminar' },
  ],
};
const timeline = {
  'program-timeline': [
    { id: 'a', name: 'Sosialisasi PPDB', category: 'Pendaftaran', owner: 'Dinas', startDate: '2026-01-01',
      endDate: '2026-02-02', status: 'completed', progress: 100 },
    { id: 'b', name: 'Literasi', category: 'Belajar', owner: 'Sekolah', startDate: '2026-02-01',
      endDate: '2026-02-08', status: 'ongoing', progress: 25 },
  ],
};
const flow = {
  'institution-links': [{ id: 'a', university: 'Kampus A', partnerName: 'Mitra B', partnerType: 'Industri',
    projectCount: 3, status: 'Aktif' }],
  'partnership-summary': { value: 1, secondaryValue: 3 },
};
const status = {
  health: { status: 'ok' },
  cards: {
    'data-sources': [{ id: 'a', name: 'Direktori', provider: 'Dinas', sourceType: 'API', isEnabled: true }],
    'import-history': [{ id: 'a', source: 'Sekolah', status: 'Selesai', startedAt: '2026-01-10',
      rowsRead: 16, rowsAccepted: 15, rowsRejected: 1 }],
    'snapshot-info': [{ ...snapshot, version: '1' }], 'source-summary': { value: 1 }, 'import-summary': { value: 1 },
  },
};

export function renderDashboard(page: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['snapshot'], snapshot);
  for (const [key, data] of Object.entries({ directory, calendar, timeline, flow, status })) {
    client.setQueryData(['dashboard', key], data);
  }
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}
