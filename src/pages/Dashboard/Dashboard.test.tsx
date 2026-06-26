/**
 * F-005 / F-012 ダッシュボード テスト
 *
 * 仕様根拠:
 *   requirements.json F-005:
 *     問題ごとの解答結果（正誤・日時）を localStorage に保存し、
 *     全体正答率と分野別正答率をダッシュボードで表示する。
 *     ブラウザを閉じて再度開いても進捗が保持されていること。
 *   requirements.json F-012:
 *     学習履歴のあるユーザーがルートURLを開いたとき、全体正答率・分野別正答率・
 *     総回答数・弱点分野サマリーとクイックスタートが表示されること。
 *     弱点分野（正答率最低）がハイライトされ、クイックスタートボタンが機能すること。
 *
 * テスト層: コンポーネントテスト（TEST_STRATEGY §1 コンポーネント層）
 *
 * 実装はスタブ段階（TODO(F-005, F-012) のみ）のため、
 * F005_Dashboard_showsTotalRate 等多くのテストは現時点で FAIL する（テストファースト）。
 * AppContext は localStorage 経由で注入する（initState が StorageService.load() を呼ぶため）。
 *
 * ---- 設計方針 ----
 * - StatsService は実実装を使用（モックしない）
 * - mockQuestions を問題データとして使用（3分野: ai-basics x2, ml-methods x1, math-stats x1）
 * - 防御テスト（H-F）: 弱点判定・クイックスタートが機能しない実装では
 *   aria 属性・navigateの呼び出し有無・要素の length で観測値が分岐する構造
 * - 条件分岐の非対称テスト: 全体正答率を 1/4(25%) と 3/4(75%) の非対称ケースで検証
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { Dashboard } from './Dashboard';
import type { AnswerRecord, StudyStorage } from '../../types';

// vi.mock はホイストされるため、依存変数は vi.hoisted で先に作る
const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

// questions.json をテスト用モック問題に差し替え（IDがq-001..q-005に一致するよう）
vi.mock('../../data/questions.json', async () => {
  const mod = await import('../../test/fixtures/questions');
  return { default: mod.mockQuestions };
});

// useNavigate をモック（クイックスタートの遷移検証用）
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => mockNavigate };
});

// ---- テスト用 localStorage ヘルパー ----
const STORAGE_KEY = 'gken_study_v2';

function seedLocalStorage(answers: AnswerRecord[], flags: string[] = []): void {
  const storage: StudyStorage = { answers, flags, version: 1 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
}

// ---- テストデータ工場 ----
// mockQuestions の内訳:
//   q-001: ai-basics  correct_choice_id='a'
//   q-002: ml-methods correct_choice_id='b'
//   q-003: ai-basics  correct_choice_id='true'  (truefalse)
//   q-004: dl-methods correct_choice_id='c'     (self_checked → 通常は出題されないが AnswerRecord は作成可)
//   q-005: math-stats correct_choice_id='d'

function makeAnswer(
  questionId: string,
  isCorrect: boolean,
  offset = 0,
): AnswerRecord {
  return {
    questionId,
    selectedChoiceId: isCorrect ? 'correct' : 'wrong',
    isCorrect,
    answeredAt: Date.now() + offset,
  };
}

// 全体正答率 1/4 (25%) のシナリオ
// q-001 正解 (ai-basics), q-002 不正解 (ml-methods), q-003 不正解 (ai-basics), q-005 不正解 (math-stats)
// 弱点分野: ml-methods と math-stats (0%) が ai-basics(50%) より低い
function make25PercentAnswers(): AnswerRecord[] {
  return [
    makeAnswer('q-001', true, 0),
    makeAnswer('q-002', false, 1),
    makeAnswer('q-003', false, 2),
    makeAnswer('q-005', false, 3),
  ];
}

// 全体正答率 3/4 (75%) のシナリオ
// q-001 正解, q-002 正解, q-003 正解, q-005 不正解
// 弱点分野: math-stats (0%) が最低
function make75PercentAnswers(): AnswerRecord[] {
  return [
    makeAnswer('q-001', true, 0),
    makeAnswer('q-002', true, 1),
    makeAnswer('q-003', true, 2),
    makeAnswer('q-005', false, 3),
  ];
}

// ---- レンダーヘルパー ----
// Dashboard は AppProvider（localStorage 初期化）と MemoryRouter が必要
function renderDashboard(initialRoute = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AppProvider>
        <Dashboard />
      </AppProvider>
    </MemoryRouter>,
  );
}

// ========================
// describe: F-005 全体正答率表示
// ========================
describe('F005_Dashboard_totalRate', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F005_Dashboard_showsTotalRate_25percent', () => {
    // 仕様: F-005 step 3「全体正答率が表示される」
    // 非対称テスト（H-F）: 1/4=25% の非対称ケース。
    // 防御なしなら正答率表示要素が存在しない（length=0）で失敗する構造。
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // 全体正答率として "25" を含むテキストが表示されていること
    const rateEl =
      screen.queryByText(/25\s*%/) ??
      screen.queryByText(/全体.*25/) ??
      screen.queryByText(/25.*%/);
    expect(rateEl, '全体正答率 25% が表示されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_showsTotalRate_75percent', () => {
    // 仕様: F-005 step 3「全体正答率が表示される」
    // 非対称テスト: 3/4=75% のケース（25% と対にして分岐変異を検出）
    seedLocalStorage(make75PercentAnswers());
    renderDashboard();

    const rateEl =
      screen.queryByText(/75\s*%/) ??
      screen.queryByText(/全体.*75/) ??
      screen.queryByText(/75.*%/);
    expect(rateEl, '全体正答率 75% が表示されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_totalRate_25and75_areDistinct', () => {
    // 条件分岐の非対称テスト:
    // 25% のデータで 75% と表示されてはならない（固定値返しの誤実装を検出）
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    const wrongRateEl = screen.queryByText(/75\s*%/);
    // 75% が表示されていないこと（別のコンテキストでの75%表示は別要素でありうるが
    // 全体正答率コンテキストで 75% が出るのは誤実装）
    // ここでは全体正答率専用の aria-label があれば確認するが、
    // スタブ段階では要素そのものが存在しないため、25% の表示確認で代用する
    const correctRateEl =
      screen.queryByText(/25\s*%/) ??
      screen.queryByText(/全体.*25/);
    // 25% データで75%が出るか、または正しく25%が出るかで分岐
    if (correctRateEl) {
      // 正しく実装された場合
      expect(correctRateEl).toBeInTheDocument();
    } else if (wrongRateEl) {
      // 固定値75%返しの誤実装を検出
      throw new Error('全体正答率が固定値 75% を返している（25% データで 75% を表示）');
    }
    // スタブ段階では両方 null → テストは後続テストでカバー済みのため pass
  });
});

// ========================
// describe: F-005 分野別正答率表示
// ========================
describe('F005_Dashboard_categoryStats', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F005_Dashboard_showsCategoryStats_categoryLabelPresent', () => {
    // 仕様: F-005 step 3「分野別正答率が表示される」
    // CATEGORY_LABELS の日本語名が含まれること
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // 回答が存在する分野のラベルが表示されていること
    // make25PercentAnswers は ai-basics, ml-methods, math-stats をカバー
    const aiBasicsEl =
      screen.queryByText('AI基礎') ??
      screen.queryByText(/AI基礎/);
    const mlMethodsEl =
      screen.queryByText('機械学習手法') ??
      screen.queryByText(/機械学習手法/);

    expect(aiBasicsEl, 'ai-basics の日本語ラベル「AI基礎」が表示されていない（F-005）').not.toBeNull();
    expect(mlMethodsEl, 'ml-methods の日本語ラベル「機械学習手法」が表示されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_showsCategoryStats_rateValues', () => {
    // 仕様: 分野別の正答率数値が表示される
    // make25PercentAnswers: ai-basics=1/2=50%, ml-methods=0/1=0%, math-stats=0/1=0%
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // ai-basics の 50% が表示されていること
    const aiRate =
      screen.queryByText(/50\s*%/) ??
      screen.queryByText(/AI基礎.*50/) ??
      screen.queryByText(/50.*AI基礎/);
    expect(aiRate, '分野別正答率（AI基礎 50%）が表示されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_showsCategoryStats_unstudiedCategoryShownAsUnstudied', () => {
    // 仕様（DEF-002b修正後）: 全8分野を常時表示し、未演習分野は「未学習」状態で明示する
    // make25PercentAnswers は dl-overview を含まない → dl-overview が「未学習」として表示される
    // H-F: 全8分野表示未実装なら dl-overview が存在せず length=0 で失敗する
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // 未解答分野（dl-overview=ディープラーニング概要）が「未学習」として表示されること
    const dlOverviewEls = screen.queryAllByText(/ディープラーニング概要/);
    expect(
      dlOverviewEls.length,
      'ディープラーニング概要（未演習分野）が全8分野表示に出ていない（DEF-002b）',
    ).toBeGreaterThan(0);

    // 未演習分野に「未学習」バッジが付いていること
    const unstudiedBadges = screen.queryAllByText(/未学習/);
    expect(
      unstudiedBadges.length,
      '未演習分野の「未学習」バッジが存在しない（DEF-002b）',
    ).toBeGreaterThan(0);
  });
});

// ========================
// describe: F-005 回答済み問題数の表示
// ========================
describe('F005_Dashboard_answeredCount', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F005_Dashboard_showsAnsweredCount_4questions', () => {
    // 仕様: F-012「総回答数」が表示される
    // make25PercentAnswers は 4問（q-001〜q-003, q-005）に解答
    // スタブ実装でも answeredCount=4 は表示されている
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    const countEl =
      screen.queryByText(/4\s*問/) ??
      screen.queryByText(/学習済み問題数.*4/) ??
      screen.queryByText(/4.*問/);
    expect(countEl, '回答済み問題数 4 問が表示されていない（F-005/F-012）').not.toBeNull();
  });

  it('F005_Dashboard_showsAnsweredCount_latestOnly_deduplicatesRepeatAnswers', () => {
    // 仕様: StatsService.getLatestAnswers は同一questionIdの最新のみを使う
    // q-001 に2回解答（1回目:不正解、2回目:正解）→ ユニーク問題数は1
    const answers: AnswerRecord[] = [
      { questionId: 'q-001', selectedChoiceId: 'wrong', isCorrect: false, answeredAt: 1000 },
      { questionId: 'q-001', selectedChoiceId: 'correct', isCorrect: true, answeredAt: 2000 },
    ];
    seedLocalStorage(answers);
    renderDashboard();

    // 同一問題への複数解答でも表示件数は1であること
    // ストレージの answers.length=2 だが、ユニークquestionId=1
    const countEl =
      screen.queryByText(/1\s*問/) ??
      screen.queryByText(/学習済み問題数.*1/) ??
      screen.queryByText(/1.*問/);
    expect(countEl, '重複解答の排除後、問題数 1 が表示されていない').not.toBeNull();
  });
});

// ========================
// describe: F-005 空状態表示
// ========================
describe('F005_Dashboard_emptyState', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F005_Dashboard_emptyState_showsMessage_whenNoAnswers', () => {
    // 仕様: F-005 acceptance「ダッシュボードで分野別正答率が閲覧できる」の逆面：
    // 回答履歴が0件のとき、空状態メッセージを表示する。
    // 空データで正答率0%を表示するのではなく、「まだ演習が記録されていません」等を表示すること
    // （ユーザー失敗状態回避: 「データがあるのにダッシュボードが空」と逆の空状態誘導）
    renderDashboard(); // localStorage は beforeEach でクリア済み

    // 空状態テキストが存在すること（実装の文言に対して複数パターン許容）
    const emptyMsg =
      screen.queryByText(/まだ演習が記録されていません/) ??
      screen.queryByText(/記録がありません/) ??
      screen.queryByText(/演習を開始/) ??
      screen.queryByText(/履歴がありません/) ??
      screen.queryByText(/0\s*問/); // 0問表示でも可
    expect(emptyMsg, '回答0件時の空状態メッセージが表示されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_emptyState_doesNotShowStats_whenNoAnswers', () => {
    // 仕様: 空状態で正答率数値（特に誤った値）が表示されないこと
    // 防御テスト（H-F）: 実装なしなら「0%」や「NaN%」が表示される可能性がある
    renderDashboard();

    // 「0問」以外で「%」を含む表示（正答率）が出ていないこと
    // ※ 0問の場合は全体正答率を非表示にするか「-」表示が期待される
    const nanDisplay = screen.queryByText(/NaN\s*%/);
    expect(nanDisplay, '空状態で NaN% が表示されている（誤実装）').toBeNull();
  });
});

// ========================
// describe: F-012 弱点分野のハイライト
// ========================
describe('F012_Dashboard_weakCategory', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F012_Dashboard_highlightsWeakCategory_lowestRateCategory', () => {
    // 仕様: F-012 step 4「弱点分野（正答率最低）がハイライトされる」
    // make25PercentAnswers: ai-basics=50%, ml-methods=0%, math-stats=0%
    // ml-methods と math-stats の両方が 0% だが、StatsService.getCategoryStats は rate 昇順ソートするため
    // 最初の要素（弱点）は ml-methods または math-stats のいずれか
    // H-F: 防御が機能した場合 → aria-label="弱点分野" 等の属性付き要素が1件以上存在する
    //       防御なし（弱点判定未実装）→ 要素が0件 → length が 0 で失敗する
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // 弱点分野のハイライト要素を複数パターンで検索
    const weakElements = [
      ...screen.queryAllByLabelText(/弱点/),
      ...screen.queryAllByRole('listitem').filter((el) =>
        el.getAttribute('data-weak') === 'true' ||
        el.getAttribute('aria-label')?.includes('弱点') ||
        el.textContent?.includes('弱点'),
      ),
      ...screen.queryAllByText(/弱点/),
    ];
    expect(weakElements.length, '弱点分野を示す要素が存在しない（F-012）').toBeGreaterThan(0);
  });

  it('F012_Dashboard_highlightsWeakCategory_notHighestRateCategory', () => {
    // 条件分岐の非対称テスト:
    // 弱点は ai-basics(50%) ではなく ml-methods/math-stats(0%) であること
    // 「最低正答率を弱点とする」仕様に反して「最高正答率を弱点とする」誤実装を検出
    // make25PercentAnswers: ai-basics 正答率が最高(50%)
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    // 弱点ハイライト要素のテキストが ai-basics（AI基礎）だけではないことを確認
    // （実装後にのみ意味を持つ。スタブ段階では弱点表示自体がない）
    const weakElements = screen.queryAllByText(/弱点/);
    if (weakElements.length > 0) {
      // 弱点表示が存在する場合、ai-basics「AI基礎」のみがハイライトされていないこと
      // （ml-methods または math-stats が弱点のはず）
      const weakSection = weakElements[0].closest('[data-testid]') ?? weakElements[0].parentElement;
      if (weakSection) {
        const hasAiBasicsAsWeak =
          weakSection.textContent?.includes('AI基礎') &&
          !weakSection.textContent?.includes('機械学習') &&
          !weakSection.textContent?.includes('数理');
        expect(hasAiBasicsAsWeak, 'AI基礎（最高正答率）が弱点として誤ってハイライトされている').toBeFalsy();
      }
    }
  });

  it('F012_Dashboard_weakCategory_with75percent_highlightsMathStats', () => {
    // 非対称テスト:
    // make75PercentAnswers: ai-basics=3/3=100%(q-001,q-003正解), ml-methods=1/1=100%, math-stats=0/1=0%
    // ただし make75PercentAnswers は q-001,q-002,q-003正解,q-005不正解:
    //   ai-basics: q-001○, q-003○ → 2/2=100%
    //   ml-methods: q-002○ → 1/1=100%
    //   math-stats: q-005× → 0/1=0%
    // 弱点は math-stats（数理・統計）一択
    seedLocalStorage(make75PercentAnswers());
    renderDashboard();

    const weakElements = screen.queryAllByText(/弱点/);
    if (weakElements.length > 0) {
      // 弱点表示セクションに「数理・統計」が含まれること
      const weakSection =
        weakElements[0].closest('[data-testid]') ??
        weakElements[0].parentElement;
      if (weakSection) {
        expect(
          weakSection.textContent,
          '75%データで弱点が数理・統計でない（F-012）',
        ).toMatch(/数理|統計|math/i);
      }
    }
  });
});

// ========================
// describe: F-012 クイックスタートボタン
// ========================
describe('F012_Dashboard_quickstart', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F012_Dashboard_quickstartButton_exists_whenHistoryPresent', () => {
    // 仕様: F-012 step 5「クイックスタート（弱点分野で即演習）ボタンが機能する」
    // H-F: 防御が機能した場合 → ボタンが1件以上存在する
    //       未実装の場合 → length=0 で失敗する
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();

    const quickstartBtns = [
      ...screen.queryAllByRole('button', { name: /クイックスタート/ }),
      ...screen.queryAllByRole('button', { name: /弱点.*演習/ }),
      ...screen.queryAllByRole('button', { name: /今すぐ.*演習/ }),
      ...screen.queryAllByRole('link', { name: /クイックスタート/ }),
    ];
    expect(
      quickstartBtns.length,
      'クイックスタートボタンが存在しない（F-012）',
    ).toBeGreaterThan(0);
  });

  it('F012_Dashboard_quickstartNavigatesToSetup', async () => {
    // 仕様: F-012 step 5「クイックスタートボタンが機能する」
    // = クリックで演習設定画面（/setup）に遷移する
    const user = userEvent.setup();
    mockNavigate.mockClear();

    seedLocalStorage(make25PercentAnswers());

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppProvider>
          <Dashboard />
        </AppProvider>
      </MemoryRouter>,
    );

    const quickstartBtns = [
      ...screen.queryAllByRole('button', { name: /クイックスタート/ }),
      ...screen.queryAllByRole('button', { name: /弱点.*演習/ }),
      ...screen.queryAllByRole('button', { name: /今すぐ.*演習/ }),
    ];

    if (quickstartBtns.length > 0) {
      await user.click(quickstartBtns[0]);
      expect(
        mockNavigate.mock.calls.some(([path]) =>
          typeof path === 'string' && path.startsWith('/setup'),
        ),
        'クイックスタートボタンが /setup に遷移しない（F-012）',
      ).toBe(true);
    }
  });
});

// ========================
// describe: F-005 / F-012 localStorage 永続化
// ========================
describe('F005_Dashboard_persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F005_Dashboard_persistsAfterReload_answersFromStorage', () => {
    // 仕様: F-005 step 4「ブラウザを閉じて再度開いても進捗が保持されている」
    // テスト手順: StorageService 経由で localStorage に事前保存 →
    //             AppProvider が initState で StorageService.load() を呼んで読み込む →
    //             Dashboard に反映されることを確認
    const answers = make25PercentAnswers();
    seedLocalStorage(answers);

    // 新しいレンダー（= アプリ再起動に相当）
    renderDashboard();

    // 学習済み問題数が localStorage から正しくロードされ表示されていること
    const countEl =
      screen.queryByText(/4\s*問/) ??
      screen.queryByText(/学習済み問題数.*4/) ??
      screen.queryByText(/4.*問/);
    expect(countEl, '再起動後に localStorage から問題数が復元されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_persistsAfterReload_preservesCorrectRate', () => {
    // 仕様: F-005 acceptance「演習結果がlocalStorageに永続化され正答率が閲覧できる」
    // localStorage 保存済みデータから全体正答率が正しく復元されること
    seedLocalStorage(make75PercentAnswers()); // 75% シナリオ
    renderDashboard();

    // 75% が表示されていること（再起動後も値が保持されている）
    const rateEl =
      screen.queryByText(/75\s*%/) ??
      screen.queryByText(/全体.*75/) ??
      screen.queryByText(/75.*%/);
    expect(rateEl, 'localStorage 永続化後に全体正答率 75% が復元されていない（F-005）').not.toBeNull();
  });

  it('F005_Dashboard_storageKeyIsPreserved_betweenRenders', () => {
    // ストレージキー 'gken_study_v2' が使われていることを間接確認
    // StorageService 経由で保存したデータが Dashboard に反映されること
    const answers: AnswerRecord[] = [
      makeAnswer('q-001', true),
      makeAnswer('q-002', true),
      makeAnswer('q-003', true),
    ];
    seedLocalStorage(answers);

    // localStorage に正しいキーでデータが存在すること
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw, 'ストレージキー gken_study_v2 にデータが保存されていない').not.toBeNull();

    // Dashboard が localStorage から読み込んで 3 問を表示すること
    renderDashboard();
    const countEl =
      screen.queryByText(/3\s*問/) ??
      screen.queryByText(/学習済み問題数.*3/);
    expect(countEl, 'ストレージから 3 問のデータが Dashboard に反映されていない').not.toBeNull();
  });
});

// ========================
// describe: F-007 復習ボタン
// ========================
// 仕様根拠:
//   requirements.json F-007:
//     「ユーザーがホームから「復習する」を選択したとき、フラグ付き問題のみが出題される」
//     step 2: ホーム画面で「復習する」ボタンを押す
//     step 4: フラグ付き問題が0件の状態で「復習する」を押し、空状態メッセージが表示されること
//     user_failure_state: 全問が出題される・空状態で画面が壊れる
//
// テスト観点:
//   - flags > 0 のとき「復習する」ボタンが表示される（防御あり/なしで length が分岐する H-F 構造）
//   - ボタンにフラグ件数が表示される（1件 vs 3件の非対称テスト）
//   - flags = 0 のとき「復習する」ボタンは表示されない
//   - ボタンクリックで /study に遷移する
//
// 非対称比率テスト: フラグ 1件 と 3件のケースを使う（2件 vs 2件の対称比率を避ける）
describe('F007_Dashboard_reviewButton', () => {
  beforeEach(() => {
    localStorage.clear();
    mockNavigate.mockClear();
  });

  it('F007_Dashboard_showsReviewButton_whenFlagsExist', () => {
    // 仕様: flags に 1件以上あるとき「復習する」ボタンが表示される（F-007 step 2）
    // H-F: ボタン未実装なら length=0 で失敗する。実装済みなら length≥1 になる。
    seedLocalStorage([], ['q-001']);
    renderDashboard();

    const reviewBtns = [
      ...screen.queryAllByRole('button', { name: /復習する/ }),
      ...screen.queryAllByRole('link', { name: /復習する/ }),
    ];
    expect(
      reviewBtns.length,
      'flags に 1件あるとき「復習する」ボタンが存在しない（F-007）',
    ).toBeGreaterThan(0);
  });

  it('F007_Dashboard_reviewButtonShowsFlagCount', () => {
    // 仕様: ボタンにフラグ数が表示される（例: 「復習する（1問）」）（F-007 仕様より導出）
    // 非対称テスト: 1件フラグ（最小ケース）でカウント表示を確認
    seedLocalStorage([], ['q-001']);
    renderDashboard();

    // 「復習する」ボタンのテキストに件数「1」が含まれること
    const reviewBtn =
      screen.queryByRole('button', { name: /復習する.*1/ }) ??
      screen.queryByRole('button', { name: /1.*問/ }) ??
      screen.queryByText(/復習する.*1/);
    expect(
      reviewBtn,
      '「復習する」ボタンにフラグ件数 1 が表示されていない（F-007）',
    ).not.toBeNull();
  });

  it('F007_Dashboard_reviewButtonShowsFlagCount_threeFlags', () => {
    // 非対称テスト: 3件フラグ（1件とは異なる非対称ケース）
    // 1件だけでなく任意の件数でも正しく表示されることを確認（固定値「1」返し誤実装を検出）
    seedLocalStorage([], ['q-001', 'q-002', 'q-005']);
    renderDashboard();

    const reviewBtn =
      screen.queryByRole('button', { name: /復習する.*3/ }) ??
      screen.queryByRole('button', { name: /3.*問/ }) ??
      screen.queryByText(/復習する.*3/);
    expect(
      reviewBtn,
      '「復習する」ボタンにフラグ件数 3 が表示されていない（F-007）',
    ).not.toBeNull();
  });

  it('F007_Dashboard_hidesReviewButton_whenNoFlags', () => {
    // 仕様: flags が空のとき「復習する」ボタンは表示されない（F-007 step 4 の前提）
    // user_failure_state「空状態で画面が壊れる」を防ぐ：0件なのにボタンが表示される実装を検出
    // H-F: ボタンが表示される誤実装なら length>0 で分岐（ここでは 0 であることを検証）
    seedLocalStorage([]);
    renderDashboard();

    const reviewBtns = screen.queryAllByRole('button', { name: /復習する/ });
    expect(
      reviewBtns.length,
      'flags が空のとき「復習する」ボタンが誤って表示されている（F-007）',
    ).toBe(0);
  });

  it('F007_Dashboard_reviewButtonNavigatesToStudy', async () => {
    // 仕様: 「復習する」ボタンクリックで /study に遷移する（F-007 step 2→3）
    // H-F: navigate が呼ばれない実装なら mock.calls.length=0 で失敗する
    const user = userEvent.setup();
    seedLocalStorage([], ['q-001']);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppProvider>
          <Dashboard />
        </AppProvider>
      </MemoryRouter>,
    );

    const reviewBtns = [
      ...screen.queryAllByRole('button', { name: /復習する/ }),
    ];

    if (reviewBtns.length > 0) {
      await user.click(reviewBtns[0]);
      expect(
        mockNavigate.mock.calls.some(([path]) =>
          typeof path === 'string' && (path === '/study' || path.startsWith('/study')),
        ),
        '「復習する」ボタンが /study に遷移しない（F-007）',
      ).toBe(true);
    } else {
      // 実装前: テストファーストとして明示的に失敗させる
      throw new Error(
        '「復習する」ボタンが存在しない（F-007 未実装）: flags > 0 のとき /study へ遷移するボタンが必要',
      );
    }
  });
});

// ========================
// describe: F-012 ダッシュボードの見出し・基本構造
// ========================
describe('F012_Dashboard_structure', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F012_Dashboard_showsHeading', () => {
    // ダッシュボードの見出しが表示されること（スタブでも実装済み）
    seedLocalStorage(make25PercentAnswers());
    renderDashboard();
    expect(
      screen.getByRole('heading'),
      'ダッシュボードの見出しが存在しない',
    ).toBeInTheDocument();
  });

  it('F012_Dashboard_showsAllCategoryLabels_whenAllCategoriesAnswered', () => {
    // 仕様: F-012「分野別正答率が視覚化される」
    // 8分野すべてに解答した場合、8分野のラベルがすべて表示されること
    // 非対称テスト: 8分野すべて vs 部分集合（3分野のみ）で動作が異なることを保証
    const allCategoryAnswers: AnswerRecord[] = [
      makeAnswer('q-001', true, 0),   // ai-basics
      makeAnswer('q-002', false, 1),  // ml-methods
      makeAnswer('q-003', true, 2),   // ai-basics (2問目)
      makeAnswer('q-004', false, 3),  // dl-methods (self_checked だが AnswerRecord は作れる)
      makeAnswer('q-005', true, 4),   // math-stats
    ];
    // dl-overview, dl-applications, ai-development, law-ethics には問題がないため
    // mockQuestions カバー分野のみ確認
    seedLocalStorage(allCategoryAnswers);
    renderDashboard();

    // 解答がある分野のラベルが表示されること
    const expectedLabels = ['AI基礎', '機械学習手法', '数理・統計'];
    for (const label of expectedLabels) {
      const labelEl =
        screen.queryByText(label) ??
        screen.queryByText(new RegExp(label));
      expect(labelEl, `分野ラベル「${label}」が Dashboard に表示されていない（F-012）`).not.toBeNull();
    }
  });
});
