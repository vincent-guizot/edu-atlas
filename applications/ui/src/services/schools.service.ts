import { apiClient, unwrapPage } from './api';
import { SCHOOLS_SNAPSHOT_DATA, SchoolItem } from '../constants/schools.constants';

function mapBackendSchool(raw: any): SchoolItem {
  if ('stage' in raw && 'totalStudents' in raw) {
    return raw as SchoolItem;
  }
  return {
    id: String(raw.id),
    npsn: String(raw.npsn || ''),
    name: String(raw.name || ''),
    stage: (raw.educationLevel || 'SMA') as SchoolItem['stage'],
    status: (raw.ownership || 'Negeri') as SchoolItem['status'],
    province: String(raw.regionName || raw.region?.name || ''),
    city: String(raw.city || ''),
    accreditation: (raw.accreditation || 'B') as SchoolItem['accreditation'],
    totalStudents: Number(raw.studentCount ?? 0),
    totalTeachers: Number(raw.teacherCount ?? 0),
    curriculum: String(raw.curriculum || 'Kurikulum Merdeka'),
  };
}

export const schoolsService = {
  async getSchools(params?: {
    stage?: string;
    province?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ items: SchoolItem[]; total: number }> {
    try {
      const limit = params?.limit || 300;
      const page = params?.offset ? Math.floor(params.offset / limit) + 1 : 1;
      const response = await apiClient.get<any, any>('/education/schools', {
        params: {
          page,
          limit,
          search: params?.search,
          educationLevel: params?.stage,
        },
      });
      const { items, pagination } = unwrapPage<any>(response);
      if (items.length > 0) {
        let mapped = items.map(mapBackendSchool);
        if (params?.province) {
          mapped = mapped.filter((s) => s.province === params.province);
        }
        return {
          items: mapped,
          total: params?.province ? mapped.length : (pagination?.total ?? mapped.length),
        };
      }
      throw new Error('Empty schools dataset');
    } catch {
      // Offline fallback: filter constants locally if params provided
      let filtered = [...SCHOOLS_SNAPSHOT_DATA];
      if (params?.stage) {
        filtered = filtered.filter((s) => s.stage === params.stage);
      }
      if (params?.province) {
        filtered = filtered.filter((s) => s.province === params.province);
      }
      if (params?.search) {
        const query = params.search.toLowerCase();
        filtered = filtered.filter((s) => {
          const haystack = `${s.name} ${s.city} ${s.npsn}`.toLowerCase();
          return haystack.includes(query);
        });
      }
      return {
        items: filtered,
        total: filtered.length,
      };
    }
  },
};
