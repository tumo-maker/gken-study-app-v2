import type { Question } from '../../types';
import { Button } from '../Button/Button';
import styles from './FeedbackPanel.module.css';

interface FeedbackPanelProps {
  question: Question;
  selectedChoiceId: string;
  isCorrect: boolean;
  isFlagged: boolean;
  onToggleFlag: () => void;
  onNext: () => void;
  isLast: boolean;
}

export function FeedbackPanel({
  question,
  selectedChoiceId,
  isCorrect,
  isFlagged,
  onToggleFlag,
  onNext,
  isLast,
}: FeedbackPanelProps) {
  return (
    <section aria-label="解答フィードバック" className={styles.panel}>
      <div
        className={isCorrect ? styles.resultCorrect : styles.resultIncorrect}
        role="status"
        aria-live="assertive"
      >
        {isCorrect ? '正解' : '不正解'}
      </div>

      <ul className={styles.choiceList} role="list">
        {question.choices.map((choice) => {
          const isCorrectChoice = choice.id === question.correct_choice_id;
          const isWrongSelected = choice.id === selectedChoiceId && !isCorrectChoice;
          const className = [
            styles.choiceItem,
            isCorrectChoice ? styles.correctChoice : '',
            isWrongSelected ? styles.incorrectSelected : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <li key={choice.id} className={className}>
              {isCorrectChoice && (
                <span className={styles.correctMark} aria-label="正解">
                  ✓
                </span>
              )}
              {isWrongSelected && (
                <span className={styles.incorrectMark} aria-label="あなたの解答（不正解）">
                  ✗
                </span>
              )}
              {choice.text}
            </li>
          );
        })}
      </ul>

      <div className={styles.explanation}>
        <p className={styles.explanationText}>{question.explanation}</p>
        <p className={styles.basisSummary}>{question.basis_summary}</p>
        <p className={styles.syllabusRef}>参照: {question.syllabus_ref}</p>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={[styles.flagButton, isFlagged ? styles.flagActive : ''].filter(Boolean).join(' ')}
          onClick={onToggleFlag}
          aria-pressed={isFlagged}
          aria-label={isFlagged ? 'フラグを外す' : '苦手に追加'}
        >
          {isFlagged ? '★ フラグあり' : '☆ 苦手に追加'}
        </button>
        <Button onClick={onNext}>{isLast ? '演習を終える' : '次の問題へ'}</Button>
      </div>
    </section>
  );
}
