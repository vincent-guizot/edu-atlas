import React from 'react';
import { renderDashboard as render } from '../../test/renderDashboard';
import { screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { TimelinePage } from './TimelinePage';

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

describe('TimelinePage Component', () => {
  it('renders the programs and available summary data', () => {
    render(<MemoryRouter><TimelinePage /></MemoryRouter>);
    expect(screen.getByText('Timeline Program Nasional 2026')).toBeInTheDocument();
    expect(screen.getByTitle(/Sosialisasi PPDB/)).toBeInTheDocument();
    expect(screen.getByText('Ringkasan Program')).toBeInTheDocument();
    expect(screen.getByText('Belum ada milestone yang terhubung ke program.')).toBeInTheDocument();
  });

  it('should switch between Gantt View, Timeline View, and List View', () => {
    render(
      <MemoryRouter>
        <TimelinePage />
      </MemoryRouter>,
    );

    // Switch to Timeline View
    const timelineViewBtn = screen.getByRole('button', { name: 'Timeline View' });
    fireEvent.click(timelineViewBtn);
    expect(screen.getByText('Roadmap Pelaksanaan Kegiatan 2026')).toBeInTheDocument();
    expect(screen.getByText('2 Tahapan Terjadwal')).toBeInTheDocument();

    // Switch to List View
    const listViewBtn = screen.getByRole('button', { name: 'List View' });
    fireEvent.click(listViewBtn);
    expect(screen.getByText('Daftar Hierarki Program & Kegiatan')).toBeInTheDocument();
    expect(screen.getByText('2 program')).toBeInTheDocument();

    // Switch back to Gantt View
    const ganttViewBtn = screen.getByRole('button', { name: 'Gantt View' });
    fireEvent.click(ganttViewBtn);
    expect(screen.getByText('Tahun 2026')).toBeInTheDocument();
  });

  it('should open and close the modal when clicking a Gantt bar or activity', () => {
    render(
      <MemoryRouter>
        <TimelinePage />
      </MemoryRouter>,
    );

    // Click on a Gantt bar or subtask
    const subtask = screen.getByTitle(/Sosialisasi PPDB/i);
    expect(subtask).toBeInTheDocument();
    fireEvent.click(subtask);

    // Modal should open
    expect(screen.getByText('Detail Kegiatan Timeline & Gantt')).toBeInTheDocument();
    expect(screen.getByText('Progres Pelaksanaan')).toBeInTheDocument();
    expect(screen.getAllByText('100%').length).toBeGreaterThanOrEqual(1);

    // Close modal
    const closeBtn = screen.getByRole('button', { name: 'Tutup' });
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Detail Kegiatan Timeline & Gantt')).not.toBeInTheDocument();
  });

  it('filters program rows and updates the category summary', () => {
    render(<MemoryRouter><TimelinePage /></MemoryRouter>);
    fireEvent.change(screen.getByPlaceholderText('Cari kegiatan...'), { target: { value: 'Literasi' } });
    expect(screen.getAllByTestId('activity-row')).toHaveLength(1);
    expect(screen.getByTestId('activity-row')).toHaveTextContent('Literasi');
    fireEvent.change(screen.getByDisplayValue('Semua Program'), { target: { value: 'Belajar' } });
    expect(screen.getByDisplayValue('Belajar')).toBeInTheDocument();
  });

  it('should render Grafik section and switch between chart modes', () => {
    render(
      <MemoryRouter>
        <TimelinePage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Grafik & Analisis Timeline')).toBeInTheDocument();
    expect(screen.getByText(/Puncak: 2 program/i)).toBeInTheDocument();

    // Find chart mode select dropdown
    const chartSelect = screen.getByDisplayValue('Beban Bulanan (Peak Activity)');
    expect(chartSelect).toBeInTheDocument();

    // Switch to Kurva-S Progres
    fireEvent.change(chartSelect, { target: { value: 'Kurva-S Progres' } });
    expect(screen.getByText(/Riwayat progres bulanan belum tersedia/i)).toBeInTheDocument();

    // Switch to Alokasi Durasi
    fireEvent.change(chartSelect, { target: { value: 'Alokasi Durasi' } });
    expect(screen.getByText(/Alokasi total hari operasional per program/i)).toBeInTheDocument();
    expect(screen.getByText(/Total 41 hari/i)).toBeInTheDocument();
  });
});
