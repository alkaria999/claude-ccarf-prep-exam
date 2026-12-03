// scoring.js - Automatic Evaluation Engine (Single & Multiple-Response)

import { BENCHMARK_SCORE, DOMAINS } from './utilities.js';

export function evaluateQuestion(question, userSelection) {
  const selected = Array.isArray(userSelection) ? [...userSelection].sort() : [];
  const correct = Array.isArray(question.correctAnswers) ? [...question.correctAnswers].sort() : [];

  const isAnswered = selected.length > 0;
  let isCorrect = false;

  if (isAnswered && selected.length === correct.length) {
    isCorrect = selected.every((val, index) => val === correct[index]);
  }

  return {
    questionId: question.id,
    domain: question.domain,
    difficulty: question.difficulty,
    type: question.type,
    selectedAnswers: selected,
    correctAnswers: correct,
    isAnswered,
    isCorrect,
    points: isCorrect ? 1 : 0
  };
}

export function evaluateExam({ examMeta, questions, userAnswers, timeTakenSeconds }) {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const domainMap = {};
  DOMAINS.forEach(d => {
    domainMap[d.name] = { domain: d.name, total: 0, correct: 0, percentage: 0 };
  });

  const difficultyMap = {
    Easy: { difficulty: 'Easy', total: 0, correct: 0, percentage: 0 },
    Medium: { difficulty: 'Medium', total: 0, correct: 0, percentage: 0 },
    Hard: { difficulty: 'Hard', total: 0, correct: 0, percentage: 0 }
  };

  const questionResults = questions.map(q => {
    const evalItem = evaluateQuestion(q, userAnswers[q.id] || []);
    if (!evalItem.isAnswered) {
      unansweredCount += 1;
    } else if (evalItem.isCorrect) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }

    if (!domainMap[q.domain]) {
      domainMap[q.domain] = { domain: q.domain, total: 0, correct: 0, percentage: 0 };
    }
    domainMap[q.domain].total += 1;
    if (evalItem.isCorrect) domainMap[q.domain].correct += 1;

    if (!difficultyMap[q.difficulty]) {
      difficultyMap[q.difficulty] = { difficulty: q.difficulty, total: 0, correct: 0, percentage: 0 };
    }
    difficultyMap[q.difficulty].total += 1;
    if (evalItem.isCorrect) difficultyMap[q.difficulty].correct += 1;

    return {
      ...evalItem,
      scenario: q.scenario,
      scenarioTitle: q.scenarioTitle,
      question: q.question,
      options: q.options,
      explanation: q.explanation,
      distractorExplanation: q.distractorExplanation,
      optionExplanations: q.optionExplanations,
      takeaway: q.takeaway
    };
  });

  Object.values(domainMap).forEach(d => {
    d.percentage = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
  });

  Object.values(difficultyMap).forEach(d => {
    d.percentage = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
  });

  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 100).toFixed(1)) : 0;
  const passedBenchmark = percentage >= BENCHMARK_SCORE;

  return {
    attemptId: `ATT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
    examId: examMeta.id,
    examCode: examMeta.code,
    examTitle: examMeta.title,
    completedAt: new Date().toISOString(),
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    score: correctCount,
    percentage,
    benchmarkTarget: BENCHMARK_SCORE,
    passedBenchmark,
    statusLabel: passedBenchmark ? 'Practice Target Achieved' : 'Additional Practice Recommended',
    timeTakenSeconds,
    domainBreakdown: Object.values(domainMap),
    difficultyBreakdown: Object.values(difficultyMap),
    questionResults
  };
}
