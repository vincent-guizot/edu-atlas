import { apiClient, unwrapItem } from './api';
import type { ApiEnvelope } from '../types/api';

export interface OverviewApiResponse {
  totals: { schools: number; students: number; teachers: number; universities: number };
  snapshotInfo: { period: string; source: string; date: string; isDemoData: boolean };
}

interface OverviewPayload {
  kpi: { totalSchools: number; totalStudents: number; totalTeachers: number; totalUniversities: number };
  snapshotInfo: OverviewApiResponse['snapshotInfo'];
}

export const overviewService = {
  async getOverviewData(period = '2026', regionId?: string): Promise<OverviewApiResponse> {
    const response = await apiClient.get<unknown, ApiEnvelope<OverviewPayload>>('/education/overview', {
      params: { period, regionId },
    });
    const { kpi, snapshotInfo } = unwrapItem<OverviewPayload>(response);
    const totals = {
      schools: kpi.totalSchools, students: kpi.totalStudents,
      teachers: kpi.totalTeachers, universities: kpi.totalUniversities,
    };
    if (!Object.values(totals).every(Number.isFinite)) throw new Error('Ringkasan pendidikan belum tersedia');
    return { totals, snapshotInfo };
  },
};
