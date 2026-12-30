import { getData } from '../hooks/useDashboard';
import type {
  Disparity3TSnapshot, BudgetEfficiencySnapshot, ForecastingBaselineSnapshot, PolicyBriefItem,
} from '../constants/expansion.constants';

export const expansionService = {
  getDisparity3t: () => getData<Disparity3TSnapshot>('/education/analytics/disparity-3t'),
  getBudgetEfficiency: () => getData<BudgetEfficiencySnapshot>('/education/analytics/budget-efficiency'),
  getForecastingBaseline: () => getData<ForecastingBaselineSnapshot>('/education/analytics/forecasting-baseline'),
  getPolicyBriefs: () => getData<PolicyBriefItem[]>('/education/analytics/policy-briefs'),
  async getAll514Regencies() {
    return (await this.getDisparity3t()).regencies;
  },
};
