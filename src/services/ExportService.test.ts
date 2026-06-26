import { describe, it, expect } from 'vitest';
import ExportService from './ExportService';
import type { StudyStorage } from '../types';

const mockStorage: StudyStorage = {
  answers: [
    { questionId: 'q-ab-001', isCorrect: true, selectedChoiceId: 'a', answeredAt: 1700000000000 },
    { questionId: 'q-ml-001', isCorrect: false, selectedChoiceId: 'b', answeredAt: 1700000001000 },
  ],
  flags: ['q-ml-001'],
  version: 1,
};

describe('F010_ExportService_JSON', () => {
  it('F010_ExportService_toJSON_containsAnswers', () => {
    const json = ExportService.toJSON(mockStorage);
    const data = JSON.parse(json);
    expect(data.answers).toHaveLength(2);
    expect(data.answers[0].questionId).toBe('q-ab-001');
    expect(data.answers[0].isCorrect).toBe(true);
    expect(data.answers[0].answeredAt).toBe(1700000000000);
  });

  it('F010_ExportService_toJSON_containsFlags', () => {
    const json = ExportService.toJSON(mockStorage);
    const data = JSON.parse(json);
    expect(data.flags).toContain('q-ml-001');
  });

  it('F010_ExportService_toJSON_noPersonalInfo', () => {
    const json = ExportService.toJSON(mockStorage);
    expect(json).not.toMatch(/name|email|address|phone|氏名|メール|個人/i);
    expect(json).not.toContain('selectedChoiceId');
  });

  it('F010_ExportService_toJSON_isValidJSON', () => {
    expect(() => JSON.parse(ExportService.toJSON(mockStorage))).not.toThrow();
  });
});

describe('F010_ExportService_CSV', () => {
  it('F010_ExportService_toCSV_containsHeader', () => {
    const csv = ExportService.toCSV(mockStorage);
    const firstLine = csv.split('\n')[0];
    expect(firstLine).toContain('questionId');
    expect(firstLine).toContain('isCorrect');
    expect(firstLine).toContain('answeredAt');
  });

  it('F010_ExportService_toCSV_headerIsExact', () => {
    // 列の追加・削除・順序変更を検知するための完全一致確認
    const csv = ExportService.toCSV(mockStorage);
    const firstLine = csv.split('\n')[0];
    expect(firstLine).toBe('questionId,isCorrect,answeredAt,isFlagged');
  });

  it('F010_ExportService_toCSV_containsAnswerRow', () => {
    const csv = ExportService.toCSV(mockStorage);
    expect(csv).toContain('q-ab-001');
    expect(csv).toContain('q-ml-001');
  });

  it('F010_ExportService_toCSV_flaggedColumnReflectsFlags', () => {
    const csv = ExportService.toCSV(mockStorage);
    const lines = csv.split('\n');
    const mlRow = lines.find((l) => l.includes('q-ml-001'));
    expect(mlRow).toContain('true');
    const abRow = lines.find((l) => l.includes('q-ab-001'));
    expect(abRow).toContain('false');
  });

  it('F010_ExportService_toCSV_noPersonalInfo', () => {
    const csv = ExportService.toCSV(mockStorage);
    expect(csv).not.toMatch(/name|email|address|phone|氏名|メール/i);
    expect(csv).not.toContain('selectedChoiceId');
  });
});
