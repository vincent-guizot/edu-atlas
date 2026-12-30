import React from 'react';
import { renderDashboard as render } from '../../test/renderDashboard';
import { screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PageHeader } from './PageHeader';

describe('PageHeader Component', () => {
  it('should render title, subtitle, and snapshot information strip', () => {
    render(
      <PageHeader
        title="Overview Dashboard"
        subtitle="Analitik komprehensif metrik pendidikan Indonesia"
      />,
    );

    expect(screen.getByText('Overview Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Analitik komprehensif metrik pendidikan Indonesia')).toBeInTheDocument();
    expect(screen.getByText(/Snapshot:/i)).toBeInTheDocument();
    expect(screen.getByText('Demo Data')).toBeInTheDocument();
  });

  it('should render snapshot metadata and user account info', () => {
    render(
      <PageHeader
        title="Overview Dashboard"
        subtitle="Subtitle"
        period="2026"
      />,
    );

    expect(screen.getByText(/Periode:\s*2026/i)).toBeInTheDocument();
    expect(screen.getByText(/EduAtlas Demo Dataset/i)).toBeInTheDocument();
    expect(screen.getByText('PS')).toBeInTheDocument();
    expect(screen.getByText('Lord Percival Sterling')).toBeInTheDocument();
  });

  it('should show the snapshot period and children', () => {
    render(
      <PageHeader
        title="Overview Dashboard"
        subtitle="Subtitle"
        period="2025"
      >
        <div data-testid="header-extra">Custom Controls</div>
      </PageHeader>,
    );

    expect(screen.getByText(/Periode:\s*2026/i)).toBeInTheDocument();
    expect(screen.getByTestId('header-extra')).toBeInTheDocument();
  });
});
