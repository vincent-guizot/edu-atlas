import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/sequelize';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Region } from '../../database/models/region.model';
import { EducationIndicator } from '../../database/models/education-indicator.model';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(Region) private regionModel: typeof Region,
    @InjectModel(EducationIndicator) private indicatorModel: typeof EducationIndicator,
  ) {}

  async getEnrollmentAnalytics() {
    const indicators = await this.indicatorModel.findAll({
      where: { category: 'enrollment' },
      order: [['year', 'ASC']],
    });

    const yearlyMap = new Map<number, any>();
    indicators.forEach(i => {
      if (!yearlyMap.has(i.year)) {
        yearlyMap.set(i.year, { year: i.year });
      }
      const entry = yearlyMap.get(i.year);
      entry[i.metricName] = i.value;
    });

    return Array.from(yearlyMap.values());
  }

  async getGraduationAnalytics() {
    const graduationIndicators = await this.indicatorModel.findAll({
      where: { category: 'graduation' },
      order: [['year', 'ASC']],
    });

    return {
      trends: graduationIndicators,
      levelGraduationRates: [],
    };
  }

  async getPerformanceAnalytics() {
    const regions = await this.regionModel.findAll({
      order: [['avgPerformanceScore', 'DESC']],
    });

    return {
      regionalScores: regions.map(r => ({
        region: r.name,
        island: r.island,
        score: r.avgPerformanceScore,
        accreditationA: r.accreditationA,
        accreditationB: r.accreditationB,
        accreditationC: r.accreditationC,
      })),
      radarCategories: [],
      radarData: [],
    };
  }

  async getDistributionAnalytics() {
    const regions = await this.regionModel.findAll();

    const islandMap = new Map<string, { schools: number; students: number; teachers: number; universities: number }>();

    regions.forEach(r => {
      if (!islandMap.has(r.island)) {
        islandMap.set(r.island, { schools: 0, students: 0, teachers: 0, universities: 0 });
      }
      const entry = islandMap.get(r.island)!;
      entry.schools += r.totalSchools;
      entry.students += r.totalStudents;
      entry.teachers += r.totalTeachers;
      entry.universities += r.totalUniversities;
    });

    const byIsland = Array.from(islandMap.entries()).map(([island, data]) => ({
      island,
      ...data,
      studentTeacherRatio: data.teachers > 0 ? Number((data.students / data.teachers).toFixed(1)) : 0,
    }));

    return {
      byIsland,
    };
  }

  private async snapshot(id: string) {
    const [row] = await this.sequelize.query<{ payload: unknown }>(
      'SELECT payload FROM analytics.dashboard_snapshots WHERE id = $1',
      { type: QueryTypes.SELECT, bind: [id] },
    );
    if (!row) throw new NotFoundException('Snapshot belum tersedia');
    return row.payload;
  }

  getDisparity3tAnalytics() {
    return this.snapshot('disparity-3t');
  }

  getBudgetEfficiencyAnalytics() {
    return this.snapshot('budget-efficiency');
  }

  getForecastingBaselineAnalytics() {
    return this.snapshot('forecasting-baseline');
  }

  getPolicyBriefsAnalytics() {
    return this.snapshot('policy-briefs');
  }
}
