import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StartScreen } from './StartScreen';

describe('F011_StartScreen', () => {
  it('F011_init_showsHeroText', () => {
    render(<StartScreen onStart={vi.fn()} hasHistory={false} onDashboard={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 1, name: /G検定学習支援/ })).toBeInTheDocument();
    expect(screen.getByText(/シラバスに基づく/)).toBeInTheDocument();
  });

  it('F011_init_showsStartCTA', () => {
    render(<StartScreen onStart={vi.fn()} hasHistory={false} onDashboard={vi.fn()} />);
    expect(screen.getByRole('button', { name: /学習をはじめる/ })).toBeInTheDocument();
  });

  it('F011_init_startButton_callsOnStart', async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StartScreen onStart={onStart} hasHistory={false} onDashboard={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /学習をはじめる/ }));
    expect(onStart).toHaveBeenCalledOnce();
  });

  it('F011_noHistory_doesNotShowDashboardLink', () => {
    render(<StartScreen onStart={vi.fn()} hasHistory={false} onDashboard={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /ダッシュボード/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/ダッシュボード/)).not.toBeInTheDocument();
  });

  it('F011_hasHistory_showsDashboardCTA', () => {
    render(<StartScreen onStart={vi.fn()} hasHistory={true} onDashboard={vi.fn()} />);
    expect(screen.getByRole('button', { name: /ダッシュボードを見る/ })).toBeInTheDocument();
  });

  it('F011_hasHistory_dashboardButton_callsOnDashboard', async () => {
    const onDashboard = vi.fn();
    const user = userEvent.setup();
    render(<StartScreen onStart={vi.fn()} hasHistory={true} onDashboard={onDashboard} />);
    await user.click(screen.getByRole('button', { name: /ダッシュボードを見る/ }));
    expect(onDashboard).toHaveBeenCalledOnce();
  });

  it('F011_hasHistory_stillShowsStartCTA', () => {
    render(<StartScreen onStart={vi.fn()} hasHistory={true} onDashboard={vi.fn()} />);
    expect(screen.getByRole('button', { name: /学習をはじめる/ })).toBeInTheDocument();
  });
});
