import type { Question } from '../../types';

export const mockQuestions: Question[] = [
  {
    id: 'q-001',
    category: 'ai-basics',
    format: 'single',
    text: 'テスト用問題A（AI基礎）',
    choices: [
      { id: 'a', text: '選択肢A（正解）' },
      { id: 'b', text: '選択肢B' },
      { id: 'c', text: '選択肢C' },
      { id: 'd', text: '選択肢D' },
    ],
    correct_choice_id: 'a',
    explanation: 'テスト用解説。',
    syllabus_ref: '1.1',
    basis_summary: 'テスト根拠。',
    verification_status: 'cross_checked',
  },
  {
    id: 'q-002',
    category: 'ml-methods',
    format: 'single',
    text: 'テスト用問題B（機械学習）',
    choices: [
      { id: 'a', text: '選択肢A' },
      { id: 'b', text: '選択肢B（正解）' },
      { id: 'c', text: '選択肢C' },
      { id: 'd', text: '選択肢D' },
    ],
    correct_choice_id: 'b',
    explanation: 'テスト用解説。',
    syllabus_ref: '2.1',
    basis_summary: 'テスト根拠。',
    verification_status: 'cross_checked',
  },
  {
    id: 'q-003',
    category: 'ai-basics',
    format: 'truefalse',
    text: 'テスト用問題C（AI基礎・T/F）',
    choices: [
      { id: 'true', text: '正しい' },
      { id: 'false', text: '誤り' },
    ],
    correct_choice_id: 'true',
    explanation: 'テスト用解説。',
    syllabus_ref: '1.2',
    basis_summary: 'テスト根拠。',
    verification_status: 'cross_checked',
  },
  {
    id: 'q-004',
    category: 'dl-methods',
    format: 'single',
    text: 'テスト用問題D（DL手法）',
    choices: [
      { id: 'a', text: '選択肢A' },
      { id: 'b', text: '選択肢B' },
      { id: 'c', text: '選択肢C（正解）' },
      { id: 'd', text: '選択肢D' },
    ],
    correct_choice_id: 'c',
    explanation: 'テスト用解説。',
    syllabus_ref: '4.1',
    basis_summary: 'テスト根拠。',
    verification_status: 'self_checked',
  },
  {
    id: 'q-005',
    category: 'math-stats',
    format: 'single',
    text: 'テスト用問題E（数理・統計）',
    choices: [
      { id: 'a', text: '選択肢A' },
      { id: 'b', text: '選択肢B' },
      { id: 'c', text: '選択肢C' },
      { id: 'd', text: '選択肢D（正解）' },
    ],
    correct_choice_id: 'd',
    explanation: 'テスト用解説。',
    syllabus_ref: '8.1',
    basis_summary: 'テスト根拠。',
    verification_status: 'cross_checked',
  },
];

/** cross_checked のみ（q-001, q-002, q-003, q-005） */
export const crossCheckedQuestions = mockQuestions.filter(
  (q) => q.verification_status === 'cross_checked',
);
