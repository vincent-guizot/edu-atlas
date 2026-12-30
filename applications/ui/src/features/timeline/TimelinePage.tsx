import React, { useState, useMemo } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
  MoreHorizontal,
  ZoomIn,
  ZoomOut,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
  Flag,
  X,
  Sliders,
  List as ListIcon,
  CalendarDays,
  Check,
  ChevronLeft,
  ArrowRight,
  Eye,
  Building2,
  Sparkles,
  TrendingUp,
  BarChart2,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';

export interface GanttSubTask {
  id: string;
  name: string;
  programId: string;
  category: string;
  startDate: string;
  endDate: string;
  duration: string;
  startMonthIdx: number; // 0 to 11
  endMonthIdx: number; // 0 to 11
  color: string;
  status: 'Selesai' | 'Berjalan' | 'Belum Mulai';
  progress: number;
  description: string;
  organizer: string;
  target: string;
}

export interface GanttProgram {
  id: string;
  num: number;
  name: string;
  category: string;
  startDate: string;
  endDate: string;
  duration: string;
  startMonthIdx: number;
  endMonthIdx: number;
  color: string;
  status: 'Selesai' | 'Berjalan' | 'Belum Mulai';
  progress: number;
  description: string;
  organizer: string;
  target: string;
  subTasks: GanttSubTask[];
}

export interface ModalActivityItem {
  id: string | number;
  title: string;
  programName?: string;
  category: string;
  startDate: string;
  endDate: string;
  duration: string;
  status: 'Selesai' | 'Berjalan' | 'Belum Mulai';
  progress: number;
  color: string;
  description: string;
  organizer: string;
  target: string;
}

import { withData, getCards, chartColors } from '../../hooks/useDashboard';

const MONTHS_LIST = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
type Program = { id: string; name: string; category: string; owner: string; startDate: string; endDate: string; status: string; progress: number };

export const TimelinePage = withData('timeline', () =>
  getCards<{ 'program-timeline': Program[] }>('timeline'), ({ data }) => {
  const [activeTab, setActiveTab] = useState('Program Nasional');
  const categories = [...new Set(data['program-timeline'].map(row => row.category))];
  const GANTT_PROGRAMS: GanttProgram[] = useMemo(() => data['program-timeline']
    .filter(row => activeTab === 'Program Nasional' || row.category === activeTab)
    .map((row, index) => {
      const start = new Date(row.startDate);
      const end = new Date(row.endDate);
      return {
        ...row, num: index + 1, color: chartColors[index % chartColors.length],
        startMonthIdx: start.getUTCMonth(), endMonthIdx: end.getUTCMonth(),
        duration: `${1 + (end.getTime() - start.getTime()) / 86400000} hari`,
        status: row.status === 'completed' ? 'Selesai' : row.status === 'ongoing' ? 'Berjalan' : 'Belum Mulai',
        organizer: row.owner, target: '–', description: row.category, subTasks: [],
      };
    }), [data, activeTab]);
  const ALL_ACTIVITIES = useMemo(() => GANTT_PROGRAMS.map(row => ({
    ...row, start: row.startDate, end: row.endDate,
  })), [GANTT_PROGRAMS]);
  const year = data['program-timeline'][0]?.startDate.slice(0, 4);
  const programCategories = useMemo(() => [...new Set(GANTT_PROGRAMS.map(row => row.category))], [GANTT_PROGRAMS]);
  const MONTHLY_WORKLOAD_DATA = MONTHS_LIST.map((month, index) => ({
    month, count: GANTT_PROGRAMS.filter(row => row.startMonthIdx <= index && row.endMonthIdx >= index).length,
    color: '#25A9A1',
  }));
  const DURATION_BY_CATEGORY_DATA = programCategories.map((category, i) => ({
    category, days: GANTT_PROGRAMS.filter(row => row.category === category)
      .reduce((sum, row) => sum + parseInt(row.duration, 10), 0), color: chartColors[i % chartColors.length],
  }));

  // View Mode: 'Gantt View' | 'Timeline View' | 'List View'
  const [viewMode, setViewMode] = useState<'Gantt View' | 'Timeline View' | 'List View'>('Gantt View');

  // Zoom scale for Gantt chart
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [granularity, setGranularity] = useState<'Bulan' | 'Minggu' | 'Hari'>('Bulan');

  // Program expansion
  const [expandedPrograms, setExpandedPrograms] = useState<Record<string, boolean>>({});

  const toggleProgram = (id: string) => {
    setExpandedPrograms((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Modal State: "bar yg di dlm Gantt nya bisa di modals ya"
  const [modalItem, setModalItem] = useState<ModalActivityItem | null>(null);

  // Daftar Kegiatan State
  const [searchActivity, setSearchActivity] = useState('');
  const [filterCategory, setFilterCategory] = useState('Semua Kategori');
  const [filterStatus, setFilterStatus] = useState('Semua Status');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // "dropdown Semua Program buat fix" in Ringkasan Program
  const [selectedSummaryProgram, setSelectedSummaryProgram] = useState<string>('Semua Program');

  // Interactive Chart Mode in Section Grafik: 'Beban Bulanan' | 'Kurva-S Progres' | 'Alokasi Durasi'
  const [chartMode, setChartMode] = useState<'Beban Bulanan' | 'Kurva-S Progres' | 'Alokasi Durasi'>('Beban Bulanan');

  // Filtered Activities for Daftar Kegiatan (Full Width)
  const filteredActivities = useMemo(() => {
    return ALL_ACTIVITIES.filter((act) => {
      if (searchActivity.trim()) {
        const q = searchActivity.toLowerCase();
        const matchesName = act.name.toLowerCase().includes(q);
        const matchesDesc = act.description.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc) return false;
      }

      if (filterCategory !== 'Semua Kategori' && act.category !== filterCategory) {
        return false;
      }

      if (filterStatus !== 'Semua Status' && act.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [searchActivity, filterCategory, filterStatus, ALL_ACTIVITIES]);

  // Pagination for Daftar Kegiatan
  const totalItems = filteredActivities.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const paginatedActivities = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredActivities.slice(start, start + pageSize);
  }, [filteredActivities, validCurrentPage, pageSize]);

  // Fixed & Dynamic Summary Data based on "selectedSummaryProgram"
  const summaryActivities = useMemo(() => {
    if (selectedSummaryProgram === 'Semua Program') {
      return ALL_ACTIVITIES;
    }
    return ALL_ACTIVITIES.filter((a) => a.category === selectedSummaryProgram);
  }, [selectedSummaryProgram, ALL_ACTIVITIES]);

  // Donut chart data calculations
  const programSummaryData = useMemo(() => {
    const categoryCounts: Record<string, { count: number; color: string }> = Object.fromEntries(
      programCategories.map((category, i) => [category, { count: 0, color: chartColors[i % chartColors.length] }]),
    );

    summaryActivities.forEach((act) => {
      if (categoryCounts[act.category]) {
        categoryCounts[act.category].count += 1;
      }
    });

    const total = summaryActivities.length || 1;

    return Object.entries(categoryCounts)
      .filter(([name]) => selectedSummaryProgram === 'Semua Program' || name === selectedSummaryProgram)
      .map(([name, data]) => ({
        name,
        count: data.count,
        pct: `${Math.round((data.count / total) * 1000) / 10}%`,
        color: data.color,
      }));
  }, [summaryActivities, selectedSummaryProgram]);

  // 3 Status counters for Ringkasan Program
  const statusCounts = useMemo(() => {
    const counts = { Selesai: 0, Berjalan: 0, 'Belum Mulai': 0 };
    summaryActivities.forEach((act) => {
      if (counts[act.status] !== undefined) {
        counts[act.status] += 1;
      }
    });
    return counts;
  }, [summaryActivities]);

  // Status Badge Helper
  const getStatusBadge = (status: 'Selesai' | 'Berjalan' | 'Belum Mulai') => {
    switch (status) {
      case 'Selesai':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#DEF7EC] text-[#03543F] inline-flex items-center gap-1 border border-[#BCF0DA]">
            <Check className="w-3 h-3" /> Selesai
          </span>
        );
      case 'Berjalan':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#E1EFFE] text-[#1E429F] inline-flex items-center gap-1 border border-[#BFDBFE]">
            <Clock className="w-3 h-3" /> Berjalan
          </span>
        );
      case 'Belum Mulai':
        return (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#F3F4F6] text-[#4B5563] inline-flex items-center gap-1 border border-[#E5E7EB]">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400" /> Belum Mulai
          </span>
        );
      default:
        return null;
    }
  };

  // Open modal handler from any object
  const handleOpenModal = (item: {
    id: string | number;
    name: string;
    programName?: string;
    category: string;
    startDate?: string;
    endDate?: string;
    start?: string;
    end?: string;
    duration: string;
    status: 'Selesai' | 'Berjalan' | 'Belum Mulai';
    progress: number;
    color: string;
    description: string;
    organizer: string;
    target: string;
  }) => {
    setModalItem({
      id: item.id,
      title: item.name,
      programName: item.programName,
      category: item.category,
      startDate: item.startDate || item.start || '–',
      endDate: item.endDate || item.end || '–',
      duration: item.duration,
      status: item.status,
      progress: item.progress,
      color: item.color,
      description: item.description,
      organizer: item.organizer,
      target: item.target,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Timeline & Gantt"
        subtitle="Visualisasi timeline program pendidikan, jadwal pelaksanaan, dan dependensi antar kegiatan."
      />

      {/* 2. Top Category Pills Strip (Standard Navy #0F2942 & rounded-xl) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {['Program Nasional', ...categories].map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setSelectedSummaryProgram('Semua Program');
              setFilterCategory('Semua Kategori');
              setCurrentPage(1);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-2xs ${
              activeTab === tab
                ? 'bg-[#0F2942] text-white shadow-xs font-bold'
                : 'bg-white border border-[#DCE5EF] text-[#526579] hover:bg-gray-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3. MAIN SECTION: Gantt View / Timeline View / List View */}
      <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
        {/* Card Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#F0F4F8]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E6F8F6] text-[#25A9A1] flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172B4D]">Timeline Program Nasional {year}</h3>
              <p className="text-[11px] text-[#526579]">
                Klik pada bar atau kegiatan untuk melihat rincian detail modal
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Switcher: Gantt View, Timeline View, List View */}
            <div className="flex items-center bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl p-1 text-xs">
              {(['Gantt View', 'Timeline View', 'List View'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    viewMode === mode
                      ? 'bg-[#0F2942] text-white shadow-xs font-bold'
                      : 'text-[#526579] hover:text-[#172B4D] hover:bg-white/60'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Zoom Controls */}
            {viewMode === 'Gantt View' && (
              <div className="flex items-center gap-1 bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl p-1">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                  className="p-1.5 rounded-lg hover:bg-white text-gray-600 transition-colors cursor-pointer"
                  title="Perkecil Tampilan"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-bold text-[#0F2942] px-1">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(1.6, z + 0.2))}
                  className="p-1.5 rounded-lg hover:bg-white text-gray-600 transition-colors cursor-pointer"
                  title="Perbesar Tampilan"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Granularity Dropdown (Only 1 dropdown in the Timeline header) */}
            <select
              value={granularity}
              onChange={(e) => setGranularity(e.target.value as any)}
              className="bg-white border border-[#DCE5EF] text-xs font-semibold rounded-xl px-3 py-1.5 text-[#172B4D] outline-none cursor-pointer hover:border-[#25A9A1] transition-colors shadow-2xs"
            >
              <option value="Bulan">Skala Bulan</option>
              <option value="Minggu">Skala Minggu</option>
              <option value="Hari">Skala Hari</option>
            </select>
          </div>
        </div>

        {/* --- VIEW 1: GANTT VIEW --- */}
        {viewMode === 'Gantt View' && (
          <div className="w-full overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <div className="flex items-start min-w-[1000px]">
              {/* Left Table: Program & Sub-tasks */}
              <div className="w-[440px] shrink-0 border-r border-[#DCE5EF] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#DCE5EF] text-[#526579] font-bold">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3">Nama Program / Kegiatan</th>
                      <th className="py-2.5 px-3 text-center">Mulai</th>
                      <th className="py-2.5 px-3 text-center">Selesai</th>
                      <th className="py-2.5 px-3 text-right">Durasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F8]">
                    {GANTT_PROGRAMS.map((prog) => {
                      const isExp = expandedPrograms[prog.id];

                      return (
                        <React.Fragment key={prog.id}>
                          {/* Program Parent Row */}
                          <tr className="bg-[#FAFBFD] font-bold text-[#172B4D] h-10 hover:bg-[#F1F5F9] transition-colors">
                            <td className="py-2 px-3 text-center text-gray-500 font-bold">{prog.num}</td>
                            <td className="py-2 px-3">
                              <button
                                onClick={() => toggleProgram(prog.id)}
                                className="flex items-center gap-1.5 text-left font-bold text-[#172B4D] hover:text-[#0284C7] transition-colors cursor-pointer w-full"
                              >
                                {isExp ? (
                                  <ChevronDown className="w-4 h-4 text-[#0284C7] shrink-0" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                                )}
                                <span className="truncate max-w-[210px]">{prog.name}</span>
                              </button>
                            </td>
                            <td className="py-2 px-3 text-center font-normal text-gray-500 text-[11px]">
                              {prog.startDate}
                            </td>
                            <td className="py-2 px-3 text-center font-normal text-gray-500 text-[11px]">
                              {prog.endDate}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-[#172B4D] text-[11px]">
                              {prog.duration}
                            </td>
                          </tr>

                          {/* Sub-tasks Accordion */}
                          {isExp &&
                            prog.subTasks.map((sub) => (
                              <tr
                                key={sub.id}
                                onClick={() => handleOpenModal(sub)}
                                className="bg-white text-gray-600 h-9 hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                              >
                                <td className="py-1 px-3 text-center text-gray-300"></td>
                                <td className="py-1 px-3 pl-8">
                                  <span className="flex items-center gap-1.5 text-xs font-medium text-[#172B4D] hover:text-[#0284C7]">
                                    <span className="text-gray-400 text-xs">›</span>
                                    <span className="truncate max-w-[200px]">{sub.name}</span>
                                  </span>
                                </td>
                                <td className="py-1 px-3 text-center text-[11px] text-gray-500">
                                  {sub.startDate}
                                </td>
                                <td className="py-1 px-3 text-center text-[11px] text-gray-500">
                                  {sub.endDate}
                                </td>
                                <td className="py-1 px-3 text-right text-[11px] text-gray-500">
                                  {sub.duration}
                                </td>
                              </tr>
                            ))}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Right Gantt Bars Viewport */}
              <div
                className="flex-1 min-w-[640px] overflow-hidden bg-white"
                style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
              >
                {/* Header: Months 2026 */}
                <div className="bg-[#F8FAFC] border-b border-[#DCE5EF] text-center text-xs font-bold text-[#526579]">
                  <div className="py-1 text-[10px] font-bold text-gray-400 border-b border-[#F0F4F8]">
                    Tahun {year}
                  </div>
                  <div className="grid grid-cols-12 text-[11px]">
                    {MONTHS_LIST.map((m) => (
                      <div key={m} className="py-1.5 border-r border-[#EDF2F7] last:border-r-0">
                        {m}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Gantt Canvas Rows with Grid Lines */}
                <div className="relative">
                  {/* Vertical Month Guidelines */}
                  <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                    {MONTHS_LIST.map((m, i) => (
                      <div key={i} className="border-r border-[#F1F5F9] h-full" />
                    ))}
                  </div>

                  {/* Rows */}
                  <div className="relative divide-y divide-[#F0F4F8]">
                    {GANTT_PROGRAMS.map((prog) => {
                      const isExp = expandedPrograms[prog.id];
                      const leftPct = (prog.startMonthIdx / 12) * 100;
                      const widthPct = ((prog.endMonthIdx - prog.startMonthIdx + 1) / 12) * 100;

                      return (
                        <React.Fragment key={prog.id}>
                          {/* Parent Program Bar */}
                          <div className="h-10 relative flex items-center px-2 bg-[#FAFBFD]">
                            <div
                              onClick={() => handleOpenModal(prog)}
                              className="h-6 rounded-md flex items-center px-2.5 text-white text-[10px] font-bold truncate shadow-xs transition-all hover:scale-[1.01] hover:brightness-110 cursor-pointer"
                              style={{
                                marginLeft: `${leftPct}%`,
                                width: `${widthPct}%`,
                                backgroundColor: prog.color,
                              }}
                              title={`Klik untuk detail modal: ${prog.name}`}
                            >
                              <span className="truncate">{prog.name}</span>
                            </div>
                          </div>

                          {/* Sub-tasks Gantt Bars */}
                          {isExp &&
                            prog.subTasks.map((sub) => {
                              const subLeft = (sub.startMonthIdx / 12) * 100;
                              const subWidth = ((sub.endMonthIdx - sub.startMonthIdx) / 12) * 100;

                              return (
                                <div key={sub.id} className="h-9 relative flex items-center px-2 bg-white">
                                  <div
                                    onClick={() => handleOpenModal(sub)}
                                    className="h-5 rounded-md flex items-center px-2.5 text-white text-[9px] font-semibold truncate shadow-2xs transition-all hover:scale-[1.02] hover:brightness-110 cursor-pointer"
                                    style={{
                                      marginLeft: `${subLeft}%`,
                                      width: `${Math.max(subWidth, 4)}%`,
                                      backgroundColor: sub.color,
                                    }}
                                    title={`Klik untuk detail modal: ${sub.name} (${sub.startDate} - ${sub.endDate})`}
                                  >
                                    <span className="truncate">{sub.name}</span>
                                  </div>
                                </div>
                              );
                            })}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW 2: TIMELINE VIEW --- */}
        {viewMode === 'Timeline View' && (
          <div className="space-y-6 p-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#F0F4F8]">
              <div>
                <h4 className="text-sm font-bold text-[#172B4D]">Roadmap Pelaksanaan Kegiatan {year}</h4>
                <p className="text-xs text-[#526579]">
                  Urutan kronologis program dan sub-kegiatan pendidikan sepanjang tahun {year}
                </p>
              </div>
              <span className="px-3 py-1 bg-[#E6F8F6] text-[#25A9A1] rounded-xl text-xs font-bold">
                {ALL_ACTIVITIES.length} Tahapan Terjadwal
              </span>
            </div>

            {/* Chronological quarters / milestone cards */}
            <div className="relative pl-6 space-y-6">
              {/* Vertical timeline track */}
              <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-[#CBD5E1]" />

              {GANTT_PROGRAMS.map((prog) => (
                <div key={prog.id} className="relative space-y-3">
                  {/* Parent Milestone Header Node */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-6 h-6 rounded-full border-2 border-white shadow-xs flex items-center justify-center text-white text-xs font-bold shrink-0 -ml-3"
                      style={{ backgroundColor: prog.color }}
                    >
                      {prog.num}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#172B4D]">{prog.name}</span>
                      <span className="text-xs font-semibold text-gray-500">
                        ({prog.startDate} – {prog.endDate})
                      </span>
                      {getStatusBadge(prog.status)}
                    </div>
                  </div>

                  {/* Subtask Cards in Timeline */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pl-6">
                    {prog.subTasks.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => handleOpenModal(sub)}
                        className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 shadow-2xs hover:border-[#25A9A1] hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                              {sub.startDate} – {sub.endDate}
                            </span>
                            {getStatusBadge(sub.status)}
                          </div>
                          <h5 className="text-xs font-bold text-[#172B4D] leading-snug">
                            {sub.name}
                          </h5>
                          <p className="text-[11px] text-[#526579] mt-1 line-clamp-2">
                            {sub.description}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-gray-500">Durasi: {sub.duration}</span>
                          <span className="font-bold text-[#0284C7] hover:underline flex items-center gap-0.5">
                            Detail <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- VIEW 3: LIST VIEW --- */}
        {viewMode === 'List View' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#F0F4F8]">
              <div>
                <h4 className="text-sm font-bold text-[#172B4D]">Daftar Hierarki Program & Kegiatan</h4>
                <p className="text-xs text-[#526579]">
                  Tampilan tabular hierarkis seluruh program nasional dan rincian sub-aktivitas
                </p>
              </div>
              <span className="text-xs font-bold text-[#0F2942] bg-[#F1F5F9] px-3 py-1.5 rounded-xl">
                {GANTT_PROGRAMS.length} program
              </span>
            </div>

            <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#DCE5EF] text-[#526579] font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Program / Kegiatan</th>
                    <th className="py-2.5 px-3">Kategori</th>
                    <th className="py-2.5 px-3">Tanggal Mulai</th>
                    <th className="py-2.5 px-3">Tanggal Selesai</th>
                    <th className="py-2.5 px-3 text-right">Durasi</th>
                    <th className="py-2.5 px-3 text-center">Progress</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F8]">
                  {GANTT_PROGRAMS.map((prog) => (
                    <React.Fragment key={prog.id}>
                      {/* Main Program Header Row */}
                      <tr className="bg-[#FAFBFD] font-bold text-[#172B4D]">
                        <td className="py-2.5 px-3 flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: prog.color }}
                          />
                          <span className="font-bold">{prog.name}</span>
                        </td>
                        <td className="py-2.5 px-3 text-gray-500">{prog.category}</td>
                        <td className="py-2.5 px-3 text-gray-500">{prog.startDate}</td>
                        <td className="py-2.5 px-3 text-gray-500">{prog.endDate}</td>
                        <td className="py-2.5 px-3 text-right">{prog.duration}</td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5 mx-auto">
                            <div
                              className="h-1.5 rounded-full"
                              style={{ width: `${prog.progress}%`, backgroundColor: prog.color }}
                            />
                          </div>
                          <span className="text-[10px] text-gray-500">{prog.progress}%</span>
                        </td>
                        <td className="py-2.5 px-3 text-center">{getStatusBadge(prog.status)}</td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => handleOpenModal(prog)}
                            className="text-[#0284C7] hover:underline font-bold text-[11px] cursor-pointer"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>

                      {/* Sub-activities */}
                      {prog.subTasks.map((sub) => (
                        <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-2 px-3 pl-8 text-gray-700">
                            <span className="flex items-center gap-1.5">
                              <span className="text-gray-300 text-xs">›</span>
                              <span>{sub.name}</span>
                            </span>
                          </td>
                          <td className="py-2 px-3 text-gray-400">{sub.category}</td>
                          <td className="py-2 px-3 text-gray-500">{sub.startDate}</td>
                          <td className="py-2 px-3 text-gray-500">{sub.endDate}</td>
                          <td className="py-2 px-3 text-right text-gray-500">{sub.duration}</td>
                          <td className="py-2 px-3 text-center">
                            <span className="text-[11px] font-semibold text-gray-600">
                              {sub.progress}%
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center">{getStatusBadge(sub.status)}</td>
                          <td className="py-2 px-3 text-center">
                            <button
                              onClick={() => handleOpenModal(sub)}
                              className="text-[#25A9A1] hover:underline font-bold text-[11px] cursor-pointer"
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 4. DAFTAR KEGIATAN FULL WIDTH (Below Main Gantt/Timeline card) */}
      <div className="w-full bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
        {/* Header & Filter Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#F0F4F8]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center font-bold">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#172B4D]">Daftar Kegiatan</h4>
              <p className="text-[11px] text-[#526579]">
                Tabel lengkap seluruh 18 aktivitas pelaksanaan program pendidikan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari kegiatan..."
                value={searchActivity}
                onChange={(e) => {
                  setSearchActivity(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[#172B4D] outline-none focus:border-[#25A9A1] focus:bg-white transition-colors w-44"
              />
              {searchActivity && (
                <button
                  onClick={() => setSearchActivity('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Dropdown */}
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-semibold rounded-xl px-3 py-1.5 text-[#172B4D] outline-none cursor-pointer"
            >
              <option value="Semua Kategori">Semua Kategori</option>
              {programCategories.map(category => <option key={category}>{category}</option>)}
            </select>

            {/* Status Filter Dropdown */}
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-semibold rounded-xl px-3 py-1.5 text-[#172B4D] outline-none cursor-pointer"
            >
              <option value="Semua Status">Semua Status</option>
              <option value="Selesai">Selesai</option>
              <option value="Berjalan">Berjalan</option>
              <option value="Belum Mulai">Belum Mulai</option>
            </select>
          </div>
        </div>

        {/* Full-Width Table */}
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#DCE5EF] text-[11px] text-[#526579] font-bold">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3">Nama Kegiatan</th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3 text-center">Mulai</th>
                <th className="py-2.5 px-3 text-center">Selesai</th>
                <th className="py-2.5 px-3 text-right">Durasi</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-xs">
              {paginatedActivities.map((act, idx) => (
                <tr
                  data-testid="activity-row"
                  key={act.id}
                  className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  onClick={() => handleOpenModal(act)}
                >
                  <td className="py-2.5 px-3 text-center text-gray-400 font-bold">
                    {(validCurrentPage - 1) * pageSize + idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#172B4D]">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: act.color }}
                      />
                      <span className="hover:text-[#0284C7] transition-colors">{act.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F1F5F9] text-[#0F2942]">
                      {act.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center text-gray-500 text-[11px]">{act.start}</td>
                  <td className="py-2.5 px-3 text-center text-gray-500 text-[11px]">{act.end}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#172B4D] text-[11px]">
                    {act.duration}
                  </td>
                  <td className="py-2.5 px-3 text-center">{getStatusBadge(act.status)}</td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenModal(act);
                      }}
                      className="px-2.5 py-1 text-xs font-bold text-[#0284C7] hover:bg-[#E0F2FE] rounded-lg transition-colors cursor-pointer"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedActivities.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-400 text-xs">
                    Tidak ada kegiatan yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-[#526579]">
          <span>
            Menampilkan <span className="font-bold text-[#0F2942]">{paginatedActivities.length}</span> dari{' '}
            <span className="font-bold text-[#0F2942]">{totalItems}</span> kegiatan
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage === 1}
              className="p-1.5 rounded-lg border border-[#DCE5EF] hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                onClick={() => setCurrentPage(pg)}
                className={`w-7 h-7 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  validCurrentPage === pg
                    ? 'bg-[#0F2942] text-white font-bold'
                    : 'border border-[#DCE5EF] hover:bg-gray-50 text-[#526579]'
                }`}
              >
                {pg}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#DCE5EF] hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. BOTTOM 3-COLUMN SECTION: Milestone Penting | Ringkasan Program | Grafik Analisis Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Col 1: Milestone Penting 2026 */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-red-50 text-[#EF4444] flex items-center justify-center font-bold">
                  <Flag className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#172B4D]">Milestone Penting {year}</h4>
              </div>
              <span className="text-[11px] font-bold text-[#EF4444] bg-red-50 px-2.5 py-0.5 rounded-lg">
                Belum tersedia
              </span>
            </div>

            <div className="mt-4 relative pl-6 space-y-4">
              {/* Vertical connector line */}
              <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-[#E2E8F0]" />

              <p className="text-xs text-[#526579]">Belum ada milestone yang terhubung ke program.</p>
            </div>
          </div>
        </div>

        {/* Col 2: Ringkasan Program with FIXED Dropdown */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center font-bold">
                  <Clock className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#172B4D]">Ringkasan Program</h4>
              </div>

              {/* FIXED DROPDOWN: "Semua Program buat fix" */}
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedSummaryProgram}
                  onChange={(e) => setSelectedSummaryProgram(e.target.value)}
                  className="bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-semibold rounded-xl px-2.5 py-1 outline-none text-[#172B4D] cursor-pointer hover:border-[#25A9A1] transition-colors max-w-[155px] truncate"
                >
                  <option value="Semua Program">Semua Program</option>
                  {programCategories.map(category => <option key={category}>{category}</option>)}
                </select>
              </div>
            </div>

            {/* Donut Chart + Category Breakdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 my-2 px-1">
              {/* Donut Chart with center total number */}
              <div className="relative w-32 h-32 shrink-0 mx-auto sm:mx-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={programSummaryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={52}
                      paddingAngle={3}
                      dataKey="count"
                    >
                      {programSummaryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5EF',
                        borderRadius: '8px',
                        fontSize: '11px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-lg font-extrabold text-[#0F2942] leading-none">
                    {summaryActivities.length}
                  </span>
                  <span className="text-[8px] font-semibold text-gray-400 uppercase mt-0.5">
                    Kegiatan
                  </span>
                </div>
              </div>

              {/* Legend List */}
              <div className="flex-1 space-y-1.5 text-xs font-medium">
                {programSummaryData.map((p) => (
                  <div key={p.name} className="flex items-center justify-between gap-2 p-1 rounded-lg bg-[#F8FAFC]">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                      <span className="truncate text-[#172B4D] font-semibold text-[11px]">{p.name}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0 text-[#0F2942] font-bold text-[11px]">
                      <span>{p.count}</span>
                      <span className="text-gray-400 text-[9px]">({p.pct})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Status KPI Cards (Dynamic based on selectedSummaryProgram) */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F0F4F8]">
            <div className="bg-[#F3FAF7] border border-[#DEF7EC] rounded-xl p-2 text-center transition-all hover:shadow-2xs">
              <div className="w-5 h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center mx-auto text-xs font-bold">
                ✓
              </div>
              <div className="text-base font-extrabold text-[#172B4D] mt-1">{statusCounts.Selesai}</div>
              <div className="text-[10px] text-[#03543F] font-bold">Selesai</div>
            </div>

            <div className="bg-[#EBF7FD] border border-[#BAE6FD] rounded-xl p-2 text-center transition-all hover:shadow-2xs">
              <div className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center mx-auto text-xs font-bold">
                ⏱
              </div>
              <div className="text-base font-extrabold text-[#172B4D] mt-1">{statusCounts.Berjalan}</div>
              <div className="text-[10px] text-[#0284C7] font-bold">Berjalan</div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#DCE5EF] rounded-xl p-2 text-center transition-all hover:shadow-2xs">
              <div className="w-5 h-5 rounded-full bg-gray-400 text-white flex items-center justify-center mx-auto text-xs font-bold">
                ···
              </div>
              <div className="text-base font-extrabold text-[#172B4D] mt-1">
                {statusCounts['Belum Mulai']}
              </div>
              <div className="text-[10px] text-gray-500 font-bold">Belum Mulai</div>
            </div>
          </div>
        </div>

        {/* Col 3: SECTION GRAFIK (Beban Bulanan / Kurva S / Alokasi Durasi) */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#E6F8F6] text-[#25A9A1] flex items-center justify-center font-bold">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#172B4D]">Grafik & Analisis Timeline</h4>
                </div>
              </div>

              {/* Mode Switcher for the 3 Chart Ideas */}
              <select
                value={chartMode}
                onChange={(e) => setChartMode(e.target.value as any)}
                className="bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-semibold rounded-xl px-2.5 py-1 outline-none text-[#172B4D] cursor-pointer hover:border-[#25A9A1] transition-colors"
              >
                <option value="Beban Bulanan">Beban Bulanan (Peak Activity)</option>
                <option value="Kurva-S Progres">Kurva-S Progres (Trajectory)</option>
                <option value="Alokasi Durasi">Alokasi Durasi (Hari Kerja)</option>
              </select>
            </div>

            {/* CHART VIEW 1: Beban Bulanan (Bar Chart Jan-Des with Peak Highlight) */}
            {chartMode === 'Beban Bulanan' && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#526579] px-1">
                  <span>Distribusi jumlah kegiatan aktif per bulan:</span>
                  <span className="font-bold text-[#0284C7] bg-[#E0F2FE] px-2 py-0.5 rounded-md">
                    Puncak: {Math.max(...MONTHLY_WORKLOAD_DATA.map(row => row.count))} program
                  </span>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={MONTHLY_WORKLOAD_DATA} margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                      <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#526579' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#526579' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#DCE5EF',
                          borderRadius: '8px',
                          fontSize: '11px',
                        }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {MONTHLY_WORKLOAD_DATA.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* CHART VIEW 2: Kurva-S Progres (Cumulative S-Curve AreaChart) */}
            {chartMode === 'Kurva-S Progres' && (
              <p className="text-sm text-[#526579]">Riwayat progres bulanan belum tersedia.</p>
            )}

            {/* CHART VIEW 3: Alokasi Durasi Hari per Kategori */}
            {chartMode === 'Alokasi Durasi' && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#526579] px-1">
                  <span>Alokasi total hari operasional per program:</span>
                  <span className="font-bold text-[#0F2942] bg-[#F1F5F9] px-2 py-0.5 rounded-md">
                    Total {DURATION_BY_CATEGORY_DATA.reduce((sum, row) => sum + row.days, 0)} hari
                  </span>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={DURATION_BY_CATEGORY_DATA} margin={{ top: 10, right: 5, left: -20, bottom: 20 }}>
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 8, fill: '#526579' }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fontSize: 9, fill: '#526579' }} />
                      <Tooltip
                        formatter={(val: any) => [`${val} hari`, 'Durasi Hari']}
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#DCE5EF',
                          borderRadius: '8px',
                          fontSize: '11px',
                        }}
                      />
                      <Bar dataKey="days" radius={[4, 4, 0, 0]}>
                        {DURATION_BY_CATEGORY_DATA.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Quick Insights Footer */}
          <div className="pt-2.5 border-t border-[#F0F4F8] grid grid-cols-2 gap-2 text-[10px]">
            <div className="bg-[#F8FAFC] p-2 rounded-xl border border-[#EDF2F7]">
              <span className="text-gray-400 block font-medium">Beban Rata-Rata</span>
              <span className="font-bold text-[#0F2942] text-xs">{(MONTHLY_WORKLOAD_DATA.reduce((sum, row) => sum + row.count, 0) / 12).toFixed(1)} program / bulan</span>
            </div>
            <div className="bg-[#F8FAFC] p-2 rounded-xl border border-[#EDF2F7]">
              <span className="text-gray-400 block font-medium">Program selesai</span>
              <span className="font-bold text-[#0284C7] text-xs">{statusCounts.Selesai} program</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. MODAL DETAIL KEGIATAN GANTT & TIMELINE */}
      {modalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-[#DCE5EF] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: modalItem.color }}
                />
                <span className="text-xs font-bold text-[#0F2942] uppercase tracking-wider">
                  Detail Kegiatan Timeline & Gantt
                </span>
              </div>
              <button
                onClick={() => setModalItem(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white shadow-2xs"
                    style={{ backgroundColor: modalItem.color }}
                  >
                    {modalItem.category}
                  </span>
                  {getStatusBadge(modalItem.status)}
                </div>
                <h3 className="text-lg font-bold text-[#172B4D] leading-snug">
                  {modalItem.title}
                </h3>
                {modalItem.programName && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    Program Induk: <span className="font-semibold text-[#0F2942]">{modalItem.programName}</span>
                  </p>
                )}
              </div>

              {/* Progress Bar in Modal */}
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#EDF2F7]">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-[#526579]">Progres Pelaksanaan</span>
                  <span className="text-[#0F2942]">{modalItem.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{ width: `${modalItem.progress}%`, backgroundColor: modalItem.color }}
                  />
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#F5F8FC] rounded-xl border border-[#EDF2F7] text-xs">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">
                    Periode Pelaksanaan
                  </span>
                  <span className="font-semibold text-[#172B4D] mt-0.5 block">
                    {modalItem.startDate} – {modalItem.endDate}
                  </span>
                  <span className="text-gray-500 text-[11px]">Durasi: {modalItem.duration}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">
                    Sasaran & Target
                  </span>
                  <span className="font-semibold text-[#172B4D] mt-0.5 block truncate">
                    {modalItem.target}
                  </span>
                  <span className="text-gray-500 text-[11px]">Penyelenggara: {modalItem.organizer}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[#172B4D] uppercase tracking-wider mb-1">
                  Deskripsi Kegiatan
                </h4>
                <p className="text-xs text-[#526579] leading-relaxed">
                  {modalItem.description}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end gap-2">
              <button
                onClick={() => setModalItem(null)}
                className="px-4 py-2 bg-[#0F2942] text-white text-xs font-bold rounded-xl hover:bg-[#1a3a5c] transition-colors cursor-pointer shadow-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
