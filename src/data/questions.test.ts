import { describe, it, expect } from 'vitest';
import type { Question } from '../types';
import { ALL_CATEGORIES } from '../types';
import questionsRaw from './questions.json';

const questions = questionsRaw as Question[];

describe('C001_questions_dataFile', () => {
  it('C001_questions_count_atLeast150', () => {
    expect(questions.length).toBeGreaterThanOrEqual(150);
  });

  it('C001_questions_allCrossChecked', () => {
    const nonCC = questions.filter((q) => q.verification_status !== 'cross_checked');
    expect(nonCC).toHaveLength(0);
  });

  it('C001_questions_allHaveSyllabusRef', () => {
    const missing = questions.filter((q) => !q.syllabus_ref || q.syllabus_ref.trim() === '');
    expect(missing).toHaveLength(0);
  });

  it('C001_questions_allHaveBasisSummary', () => {
    const missing = questions.filter((q) => !q.basis_summary || q.basis_summary.trim() === '');
    expect(missing).toHaveLength(0);
  });

  it('C001_questions_allCategoriesRepresented', () => {
    const presented = new Set(questions.map((q) => q.category));
    for (const cat of ALL_CATEGORIES) {
      expect(presented.has(cat), `category ${cat} missing`).toBe(true);
    }
  });

  it('C001_questions_categoryBalance_within20pct', () => {
    const expected = questions.length / ALL_CATEGORIES.length;
    const counts: Record<string, number> = {};
    for (const q of questions) {
      counts[q.category] = (counts[q.category] ?? 0) + 1;
    }
    for (const [cat, count] of Object.entries(counts)) {
      expect(count, `${cat} imbalanced: ${count} vs expected ~${expected}`).toBeGreaterThanOrEqual(
        expected * 0.8,
      );
      expect(count, `${cat} imbalanced: ${count} vs expected ~${expected}`).toBeLessThanOrEqual(
        expected * 1.2,
      );
    }
  });

  it('C001_questions_noHtmlEntities', () => {
    const htmlEntityPattern = /&[a-zA-Z]+;/;
    const withEntities = questions.filter(
      (q) =>
        htmlEntityPattern.test(q.text) ||
        htmlEntityPattern.test(q.explanation) ||
        htmlEntityPattern.test(q.syllabus_ref) ||
        q.choices.some((c) => htmlEntityPattern.test(c.text)),
    );
    expect(withEntities.map((q) => q.id)).toHaveLength(0);
  });

  it('C001_questions_uniqueIds', () => {
    const ids = questions.map((q) => q.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it('C001_questions_correctChoiceIdExistsInChoices', () => {
    const invalid = questions.filter(
      (q) => !q.choices.some((c) => c.id === q.correct_choice_id),
    );
    expect(invalid.map((q) => q.id)).toHaveLength(0);
  });
});
