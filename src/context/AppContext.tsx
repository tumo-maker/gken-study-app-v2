import { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { AppState, AppAction, StudyStorage, AnswerRecord } from '../types';
import StorageService, { defaultStorage } from '../services/StorageService';

// lazy initializer: localStorage を初回レンダー前に同期読み込みして flash を防ぐ
const initState = (): AppState => ({
  storage: StorageService.load(),
  session: null,
});

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'LOAD_STORAGE':
      return { ...state, storage: action.payload };

    case 'RECORD_ANSWER': {
      const newStorage: StudyStorage = {
        ...state.storage,
        answers: [...state.storage.answers, action.payload],
      };
      StorageService.save(newStorage);
      return { ...state, storage: newStorage };
    }

    case 'TOGGLE_FLAG': {
      const flags = state.storage.flags.includes(action.payload)
        ? state.storage.flags.filter((f) => f !== action.payload)
        : [...state.storage.flags, action.payload];
      const newStorage: StudyStorage = { ...state.storage, flags };
      StorageService.save(newStorage);
      return { ...state, storage: newStorage };
    }

    case 'START_SESSION':
      return { ...state, session: action.payload };

    case 'END_SESSION': {
      const newAnswers: AnswerRecord[] = Object.entries(action.payload.answers).map(
        ([questionId, selectedChoiceId]) => {
          const question = action.payload.questions.find((q) => q.id === questionId);
          return {
            questionId,
            selectedChoiceId,
            isCorrect: question?.correct_choice_id === selectedChoiceId,
            answeredAt: action.payload.endedAt,
          };
        },
      );
      const newStorage: StudyStorage = {
        ...state.storage,
        answers: [...state.storage.answers, ...newAnswers],
      };
      StorageService.save(newStorage);
      return { ...state, storage: newStorage, session: action.payload };
    }

    case 'CLEAR_STORAGE': {
      StorageService.clear();
      return { ...state, storage: defaultStorage(), session: null };
    }

    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, initState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
