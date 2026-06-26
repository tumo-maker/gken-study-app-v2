import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Question } from '../../types';
import { CATEGORY_LABELS } from '../../types';
import { useApp } from '../../context/AppContext';
import StatsService from '../../services/StatsService';
import ExportService from '../../services/ExportService';
import { Button } from '../../components/Button/Button';
import type { StudySettings } from '../StudySetup/StudySetup';
import allQuestionsRaw from '../../data/questions.json';
import styles from './Dashboard.module.css';

const allQuestions = allQuestionsRaw as unknown as Question[];

const WEAK_THRESHOLD = 0.6;

export function Dashboard() {
  const { state } = useApp();
  const navigate = useNavigate();

  const answers = state.storage.answers;
  const hasHistory = answers.length > 0;

  const latestAnswers = useMemo(() => StatsService.getLatestAnswers(answers), [answers]);
  const totalRate = useMemo(() => StatsService.getTotalRate(answers), [answers]);
  const categoryStats = useMemo(
    () => StatsService.getCategoryStats(answers, allQuestions),
    [answers],
  );

  const uniqueCount = latestAnswers.length;
  const totalRatePercent = Math.round(totalRate * 100);
  const weakestCategory = useMemo(
    () => categoryStats.find((s) => s.total > 0) ?? null,
    [categoryStats],
  );

  return (
    <main className={styles.container}>
      <h1 className={styles.heading}>学習ダッシュボード</h1>

      {!hasHistory ? (
        <p className={styles.emptyMsg}>
          まだ演習が記録されていません。さっそく演習を始めましょう。
        </p>
      ) : (
        <>
          <section className={styles.summary} aria-label="学習サマリー">
            <p className={styles.totalRate}>
              全体正答率: <strong>{totalRatePercent}%</strong>
            </p>
            <p className={styles.stat}>学習済み問題数: {uniqueCount} 問</p>
          </section>

          <section className={styles.categorySection} aria-label="分野別正答率">
            <p className={styles.sectionHeading}>分野別正答率</p>
            <ul className={styles.categoryList}>
              {categoryStats.map((stat) => {
                const isWeak = stat.total > 0 && stat.rate < WEAK_THRESHOLD;
                const isUnstudied = stat.total === 0;
                return (
                  <li
                    key={stat.category}
                    className={`${styles.categoryItem} ${isWeak ? styles.weakItem : ''} ${isUnstudied ? styles.unstudiedItem : ''}`}
                    data-weak={isWeak ? 'true' : 'false'}
                  >
                    <span className={styles.categoryName}>
                      {CATEGORY_LABELS[stat.category]}
                      {isWeak && (
                        <span className={styles.weakBadge} aria-label="弱点分野">
                          弱点
                        </span>
                      )}
                      {isUnstudied && (
                        <span className={styles.unstudiedBadge}>未学習</span>
                      )}
                    </span>
                    <span className={styles.categoryRate}>
                      {isUnstudied ? '—' : `${Math.round(stat.rate * 100)}%`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className={styles.actionSection}>
            <Button
              onClick={() => navigate('/setup')}
            >
              新しい演習
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                navigate('/setup', {
                  state: { categories: 'all', count: 10, examMode: true, timeLimit: 7200 } satisfies StudySettings,
                })
              }
            >
              模擬試験
            </Button>
            {weakestCategory && (
              <Button
                variant="secondary"
                onClick={() => {
                  const qs: StudySettings = {
                    categories: [weakestCategory.category],
                    count: 10,
                  };
                  navigate('/setup', { state: qs });
                }}
              >
                クイックスタート（{CATEGORY_LABELS[weakestCategory.category]}を演習）
              </Button>
            )}
          </div>
        </>
      )}

      {state.storage.flags.length > 0 && (
        <div className={styles.reviewSection}>
          <Button
            variant="secondary"
            onClick={() =>
              navigate('/study', {
                state: {
                  reviewMode: true,
                  categories: 'all',
                  count: state.storage.flags.length,
                } satisfies StudySettings,
              })
            }
          >
            復習する（{state.storage.flags.length}問）
          </Button>
        </div>
      )}

      {hasHistory && (
        <div className={styles.exportSection}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              ExportService.download(
                ExportService.toJSON(state.storage),
                'gken-study-record.json',
                'application/json',
              )
            }
          >
            記録をエクスポート（JSON）
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              ExportService.download(
                ExportService.toCSV(state.storage),
                'gken-study-record.csv',
                'text/csv',
              )
            }
          >
            記録をエクスポート（CSV）
          </Button>
        </div>
      )}
    </main>
  );
}
