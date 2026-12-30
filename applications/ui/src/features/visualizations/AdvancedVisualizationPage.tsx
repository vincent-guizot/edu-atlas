import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { withData, getCards, getDirectory, Region } from '../../hooks/useDashboard';
import { Grid, LayoutList } from 'lucide-react';
import ReactECharts from 'echarts-for-react';

type AdvancedCharts = {
  treemap: Region[];
  'graduation-gauge': { metricName: string; year: number; value: number }[];
  'parallel-coordinates': Region[];
};

async function loadCharts() {
  const [cards, directory] = await Promise.all([getCards<AdvancedCharts>('advanced-visualization'), getDirectory()]);
  return { ...cards, scatter: directory.schools };
}

export const AdvancedVisualizationPage = withData('advanced-visualization', loadCharts, ({ data }) => {
  const { period, setPeriod } = useOutletContext<{ period: string; setPeriod: (p: string) => void }>();
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [viewMode, setViewMode] = useState<'grid' | 'gallery'>('grid');

  const categories = [
    'Semua',
    'Heatmap',
    'Treemap',
    'Sankey',
    'Radar',
    'Gauge',
    'Scatter',
    'Calendar Heatmap',
    'Parallel',
    'Other',
  ];

  const options = {
    Treemap: {
      tooltip: { trigger: 'item' },
      series: [{ type: 'treemap', breadcrumb: { show: false },
        data: data.treemap.map(row => ({ name: row.name, value: row.totalSchools })) }],
    },
    Scatter: {
      tooltip: { formatter: (p: { name: string; value: number[] }) => `${p.name} · ${p.value[0]} siswa · ${p.value[1]} guru` },
      xAxis: { name: 'Siswa', nameLocation: 'middle', nameGap: 25 },
      yAxis: { name: 'Guru' },
      series: [{ type: 'scatter', symbolSize: (v: number[]) => Math.max(5, v[2] / 6),
        data: data.scatter.map(row => ({ name: row.name, value: [row.studentCount, row.teacherCount, row.facilitiesScore] })) }],
    },
    Parallel: {
      parallelAxis: ['Sekolah', 'Siswa', 'Guru', 'Kampus'].map((name, dim) => ({ dim, name })),
      parallel: { top: 32, left: 45, right: 45, bottom: 24 },
      tooltip: {},
      series: [{ type: 'parallel', lineStyle: { opacity: 0.5 },
        data: data['parallel-coordinates'].map(row => ({ name: row.name,
          value: [row.totalSchools, row.totalStudents, row.totalTeachers, row.totalUniversities] })) }],
    },
  };

  const graduation = data['graduation-gauge'].find(row =>
    row.metricName === 'national_graduation_rate' && String(row.year) === period);
  const graduationRate = graduation?.value == null ? NaN : Number(graduation.value);
  const charts = [
    { category: 'Heatmap', title: 'Heatmap', detail: 'Riwayat indikator wilayah per tahun belum tersedia.' },
    { category: 'Treemap', title: 'Treemap', detail: 'Jumlah sekolah per provinsi.', option: options.Treemap },
    { category: 'Sankey', title: 'Sankey Diagram', detail: 'Data perpindahan siswa antarjenjang belum tersedia.' },
    { category: 'Radar', title: 'Radar Chart', detail: 'Indikator mutu terverifikasi belum tersedia.' },
    { category: 'Gauge', title: 'Kelulusan Nasional',
      detail: Number.isFinite(graduationRate) ? `Tingkat kelulusan pada ${period} sebesar ${graduationRate.toLocaleString('id-ID')}%.` : `Belum ada indikator kelulusan untuk ${period}.`,
      option: Number.isFinite(graduationRate) ? { series: [{ type: 'gauge', min: 0, max: 100,
        detail: { formatter: '{value}%' }, data: [{ value: graduationRate }] }] } : undefined },
    { category: 'Gauge', title: 'Target Partisipasi Nasional', detail: 'Target partisipasi nasional belum tersedia.' },
    { category: 'Scatter', title: 'Scatter / Bubble Chart', detail: 'Siswa dan guru per sekolah dalam sampel direktori. Ukuran titik mengikuti skor fasilitas.', option: options.Scatter },
    { category: 'Calendar Heatmap', title: 'Calendar Heatmap', detail: 'Riwayat aktivitas harian belum tersedia.' },
    { category: 'Parallel', title: 'Parallel Coordinates', detail: 'Perbandingan total per wilayah.', option: options.Parallel },
    { category: 'Other', title: 'Choropleth Map', detail: 'Batas wilayah dan angka partisipasi provinsi belum tersedia.' },
  ];

  return (
    <div className="space-y-6">
      {/* Universal Page Header */}
      <PageHeader
        title="Advanced Visualization"
        subtitle="Eksplorasi visualisasi data pendidikan menggunakan chart yang lebih kompleks dan interaktif."
        period={period}
        onPeriodChange={setPeriod}
      />

      {/* Filter Category Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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

      <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-6'}>
        {charts.filter(chart => activeCategory === 'Semua' || chart.category === activeCategory).map(chart => (
          <div key={chart.title} className="bg-white border border-[#E5EAF2] rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-bold text-[#0F2942] font-heading">{chart.title}</h4>
            <p className="text-xs text-[#64748B] mt-1">{chart.detail}</p>
            {chart.option && <ReactECharts option={chart.option} style={{ height: 240, width: '100%' }} />}
          </div>
        ))}
      </div>
    </div>
  );
});
