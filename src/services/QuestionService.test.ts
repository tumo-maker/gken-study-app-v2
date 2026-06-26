import { describe, it, expect } from 'vitest';
import QuestionService from './QuestionService';
import { mockQuestions, crossCheckedQuestions } from '../test/fixtures/questions';

describe('C002_QuestionService_filterCrossChecked', () => {
  it('C002_filterCrossChecked_removesNonCrossChecked', () => {
    const result = QuestionService.filterCrossChecked(mockQuestions);
    expect(result).toEqual(crossCheckedQuestions);
    expect(result.every((q) => q.verification_status === 'cross_checked')).toBe(true);
  });

  it('C002_filterCrossChecked_whenAllCrossChecked_returnsAll', () => {
    const result = QuestionService.filterCrossChecked(crossCheckedQuestions);
    expect(result).toHaveLength(crossCheckedQuestions.length);
  });

  it('C002_filterCrossChecked_whenEmpty_returnsEmpty', () => {
    expect(QuestionService.filterCrossChecked([])).toHaveLength(0);
  });
});

describe('F001_QuestionService_filterByCategories', () => {
  it('F001_filterByCategories_all_returnsAll', () => {
    const result = QuestionService.filterByCategories(mockQuestions, 'all');
    expect(result).toHaveLength(mockQuestions.length);
  });

  it('F001_filterByCategories_singleCategory_returnsMatching', () => {
    const result = QuestionService.filterByCategories(mockQuestions, ['ai-basics']);
    expect(result.every((q) => q.category === 'ai-basics')).toBe(true);
    expect(result).toHaveLength(2);
  });

  it('F001_filterByCategories_multipleCategories_returnsMatching', () => {
    const result = QuestionService.filterByCategories(mockQuestions, [
      'ai-basics',
      'math-stats',
    ]);
    expect(result).toHaveLength(3);
    expect(result.every((q) => ['ai-basics', 'math-stats'].includes(q.category))).toBe(true);
  });

  it('F001_filterByCategories_noneMatch_returnsEmpty', () => {
    const result = QuestionService.filterByCategories(mockQuestions, ['law-ethics']);
    expect(result).toHaveLength(0);
  });
});

describe('F008_QuestionService_shuffle', () => {
  it('F008_shuffle_returnsSameLength', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = QuestionService.shuffle(arr);
    expect(result).toHaveLength(arr.length);
  });

  it('F008_shuffle_containsSameElements', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = QuestionService.shuffle(arr);
    expect(result.sort()).toEqual([...arr].sort());
  });

  it('F008_shuffle_doesNotMutateOriginal', () => {
    const arr = [1, 2, 3, 4, 5];
    const original = [...arr];
    QuestionService.shuffle(arr);
    expect(arr).toEqual(original);
  });
});

describe('F008_QuestionService_shuffleChoices', () => {
  it('F008_shuffleChoices_truefalse_doesNotShuffle', () => {
    const q = mockQuestions.find((q) => q.format === 'truefalse')!;
    const original = [...q.choices];
    const result = QuestionService.shuffleChoices(q);
    expect(result.choices).toEqual(original);
    expect(result).toBe(q);
  });

  it('F008_shuffleChoices_single_returnsCopyWithSameChoices', () => {
    const q = mockQuestions.find((q) => q.format === 'single')!;
    const result = QuestionService.shuffleChoices(q);
    expect(result).not.toBe(q);
    expect(result.choices).toHaveLength(q.choices.length);
    const resultIds = result.choices.map((c) => c.id).sort();
    const originalIds = q.choices.map((c) => c.id).sort();
    expect(resultIds).toEqual(originalIds);
  });
});

describe('F001_QuestionService_sample', () => {
  it('F001_sample_returnsCorrectCount', () => {
    const result = QuestionService.sample(mockQuestions, 3);
    expect(result).toHaveLength(3);
  });

  it('F001_sample_whenCountExceedsLength_returnsAll', () => {
    const result = QuestionService.sample(mockQuestions, 100);
    expect(result).toHaveLength(mockQuestions.length);
  });

  it('F001_sample_whenCountZero_returnsEmpty', () => {
    const result = QuestionService.sample(mockQuestions, 0);
    expect(result).toHaveLength(0);
  });
});

// ========================
// F-007: filterByFlags
// ========================
// 仕様根拠:
//   requirements.json F-007:
//     「フラグ付き問題のみが出題される復習モードが起動すること」
//     acceptance: フラグ付き問題のみ出題される。0件の場合は適切な空状態を表示する。
//
// テスト観点:
//   - 正常系: flags 配列に含まれる問題IDのみが返る（防御機能した場合/しない場合で length が分岐する H-F 構造）
//   - 境界: flags が空のとき [] が返る（0件の空状態仕様の前提）
//   - 境界: flags にマッチする問題がない（未知IDのみ）のとき [] が返る
//   - 非対称比率テスト: 1件フラグ vs 4件全フラグ（50/50 を避け 1:4 の比率）

describe('F007_QuestionService_filterByFlags', () => {
  it('F007_QuestionService_filterByFlags_returnsOnlyFlaggedQuestions', () => {
    // 仕様: フラグ付き問題のみが出題される（F-007 acceptance）
    // H-F: filterByFlags が未実装なら全問 (5件) 返り、length=5 になって失敗する。
    //       実装済みなら flags に含まれる 1件のみ返り length=1 になる。
    // 非対称比率: 5件中 1件だけフラグ（1:4 の比率）
    const flags = ['q-001'];
    const result = QuestionService.filterByFlags(mockQuestions, flags);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('q-001');
  });

  it('F007_QuestionService_filterByFlags_emptyFlags_returnsEmpty', () => {
    // 仕様: フラグ0件の場合の空状態（F-007 step 4 および acceptance）
    // H-F: flags=[] なのに全問返す実装なら length>0 になって失敗する。
    const result = QuestionService.filterByFlags(mockQuestions, []);

    expect(result).toHaveLength(0);
  });

  it('F007_QuestionService_filterByFlags_noMatch_returnsEmpty', () => {
    // 仕様: flags に含まれるIDが問題プールに存在しない場合も空を返す
    // H-F: 存在しないIDを渡して全問返す誤実装を検出する（length>0 で失敗する構造）
    const result = QuestionService.filterByFlags(mockQuestions, ['q-999', 'q-000']);

    expect(result).toHaveLength(0);
  });

  it('F007_QuestionService_filterByFlags_multipleFlagsReturnMultiple', () => {
    // 非対称比率テスト: 5件中 3件フラグ（1:4 の反対側, 3:2 の比率で確認）
    // 対称 (50/50) の 2件 vs 2件ではなく 3:2 の非対称入力
    // H-F: 全問返す実装なら length=5、フラグ外を返す実装なら length≠3 で失敗する
    const flags = ['q-001', 'q-002', 'q-005'];
    const result = QuestionService.filterByFlags(mockQuestions, flags);

    expect(result).toHaveLength(3);
    const returnedIds = result.map((q) => q.id).sort();
    expect(returnedIds).toEqual(['q-001', 'q-002', 'q-005']);
    // フラグ外の問題（q-003, q-004）が含まれていないこと
    expect(result.some((q) => q.id === 'q-003')).toBe(false);
    expect(result.some((q) => q.id === 'q-004')).toBe(false);
  });
});
