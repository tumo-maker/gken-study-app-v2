import type { StudyStorage } from '../types';

const ExportService = {
  toJSON(storage: StudyStorage): string {
    const data = {
      answers: storage.answers.map((a) => ({
        questionId: a.questionId,
        isCorrect: a.isCorrect,
        answeredAt: a.answeredAt,
      })),
      flags: storage.flags,
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  },

  toCSV(storage: StudyStorage): string {
    const header = 'questionId,isCorrect,answeredAt,isFlagged';
    const rows = storage.answers.map((a) => {
      const flagged = storage.flags.includes(a.questionId);
      return `${a.questionId},${a.isCorrect},${a.answeredAt},${flagged}`;
    });
    return [header, ...rows].join('\n');
  },

  download(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};

export default ExportService;
