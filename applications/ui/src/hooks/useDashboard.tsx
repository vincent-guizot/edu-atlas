import React from 'react';
import type { ApiEnvelope } from '../types/api';
import { useQuery } from '@tanstack/react-query';
import { apiClient, unwrapItem, unwrapPage } from '../services/api';

export interface Region {
  id: string;
  name: string;
  island: string;
  totalSchools: number;
  totalStudents: number;
  totalTeachers: number;
  totalUniversities: number;
  latitude: number;
  longitude: number;
  capital: string;
  avgPerformanceScore: number;
  accreditationA: number;
  accreditationB: number;
  accreditationC: number;
}
export interface Institution {
  id: string;
  name: string;
  regionId: string;
  regionName: string;
  city: string;
  accreditation: string;
  latitude: number;
  longitude: number;
  studentCount: number;
}
export interface School extends Institution {
  npsn: string;
  educationLevel: 'SD' | 'SMP' | 'SMA' | 'SMK';
  ownership: 'Negeri' | 'Swasta';
  teacherCount: number;
  facilitiesScore: number;
}
export interface University extends Institution {
  code: string;
  type: string;
  lecturerCount: number;
  nationalRank: number;
  facultyCount: number;
  programCount: number;
}
export interface Snapshot {
  snapshotDate: string;
  period: string;
  source: string;
  isDemoData: boolean;
}

export interface Directory {
  schools: School[];
  universities: University[];
  regions: Region[];
}

export async function getData<T>(path: string): Promise<T> {
  return unwrapItem<T>(await apiClient.get<unknown, ApiEnvelope<T>>(path));
}

async function getAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const response = await apiClient.get<unknown, ApiEnvelope<T[]>>(path, { params: { page, limit: 100 } });
    const result = unwrapPage<T>(response);
    items.push(...result.items);
    if (!result.pagination?.hasNextPage) return items;
    if (!result.items.length) throw new Error('Data direktori tidak lengkap');
  }
}

export async function getSnapshot() {
  const { result } = await getData<{ result: Snapshot[] }>('/pages/overview/cards/snapshot-info');
  return result[0];
}

export function useSnapshot() {
  return useQuery({ queryKey: ['snapshot'], queryFn: getSnapshot, staleTime: 60000, retry: 1 });
}

export async function getDirectory(): Promise<Directory> {
  const [schools, universities, regions] = await Promise.all([
    getAll<School>('/education/schools'),
    getAll<University>('/education/universities'),
    getData<Region[]>('/education/regions'),
  ]);
  return { schools, universities, regions };
}

export const getCards = <T,>(page: string) => getData<T>(`/pages/${page}/data`);

export function withData<T>(key: string, load: () => Promise<T>, Page: React.ComponentType<{ data: T }>) {
  return function DashboardPage() {
    const query = useQuery({ queryKey: ['dashboard', key], queryFn: load, staleTime: 60000, retry: 1 });
    if (query.isPending) return <p role="status">Memuat data…</p>;
    if (query.isError || !query.data) {
      return <div role="alert">Data belum tersedia. <button onClick={() => query.refetch()}>Coba lagi</button></div>;
    }
    return <Page data={query.data} />;
  };
}

export const chartColors = ['#153B66', '#25A9A1', '#FFC857', '#9333EA', '#38BDF8', '#F87171'];
export function distribution(items: { name: string; value: number }[]) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return items.map(({ name, value }, index) => ({
    name, value, color: chartColors[index % chartColors.length],
    percent: total ? `${(100 * value / total).toFixed(1).replace('.', ',')}%` : '0%',
  }));
}

export function enrollment(rows: { year: number; metricName: string; value: number }[]) {
  const years = [...new Set(rows.map(row => row.year))].sort();
  return years.flatMap(year => {
    const values = new Map(rows.filter(row => row.year === year).map(row => [row.metricName, row.value]));
    const count = (key: string) => Number(values.get(`enrollment_${key}`)) / 1000000;
    const levels = { SD: count('sd'), SMP: count('smp'), SMA: count('sma'), SMK: count('smk') };
    return Object.values(levels).every(Number.isFinite) ? [{ year: String(year), ...levels }] : [];
  });
}

export function islandStats(regions: Region[], schools: School[]) {
  const regionById = new Map(regions.map(row => [row.id, row.island]));
  const groups = {
    sumatera: 'Sumatera', bangka: 'Sumatera', jawa: 'Jawa', kalimantan: 'Kalimantan',
    bali: 'Bali & Nusa Tenggara', ntb: 'Bali & Nusa Tenggara', ntt: 'Bali & Nusa Tenggara',
    sulawesi: 'Sulawesi', maluku: 'Maluku & Papua', malukuUtara: 'Maluku & Papua', papua: 'Maluku & Papua',
  };
  return Object.fromEntries(Object.entries(groups).map(([key, name]) => {
    const rows = regions.filter(region => region.island === name);
    const sum = (field: 'totalSchools' | 'totalStudents' | 'totalTeachers' | 'totalUniversities') =>
      rows.reduce((total, region) => total + region[field], 0);
    const sample = schools.filter(school => regionById.get(school.regionId) === name);
    const count = (level: School['educationLevel']) => sample.filter(school => school.educationLevel === level).length;
    return [key, { name, sd: count('SD'), smp: count('SMP'), sma: count('SMA'), smk: count('SMK'), totalSchools: sum('totalSchools'), students: sum('totalStudents'),
      teachers: sum('totalTeachers'), universities: sum('totalUniversities') }];
  }));
}

export function islandColors(stats: ReturnType<typeof islandStats>, value: (row: ReturnType<typeof islandStats>[string]) => number) {
  const largest = Math.max(1, ...Object.values(stats).map(value));
  const colors = ['#BAE6FD', '#8ED8E4', '#25A9A1', '#0284C7', '#153B66'];
  return Object.fromEntries(Object.entries(stats).map(([island, row]) => [
    island, colors[Math.min(4, Math.floor(5 * value(row) / largest))],
  ]));
}

export type Indicator = { year: number; metricName: string; value: number };
export function enrollmentByLevel(rows: Indicator[], year: string) {
  return distribution(rows.filter(r => String(r.year) === year && /^enrollment_(sd|smp|sma|smk)$/.test(r.metricName))
    .map(r => ({ name: r.metricName.slice(11).toUpperCase(), value: Number(r.value) })));
}

export function totals(regions: Region[]) {
  const sum = (field: 'totalSchools' | 'totalTeachers' | 'totalStudents' | 'totalUniversities') =>
    regions.reduce((total, row) => total + row[field], 0);
  return { schools: sum('totalSchools'), teachers: sum('totalTeachers'),
    students: sum('totalStudents'), universities: sum('totalUniversities') };
}

export function schoolLevels(schools: School[]) {
  return distribution(['SD', 'SMP', 'SMA', 'SMK'].map(name => ({
    name, value: schools.filter(s => s.educationLevel === name).length,
  })));
}

export function institutions({ schools, universities }: Directory) {
  return [
    ...schools.map(s => ({
      ...s, level: s.educationLevel, status: s.ownership, code: s.npsn, teachers: s.teacherCount,
    })),
    ...universities.map(u => ({
      ...u, level: 'Universitas' as const, status: u.type === 'PTS' ? 'Swasta' as const : 'Negeri' as const,
      teachers: u.lecturerCount,
    })),
  ];
}

export function directoryLists(data: Directory) {
  const schools = data.schools.map(s => ({
    ...s, stage: s.educationLevel, status: s.ownership, province: s.regionName,
    totalStudents: s.studentCount, totalTeachers: s.teacherCount, curriculum: '–',
  }));
  const universities = data.universities.map(u => ({
    ...u, shortName: u.code, province: u.regionName, totalStudents: u.studentCount,
    totalLecturers: u.lecturerCount, facultiesCount: u.facultyCount,
  }));
  return { schools, universities };
}
