import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Question, QuestionCategory } from '../../types';
import { CATEGORY_LABELS } from '../../types';
import type { StudySettings } from '../StudySetup/StudySetup';
import QuestionService from '../../services/QuestionService';
import { useApp } from '../../context/AppContext';
import { QuestionCard } from '../../components/QuestionCard/QuestionCard';
import { FeedbackPanel } from '../../components/FeedbackPanel/FeedbackPanel';
import { Button } from '../../components/Button/Button';
import allQuestionsRaw from '../../data/questions.json';
import styles from './StudySession.module.css';

const allQuestions = allQuestionsRaw as unknown as Question[];

type Phase = 'question' | 'feedback' | 'completed';

interface SessionAnswer {
  question: Question;
  isCorrect: boolean;
}

interface SessionState {
  questions: Question[];
  currentIndex: number;
  selectedChoiceId: string | null;
  phase: Phase;
  correctCount: number;
  isReviewMode: boolean;
  isExamMode: boolean;
  timeRemaining: number | null;
  sessionAnswers: SessionAnswer[];
}

function buildSession(settings: StudySettings, flags: string[]): SessionState {
  const pool = settings.reviewMode
    ? QuestionService.filterCrossChecked(QuestionService.filterByFlags(allQuestions, flags))
    : QuestionService.filterCrossChecked(
        QuestionService.filterByCategories(allQuestions, settings.categories),
      );
  const sampled = QuestionService.sample(pool, settings.count);
  const questions = sampled.map((q) => QuestionService.shuffleChoices(q));
  return {
    questions,
    currentIndex: 0,
    selectedChoiceId: null,
    phase: questions.length > 0 ? 'question' : 'completed',
    correctCount: 0,
    isReviewMode: !!settings.reviewMode,
    isExamMode: !!settings.examMode,
    timeRemaining: settings.examMode ? (settings.timeLimit ?? 7200) : null,
    sessionAnswers: [],
  };
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudySession() {
  const location = useLocation();
  const navigate = useNavigate();
  const { dispatch, state } = useApp();

  const [sessionState, setSessionState] = useState<SessionState>(() => {
    const settings =
      (location.state as StudySettings | null) ?? { categories: 'all', count: 10 };
    return buildSession(settings, state.storage.flags);
  });

  const {
    questions,
    currentIndex,
    selectedChoiceId,
    phase,
    correctCount,
    isReviewMode,
    isExamMode,
    timeRemaining,
    sessionAnswers,
  } = sessionState;
  const currentQuestion = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;

  useEffect(() => {
    if (!isExamMode || timeRemaining === null || phase === 'completed') return;
    if (timeRemaining <= 0) {
      setSessionState((prev) => ({ ...prev, phase: 'completed' }));
      return;
    }
    const id = setInterval(() => {
      setSessionState((prev) => {
        if (prev.timeRemaining === null || prev.timeRemaining <= 1) {
          clearInterval(id);
          return { ...prev, timeRemaining: 0, phase: 'completed' };
        }
        return { ...prev, timeRemaining: prev.timeRemaining - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isExamMode, timeRemaining, phase]);

  function handleAnswer(choiceId: string) {
    if (!currentQuestion) return;
    const isCorrect = choiceId === currentQuestion.correct_choice_id;
    dispatch({
      type: 'RECORD_ANSWER',
      payload: {
        questionId: currentQuestion.id,
        selectedChoiceId: choiceId,
        isCorrect,
        answeredAt: Date.now(),
      },
    });
    setSessionState((prev) => ({
      ...prev,
      selectedChoiceId: choiceId,
      phase: 'feedback',
      correctCount: prev.correctCount + (isCorrect ? 1 : 0),
      sessionAnswers: [...prev.sessionAnswers, { question: currentQuestion, isCorrect }],
    }));
  }

  function handleNext() {
    setSessionState((prev) => {
      if (prev.currentIndex >= prev.questions.length - 1) {
        return { ...prev, phase: 'completed' };
      }
      return {
        ...prev,
        currentIndex: prev.currentIndex + 1,
        selectedChoiceId: null,
        phase: 'question',
      };
    });
  }

  function handleToggleFlag() {
    if (currentQuestion) {
      dispatch({ type: 'TOGGLE_FLAG', payload: currentQuestion.id });
    }
  }

  if (isReviewMode && questions.length === 0) {
    return (
      <main className={styles.container}>
        <p>復習する問題がありません。問題に「苦手フラグ」を付けると復習できます。</p>
        <Button onClick={() => navigate('/')}>ホームに戻る</Button>
      </main>
    );
  }

  if (phase === 'completed') {
    const total = questions.length;
    const rate = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const categoryMap = new Map<QuestionCategory, { correct: number; total: number }>();
    for (const { question, isCorrect } of sessionAnswers) {
      const cat = question.category as QuestionCategory;
      const entry = categoryMap.get(cat) ?? { correct: 0, total: 0 };
      categoryMap.set(cat, {
        correct: entry.correct + (isCorrect ? 1 : 0),
        total: entry.total + 1,
      });
    }
    const categoryStats = [...categoryMap.entries()].map(([cat, s]) => ({ cat, ...s }));

    return (
      <main className={styles.container}>
        <h1 className={styles.heading}>演習完了</h1>
        <div className={styles.result} role="status">
          <p className={styles.score}>
            <span className={styles.scoreNumber}>{correctCount}</span>
            {' '}/ {total} 問正解
          </p>
          <p className={styles.rate}>{rate}%</p>
        </div>
        {categoryStats.length > 0 && (
          <section aria-label="分野別スコア" className={styles.categoryBreakdown}>
            <p className={styles.breakdownHeading}>分野別スコア</p>
            <ul className={styles.breakdownList}>
              {categoryStats.map(({ cat, correct, total: catTotal }) => (
                <li key={cat} className={styles.breakdownItem}>
                  <span>{CATEGORY_LABELS[cat]}</span>
                  <span>
                    {correct}/{catTotal}（{Math.round((correct / catTotal) * 100)}%）
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => navigate('/setup')}>
            もう一度
          </Button>
          <Button onClick={() => navigate('/')}>ホームに戻る</Button>
        </div>
      </main>
    );
  }

  if (!currentQuestion) {
    return (
      <main className={styles.container}>
        <p>問題が見つかりませんでした。</p>
        <Button onClick={() => navigate('/')}>ホームに戻る</Button>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      {isExamMode && timeRemaining !== null && (
        <div
          className={styles.timer}
          aria-label="残り時間"
          aria-live={timeRemaining <= 30 ? 'polite' : 'off'}
        >
          残り {formatTime(timeRemaining)}
        </div>
      )}
      {phase === 'question' ? (
        <QuestionCard
          question={currentQuestion}
          questionNumber={currentIndex + 1}
          totalCount={questions.length}
          onAnswer={handleAnswer}
        />
      ) : (
        <FeedbackPanel
          question={currentQuestion}
          selectedChoiceId={selectedChoiceId!}
          isCorrect={selectedChoiceId === currentQuestion.correct_choice_id}
          isFlagged={state.storage.flags.includes(currentQuestion.id)}
          onToggleFlag={handleToggleFlag}
          onNext={handleNext}
          isLast={isLast}
        />
      )}
      <div className={styles.abort}>
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
          中断して終了
        </Button>
      </div>
    </main>
  );
}
