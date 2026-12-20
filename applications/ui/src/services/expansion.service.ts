import { apiClient, unwrapItem } from './api';
import {
  DISPARITY_3T_SNAPSHOT,
  BUDGET_EFFICIENCY_SNAPSHOT,
  FORECASTING_BASELINE_SNAPSHOT,
  POLICY_BRIEFS_SNAPSHOT,
  Disparity3TSnapshot,
  BudgetEfficiencySnapshot,
  ForecastingBaselineSnapshot,
  PolicyBriefItem,
  RegencyItem,
} from '../constants/expansion.constants';

export const expansionService = {
  async getDisparity3t(): Promise<Disparity3TSnapshot> {
    try {
      const response = await apiClient.get<any, any>('/education/analytics/disparity-3t');
      return unwrapItem<Disparity3TSnapshot>(response) || DISPARITY_3T_SNAPSHOT;
    } catch {
      return DISPARITY_3T_SNAPSHOT;
    }
  },

  async getBudgetEfficiency(): Promise<BudgetEfficiencySnapshot> {
    try {
      const response = await apiClient.get<any, any>('/education/analytics/budget-efficiency');
      return unwrapItem<BudgetEfficiencySnapshot>(response) || BUDGET_EFFICIENCY_SNAPSHOT;
    } catch {
      return BUDGET_EFFICIENCY_SNAPSHOT;
    }
  },

  async getForecastingBaseline(): Promise<ForecastingBaselineSnapshot> {
    try {
      const response = await apiClient.get<any, any>('/education/analytics/forecasting-baseline');
      return unwrapItem<ForecastingBaselineSnapshot>(response) || FORECASTING_BASELINE_SNAPSHOT;
    } catch {
      return FORECASTING_BASELINE_SNAPSHOT;
    }
  },

  async getPolicyBriefs(): Promise<PolicyBriefItem[]> {
    try {
      const response = await apiClient.get<any, any>('/education/analytics/policy-briefs');
      const data = unwrapItem<PolicyBriefItem[]>(response);
      return Array.isArray(data) && data.length > 0 ? data : POLICY_BRIEFS_SNAPSHOT;
    } catch {
      return POLICY_BRIEFS_SNAPSHOT;
    }
  },

  async getAll514Regencies(): Promise<RegencyItem[]> {
    try {
      const res = await fetch('/data/regencies_514.json');
      if (res.ok) {
        return await res.json();
      }
      return DISPARITY_3T_SNAPSHOT.regencies;
    } catch {
      return DISPARITY_3T_SNAPSHOT.regencies;
    }
  },
};
