import { apiClient, unwrapItem } from './api';
import { REPORTS_SNAPSHOT_DATA, ReportItem } from '../constants/reports.constants';

export const reportsService = {
  async getReports(): Promise<ReportItem[]> {
    try {
      const response = await apiClient.get<any, any>('/education/reports/summary');
      const payload = unwrapItem<any>(response);
      if (Array.isArray(payload) && payload.length > 0) {
        return payload;
      }
      // Backend summary endpoint returns executive summary; enrich catalog metadata while keeping list UI intact
      if (payload && payload.snapshotDate) {
        return REPORTS_SNAPSHOT_DATA.map((item) => ({
          ...item,
          date: String(payload.snapshotDate).slice(0, 10),
        }));
      }
      return REPORTS_SNAPSHOT_DATA;
    } catch {
      return REPORTS_SNAPSHOT_DATA;
    }
  },
};
