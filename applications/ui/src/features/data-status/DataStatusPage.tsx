import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { getData, getCards, withData } from '../../hooks/useDashboard';

export type StatusTab =
  | 'API Status'
  | 'Data Status'
  | 'Data Quality'
  | 'Update History'
  | 'System Logs'
  | 'Webhook & Integration'
  | 'Environment';


type Source = { id: string; name: string; provider: string; sourceType: string; isEnabled: boolean };
type Import = { id: string; source: string; status: string; startedAt: string; rowsRead: number; rowsAccepted: number; rowsRejected: number; errorMessage: string };
type StatusData = {
  'data-sources': Source[];
  'import-history': Import[];
  'snapshot-info': { source: string; period: string; snapshotDate: string; version: string }[];
  'source-summary': { value: number };
  'import-summary': { value: number };
};
const tabs: StatusTab[] = ['API Status', 'Data Status', 'Data Quality', 'Update History', 'System Logs', 'Webhook & Integration', 'Environment'];
const loadStatus = async () => {
  const [cards, health] = await Promise.all([getCards<StatusData>('data-status'), getData<{ status: string }>('/health')]);
  return { cards, health };
};

export const DataStatusPage = withData('status', loadStatus, ({ data: { cards, health } }) => {
  const [activeTab, setActiveTab] = useState<StatusTab>('API Status');
  const [search, setSearch] = useState('');
  const imports = cards['import-history'];
  const snapshot = cards['snapshot-info'][0];
  const items = imports.filter(item => item.source.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <PageHeader title="API & Data Status" subtitle="Status layanan dan riwayat impor EduAtlas." />
      <div className="flex gap-2 flex-wrap">
        {tabs.map(tab => <button key={tab} onClick={() => setActiveTab(tab)}
          className={`px-4 py-2 rounded-xl font-semibold text-xs ${tab === activeTab ? 'bg-[#0F2942] text-white' : 'border text-[#526579]'}`}>
          {tab}
        </button>)}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 border rounded-xl">Sumber aktif <strong>{cards['source-summary'].value}</strong></div>
        <div className="p-4 border rounded-xl">Impor selesai <strong>{cards['import-summary'].value}</strong></div>
      </div>
      {activeTab === 'API Status' && (
        <div className="p-4 border rounded-xl">
          <h3 className="font-bold">API EduAtlas · {health.status ?? 'Terhubung'}</h3>
          <p className="text-sm mt-2">Riwayat uptime dan waktu respons belum tersedia.</p>
        </div>
      )}
      {activeTab === 'Data Status' && cards['data-sources'].map(row => (
        <div className="border rounded-xl p-4" key={row.id}>
          <h3 className="font-semibold">{row.name} · {row.isEnabled ? 'Aktif' : 'Nonaktif'}</h3>
          <p className="text-xs">{row.provider} · {row.sourceType}</p>
        </div>
      ))}
      {activeTab === 'Data Quality' && (
        <div className="border rounded-xl p-4">
          <p>Baris diterima {imports.reduce((sum, row) => sum + row.rowsAccepted, 0).toLocaleString('id-ID')}</p>
          <p>Baris ditolak {imports.reduce((sum, row) => sum + row.rowsRejected, 0).toLocaleString('id-ID')}</p>
          <p className="text-xs mt-3">Hasil pemeriksaan kualitas tambahan belum tersedia.</p>
        </div>
      )}
      {activeTab === 'Update History' && (
        <div className="space-y-3">
          <input placeholder="Cari sumber" value={search} onChange={e => setSearch(e.target.value)} className="border p-2 rounded-lg" />
          {items.map(row => <details key={row.id} className="p-4 border rounded-xl">
            <summary className="font-semibold cursor-pointer">{row.source} · {row.status} · {new Date(row.startedAt).toLocaleString('id-ID')}</summary>
            <p>Dibaca {row.rowsRead} · Diterima {row.rowsAccepted} · Ditolak {row.rowsRejected}</p>
            {row.errorMessage && <p>{row.errorMessage}</p>}
          </details>)}
        </div>
      )}
      {activeTab === 'Environment' && snapshot && <p>{snapshot.source} · {snapshot.period} · {snapshot.version} · {snapshot.snapshotDate}</p>}
      {activeTab === 'System Logs' && <p>Riwayat log sistem belum tersedia.</p>}
      {activeTab === 'Webhook & Integration' && <p>Riwayat pengiriman webhook belum tersedia.</p>}
    </div>
  );
});
