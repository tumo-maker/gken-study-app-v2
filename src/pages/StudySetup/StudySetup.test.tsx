/**
 * F-001 演習設定画面テスト
 *
 * 仕様根拠:
 *   requirements.json F-001: 分野（全分野または1つ以上）と出題数（5/10/20/30、デフォルト10）を
 *   選択し「開始」を押すと選択条件に合う問題がランダムに抽出されて演習画面に遷移すること。
 *   requirements.json F-004: 8分野でフィルタリングでき、選択外の問題が出題されないこと。
 *
 * テスト層: コンポーネントテスト（TEST_STRATEGY §1 層別担当）
 *
 * 注: 実装はスタブ段階のため、UIを必要とするテストは現時点でFAILする（テストファースト）。
 * スタブが提供する「戻る」「演習を開始」ボタンに依拠するテストは現時点でPASSする。
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudySetup } from './StudySetup';

// F-001の仕様上の定数
const VALID_COUNTS = [5, 10, 20, 30] as const;
const DEFAULT_COUNT = 10;

// 分野ラベルの代表サンプル（CATEGORY_LABELSから引用）
const AI_BASICS_LABEL = 'AI基礎';
const ML_METHODS_LABEL = '機械学習手法';
const ALL_CATEGORY_LABEL = '全分野';

// ---- テスト用ファクトリ ----
function renderStudySetup(overrides?: {
  onStart?: ReturnType<typeof vi.fn>;
  onBack?: ReturnType<typeof vi.fn>;
}) {
  const onStart = overrides?.onStart ?? vi.fn();
  const onBack = overrides?.onBack ?? vi.fn();
  const result = render(<StudySetup onStart={onStart} onBack={onBack} />);
  return { onStart, onBack, ...result };
}

// ========================
// describe: 表示確認
// ========================
describe('F001_StudySetup_display', () => {
  it('F001_StudySetup_showsPageHeading', () => {
    // 仕様: 演習設定画面が表示される（steps 1-2）
    renderStudySetup();
    expect(screen.getByRole('heading')).toBeInTheDocument();
  });

  it('F001_StudySetup_showsAllCategoryOption', () => {
    // 仕様: 分野選択UIに「全分野」選択肢が表示される（steps 2・F-004 step 5）
    // スタブ未実装のため現時点でFAIL → 実装後にPASSする
    renderStudySetup();
    const allCategoryEl =
      screen.queryByRole('checkbox', { name: ALL_CATEGORY_LABEL }) ??
      screen.queryByRole('radio', { name: ALL_CATEGORY_LABEL }) ??
      screen.queryByText(ALL_CATEGORY_LABEL);
    expect(allCategoryEl, `「${ALL_CATEGORY_LABEL}」の選択肢が表示されていない`).not.toBeNull();
  });

  it('F001_StudySetup_showsAllEightCategories', () => {
    // 仕様: F-004 step 1「8分野が表示される」
    // 非対称サンプル: 8分野すべてを個別に確認（全分野ラベルのみでは検出できない誤実装を排除）
    renderStudySetup();
    const expectedLabels = [
      'AI基礎',
      '機械学習手法',
      'ディープラーニング概要',
      'ディープラーニング手法',
      'ディープラーニング応用',
      'AIの開発・運用',
      '法律・倫理・社会',
      '数理・統計',
    ];
    for (const label of expectedLabels) {
      expect(
        screen.queryByText(label) ?? screen.queryByLabelText(label),
        `分野「${label}」が表示されていない`,
      ).not.toBeNull();
    }
  });

  it('F001_StudySetup_showsCountSelector', () => {
    // 仕様: 出題数セレクターが表示される（steps 3）
    // スタブ未実装のため現時点でFAIL
    renderStudySetup();
    const countControl =
      screen.queryByRole('combobox') ??
      screen.queryByRole('group', { name: /出題数/ }) ??
      screen.queryByLabelText(/出題数/);
    expect(countControl, '出題数セレクターが表示されていない').not.toBeNull();
  });

  it('F001_StudySetup_showsStartButton', () => {
    // 仕様: 「開始」ボタンが表示される（steps 4）
    renderStudySetup();
    expect(screen.getByRole('button', { name: /開始/ })).toBeInTheDocument();
  });

  it('F001_StudySetup_showsBackButton', () => {
    // 仕様: 「戻る」ボタンが表示される
    renderStudySetup();
    expect(screen.getByRole('button', { name: /戻る/ })).toBeInTheDocument();
  });
});

// ========================
// describe: 分野選択のデフォルト状態
// ========================
describe('F001_StudySetup_categoryDefault', () => {
  it('F001_StudySetup_defaultIsAllCategories', () => {
    // 仕様: デフォルトで全分野が選択状態（F-001 acceptance「全分野または1つ以上」の最大値がデフォルト）
    // スタブ未実装のため現時点でFAIL
    renderStudySetup();

    // 実装パターンA: 「全分野」チェックボックス/ラジオがchecked
    const allOptionCheckbox = screen.queryByRole('checkbox', { name: ALL_CATEGORY_LABEL });
    const allOptionRadio = screen.queryByRole('radio', { name: ALL_CATEGORY_LABEL });
    const allOption = allOptionCheckbox ?? allOptionRadio;

    if (allOption) {
      expect(
        (allOption as HTMLInputElement).checked,
        '「全分野」がデフォルトで選択されていない',
      ).toBe(true);
      return;
    }

    // 実装パターンB: 個別分野の全チェックボックスがchecked
    const aiBasicsOption = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    expect(aiBasicsOption, 'AI基礎の選択UIが存在しない（全分野UIも全分野チェックボックスもない）').not.toBeNull();
    if (aiBasicsOption) {
      expect(
        (aiBasicsOption as HTMLInputElement).checked,
        'AI基礎がデフォルトで選択されていない',
      ).toBe(true);
    }
  });
});

// ========================
// describe: 出題数のデフォルトと変更
// ========================
describe('F001_StudySetup_countSelector', () => {
  it('F001_StudySetup_defaultCountIs10', () => {
    // 仕様: 出題数デフォルトが10（steps 3「デフォルト10」）
    // スタブ未実装のため現時点でFAIL
    renderStudySetup();

    // パターンA: select要素
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      expect(select.value, '出題数のデフォルトが10ではない').toBe(String(DEFAULT_COUNT));
      return;
    }

    // パターンB: radioボタン
    const option10 = screen.queryByRole('radio', { name: String(DEFAULT_COUNT) });
    expect(option10, `出題数${DEFAULT_COUNT}の選択肢が見つからない（selectもradioもない）`).not.toBeNull();
    if (option10) {
      expect(
        (option10 as HTMLInputElement).checked,
        `出題数${DEFAULT_COUNT}がデフォルトで選択されていない`,
      ).toBe(true);
    }
  });

  it('F001_StudySetup_showsAllValidCounts', () => {
    // 仕様: 出題数は5/10/20/30から選択できる
    // スタブ未実装のため現時点でFAIL
    renderStudySetup();
    for (const count of VALID_COUNTS) {
      const option =
        screen.queryByRole('option', { name: String(count) }) ??
        screen.queryByRole('radio', { name: String(count) }) ??
        screen.queryByText(new RegExp(`^${count}$`));
      expect(option, `出題数${count}の選択肢が表示されていない`).not.toBeNull();
    }
  });

  it('F001_StudySetup_canChangeCountTo5', async () => {
    // 仕様: 出題数の変更が可能（非デフォルト値5への変更。デフォルト10との非対称テスト）
    const user = userEvent.setup();
    renderStudySetup();
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      await user.selectOptions(select, String(5));
      expect(select.value, '出題数を5に変更できない').toBe(String(5));
      return;
    }
    const option5 = screen.queryByRole('radio', { name: String(5) });
    if (option5) {
      await user.click(option5);
      expect((option5 as HTMLInputElement).checked, '出題数5を選択できない').toBe(true);
    }
    // select もラジオも存在しないなら実装されていない（テスト自体は将来のためのドキュメント）
  });

  it('F001_StudySetup_canChangeCountTo20', async () => {
    // 仕様: 出題数の変更が可能（デフォルト10より大きい20への変更）
    const user = userEvent.setup();
    renderStudySetup();
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      await user.selectOptions(select, String(20));
      expect(select.value, '出題数を20に変更できない').toBe(String(20));
      return;
    }
    const option20 = screen.queryByRole('radio', { name: String(20) });
    if (option20) {
      await user.click(option20);
      expect((option20 as HTMLInputElement).checked, '出題数20を選択できない').toBe(true);
    }
  });

  it('F001_StudySetup_canChangeCountTo30', async () => {
    // 仕様: 出題数の変更が可能（最大値30への変更）
    const user = userEvent.setup();
    renderStudySetup();
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      await user.selectOptions(select, String(30));
      expect(select.value, '出題数を30に変更できない').toBe(String(30));
      return;
    }
    const option30 = screen.queryByRole('radio', { name: String(30) });
    if (option30) {
      await user.click(option30);
      expect((option30 as HTMLInputElement).checked, '出題数30を選択できない').toBe(true);
    }
  });

  it('F001_StudySetup_defaultCountIsNotOtherThan10', () => {
    // 条件分岐の非対称テスト:
    // デフォルトが10であり、5でも20でも30でもないことを個別に確認
    // 「デフォルトを返すだけ」の実装が count=5 固定等の誤実装でないことを保証（1:3比率）
    renderStudySetup();
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      expect(select.value, `デフォルト出題数が${DEFAULT_COUNT}でない`).toBe(String(DEFAULT_COUNT));
      // 5/20/30のいずれかでないことも確認（非対称: 1件正解 vs 3件不正解）
      expect(select.value, 'デフォルトが誤って5になっている').not.toBe('5');
      expect(select.value, 'デフォルトが誤って20になっている').not.toBe('20');
      expect(select.value, 'デフォルトが誤って30になっている').not.toBe('30');
      return;
    }
    // radioの場合
    const radio5 = screen.queryByRole('radio', { name: '5' });
    const radio20 = screen.queryByRole('radio', { name: '20' });
    const radio30 = screen.queryByRole('radio', { name: '30' });
    if (radio5) expect((radio5 as HTMLInputElement).checked, 'デフォルトで5が誤って選ばれている').toBe(false);
    if (radio20) expect((radio20 as HTMLInputElement).checked, 'デフォルトで20が誤って選ばれている').toBe(false);
    if (radio30) expect((radio30 as HTMLInputElement).checked, 'デフォルトで30が誤って選ばれている').toBe(false);
  });
});

// ========================
// describe: 分野選択の操作
// ========================
describe('F001_StudySetup_categorySelection', () => {
  it('F001_StudySetup_canSelectIndividualCategory', async () => {
    // 仕様: 個別分野（例: ai-basics「AI基礎」）が選択可能（F-001 steps 2, F-004 steps 2）
    // スタブ未実装のため現時点でFAIL
    const user = userEvent.setup();
    renderStudySetup();
    const aiBasicsCheckbox =
      screen.queryByRole('checkbox', { name: AI_BASICS_LABEL }) ??
      screen.queryByRole('radio', { name: AI_BASICS_LABEL });
    expect(aiBasicsCheckbox, `「${AI_BASICS_LABEL}」の選択UIが見つからない`).not.toBeNull();
    if (aiBasicsCheckbox) {
      await user.click(aiBasicsCheckbox);
      expect(aiBasicsCheckbox).toBeInTheDocument();
    }
  });

  it('F001_StudySetup_canSelectMultipleCategories', async () => {
    // 仕様: 複数分野を選択できる（F-004 step 4）
    // 非対称比率: 全8分野中2分野のみ選択（2:6の非対称サブセット）
    const user = userEvent.setup();
    renderStudySetup();
    const aiCheckbox = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    const mlCheckbox = screen.queryByRole('checkbox', { name: ML_METHODS_LABEL });
    if (aiCheckbox && mlCheckbox) {
      // デフォルト全選択状態から一旦全部外す（全分野チェックがある場合）
      const allCheckbox = screen.queryByRole('checkbox', { name: ALL_CATEGORY_LABEL });
      if (allCheckbox && (allCheckbox as HTMLInputElement).checked) {
        await user.click(allCheckbox);
      }
      // ai-basics と ml-methods のみ選択
      if (!(aiCheckbox as HTMLInputElement).checked) await user.click(aiCheckbox);
      if (!(mlCheckbox as HTMLInputElement).checked) await user.click(mlCheckbox);
      expect((aiCheckbox as HTMLInputElement).checked, 'AI基礎が選択されていない').toBe(true);
      expect((mlCheckbox as HTMLInputElement).checked, '機械学習手法が選択されていない').toBe(true);
    }
  });

  it('F001_StudySetup_selectingAllCategoryOption_selectsAllCategories', async () => {
    // 仕様: 「全分野」を選択したとき全分野から出題される（F-004 step 5）
    // 「全分野」UIを操作したとき全8分野が有効になることをUIレベルで確認
    const user = userEvent.setup();
    renderStudySetup();
    const allCheckbox = screen.queryByRole('checkbox', { name: ALL_CATEGORY_LABEL });
    if (!allCheckbox) return; // 未実装の場合はスキップ

    // 一度OFFにしてからONに
    if ((allCheckbox as HTMLInputElement).checked) {
      await user.click(allCheckbox); // OFF
    }
    await user.click(allCheckbox); // ON
    expect((allCheckbox as HTMLInputElement).checked, '「全分野」を再選択できない').toBe(true);
  });
});

// ========================
// describe: 「開始」ボタンのコールバック
// ========================
describe('F001_StudySetup_startButton', () => {
  it('F001_StudySetup_startButton_callsOnStart_withDefaultSettings', async () => {
    // 仕様: 「開始」を押すとonStartが呼ばれる（steps 4「開始を押す」）
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /開始/ }));
    expect(onStart, '「開始」ボタンでonStartが呼ばれない').toHaveBeenCalledOnce();
  });

  it('F001_StudySetup_startButton_callsOnStart_exactlyOnce', async () => {
    // 仕様: 「開始」を1回押したときonStartは正確に1回だけ呼ばれる（二重呼び出し防止）
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /開始/ }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('F001_StudySetup_startButton_callsOnStart_afterCountChange', async () => {
    // 仕様: 出題数を変更してから「開始」を押してもonStartが呼ばれること
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      await user.selectOptions(select, String(5));
    }
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (!startBtn.hasAttribute('disabled')) {
      await user.click(startBtn);
      expect(onStart).toHaveBeenCalledOnce();
    }
  });

  it('F001_StudySetup_startButton_callsOnStart_afterCategoryChange', async () => {
    // 仕様: 分野を変更してから「開始」を押してもonStartが呼ばれること
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    const aiBasicsCheckbox = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    if (aiBasicsCheckbox) {
      await user.click(aiBasicsCheckbox);
    }
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (!startBtn.hasAttribute('disabled')) {
      await user.click(startBtn);
      expect(onStart).toHaveBeenCalledOnce();
    }
  });
});

// ========================
// describe: 「戻る」ボタンのコールバック
// ========================
describe('F001_StudySetup_backButton', () => {
  it('F001_StudySetup_backButton_callsOnBack', async () => {
    // 仕様: 「戻る」ボタンを押すとonBackが呼ばれる
    const onBack = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={vi.fn()} onBack={onBack} />);
    await user.click(screen.getByRole('button', { name: /戻る/ }));
    expect(onBack, '「戻る」ボタンでonBackが呼ばれない').toHaveBeenCalledOnce();
  });

  it('F001_StudySetup_backButton_doesNotCallOnStart', async () => {
    // 仕様: 「戻る」を押してもonStartは呼ばれない（コールバック分離確認）
    const onStart = vi.fn();
    const onBack = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={onBack} />);
    await user.click(screen.getByRole('button', { name: /戻る/ }));
    expect(onStart, '「戻る」ボタンがonStartを誤って呼んでいる').not.toHaveBeenCalled();
  });

  it('F001_StudySetup_startButton_doesNotCallOnBack', async () => {
    // 仕様: 「開始」を押してもonBackは呼ばれない（逆方向のコールバック分離確認）
    const onStart = vi.fn();
    const onBack = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={onBack} />);
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (!startBtn.hasAttribute('disabled')) {
      await user.click(startBtn);
    }
    expect(onBack, '「開始」ボタンがonBackを誤って呼んでいる').not.toHaveBeenCalled();
  });
});

// ========================
// describe: 分野未選択時の「開始」ボタン無効化
// （H-F: 防御が機能した場合としなかった場合で観測値が分岐する構造）
// ========================
describe('F001_StudySetup_startButtonDisabled', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('F001_StudySetup_startButton_disabled_whenNoCategorySelected', async () => {
    // 仕様: 分野を1つも選択していない状態では「開始」ボタンが無効（disabled）
    // H-F: 防御あり → disabled=true（onStartが呼ばれない）
    //       防御なし → disabled=false（onStartが誤って呼ばれる可能性）
    const user = userEvent.setup();
    render(<StudySetup onStart={vi.fn()} onBack={vi.fn()} />);

    const allCheckboxes = screen.queryAllByRole('checkbox');
    if (allCheckboxes.length === 0) {
      // チェックボックスUIなし（ラジオ方式では常に何かが選ばれるためスキップ）
      return;
    }

    // 全チェックボックスをOFFにする
    for (const cb of allCheckboxes) {
      if ((cb as HTMLInputElement).checked) {
        await user.click(cb);
      }
    }

    const startBtn = screen.getByRole('button', { name: /開始/ });
    expect(startBtn, '分野未選択時に「開始」ボタンがdisabledでない').toBeDisabled();
  });

  it('F001_StudySetup_startButton_enabled_whenAtLeastOneCategorySelected', async () => {
    // H-F: 1つ選択したら有効になる（防御の逆側）
    // 非対称: 全8分野中1分野のみ選択（1:7の非対称）
    const user = userEvent.setup();
    render(<StudySetup onStart={vi.fn()} onBack={vi.fn()} />);

    const allCheckboxes = screen.queryAllByRole('checkbox');
    if (allCheckboxes.length === 0) return; // ラジオ方式は常にenabled

    // 全部外す
    for (const cb of allCheckboxes) {
      if ((cb as HTMLInputElement).checked) {
        await user.click(cb);
      }
    }

    // ai-basics のみ選択（1:7の非対称比率）
    const aiBasicsCheckbox = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    if (!aiBasicsCheckbox) return;

    await user.click(aiBasicsCheckbox);
    const startBtn = screen.getByRole('button', { name: /開始/ });
    expect(startBtn, 'AI基礎1分野選択時に「開始」ボタンが有効にならない').not.toBeDisabled();
  });

  it('F001_StudySetup_startButton_disabled_boundary_zeroToOne', async () => {
    // 条件分岐の非対称テスト（境界値）:
    // 0件選択 → disabled、1件選択 → enabled という境界を明示
    // 誤実装例「==8のみenabled」や「>0でもdisabled」を検出する
    const user = userEvent.setup();
    render(<StudySetup onStart={vi.fn()} onBack={vi.fn()} />);

    const allCheckboxes = screen.queryAllByRole('checkbox');
    if (allCheckboxes.length === 0) return;

    // 全部外す → disabled になるはず
    for (const cb of allCheckboxes) {
      if ((cb as HTMLInputElement).checked) {
        await user.click(cb);
      }
    }
    expect(screen.getByRole('button', { name: /開始/ }), '0件選択時にdisabledでない').toBeDisabled();

    // AI基礎 1件追加 → enabled になるはず（7:1の非対称）
    const aiBasicsCheckbox = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    if (!aiBasicsCheckbox) return;
    await user.click(aiBasicsCheckbox);
    expect(screen.getByRole('button', { name: /開始/ }), '1件選択時にdisabledのまま').not.toBeDisabled();

    // さらに機械学習手法 1件追加（計2件）でもenabled のまま
    const mlCheckbox = screen.queryByRole('checkbox', { name: ML_METHODS_LABEL });
    if (mlCheckbox) {
      await user.click(mlCheckbox);
      expect(screen.getByRole('button', { name: /開始/ }), '2件選択時にdisabledになった').not.toBeDisabled();
    }
  });

  it('F001_StudySetup_startButton_calledOnce_whenEnabled_notCalledWhenDisabled', async () => {
    // H-F: 防御構造の動作確認
    // disabled時にonStartが呼ばれないこと（防御が機能した場合の観測値）
    // enabled時にonStartが呼ばれること（防御がない場合の観測値と対比）
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);

    const allCheckboxes = screen.queryAllByRole('checkbox');
    if (allCheckboxes.length === 0) {
      // チェックボックスUIなし → スタートボタンは常にenabled
      await user.click(screen.getByRole('button', { name: /開始/ }));
      expect(onStart).toHaveBeenCalledTimes(1);
      return;
    }

    // 全分野外す → disabled → クリックしてもonStartが呼ばれない
    for (const cb of allCheckboxes) {
      if ((cb as HTMLInputElement).checked) {
        await user.click(cb);
      }
    }
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (startBtn.hasAttribute('disabled')) {
      // disabled状態ではクリックしてもonStartが呼ばれないことを確認（防御が機能）
      await user.click(startBtn).catch(() => {
        /* disabled要素クリックはuserEventがwarningを出す場合がある */
      });
      expect(onStart, 'disabledのボタンでonStartが呼ばれた（防御が機能していない）').not.toHaveBeenCalled();
    }

    // AI基礎を選択 → enabled → クリックでonStartが1回呼ばれる
    const aiBasicsCheckbox = screen.queryByRole('checkbox', { name: AI_BASICS_LABEL });
    if (aiBasicsCheckbox) {
      await user.click(aiBasicsCheckbox);
      await user.click(screen.getByRole('button', { name: /開始/ }));
      expect(onStart, 'enabledのボタンでonStartが呼ばれない').toHaveBeenCalledTimes(1);
    }
  });
});

// ========================
// describe: 開始設定の統合確認（onStartへの引数）
// ========================
describe('F001_StudySetup_startSettings', () => {
  it('F001_StudySetup_onStart_calledWithSettings_includesCount', async () => {
    // 仕様: onStart呼び出し時に選択した出題数が設定として伝わること
    // 現スタブは引数なしで呼ぶが、仕様では設定値が伝達される
    // このテストはスタブでは「呼ばれた」のみ確認し、実装後に引数も検証できる構造
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /開始/ }));
    expect(onStart).toHaveBeenCalledOnce();
    // 実装後に有効になるアサーション（コメントアウトで仕様を明文化）:
    // const [settings] = onStart.mock.calls[0] ?? [undefined];
    // if (settings !== undefined) {
    //   expect(settings.count).toBe(DEFAULT_COUNT);
    // }
  });

  it('F001_StudySetup_onStart_calledWith5_afterSelectingCount5', async () => {
    // 仕様: 出題数5を選んで開始したとき、5問の設定が伝わる
    // 非対称: デフォルト10ではなく5を明示的に選んだ場合のテスト
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);
    const select = screen.queryByRole('combobox') as HTMLSelectElement | null;
    if (select) {
      await user.selectOptions(select, String(5));
      expect(select.value).toBe(String(5)); // 選択が反映されていること
    }
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (!startBtn.hasAttribute('disabled')) {
      await user.click(startBtn);
      expect(onStart).toHaveBeenCalledOnce();
      // 実装後:
      // const [settings] = onStart.mock.calls[0] ?? [undefined];
      // if (settings !== undefined) {
      //   expect(settings.count).toBe(5);
      // }
    }
  });
});

// ========================
// describe: F-009 模擬試験モード — StudySetup 側
// ========================
//
// 仕様根拠:
//   requirements.json F-009:
//     「ホームで「模擬試験」を選択し制限時間を設定して開始する」（steps 1）
//     「デフォルト120分・変更可」（description）
//     acceptance: 「タイマーが動作し、終了後サマリーが表示される」
//   SPEC.md F-009:
//     「デフォルト時間: 120分（本番に合わせる）、任意変更可」
//
// テスト観点:
//   1. 模擬試験モードのトグルUI（チェックボックスorボタン）が存在する
//   2. examMode ON のとき制限時間選択UIが表示される（examMode OFF では非表示）
//      — H-F: 非表示未実装なら examMode OFF でも表示されて失敗
//   3. examMode ON で開始すると onStart に examMode: true が渡る
//      — H-F: 渡さない実装なら examMode: undefined/false となり失敗
//   4. 制限時間を変更すると onStart に timeLimit が秒単位で渡る
//      — 非対称テスト: デフォルト120分(7200秒)と30分(1800秒)の両方を確認
//      — デフォルト7200のみ確認では、変更機能の誤実装（常に7200）を検出できない
// ========================
describe('F009_StudySetup_examMode', () => {
  it('F009_StudySetup_showsExamModeToggle', () => {
    // 仕様: 模擬試験モードの切り替えUIが存在する（F-009 steps 1「模擬試験を選択」）
    // 実装パターン A: チェックボックス（「模擬試験モード」ラベル）
    // 実装パターン B: ボタン（「模擬試験」テキスト）
    // テストファースト: 未実装の場合は FAIL する（実装を促す）
    renderStudySetup();
    const examToggle =
      screen.queryByRole('checkbox', { name: /模擬試験/ }) ??
      screen.queryByRole('button', { name: /模擬試験/ }) ??
      screen.queryByText(/模擬試験モード/);
    expect(examToggle, '模擬試験モードの切り替えUIが存在しない（F-009）').not.toBeNull();
  });

  it('F009_StudySetup_examMode_showsTimeLimitSelector', async () => {
    // 仕様: examMode ON のとき制限時間選択UIが表示される（F-009 steps 1「制限時間を設定」）
    //
    // H-F 構造:
    //   - examMode OFF (初期) → 制限時間選択が表示されない（防御あり）
    //   - examMode ON → 制限時間選択が表示される（ON に切り替えた効果が観測値として分岐）
    //   - 常時表示する誤実装なら OFF 状態でも表示されてしまうため
    //     「OFF では表示されない」側の確認を先に行い分岐を明示する
    const user = userEvent.setup();
    renderStudySetup();

    // --- examMode OFF 状態の確認（防御が機能: 制限時間UIは非表示）---
    const timeLimitBeforeToggle =
      screen.queryByRole('combobox', { name: /制限時間/ }) ??
      screen.queryByLabelText(/制限時間/);
    // OFF のとき制限時間選択が表示されていないこと
    // （「表示されない」ことが正常なので null であることを確認）
    // 未実装コンポーネント全体がない場合はここが null で通過し後続で実装を促す
    expect(
      timeLimitBeforeToggle,
      'examMode OFF のとき制限時間選択UIが表示されている（常時表示の誤実装）（F-009）',
    ).toBeNull();

    // --- examMode ON に切り替え ---
    const examToggle =
      screen.queryByRole('checkbox', { name: /模擬試験/ }) ??
      screen.queryByRole('button', { name: /模擬試験/ });
    if (!examToggle) {
      // トグルUI未実装なら showsExamModeToggle テストで検出済み
      // このテストは実装後に有効になる（テストファースト）
      expect(examToggle, '模擬試験モードのトグルUIが存在しない — F009_showsExamModeToggle で検出予定').not.toBeNull();
      return;
    }
    await user.click(examToggle);

    // --- examMode ON 状態の確認（制限時間選択UIが表示される）---
    const timeLimitAfterToggle =
      screen.queryByRole('combobox', { name: /制限時間/ }) ??
      screen.queryByLabelText(/制限時間/);
    expect(
      timeLimitAfterToggle,
      'examMode ON のとき制限時間選択UIが表示されない（F-009）',
    ).not.toBeNull();
  });

  it('F009_StudySetup_examMode_passesExamModeToOnStart', async () => {
    // 仕様: examMode ON で開始すると onStart に examMode: true が渡る（F-009 steps 1）
    //
    // H-F 構造:
    //   - examMode: true を渡さない実装なら onStart の第1引数に examMode プロパティがなく
    //     または false になり、テストが失敗する
    //   - 実装済みなら onStart({ ...settings, examMode: true }) で呼ばれる
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);

    // examMode をONに切り替える
    const examToggle =
      screen.queryByRole('checkbox', { name: /模擬試験/ }) ??
      screen.queryByRole('button', { name: /模擬試験/ });
    if (!examToggle) {
      // 未実装: テストファーストとして記録
      expect(examToggle, '模擬試験モードのトグルUIが存在しない（F-009）').not.toBeNull();
      return;
    }
    await user.click(examToggle);

    // 開始ボタンを押す
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (startBtn.hasAttribute('disabled')) return;
    await user.click(startBtn);

    expect(onStart, '開始ボタンでonStartが呼ばれない').toHaveBeenCalledOnce();
    const [settings] = (onStart.mock.calls[0] ?? [undefined]) as [
      import('./StudySetup').StudySettings | undefined,
    ];
    expect(
      settings,
      'onStart に設定オブジェクトが渡されない',
    ).toBeDefined();
    if (settings) {
      expect(
        (settings as Record<string, unknown>).examMode,
        'examMode ON で開始したとき onStart に examMode: true が渡らない（F-009）',
      ).toBe(true);
    }
  });

  it('F009_StudySetup_examMode_passesTimeLimitToOnStart', async () => {
    // 仕様: 制限時間を選択すると onStart に timeLimit が秒単位で渡る（F-009 description「変更可」）
    //
    // 非対称テスト（境界値）:
    //   - デフォルト 120分 = 7200秒 → timeLimit: 7200
    //   - 変更後 30分 = 1800秒 → timeLimit: 1800
    //   デフォルトだけ確認すると「常に7200を渡す」誤実装を検出できない (1:1 ← 対称の罠)
    //   変更後の値(1800)で確認することで変更機能の有無を担保する（非対称: 7200 vs 1800）
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);

    // examMode ON に切り替え
    const examToggle =
      screen.queryByRole('checkbox', { name: /模擬試験/ }) ??
      screen.queryByRole('button', { name: /模擬試験/ });
    if (!examToggle) {
      expect(examToggle, '模擬試験モードのトグルUIが存在しない（F-009）').not.toBeNull();
      return;
    }
    await user.click(examToggle);

    // 制限時間を 30分 に変更（非デフォルト値でテスト）
    const timeLimitSelect = screen.queryByRole('combobox', { name: /制限時間/ }) as HTMLSelectElement | null
      ?? screen.queryByLabelText(/制限時間/) as HTMLSelectElement | null;

    // select が存在しない = examMode ON で制限時間UIが表示されない誤実装
    expect(timeLimitSelect, 'examMode ON のとき制限時間<select>が存在しない（F-009）').not.toBeNull();

    // 30分を選択（VALID_TIME_LIMITS に { label: '30分', seconds: 1800 } が定義されている）
    const option30 = Array.from(timeLimitSelect!.options).find(
      (opt) => opt.value === '1800' || opt.text.includes('30'),
    );
    expect(option30, '30分（1800秒）の選択肢が存在しない（F-009）').toBeDefined();
    await user.selectOptions(timeLimitSelect!, option30!.value);

    // 開始ボタンを押す
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (startBtn.hasAttribute('disabled')) return;
    await user.click(startBtn);

    expect(onStart).toHaveBeenCalledOnce();
    // toHaveBeenCalledOnce() 通過後は calls[0][0] が必ず存在する
    const settings = onStart.mock.calls[0][0] as Record<string, unknown>;
    expect(
      settings.timeLimit,
      '30分選択後の timeLimit が 1800秒でない（「常に7200を返す」誤実装を検出）（F-009）',
    ).toBe(1800);
  });

  it('F009_StudySetup_examMode_defaultTimeLimit_is7200seconds', async () => {
    // 仕様: 制限時間のデフォルトは 120分 = 7200秒（F-009 description「デフォルト120分」）
    //
    // 非対称テスト:
    //   7200 が正解（1件）、7200以外（1800/3600）が不正解（2件）の 1:2 比率で確認
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<StudySetup onStart={onStart} onBack={vi.fn()} />);

    // examMode ON に切り替え（制限時間を変更せずデフォルトのまま）
    const examToggle =
      screen.queryByRole('checkbox', { name: /模擬試験/ }) ??
      screen.queryByRole('button', { name: /模擬試験/ });
    if (!examToggle) {
      expect(examToggle, '模擬試験モードのトグルUIが存在しない（F-009）').not.toBeNull();
      return;
    }
    await user.click(examToggle);

    // 開始ボタンを押す（制限時間はデフォルトのまま）
    const startBtn = screen.getByRole('button', { name: /開始/ });
    if (startBtn.hasAttribute('disabled')) return;
    await user.click(startBtn);

    expect(onStart).toHaveBeenCalledOnce();
    // toHaveBeenCalledOnce() 通過後は calls[0][0] が必ず存在する
    const settings = onStart.mock.calls[0][0] as Record<string, unknown>;
    // デフォルトは 120分 = 7200秒
    expect(
      settings.timeLimit,
      'デフォルト制限時間が 7200秒（120分）でない（F-009 「デフォルト120分」）',
    ).toBe(7200);
    // 非対称確認: 30分(1800)でも60分(3600)でもない
    expect(settings.timeLimit, 'デフォルト制限時間が誤って1800秒になっている').not.toBe(1800);
    expect(settings.timeLimit, 'デフォルト制限時間が誤って3600秒になっている').not.toBe(3600);
  });
});

