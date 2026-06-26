/**
 * F-002 問題表示・解答選択テスト (QuestionCard コンポーネント)
 *
 * 仕様根拠:
 *   requirements.json F-002: 問題文と選択肢（4択または正誤）を表示し、解答前に正解が露出しない。
 *   requirements.json SEC-001: LLM生成コンテンツのXSS防止（innerHTML禁止）。
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuestionCard } from './QuestionCard';
import { mockQuestions } from '../../test/fixtures/questions';

const singleQuestion = mockQuestions[0]; // format: 'single', choices: [a,b,c,d], correct: 'a'
const truefalseQuestion = mockQuestions[2]; // format: 'truefalse', choices: [true, false]

describe('F002_QuestionCard_display', () => {
  it('F002_QuestionCard_showsQuestionText', () => {
    // 仕様: 問題文が表示される（F-002 step 1「問題文が表示されることを確認」）
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    expect(screen.getByText(singleQuestion.text)).toBeInTheDocument();
  });

  it('F002_QuestionCard_showsProgressViaAriaLabel', () => {
    // 仕様: 問題 N / M の進捗が確認できる（アクセシビリティ - aria-label）
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={3}
        totalCount={10}
        onAnswer={vi.fn()}
      />,
    );
    // <section aria-label="問題 3 / 10"> が存在する
    expect(screen.getByRole('region', { name: /問題 3 \/ 10/ })).toBeInTheDocument();
  });

  it('F002_QuestionCard_shows4ChoicesForSingle', () => {
    // 仕様: 4択問題のとき選択肢4つが表示される（F-002 step 2）
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('F002_QuestionCard_shows2ChoicesForTrueFalse', () => {
    // 仕様: 正誤問題のとき「正しい」「誤り」の2択が表示される（F-002 step 3）
    render(
      <QuestionCard
        question={truefalseQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('F002_QuestionCard_noCorrectMarkerBeforeAnswering', () => {
    // 仕様: 解答前に選択肢に正解マークが付いていない（F-002 step 4「解答前に正解マークが付いていない」）
    // H-F: 防御が機能した（正解非露出）場合に ✓ が存在しない
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    expect(screen.queryByText('✓')).not.toBeInTheDocument();
    expect(screen.queryByText('○')).not.toBeInTheDocument();
  });

  it('F002_QuestionCard_choiceTextsAreVisible', () => {
    // 仕様: すべての選択肢テキストが表示される
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    for (const choice of singleQuestion.choices) {
      expect(screen.getByText(choice.text)).toBeInTheDocument();
    }
  });
});

describe('F002_QuestionCard_interaction', () => {
  it('F002_QuestionCard_clickChoiceCallsOnAnswer', async () => {
    // 仕様: 選択肢をクリックして解答できる（F-002 step 5）
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={onAnswer}
      />,
    );
    await user.click(screen.getAllByRole('button')[0]);
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it('F002_QuestionCard_clickChoicePassesCorrectChoiceId', async () => {
    // 仕様: onAnswer に選択された choice.id が渡される（F-001 acceptance「選択した条件の問題が表示される」の前提）
    // 非対称: 最初の選択肢（id='a'）をクリックし、'b'/'c'/'d' でないことを確認（1:3の非対称比率）
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={onAnswer}
      />,
    );
    await user.click(screen.getAllByRole('button')[0]);
    expect(onAnswer).toHaveBeenCalledWith(singleQuestion.choices[0].id);
    expect(onAnswer).not.toHaveBeenCalledWith('b');
    expect(onAnswer).not.toHaveBeenCalledWith('c');
    expect(onAnswer).not.toHaveBeenCalledWith('d');
  });

  it('F002_QuestionCard_choicesAreButtonElements', () => {
    // 仕様: キーボードで選択できる（F-002 step 5「タップ/クリックして解答できる」→button要素による実現）
    render(
      <QuestionCard
        question={singleQuestion}
        questionNumber={1}
        totalCount={5}
        onAnswer={vi.fn()}
      />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBe(4);
    for (const btn of buttons) {
      expect(btn.tagName).toBe('BUTTON');
    }
  });
});

describe('SEC001_QuestionCard_xssProtection', () => {
  it('SEC001_QuestionCard_htmlInQuestionTextRendersAsText', () => {
    // 仕様: SEC-001「innerHTML直接代入を使用せずエスケープ」- Reactはデフォルトで安全
    // H-F: 防御が機能した場合 → <script>タグがDOM内に追加されない
    const xssQuestion = {
      ...singleQuestion,
      text: '<script>alert(1)</script>テスト問題文',
    };
    const { container } = render(
      <QuestionCard
        question={xssQuestion}
        questionNumber={1}
        totalCount={1}
        onAnswer={vi.fn()}
      />,
    );
    // scriptタグがDOM内に追加されていない（防御が機能した場合の観測値）
    expect(container.querySelector('script')).toBeNull();
    // テキストが文字列として表示される（HTMLとして解釈されていない）
    expect(screen.getByText(/テスト問題文/)).toBeInTheDocument();
  });

  it('SEC001_QuestionCard_htmlInChoiceTextRendersAsText', () => {
    // H-F: 選択肢にHTMLタグがあっても実行されない（防御なし → img onerror が実行される）
    const xssQuestion = {
      ...singleQuestion,
      choices: [
        { id: 'a', text: '<img src=x onerror="window.__xss=1">A' },
        { id: 'b', text: '選択肢B' },
        { id: 'c', text: '選択肢C' },
        { id: 'd', text: '選択肢D' },
      ],
    };
    render(
      <QuestionCard
        question={xssQuestion}
        questionNumber={1}
        totalCount={1}
        onAnswer={vi.fn()}
      />,
    );
    // img要素がDOM内に追加されていない（Reactのテキストレンダリングによる保護）
    expect(document.querySelector('img[onerror]')).toBeNull();
    // window.__xss が設定されていない（onerrorが実行されていない）
    expect((window as Record<string, unknown>).__xss).toBeUndefined();
  });
});
