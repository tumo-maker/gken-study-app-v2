/**
 * F-003 解答フィードバックテスト (FeedbackPanel コンポーネント)
 *
 * 仕様根拠:
 *   requirements.json F-003: 正解・不正解フィードバック・解説（200字以内）・根拠参照を表示し、
 *                            「次の問題へ」ボタンで次に進めること。
 *   requirements.json F-006: 苦手フラグトグル（FeedbackPanel内のフラグUI部分）。
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeedbackPanel } from './FeedbackPanel';
import { mockQuestions } from '../../test/fixtures/questions';

const question = mockQuestions[0]; // correct_choice_id: 'a', choices: [a,b,c,d]

interface OverrideProps {
  selectedChoiceId?: string;
  isCorrect?: boolean;
  isFlagged?: boolean;
  onToggleFlag?: ReturnType<typeof vi.fn>;
  onNext?: ReturnType<typeof vi.fn>;
  isLast?: boolean;
}

function renderFeedback(overrides: OverrideProps = {}) {
  const props = {
    question,
    selectedChoiceId: overrides.selectedChoiceId ?? 'a',
    isCorrect: overrides.isCorrect ?? true,
    isFlagged: overrides.isFlagged ?? false,
    onToggleFlag: overrides.onToggleFlag ?? vi.fn(),
    onNext: overrides.onNext ?? vi.fn(),
    isLast: overrides.isLast ?? false,
  };
  return render(<FeedbackPanel {...props} />);
}

// ========================
// 正誤判定表示
// ========================
describe('F003_FeedbackPanel_resultDisplay', () => {
  it('F003_FeedbackPanel_showsSeikaiWhenCorrect', () => {
    // 仕様: 正解選択時に「正解」が表示される（F-003 step 3「正解/不正解の判定が視覚的に分かること」）
    renderFeedback({ isCorrect: true, selectedChoiceId: 'a' });
    expect(screen.getByText('正解')).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_showsFuseikaiWhenIncorrect', () => {
    // 仕様: 不正解選択時に「不正解」が表示される
    renderFeedback({ isCorrect: false, selectedChoiceId: 'b' });
    expect(screen.getByText('不正解')).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_noFuseikaiWhenCorrect', () => {
    // H-F 非対称: 正解時に「不正解」は表示されない（1:1のnot確認）
    renderFeedback({ isCorrect: true, selectedChoiceId: 'a' });
    expect(screen.queryByText('不正解')).not.toBeInTheDocument();
  });

  it('F003_FeedbackPanel_noSeikaiWhenIncorrect', () => {
    // H-F 非対称: 不正解時に「正解」は表示されない
    renderFeedback({ isCorrect: false, selectedChoiceId: 'b' });
    expect(screen.queryByText('正解')).not.toBeInTheDocument();
  });
});

// ========================
// 正解ハイライト
// ========================
describe('F003_FeedbackPanel_correctHighlight', () => {
  it('F003_FeedbackPanel_showsCorrectMark', () => {
    // 仕様: 正解選択肢がハイライトされる（F-003 step 2「正解選択肢がハイライトされること」）
    // 実装: 正解選択肢に ✓ マークを付与
    renderFeedback({ isCorrect: true, selectedChoiceId: 'a' });
    expect(screen.getByText('✓')).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_correctChoiceTextVisibleWhenIncorrect', () => {
    // 仕様: 不正解時でも正解選択肢のテキストが表示される（正解を学べる）
    // 非対称: 不正解（選択肢b）時に正解（選択肢a）テキストが見える（F-003 acceptance）
    renderFeedback({ isCorrect: false, selectedChoiceId: 'b' });
    const correctChoice = question.choices.find((c) => c.id === question.correct_choice_id);
    expect(screen.getByText(correctChoice!.text)).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_correctMarkShownOnlyOnCorrectChoice', () => {
    // 非対称: 1件のみ ✓ が付く（4択中1件が正解なので）
    renderFeedback({ isCorrect: false, selectedChoiceId: 'b' });
    const marks = screen.queryAllByText('✓');
    expect(marks).toHaveLength(1);
  });

  it('F003_FeedbackPanel_incorrectSelectedHasWrongMark', () => {
    // ux-reviewer major #1: 誤答選択肢に「あなたの解答（不正解）」マーカーが表示される
    // 色のみでなくテキスト/aria で識別可能（NF-003 アクセシビリティ / WCAG 1.4.1 非色依存）
    renderFeedback({ isCorrect: false, selectedChoiceId: 'b' });
    // ✗ マーカーが1件だけ表示される（誤答選択肢のみ）
    expect(screen.getByText('✗')).toBeInTheDocument();
    expect(screen.getAllByText('✗')).toHaveLength(1);
    // aria-label で読み上げ用ラベルが付与されている
    expect(screen.getByLabelText('あなたの解答（不正解）')).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_noWrongMarkWhenCorrect', () => {
    // 非対称: 正解時は ✗ マーカーが表示されない
    renderFeedback({ isCorrect: true, selectedChoiceId: 'a' });
    expect(screen.queryByText('✗')).not.toBeInTheDocument();
  });
});

// ========================
// 解説・根拠参照
// ========================
describe('F003_FeedbackPanel_explanation', () => {
  it('F003_FeedbackPanel_showsExplanationText', () => {
    // 仕様: 解説テキストが表示される（F-003 step 4）
    renderFeedback();
    expect(screen.getByText(question.explanation)).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_showsSyllabusRef', () => {
    // 仕様: 根拠参照（シラバス章・用語）が表示される（F-003 step 5）
    renderFeedback();
    expect(screen.getByText(new RegExp(question.syllabus_ref))).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_showsBasisSummary', () => {
    // 仕様: 根拠要約（basis_summary）が表示される（CLAUDE.md コンテンツ統制・必須項目）
    // code-reviewer指摘: basis_summary が削除されても気づかないリグレッション防止
    renderFeedback();
    expect(screen.getByText(question.basis_summary)).toBeInTheDocument();
  });
});

// ========================
// フラグボタン（F-006 対応 UI）
// ========================
describe('F003_FeedbackPanel_flagButton', () => {
  it('F003_FeedbackPanel_showsFlagButtonWhenNotFlagged', () => {
    // 仕様: 「苦手フラグ」ボタンが表示される（F-003 next_action「F-006 または次問へ進む」）
    renderFeedback({ isFlagged: false });
    expect(screen.getByRole('button', { name: /苦手に追加/ })).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_showsFlaggedStateWhenFlagged', () => {
    // 仕様: フラグON時は押下状態が視覚的に分かる（aria-pressed="true"）
    renderFeedback({ isFlagged: true });
    const flagBtn = screen.getByRole('button', { name: /フラグを外す/ });
    expect(flagBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('F003_FeedbackPanel_flagButtonNotPressedWhenNotFlagged', () => {
    // 非対称: フラグOFF時は aria-pressed="false"
    renderFeedback({ isFlagged: false });
    const flagBtn = screen.getByRole('button', { name: /苦手に追加/ });
    expect(flagBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('F003_FeedbackPanel_clickFlagCallsOnToggleFlag', async () => {
    // 仕様: フラグボタンクリックで onToggleFlag が呼ばれる（F-006 step 2）
    const onToggleFlag = vi.fn();
    const user = userEvent.setup();
    renderFeedback({ isFlagged: false, onToggleFlag });
    await user.click(screen.getByRole('button', { name: /苦手に追加/ }));
    expect(onToggleFlag).toHaveBeenCalledOnce();
  });
});

// ========================
// 次の問題への遷移
// ========================
describe('F003_FeedbackPanel_navigation', () => {
  it('F003_FeedbackPanel_showsNextButtonWhenNotLast', () => {
    // 仕様: 「次の問題へ」ボタンで次問に進める（F-003 step 6）
    renderFeedback({ isLast: false });
    expect(screen.getByRole('button', { name: /次の問題へ/ })).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_showsFinishButtonWhenLast', () => {
    // 仕様: 最終問題では「演習を終える」ボタンを表示する
    renderFeedback({ isLast: true });
    expect(screen.getByRole('button', { name: /演習を終える/ })).toBeInTheDocument();
  });

  it('F003_FeedbackPanel_noNextButtonWhenLast', () => {
    // 非対称: 最終問題では「次の問題へ」が表示されない
    renderFeedback({ isLast: true });
    expect(screen.queryByRole('button', { name: /次の問題へ/ })).not.toBeInTheDocument();
  });

  it('F003_FeedbackPanel_clickNextCallsOnNext', async () => {
    // 仕様: 「次の問題へ」クリックで onNext が呼ばれる（F-003 step 6）
    const onNext = vi.fn();
    const user = userEvent.setup();
    renderFeedback({ isLast: false, onNext });
    await user.click(screen.getByRole('button', { name: /次の問題へ/ }));
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('F003_FeedbackPanel_clickFinishCallsOnNext', async () => {
    // 仕様: 最終問題で「演習を終える」クリックでも onNext が呼ばれる
    const onNext = vi.fn();
    const user = userEvent.setup();
    renderFeedback({ isLast: true, onNext });
    await user.click(screen.getByRole('button', { name: /演習を終える/ }));
    expect(onNext).toHaveBeenCalledOnce();
  });
});
