import type { StudyStorage, AnswerRecord } from '../types';

const STORAGE_KEY = 'gken_study_v2';
const CURRENT_VERSION = 1;

export const defaultStorage = (): StudyStorage => ({
  answers: [],
  flags: [],
  version: CURRENT_VERSION,
});

function isAnswerRecord(a: unknown): a is AnswerRecord {
  if (!a || typeof a !== 'object') return false;
  const r = a as Record<string, unknown>;
  return (
    typeof r.questionId === 'string' &&
    typeof r.selectedChoiceId === 'string' &&
    typeof r.isCorrect === 'boolean' &&
    typeof r.answeredAt === 'number'
  );
}

function validate(data: unknown): data is StudyStorage {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  if (typeof d.version !== 'number') return false;
  if (!Array.isArray(d.answers)) return false;
  if (!Array.isArray(d.flags)) return false;
  if (!d.flags.every((f) => typeof f === 'string')) return false;
  return d.answers.every(isAnswerRecord);
}

const StorageService = {
  load(): StudyStorage {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStorage();
      const parsed: unknown = JSON.parse(raw);
      if (!validate(parsed)) return defaultStorage();
      return parsed;
    } catch {
      return defaultStorage();
    }
  },

  save(data: StudyStorage): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // localStorage quota exceeded or unavailable - graceful degradation
    }
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },

  estimateSizeBytes(data: StudyStorage): number {
    return new Blob([JSON.stringify(data)]).size;
  },

  isEmpty(): boolean {
    return localStorage.getItem(STORAGE_KEY) === null;
  },
};

export default StorageService;
