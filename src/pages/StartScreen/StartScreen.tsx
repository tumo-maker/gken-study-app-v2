import styles from './StartScreen.module.css';
import { Button } from '../../components/Button/Button';

interface StartScreenProps {
  onStart: () => void;
  hasHistory: boolean;
  onDashboard: () => void;
}

export function StartScreen({ onStart, hasHistory, onDashboard }: StartScreenProps) {
  return (
    <main className={styles.container}>
      <div className={styles.hero}>
        <h1 className={styles.title}>G検定学習支援</h1>
        <p className={styles.subtitle}>
          G検定シラバスに基づくオリジナル問題で、合格力を高めましょう。
        </p>
        <div className={styles.actions}>
          <Button size="lg" fullWidth onClick={onStart}>
            学習をはじめる
          </Button>
          {hasHistory && (
            <Button size="lg" variant="secondary" fullWidth onClick={onDashboard}>
              ダッシュボードを見る
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
