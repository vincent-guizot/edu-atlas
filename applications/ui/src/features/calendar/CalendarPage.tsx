import React, { useState, useMemo } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Calendar as CalIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  MapPin,
  MoreHorizontal,
  RotateCcw,
  Check,
  ChevronDown,
  Search,
  X,
  Building2,
  GraduationCap,
  Tag,
  Eye,
  Info,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';

export interface CalendarEvent {
  id: string;
  title: string;
  category: 'Kegiatan Akademik' | 'Ujian' | 'Pendaftaran' | 'Libur' | 'Hari Besar Nasional' | 'Kegiatan Khusus';
  color: string;
  year: number;
  month: number; // 0-indexed: 0 = Jan, 1 = Feb, etc.
  day: number;
  time: string;
  level: string; // 'Semua Jenjang' | 'SD' | 'SMP' | 'SMA' | 'SMK' | 'Universitas'
  provinsi: string;
  institutionType: string;
  description: string;
  organizer: string;
  location: string;
}

import { withData, getCards } from '../../hooks/useDashboard';

type EventRow = { id: string; title: string; startDate: string; endDate: string; description: string;
  color: string; category: string; targetAudience: string };

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const CalendarPage = withData('calendar', () =>
  getCards<{ 'academic-calendar': EventRow[] }>('calendar'), ({ data }) => {
  const today = new Date();
  const dateKey = (date: Date) => date.toLocaleDateString('sv-SE');
  const CALENDAR_EVENTS = useMemo(() => data['academic-calendar'].map(row => {
    const start = new Date(row.startDate.slice(0, 10) + 'T00:00:00');
    const category = row.category === 'Akademik' ? 'Kegiatan Akademik' : row.category === 'Milestone' ? 'Kegiatan Khusus' : row.category;
    return {
      id: row.id, title: row.title, category: category as CalendarEvent['category'],
      color: row.color, year: start.getFullYear(), month: start.getMonth(), day: start.getDate(),
      time: row.startDate === row.endDate ? row.startDate : `${row.startDate} – ${row.endDate}`,
      level: row.targetAudience === 'Semua' ? 'Semua Jenjang' : row.targetAudience,
      provinsi: 'Seluruh Indonesia', institutionType: row.targetAudience === 'Universitas' ? 'Perguruan Tinggi' : row.targetAudience === 'Sekolah' ? 'Sekolah' : 'Semua Institusi',
      description: row.description ?? '', organizer: '–', location: '–',
      start: row.startDate.slice(0, 10), end: row.endDate.slice(0, 10),
    };
  }), [data]);
  // Navigation Tabs at the very top
  const [activeTab, setActiveTab] = useState('Kalender Akademik');

  // Month navigation
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  // View switch: 'Hari' | 'Minggu' | 'Bulan' | 'Tahun'
  const [calendarView, setCalendarView] = useState<'Hari' | 'Minggu' | 'Bulan' | 'Tahun'>('Bulan');

  // Level selector for bottom heatmap matrix
  const [selectedLevelMatrix, setSelectedLevelMatrix] = useState('Semua');

  // Modal state for viewing event detail
  const [selectedEventModal, setSelectedEventModal] = useState<CalendarEvent | null>(null);

  // Top Filter state
  const [search, setSearch] = useState('');
  const [selectedProv, setSelectedProv] = useState('Semua Provinsi');
  const [selectedLevel, setSelectedLevel] = useState('Semua Jenjang');
  const [selectedCategoryType, setSelectedCategoryType] = useState('Semua Jenis');
  const [selectedInstitutionType, setSelectedInstitutionType] = useState('Semua Institusi');

  // Category toggle badges
  const [categories, setCategories] = useState([
    { id: 'Kegiatan Akademik', label: 'Kegiatan Akademik', color: '#3B82F6', checked: true },
    { id: 'Ujian', label: 'Ujian', color: '#8B5CF6', checked: true },
    { id: 'Pendaftaran', label: 'Pendaftaran', color: '#10B981', checked: true },
    { id: 'Libur', label: 'Libur', color: '#EF4444', checked: true },
    { id: 'Hari Besar Nasional', label: 'Hari Besar Nasional', color: '#F59E0B', checked: true },
    { id: 'Kegiatan Khusus', label: 'Kegiatan Khusus', color: '#06B6D4', checked: true },
  ]);

  // Institution checkboxes
  const [institutions, setInstitutions] = useState([
    { id: 'sd', label: 'SD', checked: true },
    { id: 'smp', label: 'SMP', checked: true },
    { id: 'sma', label: 'SMA', checked: true },
    { id: 'smk', label: 'SMK', checked: true },
    { id: 'univ', label: 'Universitas', checked: true },
  ]);

  const toggleCategory = (id: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c))
    );
  };

  const toggleInstitution = (id: string) => {
    setInstitutions((prev) =>
      prev.map((inst) => (inst.id === id ? { ...inst, checked: !inst.checked } : inst))
    );
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedProv('Semua Provinsi');
    setSelectedLevel('Semua Jenjang');
    setSelectedCategoryType('Semua Jenis');
    setSelectedInstitutionType('Semua Institusi');
    setCategories((prev) => prev.map((c) => ({ ...c, checked: true })));
    setInstitutions((prev) => prev.map((i) => ({ ...i, checked: true })));
  };

  // Filtered Events based on all criteria
  const filteredEvents = useMemo(() => {
    const tabCategories: Record<string, string[]> = {
      'Jadwal Ujian': ['Ujian'], 'Jadwal Pendaftaran': ['Pendaftaran'],
      'Libur & Hari Besar': ['Libur', 'Hari Besar Nasional'],
      'Kegiatan Pendidikan': ['Kegiatan Akademik', 'Kegiatan Khusus'],
    };
    return CALENDAR_EVENTS.filter((evt) => {
      if (tabCategories[activeTab] && !tabCategories[activeTab].includes(evt.category)) return false;
      const audience = institutions.filter(inst => evt.level === 'Semua Jenjang' ||
        (evt.level === 'Sekolah' ? inst.label !== 'Universitas' : inst.label === evt.level));
      if (!audience.some(inst => inst.checked &&
        (selectedLevel === 'Semua Jenjang' || inst.label === selectedLevel))) return false;
      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesTitle = evt.title.toLowerCase().includes(q);
        const matchesDesc = evt.description.toLowerCase().includes(q);
        const matchesLoc = evt.location.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesLoc) return false;
      }

      // Provinsi
      if (selectedProv !== 'Semua Provinsi') {
        if (evt.provinsi !== 'Seluruh Indonesia' && evt.provinsi !== selectedProv) {
          return false;
        }
      }

      // Jenis Kegiatan dropdown
      if (selectedCategoryType !== 'Semua Jenis') {
        if (evt.category !== selectedCategoryType) {
          return false;
        }
      }

      // Institusi dropdown
      if (selectedInstitutionType !== 'Semua Institusi') {
        if (
          evt.institutionType !== 'Semua Institusi' &&
          evt.institutionType !== selectedInstitutionType
        ) {
          return false;
        }
      }

      // Category toggle checkboxes
      const catConfig = categories.find((c) => c.id === evt.category);
      if (catConfig && !catConfig.checked) {
        return false;
      }

      return true;
    });
  }, [
    search,
    selectedProv,
    selectedLevel,
    selectedCategoryType,
    selectedInstitutionType,
    categories, CALENDAR_EVENTS, activeTab, institutions,
  ]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  // Build calendar matrix for currentMonth & currentYear
  // Senin = 1, Minggu = 7
  const calendarCells = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    // In JS getDay(): 0 is Sunday, 1 is Monday ...
    const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
    // Convert so Monday = 0, Tuesday = 1, ... Sunday = 6
    const startOffset = (firstDayOfWeek + 6) % 7;

    const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

    const cells: {
      day: number;
      isCurrentMonth: boolean;
      year: number;
      month: number;
      events: CalendarEvent[];
    }[] = [];

    // Previous month filler days
    for (let i = startOffset - 1; i >= 0; i--) {
      const prevDay = prevMonthDays - i;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dayEvts = filteredEvents.filter(
        (e) => {
          const date = dateKey(new Date(prevYear, prevMonth, prevDay));
          return e.start <= date && e.end >= date;
        }
      );
      cells.push({
        day: prevDay,
        isCurrentMonth: false,
        year: prevYear,
        month: prevMonth,
        events: dayEvts,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dayEvts = filteredEvents.filter(
        (e) => {
          const date = dateKey(new Date(currentYear, currentMonth, d));
          return e.start <= date && e.end >= date;
        }
      );
      cells.push({
        day: d,
        isCurrentMonth: true,
        year: currentYear,
        month: currentMonth,
        events: dayEvts,
      });
    }

    // Next month filler days up to full 35 or 42 cells
    const remaining = (7 - (cells.length % 7)) % 7;
    const totalNeeded = cells.length + remaining < 35 ? 35 - cells.length : remaining;
    for (let nextDay = 1; nextDay <= totalNeeded; nextDay++) {
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dayEvts = filteredEvents.filter(
        (e) => {
          const date = dateKey(new Date(nextYear, nextMonth, nextDay));
          return e.start <= date && e.end >= date;
        }
      );
      cells.push({
        day: nextDay,
        isCurrentMonth: false,
        year: nextYear,
        month: nextMonth,
        events: dayEvts,
      });
    }

    return cells;
  }, [currentYear, currentMonth, filteredEvents]);

  const statsData = categories.map(c => ({
    name: c.label, color: c.color, count: filteredEvents.filter(e => e.category === c.id && e.year === currentYear).length,
  }));
  const months = MONTH_NAMES;
  const levels = ['Sekolah', 'Universitas', 'Semua Jenjang'];
  const todayAgenda = filteredEvents.filter(e => e.start <= dateKey(today) && e.end >= dateKey(today));
  const upcomingEvents = filteredEvents.filter(e => e.start > dateKey(today)).slice(0, 5);
  const weekStart = new Date(currentYear, currentMonth, 1);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    return { day: day.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }),
      events: filteredEvents.filter(e => e.start <= dateKey(day) && e.end >= dateKey(day)) };
  });

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <PageHeader
        title="Calendar & Scheduling"
        subtitle="Lihat kalender akademik, jadwal kegiatan, dan agenda penting pendidikan di seluruh Indonesia."
      />

      {/* 2. Top Category Pills Strip (Standard Navy #0F2942 & rounded-xl) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {[
          'Kalender Akademik',
          'Jadwal Ujian',
          'Jadwal Pendaftaran',
          'Libur & Hari Besar',
          'Kegiatan Pendidikan',
          'Scheduler',
          'Daftar Agenda',
        ].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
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

      {/* 3. FILTER BAR SECTION (Horizontal Full-Width placed before Calendar) */}
      <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
        {/* Filter Bar Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0F4F8]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E6F8F6] text-[#25A9A1] flex items-center justify-center font-bold">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#172B4D]">Filter Kalender & Kegiatan</h3>
              <p className="text-[11px] text-[#526579]">
                Sesuaikan provinsi, jenjang pendidikan, jenis kegiatan, dan instansi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-[#526579] bg-[#F5F8FC] border border-[#DCE5EF] px-3 py-1.5 rounded-xl">
              Menampilkan <span className="font-bold text-[#0F2942]">{filteredEvents.length}</span> kegiatan
            </span>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#25A9A1] hover:bg-[#E6F8F6] rounded-xl transition-colors cursor-pointer border border-[#25A9A1]/20"
              title="Kembalikan semua filter ke pengaturan awal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          </div>
        </div>

        {/* Row 1: Dropdown Filters & Search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-1">
            <label className="block text-[10px] font-bold text-[#526579] uppercase tracking-wider mb-1">
              Pencarian
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kegiatan / acara..."
                className="w-full bg-[#F5F8FC] border border-[#DCE5EF] text-xs rounded-xl pl-8 pr-7 py-2 text-[#172B4D] placeholder-gray-400 outline-none focus:border-[#25A9A1] focus:bg-white transition-colors"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Provinsi Dropdown */}
          <div>
            <label className="block text-[10px] font-bold text-[#526579] uppercase tracking-wider mb-1">
              Provinsi
            </label>
            <div className="relative">
              <select
                value={selectedProv}
                onChange={(e) => setSelectedProv(e.target.value)}
                className="w-full appearance-none bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-medium rounded-xl px-3 py-2 text-[#172B4D] outline-none focus:border-[#25A9A1] focus:bg-white transition-colors cursor-pointer pr-8"
              >
                <option>Semua Provinsi</option>
                <option>DKI Jakarta</option>
                <option>Jawa Barat</option>
                <option>Jawa Tengah</option>
                <option>DI Yogyakarta</option>
                <option>Jawa Timur</option>
                <option>Sumatera Utara</option>
                <option>Bali</option>
                <option>Sulawesi Selatan</option>
                <option>Kalimantan Timur</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Jenjang Dropdown */}
          <div>
            <label className="block text-[10px] font-bold text-[#526579] uppercase tracking-wider mb-1">
              Jenjang Pendidikan
            </label>
            <div className="relative">
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full appearance-none bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-medium rounded-xl px-3 py-2 text-[#172B4D] outline-none focus:border-[#25A9A1] focus:bg-white transition-colors cursor-pointer pr-8"
              >
                <option>Semua Jenjang</option>
                <option>SD</option>
                <option>SMP</option>
                <option>SMA</option>
                <option>SMK</option>
                <option>Universitas</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Jenis Kegiatan Dropdown */}
          <div>
            <label className="block text-[10px] font-bold text-[#526579] uppercase tracking-wider mb-1">
              Jenis Kegiatan
            </label>
            <div className="relative">
              <select
                value={selectedCategoryType}
                onChange={(e) => setSelectedCategoryType(e.target.value)}
                className="w-full appearance-none bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-medium rounded-xl px-3 py-2 text-[#172B4D] outline-none focus:border-[#25A9A1] focus:bg-white transition-colors cursor-pointer pr-8"
              >
                <option>Semua Jenis</option>
                <option>Kegiatan Akademik</option>
                <option>Ujian</option>
                <option>Pendaftaran</option>
                <option>Libur</option>
                <option>Hari Besar Nasional</option>
                <option>Kegiatan Khusus</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Institusi Dropdown */}
          <div>
            <label className="block text-[10px] font-bold text-[#526579] uppercase tracking-wider mb-1">
              Institusi
            </label>
            <div className="relative">
              <select
                value={selectedInstitutionType}
                onChange={(e) => setSelectedInstitutionType(e.target.value)}
                className="w-full appearance-none bg-[#F5F8FC] border border-[#DCE5EF] text-xs font-medium rounded-xl px-3 py-2 text-[#172B4D] outline-none focus:border-[#25A9A1] focus:bg-white transition-colors cursor-pointer pr-8"
              >
                <option>Semua Institusi</option>
                <option>Sekolah</option>
                <option>Perguruan Tinggi</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: Category Toggle Badges & Instansi Pills */}
        <div className="pt-3 border-t border-[#F0F4F8] flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#172B4D] flex items-center gap-1.5 mr-1">
              <Tag className="w-3.5 h-3.5 text-[#526579]" /> Kategori:
            </span>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => toggleCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                  cat.checked
                    ? 'bg-white border-[#DCE5EF] text-[#172B4D] shadow-2xs'
                    : 'bg-[#F8FAFC] border-dashed border-[#CBD5E1] text-[#94A3B8] opacity-60'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-[11px] font-semibold">{cat.label}</span>
                {cat.checked && <Check className="w-3 h-3 text-[#25A9A1] ml-0.5" />}
              </button>
            ))}
          </div>

          {/* Quick Instansi Filter Chips */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-[#172B4D] flex items-center gap-1 mr-1">
              <Building2 className="w-3.5 h-3.5 text-[#526579]" /> Jenjang:
            </span>
            {institutions.map((inst) => (
              <button
                key={inst.id}
                onClick={() => toggleInstitution(inst.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer border ${
                  inst.checked
                    ? 'bg-[#0F2942] text-white border-[#0F2942]'
                    : 'bg-[#F8FAFC] text-[#526579] border-[#DCE5EF] hover:bg-gray-100'
                }`}
              >
                {inst.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. CALENDAR FULL WIDTH ("calendar full") */}
      <div className="w-full bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
        {/* Calendar Controls & Navigation Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F0F4F8]">
          {/* Left: View Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#F5F8FC] border border-[#DCE5EF] rounded-xl p-1 text-xs">
              {(['Hari', 'Minggu', 'Bulan', 'Tahun'] as const).map((view) => (
                <button
                  key={view}
                  onClick={() => setCalendarView(view)}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    calendarView === view
                      ? 'bg-[#0F2942] text-white shadow-xs'
                      : 'text-[#526579] hover:text-[#172B4D] hover:bg-white/60'
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 bg-[#E6F8F6] text-[#25A9A1] rounded-lg text-xs font-bold">
              <CalendarDays className="w-3.5 h-3.5" />
              Tahun Ajaran {currentYear - 1}/{currentYear}
            </span>
          </div>

          {/* Center: Month Navigator */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl border border-[#DCE5EF] hover:bg-gray-50 text-gray-600 transition-colors cursor-pointer shadow-2xs"
              title="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-base font-bold text-[#172B4D] min-w-[140px] text-center tracking-tight">
              {MONTH_NAMES[currentMonth]} {currentYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl border border-[#DCE5EF] hover:bg-gray-50 text-gray-600 transition-colors cursor-pointer shadow-2xs"
              title="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#DCE5EF] rounded-xl text-[#0F2942] hover:bg-gray-50 ml-1 transition-colors cursor-pointer shadow-2xs"
            >
              Hari Ini
            </button>
          </div>

          {/* Right: Legend Tags Preview */}
          <div className="hidden lg:flex items-center gap-3 text-[11px] font-semibold text-[#526579]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" /> Akademik
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" /> Ujian
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Pendaftaran
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> Libur
            </span>
          </div>
        </div>

        {/* View Content */}
        {calendarView === 'Bulan' && (
          <div className="w-full">
            {/* Days Header */}
            <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#526579] py-2.5 bg-[#F8FAFC] rounded-xl border border-[#EDF2F7]">
              <div>Senin</div>
              <div>Selasa</div>
              <div>Rabu</div>
              <div>Kamis</div>
              <div>Jumat</div>
              <div>Sabtu</div>
              <div>Minggu</div>
            </div>

            {/* Days Cells Grid */}
            <div className="grid grid-cols-7 gap-2 mt-2">
              {calendarCells.map((cell, idx) => {
                const isToday =
                  cell.isCurrentMonth &&
                  cell.day === today.getDate() &&
                  cell.month === today.getMonth() &&
                  cell.year === today.getFullYear();

                return (
                  <div
                    key={idx}
                    className={`min-h-[110px] border rounded-xl p-2 transition-all flex flex-col justify-between ${
                      cell.isCurrentMonth
                        ? 'bg-white border-[#E2E8F0] hover:border-[#25A9A1] hover:shadow-sm'
                        : 'bg-[#F8FAFC] border-[#EDF2F7] text-gray-300'
                    }`}
                  >
                    {/* Top Day Number Row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-gray-400">
                        {cell.events.length > 0 && cell.isCurrentMonth && (
                          <span className="text-[9px] font-bold text-[#25A9A1]">
                            {cell.events.length} event
                          </span>
                        )}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isToday
                            ? 'w-6 h-6 inline-flex items-center justify-center rounded-full bg-[#0F2942] text-white font-bold shadow-xs'
                            : cell.isCurrentMonth
                            ? 'text-[#172B4D]'
                            : 'text-gray-300'
                        }`}
                      >
                        {cell.day}
                      </span>
                    </div>

                    {/* Events List inside Day Cell */}
                    <div className="space-y-1.5 mt-1.5 flex-1 overflow-y-auto max-h-[85px] scrollbar-none">
                      {cell.events.slice(0, 2).map((evt) => (
                        <div
                          key={evt.id}
                          onClick={() => setSelectedEventModal(evt)}
                          className="px-2 py-1 rounded-md text-[10px] font-semibold text-white truncate cursor-pointer shadow-2xs hover:brightness-105 transition-all flex items-center gap-1.5"
                          style={{ backgroundColor: evt.color }}
                          title={`${evt.title} (${evt.time})`}
                        >
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span className="truncate">{evt.title}</span>
                        </div>
                      ))}

                      {/* "+N lainnya" if more than 2 events */}
                      {cell.events.length > 2 && (
                        <button
                          onClick={() => setSelectedEventModal(cell.events[2])}
                          className="w-full text-center py-0.5 text-[9px] font-bold text-[#0F2942] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded transition-colors cursor-pointer"
                        >
                          +{cell.events.length - 2} lainnya
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* View Content: Hari */}
        {calendarView === 'Hari' && (
          <div className="p-6 bg-[#F8FAFC] rounded-xl border border-[#EDF2F7] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-[#172B4D]">
                  Jadwal Kegiatan: {today.toLocaleDateString('id-ID', { dateStyle: 'full' })}
                </h4>
                <p className="text-xs text-[#526579]">
                  Rincian seluruh sesi pembelajaran, ujian, dan koordinasi pendidikan hari ini.
                </p>
              </div>
              <span className="px-3 py-1 bg-[#25A9A1] text-white rounded-lg text-xs font-bold">
                Hari Ini Aktif
              </span>
            </div>

            <div className="space-y-3 mt-4">
              {todayAgenda.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#DCE5EF] rounded-xl p-4 flex items-center justify-between shadow-2xs hover:border-[#25A9A1] transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0F2942] bg-[#F1F5F9] px-2 py-0.5 rounded">
                          {item.time}
                        </span>
                        <span className="text-xs font-bold text-[#172B4D]">{item.title}</span>
                      </div>
                      <p className="text-xs text-[#526579] mt-1">{item.description}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-[#526579]">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-gray-400" />
                          {item.location}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-[#0F2942]">{item.level}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setSelectedEventModal(item)
                    }
                    className="px-3 py-1.5 text-xs font-bold text-[#25A9A1] border border-[#25A9A1]/30 hover:bg-[#E6F8F6] rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Detail
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* View Content: Minggu */}
        {calendarView === 'Minggu' && (
          <div className="p-6 bg-[#F8FAFC] rounded-xl border border-[#EDF2F7]">
            <h4 className="text-sm font-bold text-[#172B4D] mb-3">
              Minggu pertama {MONTH_NAMES[currentMonth]} {currentYear}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3 mt-2">
              {week              .map((w, i) => (
                <div key={i} className="bg-white border border-[#DCE5EF] rounded-xl p-3 shadow-2xs">
                  <div className="text-xs font-bold text-[#0F2942] pb-1 border-b border-[#F0F4F8]">
                    {w.day}
                  </div>
                  <div
                    className="mt-2 text-[11px] font-semibold text-white p-2 rounded-lg"
                    style={{ backgroundColor: w.events[0]?.color ?? '#64748B' }}
                  >
                    {w.events.map(e => e.title).join(', ') || '–'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* View Content: Tahun */}
        {calendarView === 'Tahun' && (
          <div className="p-6 bg-[#F8FAFC] rounded-xl border border-[#EDF2F7]">
            <h4 className="text-sm font-bold text-[#172B4D] mb-3">
              Kalender Tahunan Akademik {currentYear} (12 Bulan)
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-2">
              {MONTH_NAMES.map((mName, mIdx) => (
                <div
                  key={mName}
                  onClick={() => {
                    setCurrentMonth(mIdx);
                    setCalendarView('Bulan');
                  }}
                  className={`bg-white border rounded-xl p-3 shadow-2xs hover:border-[#25A9A1] cursor-pointer transition-all ${
                    currentMonth === mIdx ? 'border-[#25A9A1] ring-2 ring-[#25A9A1]/20' : 'border-[#DCE5EF]'
                  }`}
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#F0F4F8]">
                    <span className="text-xs font-bold text-[#172B4D]">{mName}</span>
                    <span className="text-[10px] text-[#25A9A1] font-semibold">{currentYear}</span>
                  </div>
                  <div className="text-[11px] text-[#526579] mt-2">
                    {filteredEvents.filter(e => e.year === currentYear && e.month === mIdx).length} kegiatan
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. "SISANYA DI BAWAHNYA" - SECTION 1: Agenda Hari Ini & Upcoming Events (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Agenda Hari Ini */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center font-bold">
                  <CalIcon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#172B4D]">Agenda Hari Ini</h4>
              </div>
              <p className="text-[11px] text-[#526579] mt-1">{today.toLocaleDateString('id-ID', { dateStyle: 'full' })}</p>
            </div>
            <span className="text-xs font-bold text-[#0284C7] bg-[#E0F2FE] px-2.5 py-1 rounded-xl">
              4 Kegiatan
            </span>
          </div>

          <div className="space-y-3">
            {!todayAgenda.length && <p className="text-xs">Tidak ada kegiatan hari ini.</p>}
            {todayAgenda.map((item, i) => (
              <div
                key={i}
                className="p-3 rounded-xl border border-[#F0F4F8] hover:border-[#DCE5EF] hover:bg-[#F8FAFC] transition-all bg-white"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#0284C7] bg-[#E0F2FE] px-2 py-0.5 rounded-md">
                    {item.time}
                  </span>
                  <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                    {item.level}
                  </span>
                </div>

                <div className="flex items-start gap-2 mt-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <div className="text-xs font-bold text-[#172B4D] leading-snug">
                    {item.title}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#F1F5F9] text-[11px] text-[#526579]">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    <span>{item.location}</span>
                  </div>
                  <button
                    onClick={() =>
                      setSelectedEventModal(item)
                    }
                    className="text-[#0284C7] hover:underline font-bold text-[11px] cursor-pointer"
                  >
                    Detail →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Upcoming Events */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6F8F6] text-[#25A9A1] flex items-center justify-center font-bold">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#172B4D]">Upcoming Events</h4>
                <p className="text-[11px] text-[#526579]">Agenda berikutnya</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#25A9A1] bg-[#E6F8F6] px-2.5 py-1 rounded-xl">
              5 Kegiatan
            </span>
          </div>

          <div className="space-y-2.5">
            {!upcomingEvents.length && <p className="text-xs">Belum ada agenda mendatang.</p>}
            {upcomingEvents.map((ev, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-[#F0F4F8] hover:border-[#DCE5EF] hover:bg-[#F8FAFC] transition-all bg-white"
              >
                {/* Date Square Badge */}
                <div className="w-12 h-12 rounded-xl bg-[#0F2942] text-white flex flex-col items-center justify-center shrink-0 shadow-2xs">
                  <span className="text-sm font-black leading-none">{ev.day}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-teal-300 mt-0.5">
                    {MONTH_NAMES[ev.month]}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: ev.color }}
                    />
                    <div className="text-xs font-bold text-[#172B4D] truncate">{ev.title}</div>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-[11px] text-[#526579]">
                    <span className="font-semibold text-[#0F2942]">{ev.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5 truncate text-gray-500">
                      <MapPin className="w-3 h-3 text-gray-400" />
                      {ev.location}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    setSelectedEventModal(ev)
                  }
                  className="px-2.5 py-1 text-xs font-bold text-[#25A9A1] hover:bg-[#E6F8F6] rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  Detail
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. "SISANYA DI BAWAHNYA" - SECTION 2: Analytics, Roadmap Timeline, and Matrix (3 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Statistik Kegiatan Tahun {currentYear} */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <span className="text-base">📊</span>
                <h4 className="text-xs font-bold text-[#172B4D]">Statistik Kegiatan Tahun {currentYear}</h4>
              </div>
              <span className="text-[11px] font-bold text-[#0F2942] bg-[#F1F5F9] px-2 py-0.5 rounded-lg">
                Total {statsData.reduce((sum, item) => sum + item.count, 0)} kegiatan
              </span>
            </div>

            <div className="h-48 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsData} margin={{ top: 15, right: 10, left: -25, bottom: 25 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9, fill: '#526579' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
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
                    {statsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Card 2: Timeline Kegiatan Penting */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <span className="text-base">⏳</span>
                <h4 className="text-xs font-bold text-[#172B4D]">Timeline Kegiatan Penting</h4>
              </div>
              <span className="text-[11px] font-bold text-[#25A9A1] bg-[#E6F8F6] px-2 py-0.5 rounded-lg">
                Semester Genap
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {filteredEvents.filter(event => event.year === currentYear).map(event => (
                <button key={event.id} onClick={() => setSelectedEventModal(event)}
                  className="block text-left text-xs text-[#172B4D]">
                  {event.start} · {event.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Kalender per Jenjang Heatmap */}
        <div className="bg-white border border-[#DCE5EF] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F4F8]">
              <div className="flex items-center gap-2">
                <span className="text-base">📚</span>
                <h4 className="text-xs font-bold text-[#172B4D]">Kalender per Jenjang</h4>
              </div>
              <select
                value={selectedLevelMatrix}
                onChange={e => setSelectedLevelMatrix(e.target.value)}
                className="text-xs p-1 border rounded-lg"
              >
                <option>Semua</option>
                {levels.map(level => <option key={level}>{level}</option>)}
              </select>
            </div>

            <div className="mt-3 overflow-x-auto">
              <div className="min-w-[280px]">
                {/* Header months */}
                <div className="grid grid-cols-13 gap-1 text-[9px] font-bold text-gray-400 mb-1.5 text-center">
                  <div className="text-left font-normal text-transparent">L</div>
                  {months.map((m) => (
                    <div key={m}>{m}</div>
                  ))}
                </div>

                {/* Rows */}
                {levels.filter(level => selectedLevelMatrix === 'Semua' || level === selectedLevelMatrix).map(lvl => (
                  <div key={lvl} className="grid grid-cols-13 gap-1 items-center mb-1.5">
                    <span className="text-[9px] font-bold text-[#526579] truncate">{lvl}</span>
                    {months.map((m, mIdx) => {
                      const start = dateKey(new Date(currentYear, mIdx, 1));
                      const end = dateKey(new Date(currentYear, mIdx + 1, 0));
                      const count = filteredEvents.filter(e => e.start <= end && e.end >= start && e.level === lvl).length;
                      const bg = count ? '#25A9A1' : '#E0F2FE';

                      return (
                        <div
                          key={m}
                          className="h-4.5 rounded-xs transition-transform hover:scale-115 cursor-pointer shadow-2xs"
                          style={{ backgroundColor: bg }}
                          title={`${lvl} - ${m}: ${count} kegiatan`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0F4F8] flex items-center justify-between text-[11px] text-[#526579]">
            <span>Intensitas Kegiatan</span>
            <div className="flex items-center gap-1">
              <span className="text-[9px] text-gray-400">Rendah</span>
              <div className="w-3 h-3 rounded-xs bg-[#E0F2FE]" />
              <div className="w-3 h-3 rounded-xs bg-[#BAE6FD]" />
              <div className="w-3 h-3 rounded-xs bg-[#DDD6FE]" />
              <div className="w-3 h-3 rounded-xs bg-[#FDE68A]" />
              <span className="text-[9px] text-gray-400">Tinggi</span>
            </div>
          </div>
        </div>
      </div>

      {/* 7. EVENT DETAIL MODAL */}
      {selectedEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-[#DCE5EF] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: selectedEventModal.color }}
                />
                <span className="text-xs font-bold text-[#0F2942] uppercase tracking-wider">
                  Detail Kegiatan Kalender
                </span>
              </div>
              <button
                onClick={() => setSelectedEventModal(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white mb-2"
                  style={{ backgroundColor: selectedEventModal.color }}
                >
                  {selectedEventModal.category}
                </span>
                <h3 className="text-lg font-bold text-[#172B4D] leading-snug">
                  {selectedEventModal.title}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#F5F8FC] rounded-xl border border-[#EDF2F7] text-xs">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">
                    Waktu Pelaksanaan
                  </span>
                  <span className="font-semibold text-[#172B4D] mt-0.5 block">
                    {selectedEventModal.day} {MONTH_NAMES[selectedEventModal.month]} {selectedEventModal.year}
                  </span>
                  <span className="text-gray-500 text-[11px]">{selectedEventModal.time}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">
                    Sasaran & Jenjang
                  </span>
                  <span className="font-semibold text-[#172B4D] mt-0.5 block">
                    {selectedEventModal.level}
                  </span>
                  <span className="text-gray-500 text-[11px]">
                    {selectedEventModal.institutionType}
                  </span>
                </div>

                <div className="col-span-2 pt-2 border-t border-[#E2E8F0]">
                  <span className="text-[10px] font-bold text-gray-400 block uppercase">
                    Lokasi / Cakupan
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[#172B4D] font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#25A9A1]" />
                    <span>{selectedEventModal.location}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-[#172B4D] uppercase tracking-wider mb-1">
                  Deskripsi Kegiatan
                </h4>
                <p className="text-xs text-[#526579] leading-relaxed">
                  {selectedEventModal.description}
                </p>
              </div>

              <div className="pt-2 border-t border-[#F0F4F8] flex items-center justify-between text-xs text-gray-400">
                <span>Penyelenggara:</span>
                <span className="font-semibold text-[#172B4D]">
                  {selectedEventModal.organizer}
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end gap-2">
              <button
                onClick={() => setSelectedEventModal(null)}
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
