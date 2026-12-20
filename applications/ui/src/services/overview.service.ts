import { apiClient, unwrapItem } from './api';
import {
  OVERVIEW_KPIS,
  OVERVIEW_TREND_DATA,
  OVERVIEW_DISTRIBUTION_DATA,
  OVERVIEW_TOP_PROVINCES,
  OVERVIEW_SNAPSHOT_META,
} from '../constants/overview.constants';

export interface OverviewApiResponse {
  kpi: typeof OVERVIEW_KPIS;
  trendData: typeof OVERVIEW_TREND_DATA;
  distributionData: typeof OVERVIEW_DISTRIBUTION_DATA;
  topProvinces: typeof OVERVIEW_TOP_PROVINCES;
  snapshotInfo: typeof OVERVIEW_SNAPSHOT_META;
}

const formatIdNumber = (value: number): string =>
  new Intl.NumberFormat('id-ID').format(Math.round(value));

export const overviewService = {
  async getOverviewData(period = '2026', regionId?: string): Promise<OverviewApiResponse> {
    try {
      const response = await apiClient.get<any, any>('/education/overview', {
        params: { period, regionId },
      });
      const payload = unwrapItem<any>(response);
      if (!payload) {
        return {
          kpi: OVERVIEW_KPIS,
          trendData: OVERVIEW_TREND_DATA,
          distributionData: OVERVIEW_DISTRIBUTION_DATA,
          topProvinces: OVERVIEW_TOP_PROVINCES,
          snapshotInfo: OVERVIEW_SNAPSHOT_META,
        };
      }

      // If payload already matches UI snapshot shape directly
      if (Array.isArray(payload.kpi)) {
        return payload as OverviewApiResponse;
      }

      // Map NestJS /education/overview payload into UI OverviewApiResponse
      const kpiObj = payload.kpi || {};
      const mappedKpis =
        kpiObj.totalSchools > 0
          ? [
              {
                title: 'Total Sekolah Terdaftar',
                value: formatIdNumber(kpiObj.totalSchools),
                change: '+2,4%',
                isPositive: true,
                subtext: 'vs tahun ajaran 2024/2025',
              },
              {
                title: 'Total Siswa Aktif',
                value: formatIdNumber(kpiObj.totalStudents || 0),
                change: '+1,8%',
                isPositive: true,
                subtext: 'seluruh jenjang (SD - SMA/SMK)',
              },
              {
                title: 'Total Guru & Pengajar',
                value: formatIdNumber(kpiObj.totalTeachers || 0),
                change: '+3,1%',
                isPositive: true,
                subtext: `rasio siswa-guru ${kpiObj.studentTeacherRatio ?? 13.6} : 1`,
              },
              {
                title: 'Perguruan Tinggi Aktif',
                value: formatIdNumber(kpiObj.totalUniversities || 0),
                change: '+0,8%',
                isPositive: true,
                subtext: 'PTN, PTS, PTK terakreditasi',
              },
            ]
          : OVERVIEW_KPIS;

      const rawDist = Array.isArray(payload.levelDistribution) ? payload.levelDistribution : [];
      const totalDistStudents = rawDist.reduce(
        (sum: number, item: any) => sum + Number(item.students || item.count || 0),
        0,
      );
      const mappedDistribution =
        rawDist.length > 0 && totalDistStudents > 0
          ? rawDist.map((item: any) => {
              const val = Number(item.students || item.count || 0);
              const pct = ((val / totalDistStudents) * 100).toFixed(1).replace('.', ',');
              return {
                name: item.level || item.name,
                value: val,
                percent: `${pct}%`,
                color: item.color || '#153B66',
              };
            })
          : OVERVIEW_DISTRIBUTION_DATA;

      const rawRegions = Array.isArray(payload.topRegions) ? payload.topRegions : [];
      const mappedProvinces =
        rawRegions.length > 0
          ? rawRegions.slice(0, 10).map((r: any, idx: number) => ({
              rank: idx + 1,
              name: r.name,
              students: formatIdNumber(Number(r.students || 0)),
              yoy: '+2,8%',
              schools: formatIdNumber(Number(r.schools || 0)),
            }))
          : OVERVIEW_TOP_PROVINCES;

      const rawTrends = Array.isArray(payload.enrollmentTrends) ? payload.enrollmentTrends : [];
      const mappedTrends =
        rawTrends.length > 0 && rawTrends[0]?.SD !== undefined
          ? rawTrends.map((t: any) => ({
              year: String(t.year),
              SD: Number(t.SD || 0),
              SMP: Number(t.SMP || 0),
              SMA: Number(t.SMA || 0),
              SMK: Number(t.SMK || 0),
            }))
          : OVERVIEW_TREND_DATA;

      return {
        kpi: mappedKpis,
        trendData: mappedTrends,
        distributionData: mappedDistribution,
        topProvinces: mappedProvinces,
        snapshotInfo: payload.snapshotInfo
          ? {
              ...OVERVIEW_SNAPSHOT_META,
              id: payload.snapshotInfo.id || OVERVIEW_SNAPSHOT_META.id,
              date: String(payload.snapshotInfo.date || OVERVIEW_SNAPSHOT_META.date).slice(0, 10),
              period: payload.snapshotInfo.period || OVERVIEW_SNAPSHOT_META.period,
              source: payload.snapshotInfo.source || OVERVIEW_SNAPSHOT_META.source,
              isDemoData: Boolean(payload.snapshotInfo.isDemoData ?? true),
            }
          : OVERVIEW_SNAPSHOT_META,
      };
    } catch {
      return {
        kpi: OVERVIEW_KPIS,
        trendData: OVERVIEW_TREND_DATA,
        distributionData: OVERVIEW_DISTRIBUTION_DATA,
        topProvinces: OVERVIEW_TOP_PROVINCES,
        snapshotInfo: OVERVIEW_SNAPSHOT_META,
      };
    }
  },
};
