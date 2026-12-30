import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { getCards, withData, distribution } from '../../hooks/useDashboard';
import ReactECharts from 'echarts-for-react';

type Link = { id: string; university: string; partnerName: string; partnerType: string; projectCount: number; status: string };
type FlowData = { 'institution-links': Link[]; 'partnership-summary': { value: number; secondaryValue: number } };

const tabs = ['Education Flow', 'Institution Network', 'Collaboration Network', 'Student Pathway',
  'Teacher Mobility', 'Program Dependency', 'Other'];
const unavailable: Record<string, string> = {
  'Education Flow': 'Data aliran siswa antarjenjang belum tersedia.',
  'Student Pathway': 'Data perpindahan siswa antarinstansi belum tersedia.',
  'Teacher Mobility': 'Riwayat perpindahan guru belum tersedia.',
  'Program Dependency': 'Relasi antarprogram belum tersedia.',
  Other: 'Belum ada data jaringan tambahan.',
};

export const FlowPage = withData('flow', () => getCards<FlowData>('flow'), ({ data }) => {
  const [activeTab, setActiveTab] = useState('Institution Network');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Link>();
  const links = data['institution-links'].filter(row =>
    [row.university, row.partnerName, row.partnerType].some(str => str.toLowerCase().includes(search.toLowerCase())));
  const names = [...new Set(links.flatMap(row => [row.university, row.partnerName]))];
  const groups = distribution([...new Set(links.map(row => row.partnerType))].map(name => ({
    name, value: links.filter(row => row.partnerType === name).length,
  })));
  const summary = data['partnership-summary'];

  return (
    <div className="space-y-6">
      <PageHeader title="Flow & Network" subtitle="Kemitraan institusi pendidikan dan jumlah proyek." />
      <div className="flex gap-2 flex-wrap">
        {tabs.map(tab => <button key={tab} onClick={() => setActiveTab(tab)}
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${activeTab === tab ? 'bg-[#0F2942] text-white' : 'border text-[#526579]'}`}>
          {tab}
        </button>)}
      </div>
      {unavailable[activeTab] ? <p role="status">{unavailable[activeTab]}</p> : (
        <>
          <div className="flex items-center justify-between gap-4">
            <div className="font-bold text-[#153B66]">{summary.value} kemitraan aktif · {summary.secondaryValue} proyek</div>
            <input className="border rounded-xl p-2 text-sm" placeholder="Cari institusi atau mitra" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          {links.length ? <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border p-4">
              <h3 className="font-semibold">Jaringan institusi</h3>
              <ReactECharts option={{ tooltip: {}, series: [{ type: 'graph', layout: 'circular', roam: true,
                label: { show: true, position: 'bottom' }, data: names.map(name => ({ name, symbolSize: 22 })),
                links: links.map(row => ({ source: row.university, target: row.partnerName, value: row.projectCount })),
              }] }} style={{ height: 290 }} />
            </div>
            <div className="rounded-xl border p-4">
              <h3 className="font-semibold">Jenis hubungan</h3>
              {groups.map(group => <div key={group.name} className="mt-4 text-sm">
                {group.name} · {group.value} ({group.percent})
                <div className="h-2 rounded mt-2" style={{ width: group.percent.replace(',', '.'), backgroundColor: group.color }} />
              </div>)}
            </div>
          </div> : <p>Belum ada kemitraan yang sesuai.</p>}
          <div className="space-y-2">
            {links.map(item => <button key={item.id} onClick={() => setSelected(item)}
              className="w-full flex items-center justify-between border rounded-xl px-4 py-3 text-sm">
              <span>{item.university} · {item.partnerName}</span><strong>{item.projectCount} proyek</strong>
            </button>)}
          </div>
          {selected && <div role="dialog" className="border rounded-xl p-4">
            <h3>{selected.university} · {selected.partnerName}</h3>
            <p>{selected.partnerType} · {selected.status} · {selected.projectCount} proyek</p>
            <button onClick={() => setSelected(undefined)}>Tutup</button>
          </div>}
        </>
      )}
    </div>
  );
});
