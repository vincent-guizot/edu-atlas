import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Region } from '../../database/models/region.model';
import { School } from '../../database/models/school.model';
import { University } from '../../database/models/university.model';
import { EducationIndicator } from '../../database/models/education-indicator.model';
import { Snapshot } from '../../database/models/snapshot.model';

@Injectable()
export class OverviewService {
  constructor(
    @InjectModel(Snapshot) private snapshotModel: typeof Snapshot,
    @InjectModel(Region) private regionModel: typeof Region,
    @InjectModel(School) private schoolModel: typeof School,
    @InjectModel(University) private universityModel: typeof University,
    @InjectModel(EducationIndicator) private indicatorModel: typeof EducationIndicator,
  ) {}

  async getOverviewData(period = '2026', regionId?: string) {
    const snapshot = await this.snapshotModel.findOne({ order: [['snapshotDate', 'DESC']] });

    const regions = await this.regionModel.findAll();
    const filteredRegions = regionId ? regions.filter(r => r.id === regionId) : regions;

    const totalSchools = filteredRegions.reduce((sum, r) => sum + r.totalSchools, 0);
    const totalStudents = filteredRegions.reduce((sum, r) => sum + r.totalStudents, 0);
    const totalTeachers = filteredRegions.reduce((sum, r) => sum + r.totalTeachers, 0);
    const totalUniversities = filteredRegions.reduce((sum, r) => sum + r.totalUniversities, 0);
    const studentTeacherRatio = totalTeachers > 0 ? Number((totalStudents / totalTeachers).toFixed(1)) : 0;

    // Enrollment trends from indicators table
    const indicators = await this.indicatorModel.findAll({
      where: { category: 'enrollment' },
      order: [['year', 'ASC']],
    });

    // Group indicators by year
    const trendMap = new Map<number, any>();
    indicators.forEach(ind => {
      if (!trendMap.has(ind.year)) {
        trendMap.set(ind.year, { year: ind.year });
      }
      const entry = trendMap.get(ind.year);
      entry[ind.metricName] = ind.value;
    });
    const enrollmentTrends = Array.from(trendMap.values());

    const periodIndicators = indicators.filter(ind => String(ind.year) === period);
    const levels = [
      ['sd', 'SD (Sekolah Dasar)', '#153B66'],
      ['smp', 'SMP (Menengah Pertama)', '#25A9A1'],
      ['sma', 'SMA (Menengah Atas)', '#8ED8E4'],
      ['smk', 'SMK (Kejuruan)', '#FFC857'],
    ];
    const levelDistribution = levels.flatMap(([key, level, color]) => {
      const indicator = periodIndicators.find(ind => ind.metricName === `enrollment_${key}`);
      return indicator ? [{ level, students: Number(indicator.value), color }] : [];
    });

    const graduation = await this.indicatorModel.findOne({
      where: { category: 'graduation', metricName: 'national_graduation_rate', year: Number(period) },
    });
    const scores = filteredRegions.map(row => Number(row.avgPerformanceScore)).filter(Number.isFinite);

    // Top Regions summary
    const topRegions = regions
      .map(r => ({
        id: r.id,
        name: r.name,
        island: r.island,
        schools: r.totalSchools,
        students: r.totalStudents,
        teachers: r.totalTeachers,
        universities: r.totalUniversities,
        performanceScore: r.avgPerformanceScore,
      }))
      .sort((a, b) => b.students - a.students);

    return {
      kpi: {
        totalSchools,
        totalStudents,
        totalTeachers,
        totalUniversities,
        studentTeacherRatio,
        avgNationalScore: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)) : null,
        nationalGraduationRate: !regionId && graduation ? Number(graduation.value) : null,
      },
      levelDistribution,
      enrollmentTrends,
      topRegions,
      snapshotInfo: {
        id: snapshot?.id ?? null,
        date: snapshot?.snapshotDate ?? null,
        period: snapshot?.period ?? period,
        source: snapshot?.source ?? null,
        isDemoData: snapshot?.isDemoData ?? null,
      },
    };
  }
}
