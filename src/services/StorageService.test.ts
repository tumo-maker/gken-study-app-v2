import { describe, it, expect, beforeEach } from 'vitest';
import StorageService, { defaultStorage } from './StorageService';
import type { StudyStorage } from '../types';

const validStorage: StudyStorage = {
  version: 1,
  answers: [
    {
      questionId: 'q-001',
      selectedChoiceId: 'a',
      isCorrect: true,
      answeredAt: 1000,
    },
  ],
  flags: ['q-002'],
};

describe('NF006_StorageService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('load()', () => {
    it('NF006_load_whenEmpty_returnsDefault', () => {
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenInvalidJson_returnsDefault', () => {
      localStorage.setItem('gken_study_v2', 'not-json{{{');
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenMissingVersion_returnsDefault', () => {
      localStorage.setItem('gken_study_v2', JSON.stringify({ answers: [], flags: [] }));
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenAnswersNotArray_returnsDefault', () => {
      localStorage.setItem(
        'gken_study_v2',
        JSON.stringify({ version: 1, answers: 'bad', flags: [] }),
      );
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenAnswerMissingFields_returnsDefault', () => {
      localStorage.setItem(
        'gken_study_v2',
        JSON.stringify({
          version: 1,
          answers: [{ questionId: 'q-001' }],
          flags: [],
        }),
      );
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenFlagsContainNonString_returnsDefault', () => {
      localStorage.setItem(
        'gken_study_v2',
        JSON.stringify({ version: 1, answers: [], flags: [1, 2] }),
      );
      const result = StorageService.load();
      expect(result).toEqual(defaultStorage());
    });

    it('NF006_load_whenValidData_returnsData', () => {
      localStorage.setItem('gken_study_v2', JSON.stringify(validStorage));
      const result = StorageService.load();
      expect(result).toEqual(validStorage);
    });
  });

  describe('save() and load() roundtrip', () => {
    it('NF006_saveLoad_roundtrip_persistsData', () => {
      StorageService.save(validStorage);
      const result = StorageService.load();
      expect(result).toEqual(validStorage);
    });
  });

  describe('clear()', () => {
    it('NF006_clear_removesData', () => {
      StorageService.save(validStorage);
      StorageService.clear();
      expect(StorageService.load()).toEqual(defaultStorage());
    });
  });

  describe('estimateSizeBytes()', () => {
    it('NF006_estimateSize_returnsPositiveNumber', () => {
      const size = StorageService.estimateSizeBytes(validStorage);
      expect(size).toBeGreaterThan(0);
    });

    it('NF006_estimateSize_emptyStorage_under100bytes', () => {
      const size = StorageService.estimateSizeBytes(defaultStorage());
      expect(size).toBeLessThan(100);
    });
  });

  describe('isEmpty()', () => {
    it('NF006_isEmpty_whenNoData_returnsTrue', () => {
      expect(StorageService.isEmpty()).toBe(true);
    });

    it('NF006_isEmpty_afterSave_returnsFalse', () => {
      StorageService.save(validStorage);
      expect(StorageService.isEmpty()).toBe(false);
    });
  });
});
