import React from 'react';
import { renderDashboard as render } from '../../test/renderDashboard';
import { screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { DataStatusPage } from './DataStatusPage';

// Mock react-router-dom useOutletContext
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => ({
      period: '2026',
      setPeriod: vi.fn(),
    }),
  };
});

// Mock ResponsiveContainer for recharts
vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: any) => (
      <div style={{ width: 300, height: 200 }}>{children}</div>
    ),
  };
});

describe('DataStatusPage Component', () => {
  it('shows health and source totals, then displays data from each tab', () => {
    render(<MemoryRouter><DataStatusPage /></MemoryRouter>);
    expect(screen.getByText('API EduAtlas · ok')).toBeInTheDocument();
    expect(screen.getByText('Sumber aktif')).toHaveTextContent('1');
    for (const [tab, text] of [
      ['Data Status', 'Direktori · Aktif'], ['Data Quality', 'Baris diterima 15'],
      ['System Logs', 'Riwayat log sistem belum tersedia.'],
      ['Webhook & Integration', 'Riwayat pengiriman webhook belum tersedia.'],
      ['Environment', 'EduAtlas Demo Dataset · 2026 · 1 · 2026-01-20'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: tab }));
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('filters import records and shows the selected row details', () => {
    render(<MemoryRouter><DataStatusPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Update History' }));
    const input = screen.getByPlaceholderText('Cari sumber');
    fireEvent.change(input, { target: { value: 'Kampus' } });
    expect(screen.queryByText(/Sekolah · Selesai/)).toBeNull();
    fireEvent.change(input, { target: { value: 'Sekolah' } });
    fireEvent.click(screen.getByText(/Sekolah · Selesai/));
    expect(screen.getByText('Dibaca 16 · Diterima 15 · Ditolak 1')).toBeVisible();
  });
});
