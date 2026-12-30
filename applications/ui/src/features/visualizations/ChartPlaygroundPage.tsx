import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Grid, LayoutList } from 'lucide-react';

import { enrollment, enrollmentByLevel, chartColors, distribution, getCards, Indicator, withData } from '../../hooks/useDashboard';

interface Charts {
  'line-chart': Indicator[];
  'bar-chart': { name: string; totalSchools: number }[];
  'pie-chart': { educationLevel: string; schools: number }[];
  'stacked-bar-chart': { name: string; educationLevel: string; students: number }[];
  'horizontal-bar-chart': { name: string; totalStudents: number }[];
  'grouped-column-chart': { regionId: string; name: string; type: string; universities: number }[];
}

export const ChartPlaygroundPage = withData('visualizations', () => getCards<Charts>('visualizations'), ({ data }) => {
  const { period, setPeriod } = useOutletContext<{ period: string; setPeriod: (p: string) => void }>();
  const [activeCategory, setActiveCategory] = useState('Semua Chart');
  const [viewMode, setViewMode] = useState<'grid' | 'gallery'>('grid');

  const categories = [
    'Semua Chart',
    'Line',
    'Bar',
    'Area',
    'Pie & Donut',
    'Stacked',
    'Comparison',
    'Composition',
    'Other',
  ];

  const visible = (...groups: string[]) => activeCategory === 'Semua Chart' || groups.includes(activeCategory);
  const lineData = enrollment(data['line-chart']);
  const barData = data['bar-chart'].slice(0, 5).map((row, i) => ({
    province: row.name, schools: row.totalSchools, color: chartColors[i],
  }));
  const pieData = distribution(data['pie-chart'].map(row => ({ name: row.educationLevel, value: row.schools })));
  const year = lineData.some(item => item.year === period) ? period : lineData[lineData.length - 1]?.year;
  const donutData = enrollmentByLevel(data['line-chart'], year);
  const stackedData = [...new Set(data['stacked-bar-chart'].map(row => row.name))].map(name => {
    const rows = data['stacked-bar-chart'].filter(row => row.name === name);
    return { name, total: rows.reduce((sum, row) => sum + row.students, 0),
      ...Object.fromEntries(rows.map(row => [row.educationLevel, row.students])) };
  }).sort((a, b) => b.total - a.total).slice(0, 5);
  const horizontalData = data['horizontal-bar-chart'].slice(0, 10).map((row, i) => ({
    name: row.name, value: row.totalStudents, color: chartColors[i % chartColors.length],
  }));
  const groupedData = [...new Set(data['grouped-column-chart'].map(row => row.regionId))].map(regionId => {
    const rows = data['grouped-column-chart'].filter(row => row.regionId === regionId);
    return { name: rows[0].name, Negeri: rows.find(row => row.type === 'PTN')?.universities ?? 0,
      Swasta: rows.find(row => row.type === 'PTS')?.universities ?? 0 };
  });

  return (
    <div className="space-y-6">
      {/* Universal Page Header */}
      <PageHeader
        title="Chart Playground"
        subtitle="Jelajahi berbagai jenis visualisasi data pendidikan dengan dataset yang dapat difilter."
        period={period}
        onPeriodChange={setPeriod}
      />

      {/* Filter Category Pills + View Switchers */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Horizontal Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#0F2942] text-white shadow-xs font-bold'
                  : 'bg-white border border-[#E2E8F0] text-[#64748B] hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] p-1 rounded-xl shadow-2xs self-start sm:self-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'grid' ? 'bg-[#0F2942] text-white' : 'text-[#64748B] hover:text-[#0F2942]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Grid View
          </button>
          <button
            onClick={() => setViewMode('gallery')}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'gallery' ? 'bg-[#0F2942] text-white' : 'text-[#64748B] hover:text-[#0F2942]'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
            Gallery View
          </button>
        </div>
      </div>

      {/* 3x3 Grid of Cards */}
      <div className={viewMode === "gallery" ? "grid grid-cols-1 gap-6" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"}>
        {/* 1. Line Chart */}
        <div hidden={!visible('Line')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Line Chart</h4>
              <p className="text-[11px] text-[#64748B]">Tren jumlah siswa berdasarkan jenjang pendidikan.</p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="year" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} tickFormatter={(v) => `${v} jt`} />
                <Tooltip />
                <Line type="monotone" dataKey="SD" stroke="#1D4ED8" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="SMP" stroke="#00A896" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="SMA" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="SMK" stroke="#9333EA" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 text-[10px] font-semibold text-[#64748B] pt-2 border-t border-[#F1F5F9]">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#1D4ED8]" /> SD</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#00A896]" /> SMP</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> SMA</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#9333EA]" /> SMK</span>
          </div>
        </div>

        {/* 2. Bar Chart */}
        <div hidden={!visible('Bar', 'Comparison')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Bar Chart</h4>
              <p className="text-[11px] text-[#64748B]">Perbandingan jumlah sekolah per provinsi.</p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="province" stroke="#94A3B8" fontSize={9} interval={0} angle={-15} textAnchor="end" tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                <Tooltip />
                <Bar dataKey="schools" radius={[4, 4, 0, 0]}>
                  {barData.map((e, i) => (
                    <Cell key={i} fill={e.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Area Chart */}
        <div hidden={!visible('Area')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Area Chart</h4>
              <p className="text-[11px] text-[#64748B]">Tren jumlah guru dengan area bertumpuk.</p>
            </div>
          </div>
          <p className="h-[210px] flex items-center justify-center text-sm text-[#526579]">Riwayat guru per jenjang belum tersedia.</p>
        </div>

        {/* 4. Pie Chart */}
        <div hidden={!visible('Pie & Donut', 'Composition')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Pie Chart</h4>
              <p className="text-[11px] text-[#64748B]">Persentase sekolah dalam sampel direktori.</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 h-[210px]">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70}>
                    {pieData.map((e, i) => (
                      <Cell key={i} fill={e.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2 text-[10px]">
              {pieData.map((d, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="flex items-center gap-1 truncate text-[#475569]">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="truncate">{d.name.split(' ')[0]}</span>
                  </span>
                  <span className="font-bold text-[#0F2942]">{d.percent}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 5. Donut Chart */}
        <div hidden={!visible('Pie & Donut', 'Composition')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Donut Chart</h4>
              <p className="text-[11px] text-[#64748B]">Distribusi jumlah siswa per jenjang pendidikan · {year}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 h-[210px]">
            <div className="w-1/2 h-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={donutData} dataKey="value" innerRadius={42} outerRadius={68} paddingAngle={2}>
                    {donutData.map((e, i) => (
                      <Cell key={i} fill={e.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-xs font-black text-[#0F2942]">{(donutData.reduce((sum, item) => sum + item.value, 0) / 1000000).toFixed(2)} jt</span>
                <span className="text-[8px] text-[#64748B]">Total Siswa</span>
              </div>
            </div>
            <div className="w-1/2 space-y-1.5 text-[10px]">
              {donutData.map((d, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="flex items-center gap-1 truncate text-[#475569]">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="truncate">{d.name.split(' ')[0]}</span>
                  </span>
                  <span className="font-bold text-[#0F2942]">{d.percent}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Stacked Bar Chart */}
        <div hidden={!visible('Stacked', 'Composition')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Stacked Bar Chart</h4>
              <p className="text-[11px] text-[#64748B]">Jumlah siswa per jenjang di 5 provinsi teratas dalam sampel direktori.</p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={stackedData} margin={{ top: 5, right: 10, left: 35, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" fontSize={9} tickLine={false} tickFormatter={(v) => v.toLocaleString("id-ID")} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Bar dataKey="SD" stackId="a" fill="#1D4ED8" />
                <Bar dataKey="SMP" stackId="a" fill="#00A896" />
                <Bar dataKey="SMA" stackId="a" fill="#F59E0B" />
                <Bar dataKey="SMK" stackId="a" fill="#9333EA" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7. Horizontal Bar Chart */}
        <div hidden={!visible('Bar', 'Comparison')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Horizontal Bar Chart</h4>
              <p className="text-[11px] text-[#64748B]">10 provinsi dengan jumlah siswa terbanyak.</p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={horizontalData} margin={{ top: 5, right: 25, left: 35, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" fontSize={9} tickLine={false} tickFormatter={(v) => `${v / 1000000} jt`} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {horizontalData.map((e, i) => (
                    <Cell key={i} fill={e.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 8. Column Grouped */}
        <div hidden={!visible('Bar', 'Comparison')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Column Chart (Grouped)</h4>
              <p className="text-[11px] text-[#64748B]">PTN dan PTS per wilayah dalam sampel direktori.</p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={groupedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Bar dataKey="Negeri" fill="#0F4C5C" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Swasta" fill="#00A896" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-4 text-[10px] font-semibold text-[#64748B] pt-2 border-t border-[#F1F5F9]">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#0F4C5C]" /> Universitas Negeri</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#00A896]" /> Universitas Swasta</span>
          </div>
        </div>

        {/* 9. Combo Chart (Line + Bar) */}
        <div hidden={!visible('Other')} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs flex flex-col justify-between [&[hidden]]:hidden">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h4 className="text-sm font-bold text-[#0F2942] font-heading">Line + Bar (Combo Chart)</h4>
              <p className="text-[11px] text-[#64748B]">Jumlah sekolah dan pertumbuhan tahun ke tahun.</p>
            </div>
          </div>
          <p className="h-[210px] flex items-center justify-center text-sm text-[#526579]">Riwayat jumlah sekolah tahunan belum tersedia.</p>
        </div>

      </div>
    </div>
  );
});
