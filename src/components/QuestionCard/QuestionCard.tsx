import type { Question } from '../../types';
import styles from './QuestionCard.module.css';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalCount: number;
  onAnswer: (choiceId: string) => void;
}

export function QuestionCard({ question, questionNumber, totalCount, onAnswer }: QuestionCardProps) {
  return (
    <section
      aria-label={`問題 ${questionNumber} / ${totalCount}`}
      className={styles.card}
    >
      <p className={styles.progress} aria-hidden="true">
        問題 <span>{questionNumber}</span> / <span>{totalCount}</span>
      </p>
      <h2 className={styles.questionText}>{question.text}</h2>
      <ul className={styles.choiceList} role="list">
        {question.choices.map((choice) => (
          <li key={choice.id}>
            <button
              type="button"
              className={styles.choiceButton}
              aria-label={`選択肢${choice.id.toUpperCase()}: ${choice.text}`}
              onClick={() => onAnswer(choice.id)}
            >
              {choice.text}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
