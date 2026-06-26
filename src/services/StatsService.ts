import type { AnswerRecord, CategoryStats, Question, QuestionCategory } from '../types';
import { ALL_CATEGORIES } from '../types';

const StatsService = {
  getLatestAnswers(answers: AnswerRecord[]): AnswerRecord[] {
    const map = new Map<string, AnswerRecord>();
    for (const answer of answers) {
      const existing = map.get(answer.questionId);
      if (!existing || answer.answeredAt > existing.answeredAt) {
        map.set(answer.questionId, answer);
      }
    }
    return Array.from(map.values());
  },

  getCategoryStats(answers: AnswerRecord[], questions: Question[]): CategoryStats[] {
    const latest = StatsService.getLatestAnswers(answers);
    const questionMap = new Map<string, Question>(questions.map((q) => [q.id, q]));
    const statsMap = new Map<QuestionCategory, { total: number; correct: number }>();

    for (const cat of ALL_CATEGORIES) {
      statsMap.set(cat, { total: 0, correct: 0 });
    }

    for (const answer of latest) {
      const question = questionMap.get(answer.questionId);
      if (!question) continue;
      const stat = statsMap.get(question.category)!;
      stat.total += 1;
      if (answer.isCorrect) stat.correct += 1;
    }

    return Array.from(statsMap.entries())
      .map(([category, stat]) => ({
        category,
        total: stat.total,
        correct: stat.correct,
        rate: stat.total > 0 ? stat.correct / stat.total : 0,
      }))
      .sort((a, b) => {
        if (a.total === 0 && b.total > 0) return 1;
        if (a.total > 0 && b.total === 0) return -1;
        return a.rate - b.rate;
      });
  },

  getTotalRate(answers: AnswerRecord[]): number {
    const latest = StatsService.getLatestAnswers(answers);
    if (latest.length === 0) return 0;
    const correct = latest.filter((a) => a.isCorrect).length;
    return correct / latest.length;
  },
};

export default StatsService;
