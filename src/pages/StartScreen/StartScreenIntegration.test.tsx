import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider, useApp } from '../../context/AppContext';
import StorageService from '../../services/StorageService';

function StartScreenHasHistoryProbe() {
  const { state } = useApp();
  const hasHistory = state.storage.answers.length > 0;
  return (
    <div>
      {hasHistory && <button>ダッシュボードを見る</button>}
      <button>学習をはじめる</button>
    </div>
  );
}

describe('F011_StartScreen_integration', () => {
  it('F011_integration_noLocalStorage_noDashboardButton', () => {
    localStorage.clear();
    render(
      <MemoryRouter>
        <AppProvider>
          <StartScreenHasHistoryProbe />
        </AppProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: /ダッシュボードを見る/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /学習をはじめる/ })).toBeInTheDocument();
  });

  it('F011_integration_withLocalStorageAnswers_showsDashboardButton', () => {
    StorageService.save({
      version: 1,
      answers: [
        { questionId: 'q-001', selectedChoiceId: 'a', isCorrect: true, answeredAt: 1000 },
      ],
      flags: [],
    });
    render(
      <MemoryRouter>
        <AppProvider>
          <StartScreenHasHistoryProbe />
        </AppProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /ダッシュボードを見る/ })).toBeInTheDocument();
  });
});
