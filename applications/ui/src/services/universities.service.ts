import { apiClient, unwrapPage } from './api';
import { UNIVERSITIES_SNAPSHOT_DATA, UniversityItem } from '../constants/universities.constants';

function mapBackendUniversity(raw: any): UniversityItem {
  if ('shortName' in raw && 'totalStudents' in raw) {
    return raw as UniversityItem;
  }
  const typeMap: Record<string, UniversityItem['type']> = {
    PTN: 'PTN-BH',
    PTKIN: 'PTN-BLU',
    Politeknik: 'PTN-BLU',
    PTS: 'PTS',
  };
  return {
    id: String(raw.id),
    name: String(raw.name || ''),
    shortName: String(raw.code || raw.name?.slice(0, 6) || ''),
    type: typeMap[raw.type] || 'PTS',
    province: String(raw.regionName || raw.region?.name || ''),
    city: String(raw.city || ''),
    accreditation: (raw.accreditation || 'Baik Sekali') as UniversityItem['accreditation'],
    totalStudents: Number(raw.studentCount ?? 0),
    totalLecturers: Number(raw.lecturerCount ?? 0),
    facultiesCount: Number(raw.facultyCount ?? 1),
  };
}

export const universitiesService = {
  async getUniversities(params?: {
    type?: string;
    province?: string;
    search?: string;
  }): Promise<{ items: UniversityItem[]; total: number }> {
    try {
      const response = await apiClient.get<any, any>('/education/universities', {
        params: {
          page: 1,
          limit: 100,
          search: params?.search,
        },
      });
      const { items, pagination } = unwrapPage<any>(response);
      if (items.length > 0) {
        let mapped = items.map(mapBackendUniversity);
        if (params?.type) {
          mapped = mapped.filter((u) => u.type === params.type);
        }
        if (params?.province) {
          mapped = mapped.filter((u) => u.province === params.province);
        }
        return {
          items: mapped,
          total: params?.type || params?.province ? mapped.length : (pagination?.total ?? mapped.length),
        };
      }
      throw new Error('Empty universities dataset');
    } catch {
      let filtered = [...UNIVERSITIES_SNAPSHOT_DATA];
      if (params?.type) {
        filtered = filtered.filter((u) => u.type === params.type);
      }
      if (params?.province) {
        filtered = filtered.filter((u) => u.province === params.province);
      }
      if (params?.search) {
        const query = params.search.toLowerCase();
        filtered = filtered.filter((u) => {
          const haystack = `${u.name} ${u.shortName} ${u.city}`.toLowerCase();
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
