import { useState } from 'react';
import styles from './StudySetup.module.css';
import { Button } from '../../components/Button/Button';
import { ALL_CATEGORIES, CATEGORY_LABELS, type QuestionCategory } from '../../types';

export interface StudySettings {
  categories: QuestionCategory[] | 'all';
  count: number;
  reviewMode?: boolean;
  examMode?: boolean;
  timeLimit?: number;
}

interface StudySetupProps {
  onStart: (settings: StudySettings) => void;
  onBack: () => void;
  initialSettings?: StudySettings;
}

const VALID_COUNTS = [5, 10, 20, 30] as const;
const DEFAULT_COUNT = 10;
const VALID_TIME_LIMITS = [
  { label: '10分', seconds: 600 },
  { label: '30分', seconds: 1800 },
  { label: '60分', seconds: 3600 },
  { label: '120分', seconds: 7200 },
] as const;
const DEFAULT_TIME_LIMIT = 7200;

export function StudySetup({ onStart, onBack, initialSettings }: StudySetupProps) {
  const [selectedSet, setSelectedSet] = useState<Set<QuestionCategory>>(() => {
    if (initialSettings && initialSettings.categories !== 'all') {
      return new Set(initialSettings.categories);
    }
    return new Set(ALL_CATEGORIES);
  });
  const [count, setCount] = useState<number>(initialSettings?.count ?? DEFAULT_COUNT);
  const [examMode, setExamMode] = useState<boolean>(initialSettings?.examMode ?? false);
  const [timeLimit, setTimeLimit] = useState<number>(
    initialSettings?.timeLimit ?? DEFAULT_TIME_LIMIT,
  );

  const allSelected = selectedSet.size === ALL_CATEGORIES.length;
  const noneSelected = selectedSet.size === 0;

  function toggleAll() {
    if (allSelected) {
      setSelectedSet(new Set());
    } else {
      setSelectedSet(new Set(ALL_CATEGORIES));
    }
  }

  function toggleCategory(cat: QuestionCategory) {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }

  function handleStart() {
    const categories: QuestionCategory[] | 'all' = allSelected ? 'all' : [...selectedSet];
    onStart({ categories, count, ...(examMode && { examMode: true, timeLimit }) });
  }

  return (
    <main className={styles.container}>
      <h1 className={styles.heading}>演習設定</h1>

      <section className={styles.section}>
        <p className={styles.sectionHeading}>分野を選ぶ</p>
        <div className={styles.categoryList} role="group" aria-label="分野選択">
          <label className={styles.categoryItem}>
            <input type="checkbox" checked={allSelected} onChange={toggleAll} />
            <span>全分野</span>
          </label>
          {ALL_CATEGORIES.map((cat) => (
            <label key={cat} className={styles.categoryItem}>
              <input
                type="checkbox"
                checked={selectedSet.has(cat)}
                onChange={() => toggleCategory(cat)}
              />
              <span>{CATEGORY_LABELS[cat]}</span>
            </label>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <label htmlFor="count-select" className={styles.sectionHeading}>
          出題数
        </label>
        <select
          id="count-select"
          className={styles.countSelect}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        >
          {VALID_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </section>

      <section className={styles.section}>
        <label className={styles.categoryItem}>
          <input
            type="checkbox"
            checked={examMode}
            onChange={(e) => setExamMode(e.target.checked)}
            aria-label="模擬試験モード"
          />
          <span>模擬試験モード</span>
        </label>

        {examMode && (
          <div className={styles.timeLimitRow}>
            <label htmlFor="time-limit-select" className={styles.sectionHeading}>
              制限時間
            </label>
            <select
              id="time-limit-select"
              className={styles.countSelect}
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
              aria-label="制限時間"
            >
              {VALID_TIME_LIMITS.map(({ label, seconds }) => (
                <option key={seconds} value={seconds}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          戻る
        </Button>
        <Button onClick={handleStart} disabled={noneSelected}>
          演習を開始
        </Button>
      </div>
    </main>
  );
}
