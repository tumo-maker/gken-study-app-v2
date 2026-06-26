export type QuestionCategory =
  | 'ai-basics'
  | 'ml-methods'
  | 'dl-overview'
  | 'dl-methods'
  | 'dl-applications'
  | 'ai-development'
  | 'law-ethics'
  | 'math-stats';

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  'ai-basics': 'AI基礎',
  'ml-methods': '機械学習手法',
  'dl-overview': 'ディープラーニング概要',
  'dl-methods': 'ディープラーニング手法',
  'dl-applications': 'ディープラーニング応用',
  'ai-development': 'AIの開発・運用',
  'law-ethics': '法律・倫理・社会',
  'math-stats': '数理・統計',
};

export const ALL_CATEGORIES: QuestionCategory[] = [
  'ai-basics',
  'ml-methods',
  'dl-overview',
  'dl-methods',
  'dl-applications',
  'ai-development',
  'law-ethics',
  'math-stats',
];

export type QuestionFormat = 'single' | 'truefalse';

export interface Choice {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  category: QuestionCategory;
  format: QuestionFormat;
  text: string;
  choices: Choice[];
  correct_choice_id: string;
  explanation: string;
  syllabus_ref: string;
  basis_summary: string;
  verification_status: 'self_checked' | 'cross_checked';
}

export interface AnswerRecord {
  questionId: string;
  selectedChoiceId: string;
  isCorrect: boolean;
  answeredAt: number;
}

export interface StudyStorage {
  answers: AnswerRecord[];
  flags: string[];
  version: number;
}

export type SessionMode = 'study' | 'review' | 'exam';

export interface SessionSummary {
  mode: SessionMode;
  questions: Question[];
  answers: Record<string, string>;
  startedAt: number;
  endedAt: number;
  timedOut: boolean;
}

export interface CategoryStats {
  category: QuestionCategory;
  total: number;
  correct: number;
  rate: number;
}

export interface AppState {
  storage: StudyStorage;
  session: SessionSummary | null;
}

export type AppAction =
  | { type: 'LOAD_STORAGE'; payload: StudyStorage }
  | { type: 'RECORD_ANSWER'; payload: AnswerRecord }
  | { type: 'TOGGLE_FLAG'; payload: string }
  | { type: 'START_SESSION'; payload: SessionSummary }
  | { type: 'END_SESSION'; payload: SessionSummary }
  | { type: 'CLEAR_STORAGE' };
