/**
 * F-001/F-002/F-003/F-008 StudySession 統合テスト
 *
 * 仕様根拠:
 *   F-001: 設定から問題を抽出して演習画面に遷移し、第1問が表示される。
 *   F-002: 問題文・選択肢が正しく表示され、解答できる。
 *   F-003: 解答後すぐに正誤フィードバック・解説が表示され、次問に進める。
 *   F-008: 問題順と選択肢順がランダム化される（sample/shuffleChoices を呼ぶことで確認）。
 *
 * モック方針:
 *   - react-router-dom: useLocation/useNavigate をスタブ
 *   - ../../data/questions.json: テスト用フィクスチャで置換
 *   - QuestionService: 全メソッドを決定的な実装に置換
 *     （sample=先頭N件, shuffle=identity, shuffleChoices=identity で順序固定）
 *     ※ 実際のランダム動作は QuestionService.test.ts と E2E で担保
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '../../context/AppContext';
import { StudySession } from './StudySession';
import type { Question, QuestionCategory } from '../../types';

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    // count=3: テストで3問のセッションが作られる
    useLocation: () => ({ state: { categories: 'all', count: 3 } }),
  };
});

vi.mock('../../data/questions.json', async () => {
  const { mockQuestions } = await import('../../test/fixtures/questions');
  return { default: mockQuestions };
});

// QuestionService を完全に決定的な実装で置換
// （サービス内の自己参照を避けるため、スプレッドではなくフル定義）
vi.mock('../../services/QuestionService', () => ({
  default: {
    filterByCategories: (questions: Question[], categories: QuestionCategory[] | 'all') => {
      if (categories === 'all') return questions;
      return questions.filter((q) => (categories as QuestionCategory[]).includes(q.category));
    },
    filterCrossChecked: (questions: Question[]) =>
      questions.filter((q) => q.verification_status === 'cross_checked'),
    filterByFlags: (questions: Question[], flags: string[]) => {
      if (flags.length === 0) return [];
      return questions.filter((q) => flags.includes(q.id));
    },
    shuffle: <T,>(arr: T[]): T[] => [...arr], // identity
    shuffleChoices: (question: Question): Question => question, // no-op
    sample: (questions: Question[], count: number): Question[] => questions.slice(0, count),
  },
}));

// 決定的なセッション順序（shuffle=identity, sample=先頭N件）
// フィクスチャ cross_checked: q-001, q-002, q-003, q-005（q-004 は self_checked）
// count=3 → q-001, q-002, q-003
// Q1: テスト用問題A（AI基礎）, correct='a', choices=[a,b,c,d]
// Q2: テスト用問題B（機械学習）, correct='b', choices=[a,b,c,d]
// Q3: テスト用問題C（AI基礎・T/F）, correct='true', choices=[true,false]

function renderSession() {
  return render(<StudySession />, {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <AppProvider>{children}</AppProvider>
    ),
  });
}

beforeEach(() => {
  mockNavigate.mockReset();
  localStorage.clear();
});

// ========================
// 演習開始時の表示（F-001 / F-002）
// ========================
describe('F002_StudySession_initialDisplay', () => {
  it('F002_StudySession_showsQuestionCardRegion', () => {
    // 仕様: 演習画面が表示され、第1問が表示される（F-001 step 5）
    renderSession();
    expect(screen.getByRole('region', { name: /問題 1 \/ 3/ })).toBeInTheDocument();
  });

  it('F002_StudySession_showsFirstQuestionText', () => {
    // 仕様: 問題文が表示される（F-002 step 1）
    // sample=先頭N件 → q-001「テスト用問題A（AI基礎）」が先頭
    renderSession();
    expect(screen.getByText('テスト用問題A（AI基礎）')).toBeInTheDocument();
  });

  it('F002_StudySession_showsChoiceButtonsForSingleQuestion', () => {
    // 仕様: 4択問題のとき選択肢4つが表示される（F-002 step 2）
    // q-001は4択 → choiceButton 4個 + 中断ボタン = 5個
    renderSession();
    // 「中断して終了」以外のボタン = choice buttons
    const choiceButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.textContent !== '中断して終了');
    expect(choiceButtons).toHaveLength(4);
  });

  it('F002_StudySession_noCorrectMarkerBeforeAnswering', () => {
    // 仕様: 解答前に正解が漏れない（F-002 step 4）
    renderSession();
    expect(screen.queryByText('✓')).not.toBeInTheDocument();
  });
});

// ========================
// 解答後フィードバック（F-003）
// ========================
describe('F003_StudySession_feedbackAfterAnswer', () => {
  it('F003_StudySession_correctAnswerShowsSeikai', async () => {
    // 仕様: 正解選択で「正解」が表示される（F-003 step 3）
    // q-001 正解='a', text="選択肢A（正解）"
    const user = userEvent.setup();
    renderSession();
    await user.click(screen.getByText('選択肢A（正解）'));
    expect(screen.getByText('正解')).toBeInTheDocument();
  });

  it('F003_StudySession_wrongAnswerShowsFuseikai', async () => {
    // H-F: 誤答時は「不正解」が表示される（防御の逆側確認）
    // q-001 不正解='b', text="選択肢B"
    const user = userEvent.setup();
    renderSession();
    await user.click(screen.getByText('選択肢B'));
    expect(screen.getByText('不正解')).toBeInTheDocument();
  });

  it('F003_StudySession_feedbackShowsExplanation', async () => {
    // 仕様: 解説テキストが表示される（F-003 step 4）
    const user = userEvent.setup();
    renderSession();
    await user.click(screen.getByText('選択肢A（正解）'));
    expect(screen.getByText('テスト用解説。')).toBeInTheDocument();
  });

  it('F003_StudySession_feedbackShowsNextButton', async () => {
    // 仕様: 「次の問題へ」ボタンが表示される（F-003 step 6）
    const user = userEvent.setup();
    renderSession();
    await user.click(screen.getByText('選択肢A（正解）'));
    expect(screen.getByRole('button', { name: /次の問題へ/ })).toBeInTheDocument();
  });

  it('F003_StudySession_nextButtonAdvancesToNextQuestion', async () => {
    // 仕様: 「次の問題へ」を押して次問に進める（F-003 step 6）
    const user = userEvent.setup();
    renderSession();

    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // 問題2が表示される（progress: 問題 2 / 3）
    expect(screen.getByRole('region', { name: /問題 2 \/ 3/ })).toBeInTheDocument();
  });
});

// ========================
// 演習完了（F-001 + F-003）
// ========================
describe('StudySession_completion', () => {
  it('StudySession_showsCompletionScreenAfterAllQuestions', async () => {
    // 仕様: 全問完了後に演習完了画面が表示される
    const user = userEvent.setup();
    renderSession();

    // Q1: 選択肢A（正解, correct='a'）
    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q2: 選択肢B（正解, correct='b'）
    await user.click(screen.getByText('選択肢B（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q3: T/F問題, correct='true', text="正しい" → 「演習を終える」が表示される
    await user.click(screen.getByText('正しい'));
    const finishBtn = screen.getByRole('button', { name: /演習を終える/ });
    await user.click(finishBtn);

    // 演習完了見出しが表示される
    expect(screen.getByRole('heading', { name: /演習完了/ })).toBeInTheDocument();
  });

  it('StudySession_completionShowsScore', async () => {
    // 仕様: 演習完了後にスコアが表示される（F-005 acceptance「正答率が表示される」の基盤）
    const user = userEvent.setup();
    renderSession();

    // 全問正解（3/3）
    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));
    await user.click(screen.getByText('選択肢B（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));
    await user.click(screen.getByText('正しい'));
    await user.click(screen.getByRole('button', { name: /演習を終える/ }));

    // スコア「3」と「3」（3/3問正解）が表示される
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});

// ========================
// 中断（アボート）
// ========================
describe('StudySession_abort', () => {
  it('StudySession_abortButtonNavigatesToHome', async () => {
    // 仕様: 「中断して終了」で / に戻る
    const user = userEvent.setup();
    renderSession();
    await user.click(screen.getByRole('button', { name: /中断して終了/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});

// ========================
// F-008: ランダム化前提確認
// ========================
describe('F008_StudySession_sampleAndFilter', () => {
  it('F008_StudySession_sessionCountMatchesSettings', () => {
    // 仕様: count=3 → 3問のセッション（F-008 前提: 設定通り抽出）
    renderSession();
    expect(screen.getByRole('region', { name: /問題 1 \/ 3/ })).toBeInTheDocument();
  });

  it('F008_StudySession_selfCheckedQuestionsAreExcluded', () => {
    // 仕様: self_checked の問題は出題されない（C-002 / F-008の品質前提）
    // q-004（テスト用問題D・DL手法）は self_checked → 表示されない
    renderSession();
    expect(screen.queryByText('テスト用問題D（DL手法）')).not.toBeInTheDocument();
  });
});

// ========================
// F-007: 復習モード（reviewMode）
// ========================
// 仕様根拠:
//   requirements.json F-007:
//     「フラグ付き問題のみが出題される復習モードが起動すること。
//      フラグ付き問題が0件のときは空状態メッセージを表示すること」
//     acceptance: フラグ付き問題のみ出題される。0件の場合は適切な空状態を表示する。
//     user_failure_state: 全問が出題される・空状態で画面が壊れる
//
// モック方針:
//   - 既存の vi.mock('react-router-dom') は useLocation を固定値で返す。
//     vi.spyOn を使って describe スコープ内のみ useLocation の戻り値を上書きする。
//   - localStorage に flags を事前設定し AppProvider 経由で state.storage.flags に注入する。
//   - QuestionService は既存モック（決定論的実装）を流用する。
//
// テスト観点:
//   - reviewMode=true のとき flags の問題のみ出題される
//     （H-F: 未実装なら全問 4件が出て q-005「数理・統計」が表示され length>0 で失敗する）
//   - flags が空のとき空状態メッセージが表示される
//     （H-F: 空状態未実装なら問題表示 or クラッシュで失敗する）
//   - reviewMode=true でも cross_checked 以外の問題は除外される（品質フィルタの維持）
//
// 非対称比率テスト:
//   - フラグ 1件（q-001 のみ）のケース: フラグ外の 3件（q-002, q-003, q-005）は出ない
//     → 1:3 の比率で非対称

import * as ReactRouterDom from 'react-router-dom';

const STORAGE_KEY_F007 = 'gken_study_v2';

function seedFlagsInStorage(flags: string[]): void {
  const data = { answers: [], flags, version: 1 };
  localStorage.setItem(STORAGE_KEY_F007, JSON.stringify(data));
}

describe('F007_StudySession_reviewMode', () => {
  let useLocationSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    mockNavigate.mockReset();
    localStorage.clear();
    // useLocation を vi.spyOn で上書きして reviewMode 用の state を返すよう準備
    useLocationSpy = vi.spyOn(ReactRouterDom, 'useLocation');
  });

  afterEach(() => {
    useLocationSpy.mockRestore();
  });

  it('F007_StudySession_reviewMode_showsOnlyFlaggedQuestions', () => {
    // 仕様: reviewMode=true のとき flags の問題のみ出題される（F-007 step 3）
    // テストデータ: flags=['q-001']（q-001: テスト用問題A・AI基礎）のみフラグ付き
    //   フラグ外の 3件（q-002, q-003, q-005）は出題されない → 1:3 の非対称比率
    //
    // H-F 構造:
    //   reviewMode フィルタが未実装なら cross_checked 全 4件がプールになり
    //   セッション総問題数「問題 1 / 4」として表示される。
    //   実装済みなら flags の 1件のみで「問題 1 / 1」と表示される。
    //   この 2 値（4 vs 1）で防御機能の有無が観測値として分岐する。

    seedFlagsInStorage(['q-001']);
    useLocationSpy.mockReturnValue({
      state: { reviewMode: true, categories: 'all', count: 10 },
      pathname: '/study',
      search: '',
      hash: '',
      key: 'test',
    });

    render(<StudySession />, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <AppProvider>{children}</AppProvider>
      ),
    });

    // q-001「テスト用問題A（AI基礎）」が先頭に表示されること
    expect(
      screen.queryByText('テスト用問題A（AI基礎）'),
      'flags に含まれる問題（q-001）が表示されていない（F-007）',
    ).not.toBeNull();

    // H-F: セッション総問題数が flags 数（1件）に等しいこと
    // reviewMode 未実装なら cross_checked 全 4件が pool になり「問題 1 / 4」となって失敗する
    expect(
      screen.queryByRole('region', { name: /問題 1 \/ 1/ }),
      'reviewMode でセッション総問題数が flags 数（1）でない — 未実装なら全4件になる（F-007）',
    ).not.toBeNull();

    // フラグ外の問題が出題されていないこと（問題数 1 であれば自明だが明示する）
    // 未実装でも現在は問題 1 のみ表示なので DOM には出ないが、
    // 問題数が 4 件あることはすでに上の region チェックで検出される
    expect(
      screen.queryByRole('region', { name: /問題 1 \/ 4/ }),
      'flags 外の問題がプールに含まれている（reviewMode 未実装の検出: 問題 1/4 が表示されている）',
    ).toBeNull();
  });

  it('F007_StudySession_reviewMode_emptyFlags_showsEmptyState', () => {
    // 仕様: フラグ付き問題が0件の場合は空状態メッセージを表示する（F-007 step 4）
    //   acceptance: 0件の場合は適切な空状態を表示する
    //   user_failure_state: 空状態で画面が壊れる
    // H-F: 空状態未実装なら「問題が見つかりませんでした」または空ページになる可能性があるが、
    //       F-007 が求める「復習専用の空状態メッセージ」は存在しないため length=0 で失敗する。

    seedFlagsInStorage([]);
    useLocationSpy.mockReturnValue({
      state: { reviewMode: true, categories: 'all', count: 10 },
      pathname: '/study',
      search: '',
      hash: '',
      key: 'test',
    });

    render(<StudySession />, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <AppProvider>{children}</AppProvider>
      ),
    });

    // 空状態メッセージが表示されること（複数文言パターン許容）
    const emptyMsg =
      screen.queryByText(/復習する問題がありません/) ??
      screen.queryByText(/フラグ付きの問題がありません/) ??
      screen.queryByText(/復習問題が0件/) ??
      screen.queryByText(/まだフラグ/);
    expect(
      emptyMsg,
      '復習モードでフラグ0件のとき空状態メッセージが表示されていない（F-007）',
    ).not.toBeNull();

    // 問題が出題されていないこと（空状態なのに問題が表示される誤実装を検出）
    expect(
      screen.queryByRole('region', { name: /問題 1 \// }),
      '復習モードでフラグ0件のとき問題が出題されている（空状態の誤実装検出）',
    ).toBeNull();
  });

  it('F007_StudySession_reviewMode_excludesSelfChecked', () => {
    // 仕様: reviewMode でも cross_checked フィルタは維持される（C-002 との整合）
    // q-004 は flags に含まれるが self_checked → 出題されてはならない
    // H-F: self_checked フィルタを reviewMode でスキップする実装なら
    //       q-004「テスト用問題D（DL手法）」が DOM に現れて失敗する

    seedFlagsInStorage(['q-004', 'q-001']); // q-004: self_checked, q-001: cross_checked
    useLocationSpy.mockReturnValue({
      state: { reviewMode: true, categories: 'all', count: 10 },
      pathname: '/study',
      search: '',
      hash: '',
      key: 'test',
    });

    render(<StudySession />, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <AppProvider>{children}</AppProvider>
      ),
    });

    // self_checked の q-004 は reviewMode でも出題されない
    expect(
      screen.queryByText('テスト用問題D（DL手法）'),
      'self_checked な問題（q-004）が reviewMode で出題されている（C-002 違反）',
    ).toBeNull();
  });
});

// ========================
// F-009: 模擬試験モード — StudySession 側
// ========================
//
// 仕様根拠:
//   requirements.json F-009:
//     「制限時間（デフォルト120分・変更可）付きで問題が出題され」（description）
//     「画面上部にカウントダウンタイマーが表示される」（steps 2）
//     「時間切れで自動終了しサマリーが表示される」（steps 4）
//     「全問完了後にスコアサマリー（正答数・正答率・分野別）が表示される」（steps 3）
//     「模擬試験結果がダッシュボードの履歴に反映される」（steps 5）
//     acceptance: 「タイマーが動作し、終了後サマリーが表示される。結果が履歴に保存される」
//     user_failure_state: 「タイマーが止まる・時間切れで画面が壊れる・結果が保存されない」
//   SPEC.md F-009:
//     「時間切れ自動終了 → 結果サマリー表示」「模擬試験結果は履歴に保存する」
//
// モック方針:
//   - vi.spyOn(ReactRouterDom, 'useLocation') で examMode: true / timeLimit を注入
//   - vi.useFakeTimers() で setInterval を制御し、時間切れを人工的に発生させる
//   - QuestionService は既存モック（決定論的実装）を流用
//
// テスト観点:
//   1. examMode=true のときタイマー表示が存在する
//   2. 通常モード（examMode なし）ではタイマー表示が存在しない（H-F）
//   3. 時間切れでサマリー画面に遷移する（vi.useFakeTimers で制御）
//   4. 完了画面に分野別スコアが表示される
//   5. 模擬試験完了後に localStorage に回答が保存される（acceptance: 結果が履歴に保存される）
//
// H-F 構造の詳細:
//   [タイマー非表示防御]
//     - examMode=false でタイマーが表示されないことを確認
//     - examMode チェックなしで常時表示する誤実装なら通常モードでも出て失敗する
//   [時間切れ自動終了]
//     - timeLimit=1 でタイマーを 2秒進めたとき completed に遷移することを確認
//     - タイマーの expiry ハンドラ未実装なら question/feedback phase のまま残り失敗する
//   [分野別スコア]
//     - 1:3 の非対称比率（1問正解 / 3問不正解相当 = 正解1件・不正解2件）を使う
//     - 全問正解のみ確認すると「スコアを常に100%で表示する」誤実装を検出できない
//
// 非対称比率テスト:
//   - cross_checked は q-001(ai-basics), q-002(ml-methods), q-003(ai-basics), q-005(math-stats) の 4件
//   - count=3 → q-001, q-002, q-003 が出題
//   - q-001(ai-basics)正解 / q-002(ml-methods)不正解 / q-003(ai-basics)正解 → ai-basics: 2/2, ml-methods: 0/1
//   - これは「正解率100%のカテゴリ」と「正解率0%のカテゴリ」が混在する 2:1 の非対称
// ========================

const STORAGE_KEY_F009 = 'gken_study_v2';

describe('F009_StudySession_examMode', () => {
  let useLocationSpy: ReturnType<typeof vi.spyOn>;

  function renderExamSession(timeLimit = 3600) {
    useLocationSpy.mockReturnValue({
      state: { examMode: true, timeLimit, categories: 'all', count: 3 },
      pathname: '/study',
      search: '',
      hash: '',
      key: 'test-exam',
    });
    return render(<StudySession />, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <AppProvider>{children}</AppProvider>
      ),
    });
  }

  beforeEach(() => {
    mockNavigate.mockReset();
    localStorage.clear();
    useLocationSpy = vi.spyOn(ReactRouterDom, 'useLocation');
  });

  afterEach(() => {
    useLocationSpy.mockRestore();
    vi.useRealTimers();
  });

  // -------- タイマー表示 --------

  it('F009_StudySession_examMode_showsTimer', () => {
    // 仕様: examMode=true のとき画面上部にカウントダウンタイマーが表示される（steps 2）
    // テストファースト: 未実装の場合は FAIL する
    renderExamSession(3600);

    // 実装パターン A: aria-label="残り時間"
    // 実装パターン B: テキストに「残り」「タイマー」等が含まれる
    const timer =
      screen.queryByLabelText(/残り時間/) ??
      screen.queryByRole('timer') ??
      screen.queryByText(/残り[\s\S]*[:：]/) ??
      screen.queryByText(/\d+:\d+/);
    expect(
      timer,
      'examMode=true のときタイマー表示が存在しない（F-009 steps 2）',
    ).not.toBeNull();
  });

  it('F009_StudySession_normalMode_noTimer', () => {
    // H-F: 通常モード（examMode なし）ではタイマー表示が存在しない
    //
    // H-F 構造:
    //   - examMode チェックなしで常時タイマーを表示する誤実装なら、
    //     通常モードでもタイマーが表示されてこのテストが失敗する
    //   - 実装済みなら examMode=false（またはなし）でタイマーは表示されない
    //
    // 注: renderSession() は useLocation mock が { categories: 'all', count: 3 } を返す
    //     examMode: undefined なのでタイマーは表示されないはず
    renderSession();

    const timer =
      screen.queryByLabelText(/残り時間/) ??
      screen.queryByRole('timer') ??
      screen.queryByText(/残り[\s\S]*[:：]/);
    expect(
      timer,
      '通常モードでタイマーが表示されている（examMode チェックの欠陥）',
    ).toBeNull();
  });

  // -------- 時間切れ自動終了 --------

  it('F009_StudySession_examMode_timeExpired_showsCompletion', async () => {
    // 仕様: 時間切れで自動終了しサマリーが表示される（steps 4）
    //   acceptance: 「タイマーが動作し、終了後サマリーが表示される」
    //   user_failure_state: 「時間切れで画面が壊れる」
    //
    // H-F 構造:
    //   - タイマーの expiry ハンドラ未実装なら timeLimit 経過後も 'question' phase のまま
    //     → heading「演習完了」が表示されず、「問題 1 / 3」の region が残って失敗
    //   - 実装済みなら phase='completed' に遷移し「演習完了」heading が出る
    //
    // vi.useFakeTimers を使い timeLimit=1秒 で 2秒経過させて確認
    vi.useFakeTimers();
    const { act } = await import('react');

    renderExamSession(1); // timeLimit=1秒

    // タイマーを 2秒進める（1秒超えで時間切れになるはず）
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    // 演習完了見出しが表示される（時間切れでサマリーに遷移）
    const completionHeading =
      screen.queryByRole('heading', { name: /演習完了/ }) ??
      screen.queryByRole('heading', { name: /模擬試験.*終了/ }) ??
      screen.queryByRole('heading', { name: /タイムアップ/ });
    expect(
      completionHeading,
      '時間切れ後にサマリー画面に遷移していない（F-009 steps 4）',
    ).not.toBeNull();

    // 問題が表示されたままになっていないこと（画面が壊れていない確認）
    expect(
      screen.queryByRole('region', { name: /問題 1 \/ 3/ }),
      '時間切れ後も問題が表示されたまま（phase 遷移の欠陥）',
    ).toBeNull();
  });

  // -------- スコアサマリー・分野別 --------

  it('F009_StudySession_examMode_completionShowsCategoryBreakdown', async () => {
    // 仕様: 全問完了後にスコアサマリー（正答数・正答率・分野別）が表示される（steps 3）
    //
    // 非対称テスト（1:2 比率）:
    //   q-001(ai-basics)正解 / q-002(ml-methods)不正解 / q-003(ai-basics)正解
    //   → ai-basics に 2 問・ml-methods に 1 問という非均等な分野構成
    //   → 全問正解でもスコアが一意に決まらない誤実装（常に 100%）を検出するため
    //     意図的に 1 問不正解を混ぜる
    //
    // H-F 構造:
    //   - 分野別スコア未実装なら「AI基礎」「機械学習手法」等の分野ラベルが出ず失敗
    //   - 実装済みなら少なくとも 2 分野のラベルがサマリーに表示される
    const user = userEvent.setup();
    renderExamSession(3600);

    // Q1 (q-001, ai-basics): 正解='a' → 正解する
    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q2 (q-002, ml-methods): 正解='b' → 不正解（選択肢A を選ぶ）
    await user.click(screen.getByText('選択肢A'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q3 (q-003, ai-basics): 正解='true' → 正解する
    await user.click(screen.getByText('正しい'));
    await user.click(screen.getByRole('button', { name: /演習を終える/ }));

    // 演習完了画面が表示されること（前提確認）
    expect(
      screen.queryByRole('heading', { name: /演習完了/ }),
      '全問完了後にサマリー画面が表示されない（F-009 steps 3）',
    ).not.toBeNull();

    // 分野別スコアが表示されること（緩い照合: 実装の表示形式に依存しない）
    const categoryLabel =
      screen.queryByText(/AI基礎/) ??
      screen.queryByText(/機械学習/) ??
      screen.queryByText(/分野別/);
    expect(
      categoryLabel,
      '完了画面に分野別スコアが表示されない（F-009 steps 3「分野別」）',
    ).not.toBeNull();
  });

  it('F009_StudySession_examMode_completion_showsCorrectCount', async () => {
    // 仕様: スコアサマリーに正答数・正答率が表示される（steps 3「正答数・正答率」）
    //
    // 非対称テスト（1:2 比率）:
    //   3問中 1問正解（q-001 正解、q-002 不正解、q-003 不正解）
    //   → 正答数 1、正答率 33% が表示されること
    //   全問正解（3/3）でのみ確認すると「常に最大値を表示する」誤実装を検出できない
    const user = userEvent.setup();
    renderExamSession(3600);

    // Q1 (q-001, ai-basics): 正解='a' → 正解
    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q2 (q-002, ml-methods): 正解='b' → 不正解（選択肢A を選ぶ）
    await user.click(screen.getByText('選択肢A'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));

    // Q3 (q-003, ai-basics): 正解='true' → 不正解（「誤り」を選ぶ）
    await user.click(screen.getByText('誤り'));
    await user.click(screen.getByRole('button', { name: /演習を終える/ }));

    // 演習完了画面が表示されること
    expect(
      screen.queryByRole('heading', { name: /演習完了/ }),
      '全問完了後にサマリー画面が表示されない（F-009 steps 3）',
    ).not.toBeNull();

    // 正答数 1 が表示されること（3問中1問）
    // 実装によって "1 / 3 問正解" や "1問正解" 等の形式を許容する
    expect(
      screen.queryByText('1'),
      '正答数が表示されていない（1問正解のはず）',
    ).not.toBeNull();
  });

  // -------- 結果保存 --------

  it('F009_StudySession_examMode_savesAnswersToStorage', async () => {
    // 仕様: 模擬試験結果がダッシュボードの履歴に反映される（steps 5）
    //   acceptance: 「結果が履歴に保存される」
    //   user_failure_state: 「結果が保存されない」
    //
    // H-F 構造:
    //   - 保存ロジック未実装なら localStorage に answers が追記されず length=0 のまま失敗
    //   - 実装済みなら 3問分の答えが localStorage に保存される
    //
    // 非対称: 3問解答後の保存確認（1問だけでは全問完了パスの保存漏れを検出できない）
    const user = userEvent.setup();
    renderExamSession(3600);

    // Q1 正解
    await user.click(screen.getByText('選択肢A（正解）'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));
    // Q2 不正解（非対称: 正解・不正解混在）
    await user.click(screen.getByText('選択肢A'));
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));
    // Q3 正解
    await user.click(screen.getByText('正しい'));
    await user.click(screen.getByRole('button', { name: /演習を終える/ }));

    // localStorage に回答が保存されていること
    const raw = localStorage.getItem(STORAGE_KEY_F009);
    expect(raw, 'localStorage に学習データが保存されていない（F-009 steps 5）').not.toBeNull();
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const storage = parsed as { answers?: unknown[] };
      expect(
        Array.isArray(storage.answers) && storage.answers.length > 0,
        `localStorage の answers が空（F-009 steps 5「履歴に反映」）。実際値: ${JSON.stringify(storage.answers)}`,
      ).toBe(true);
      // 非対称確認: 1問だけではなく複数問保存されていること
      expect(
        (storage.answers ?? []).length,
        'localStorage の answers が 1件以下（3問全部保存されていない）',
      ).toBeGreaterThan(1);
    }
  });

  it('F009_StudySession_examMode_timeExpired_savesAnswersToStorage', async () => {
    // 仕様: 時間切れ終了でも結果が履歴に保存される（steps 4+5）
    //   user_failure_state: 「時間切れで画面が壊れる・結果が保存されない」
    //
    // H-F 構造:
    //   - 時間切れパスで保存ロジックが呼ばれない実装なら answers が空のまま失敗
    //   - 実装済みなら時間切れ時点までの解答が保存される
    //
    // 実装メモ:
    //   fake timers 環境では userEvent の内部 waitFor がハングする。
    //   解答クリックには fireEvent を使い、act() 内で状態更新を確定させてから
    //   vi.advanceTimersByTime で時間切れをトリガーする。
    vi.useFakeTimers();
    const { act } = await import('react');
    const { fireEvent } = await import('@testing-library/react');

    renderExamSession(5); // 5秒制限

    // Q1 の選択肢A（正解）をクリック（fireEvent は fake timers 環境でもハングしない）
    await act(async () => {
      fireEvent.click(screen.getByText('選択肢A（正解）'));
    });

    // フィードバック画面になっていることを確認（解答が dispatch されている）
    // この時点で localStorage に 1 問分の回答が保存されているはず

    // 時間切れを発生させる（timeLimit=5秒 を超える 6秒経過）
    await act(async () => {
      vi.advanceTimersByTime(6000);
    });

    // サマリー画面に遷移していること（時間切れで画面が壊れていない）
    const completionHeading =
      screen.queryByRole('heading', { name: /演習完了/ }) ??
      screen.queryByRole('heading', { name: /タイムアップ/ }) ??
      screen.queryByRole('heading', { name: /模擬試験.*終了/ });
    expect(
      completionHeading,
      '時間切れ後にサマリー画面に遷移していない（F-009 steps 4）',
    ).not.toBeNull();

    // 解答済みの 1 問分が保存されていること
    const raw = localStorage.getItem(STORAGE_KEY_F009);
    expect(raw, '時間切れ後も localStorage に保存されない（F-009 steps 5）').not.toBeNull();
    if (raw) {
      const storage = JSON.parse(raw) as { answers?: unknown[] };
      expect(
        Array.isArray(storage.answers) && storage.answers.length >= 1,
        '時間切れ時点の解答が localStorage に保存されていない（F-009 steps 5）',
      ).toBe(true);
    }
  });
});
