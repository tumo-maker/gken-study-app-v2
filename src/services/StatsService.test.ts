import { describe, it, expect } from 'vitest';
import StatsService from './StatsService';
import { mockQuestions } from '../test/fixtures/questions';
import type { AnswerRecord } from '../types';

const makeAnswer = (
  questionId: string,
  isCorrect: boolean,
  answeredAt: number,
): AnswerRecord => ({
  questionId,
  selectedChoiceId: isCorrect ? 'a' : 'b',
  isCorrect,
  answeredAt,
});

describe('F005_StatsService_getLatestAnswers', () => {
  it('F005_getLatest_singleAnswer_returnsIt', () => {
    const answers = [makeAnswer('q-001', true, 1000)];
    const result = StatsService.getLatestAnswers(answers);
    expect(result).toHaveLength(1);
    expect(result[0].questionId).toBe('q-001');
  });

  it('F005_getLatest_multipleForSameQuestion_returnsNewest', () => {
    const answers = [
      makeAnswer('q-001', false, 1000),
      makeAnswer('q-001', true, 2000),
      makeAnswer('q-001', false, 500),
    ];
    const result = StatsService.getLatestAnswers(answers);
    expect(result).toHaveLength(1);
    expect(result[0].isCorrect).toBe(true);
    expect(result[0].answeredAt).toBe(2000);
  });

  it('F005_getLatest_differentQuestions_returnsAll', () => {
    const answers = [makeAnswer('q-001', true, 1000), makeAnswer('q-002', false, 2000)];
    const result = StatsService.getLatestAnswers(answers);
    expect(result).toHaveLength(2);
  });

  it('F005_getLatest_empty_returnsEmpty', () => {
    expect(StatsService.getLatestAnswers([])).toHaveLength(0);
  });
});

describe('F012_StatsService_getCategoryStats', () => {
  it('F012_getCategoryStats_groupsByCategory', () => {
    const answers = [
      makeAnswer('q-001', true, 1000),  // ai-basics
      makeAnswer('q-003', true, 2000),  // ai-basics
      makeAnswer('q-002', false, 3000), // ml-methods
    ];
    const result = StatsService.getCategoryStats(answers, mockQuestions);
    const aiBasics = result.find((s) => s.category === 'ai-basics');
    const mlMethods = result.find((s) => s.category === 'ml-methods');
    expect(aiBasics?.total).toBe(2);
    expect(aiBasics?.correct).toBe(2);
    expect(mlMethods?.total).toBe(1);
    expect(mlMethods?.correct).toBe(0);
  });

  it('F012_getCategoryStats_sortsByRateAscending', () => {
    const answers = [
      makeAnswer('q-001', false, 1000), // ai-basics rate=0
      makeAnswer('q-002', true, 2000),  // ml-methods rate=1
    ];
    const result = StatsService.getCategoryStats(answers, mockQuestions);
    expect(result[0].rate).toBeLessThanOrEqual(result[result.length - 1].rate);
  });

  it('F012_getCategoryStats_usesLatestAnswerPerQuestion', () => {
    const answers = [
      makeAnswer('q-001', false, 1000),
      makeAnswer('q-001', true, 2000),
    ];
    const result = StatsService.getCategoryStats(answers, mockQuestions);
    const aiBasics = result.find((s) => s.category === 'ai-basics');
    expect(aiBasics?.correct).toBe(1);
    expect(aiBasics?.total).toBe(1);
  });

  it('F012_getCategoryStats_ignoresUnknownQuestions', () => {
    // 未知IDへの回答は集計に影響せず、全8分野が total=0 で返る
    const answers = [makeAnswer('q-unknown', true, 1000)];
    const result = StatsService.getCategoryStats(answers, mockQuestions);
    expect(result).toHaveLength(8);
    expect(result.every((s) => s.total === 0)).toBe(true);
  });

  it('F012_getCategoryStats_unstudiedCategoriesAreLast', () => {
    // q-001 (ai-basics) のみ回答 → 未解答カテゴリが回答済みカテゴリより後ろにまとまること
    const answers = [makeAnswer('q-001', true, 1000)];
    const result = StatsService.getCategoryStats(answers, mockQuestions);

    const lastStudiedIdx = result.map((s) => s.total > 0).lastIndexOf(true);
    const firstUnstudiedIdx = result.findIndex((s) => s.total === 0);

    // 少なくとも1件ずつ存在することを前提確認
    expect(lastStudiedIdx).toBeGreaterThanOrEqual(0);
    expect(firstUnstudiedIdx).toBeGreaterThanOrEqual(0);
    // 未解答カテゴリは回答済みカテゴリより後ろ
    expect(firstUnstudiedIdx).toBeGreaterThan(lastStudiedIdx);
  });
});

describe('F005_StatsService_getTotalRate', () => {
  it('F005_getTotalRate_empty_returnsZero', () => {
    expect(StatsService.getTotalRate([])).toBe(0);
  });

  it('F005_getTotalRate_allCorrect_returnsOne', () => {
    const answers = [makeAnswer('q-001', true, 1000), makeAnswer('q-002', true, 2000)];
    expect(StatsService.getTotalRate(answers)).toBe(1);
  });

  it('F005_getTotalRate_halfCorrect_returnsHalf', () => {
    const answers = [makeAnswer('q-001', true, 1000), makeAnswer('q-002', false, 2000)];
    expect(StatsService.getTotalRate(answers)).toBe(0.5);
  });

  it('F005_getTotalRate_usesLatestAnswerPerQuestion', () => {
    const answers = [
      makeAnswer('q-001', false, 1000),
      makeAnswer('q-001', true, 2000),
    ];
    expect(StatsService.getTotalRate(answers)).toBe(1);
  });
});
