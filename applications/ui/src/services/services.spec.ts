import { describe, it, expect, vi } from 'vitest';
import { apiClient } from './api';
import { overviewService } from './overview.service';
import { schoolsService } from './schools.service';
import { universitiesService } from './universities.service';
import { calendarService } from './calendar.service';
import { reportsService } from './reports.service';
import { statusService } from './status.service';

describe('Services with Offline Constants Fallback', () => {
  it('overviewService reads the API totals and propagates connectivity errors', async () => {
    const request = vi.spyOn(apiClient, 'get');
    try {
      const kpi = { totalSchools: 12, totalStudents: 930, totalTeachers: 57, totalUniversities: 2 };
      const snapshotInfo = { period: '2026', source: 'EduAtlas', date: '2026-01-01', isDemoData: true };
      request.mockResolvedValueOnce({ data: { kpi, snapshotInfo } });
      expect(await overviewService.getOverviewData('2026')).toEqual({
        totals: { schools: 12, students: 930, teachers: 57, universities: 2 }, snapshotInfo,
      });
      request.mockRejectedValueOnce(new Error('Offline'));
      await expect(overviewService.getOverviewData('2026')).rejects.toThrow('Offline');
    } finally {
      request.mockRestore();
    }
  });

  it('schoolsService should return fallback schools data and support filtering', async () => {
    const all = await schoolsService.getSchools();
    expect(all.items.length).toBeGreaterThan(0);
    expect(all.total).toBe(all.items.length);

    const smaOnly = await schoolsService.getSchools({ stage: 'SMA' });
    expect(smaOnly.items.every((s) => s.stage === 'SMA')).toBe(true);

    const searchRes = await schoolsService.getSchools({ search: 'Bandung' });
    expect(searchRes.items.length).toBeGreaterThan(0);
  });

  it('universitiesService should return fallback universities data and support filtering', async () => {
    const all = await universitiesService.getUniversities();
    expect(all.items.length).toBeGreaterThan(0);

    const ptnOnly = await universitiesService.getUniversities({ type: 'PTN-BH' });
    expect(ptnOnly.items.every((u) => u.type === 'PTN-BH')).toBe(true);
  });

  it('calendarService should return academic calendar events', async () => {
    const events = await calendarService.getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events[0]).toHaveProperty('title');
    expect(events[0]).toHaveProperty('category');
  });

  it('reportsService should return report catalog', async () => {
    const reports = await reportsService.getReports();
    expect(reports.length).toBeGreaterThan(0);
    expect(reports[0]).toHaveProperty('title');
    expect(reports[0]).toHaveProperty('format');
  });

  it('statusService should return service health statuses', async () => {
    const statuses = await statusService.getStatus();
    expect(statuses.length).toBeGreaterThan(0);
    expect(statuses[0]).toHaveProperty('service');
    expect(statuses[0]).toHaveProperty('status');
  });
});
