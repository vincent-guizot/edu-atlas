import { apiClient, unwrapList } from './api';
import { CALENDAR_SNAPSHOT_DATA, CalendarEventItem } from '../constants/calendar.constants';

function mapBackendEvent(raw: any): CalendarEventItem {
  if ('start' in raw && ['academic', 'exam', 'holiday', 'workshop'].includes(raw.category)) {
    return raw as CalendarEventItem;
  }
  const categoryMap: Record<string, CalendarEventItem['category']> = {
    Akademik: 'academic',
    Ujian: 'exam',
    Libur: 'holiday',
    Pendaftaran: 'academic',
    Milestone: 'workshop',
  };
  return {
    id: String(raw.id),
    title: String(raw.title || ''),
    start: String(raw.startDate || raw.start || ''),
    end: raw.endDate || raw.end || undefined,
    category: categoryMap[raw.category] || 'academic',
    description: String(raw.description || ''),
    scope: 'Nasional',
  };
}

export const calendarService = {
  async getEvents(params?: { category?: string }): Promise<CalendarEventItem[]> {
    try {
      const response = await apiClient.get<any, any>('/education/calendar');
      const items = unwrapList<any>(response);
      if (items.length > 0) {
        let mapped = items.map(mapBackendEvent);
        if (params?.category && params.category !== 'all') {
          mapped = mapped.filter((e) => e.category === params.category);
        }
        return mapped;
      }
      throw new Error('Empty calendar dataset');
    } catch {
      let filtered = [...CALENDAR_SNAPSHOT_DATA];
      if (params?.category && params.category !== 'all') {
        filtered = filtered.filter((e) => e.category === params.category);
      }
      return filtered;
    }
  },
};
