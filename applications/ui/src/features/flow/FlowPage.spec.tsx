import React from 'react';
import { renderDashboard as render } from '../../test/renderDashboard';
import { screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { FlowPage } from './FlowPage';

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

vi.mock('echarts-for-react', () => ({ default: () => <div data-testid="graph" /> }));

describe('FlowPage Component', () => {
  it('shows the network, project totals and links from the API', () => {
    render(<MemoryRouter><FlowPage /></MemoryRouter>);
    expect(screen.getByText('1 kemitraan aktif · 3 proyek')).toBeInTheDocument();
    expect(screen.getByTestId('graph')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Kampus A · Mitra B'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Industri · Aktif · 3 proyek');
    fireEvent.click(screen.getByText('Tutup'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('filters the network and describes missing data when switching tabs', () => {
    render(<MemoryRouter><FlowPage /></MemoryRouter>);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Sekolah' } });
    expect(screen.queryByTestId('graph')).toBeNull();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Mitra' } });
    expect(screen.getByTestId('graph')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Education Flow'));
    expect(screen.getByRole('status')).toHaveTextContent('Data aliran siswa antarjenjang belum tersedia');
  });
});
