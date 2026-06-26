import type { Question, QuestionCategory } from '../types';

const QuestionService = {
  filterByCategories(
    questions: Question[],
    categories: QuestionCategory[] | 'all',
  ): Question[] {
    if (categories === 'all') return questions;
    return questions.filter((q) => categories.includes(q.category));
  },

  filterCrossChecked(questions: Question[]): Question[] {
    return questions.filter((q) => q.verification_status === 'cross_checked');
  },

  filterByFlags(questions: Question[], flags: string[]): Question[] {
    if (flags.length === 0) return [];
    return questions.filter((q) => flags.includes(q.id));
  },

  shuffle<T>(arr: T[]): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  },

  shuffleChoices(question: Question): Question {
    if (question.format === 'truefalse') return question;
    return { ...question, choices: QuestionService.shuffle(question.choices) };
  },

  sample(questions: Question[], count: number): Question[] {
    return QuestionService.shuffle(questions).slice(0, count);
  },
};

export default QuestionService;
