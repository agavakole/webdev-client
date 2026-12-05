import axios from "axios";

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_HTTP_SERVER,
  withCredentials: true,
});

export type QuizQuestion = {
  _id: string;
  type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "FILL_BLANK";
  title: string;
  question: string;
  points: number;
  choices?: string[];
  choiceOrder?: number[];
  correctAnswer?: string;
  acceptableAnswers?: string[];
};

export type Quiz = {
  _id: string;
  course: string;
  title: string;
  description: string;
  published: boolean;
  quizType: string;
  assignmentGroup: string;
  shuffleAnswers: boolean;
  timeLimit: number;
  multipleAttempts: boolean;
  allowedAttempts: number;
  showCorrectAnswers: string;
  accessCode: string;
  requiresAccessCode?: boolean;
  oneQuestionAtATime: boolean;
  webcamRequired: boolean;
  lockQuestionsAfterAnswering: boolean;
  dueDate: string;
  availableDate: string;
  untilDate: string;
  questions: QuizQuestion[];
  points: number;
};

export type QuizAttempt = {
  _id: string;
  quiz: string;
  student: string;
  answers: { questionId: string; answer: string; correct?: boolean; pointsEarned?: number }[];
  score: number;
  pointsPossible: number;
  submittedAt: string;
  showCorrectAnswers?: boolean;
};

export const findQuizzesForCourse = async (courseId: string): Promise<Quiz[]> =>
  (await http.get(`/api/courses/${courseId}/quizzes`)).data;

export const createQuiz = async (courseId: string): Promise<Quiz> =>
  (await http.post(`/api/courses/${courseId}/quizzes`)).data;

export const findQuiz = async (quizId: string): Promise<Quiz> =>
  (await http.get(`/api/quizzes/${quizId}`)).data;

export const updateQuiz = async (quiz: Quiz): Promise<Quiz> =>
  (await http.put(`/api/quizzes/${quiz._id}`, quiz)).data;

export const deleteQuiz = async (quizId: string) =>
  (await http.delete(`/api/quizzes/${quizId}`)).data;

export const publishQuiz = async (quizId: string): Promise<Quiz> =>
  (await http.put(`/api/quizzes/${quizId}/publish`)).data;

export const findAttempts = async (quizId: string): Promise<{ attemptsUsed: number; lastAttempt: QuizAttempt | null }> =>
  (await http.get(`/api/quizzes/${quizId}/attempts`)).data;

export const submitAttempt = async (
  quizId: string,
  answers: { questionId: string; answer: string }[],
  accessCode: string,
): Promise<QuizAttempt> =>
  (await http.post(`/api/quizzes/${quizId}/attempts`, { answers, accessCode })).data;
