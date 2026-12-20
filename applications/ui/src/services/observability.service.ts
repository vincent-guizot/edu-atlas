import { apiClient, unwrapItem, unwrapPage } from './api';
import { ActivityLogItem, ApiEnvelope, MonitoringMetrics, PaginationMeta } from '../types/api';

export const observabilityService = {
  async getVersion(): Promise<{
    service: string;
    version: string;
    environment: string;
    nodeVersion: string;
    timestamp: string;
  }> {
    const res = await apiClient.get<any, ApiEnvelope<any>>('/version');
    return unwrapItem(res);
  },

  async getPublicInfo(): Promise<Record<string, unknown>> {
    const res = await apiClient.get<any, ApiEnvelope<Record<string, unknown>>>('/public');
    return unwrapItem(res);
  },

  async getMonitoring(): Promise<MonitoringMetrics> {
    const res = await apiClient.get<any, ApiEnvelope<MonitoringMetrics>>('/monitoring');
    return unwrapItem(res);
  },

  async getActivities(params?: {
    page?: number;
    limit?: number;
  }): Promise<{ items: ActivityLogItem[]; pagination: PaginationMeta | null }> {
    const res = await apiClient.get<any, ApiEnvelope<ActivityLogItem[]>>('/activities', { params });
    return unwrapPage<ActivityLogItem>(res);
  },
};
