// exam-engine.js - Complete Interactive Examination Workspace Engine

import {
  getQueryParam,
  loadExamData,
  escapeHtml,
  showToast,
  shuffleArray,
  formatDuration,
  getRequiredSelectionsCount
} from './utilities.js';
import {
  getTheme,
  setTheme,
  getPreferences,
  getActiveExamProgress,
  saveActiveExamProgress,
  clearActiveExamProgress,
  addExamResult,
  toggleBookmark,
  isBookmarked
} from './storage.js';
import { ExamTimer } from './timer.js';
import { evaluateExam } from './scoring.js';

let examMeta = null;
let orderedQuestions = [];
let currentIndex = 0;
let userAnswers = {};
let visitedIds = new Set();
let markedIds = new Set();
let timer = null;
let isSubmitting = false;

async function initExamEngine() {
  setTheme(getTheme());
  const examId = Number(getQueryParam('exam') || 1);
  const restartFlag = getQueryParam('restart') === '1';

  const loadingEl = document.getElementById('exam-loading');
  const workspaceEl = document.getElementById('exam-workspace');

  try {
    const loaded = await loadExamData(examId);
    examMeta = loaded.meta;
    const rawQuestions = loaded.questions;
    const prefs = getPreferences();

    document.getElementById('exam-header-title').textContent = `${examMeta.code}: ${examMeta.title}`;
    document.title = `${examMeta.code} - ${examMeta.title} | CCAR-F Academy`;

    if (restartFlag) {
      clearActiveExamProgress(examId);
    }

    const savedState = getActiveExamProgress(examId);
    let initialSeconds = examMeta.durationMinutes * 60;

    if (savedState && Array.isArray(savedState.questionOrder) && savedState.questionOrder.length === rawQuestions.length) {
      const qMap = new Map(rawQuestions.map(q => [q.id, q]));
      orderedQuestions = savedState.questionOrder.map(id => {
        const baseQ = qMap.get(id);
        if (savedState.optionOrders && savedState.optionOrders[id]) {
          const optMap = new Map(baseQ.options.map(o => [o.id, o]));
          return {
            ...baseQ,
            options: savedState.optionOrders[id].map(oid => optMap.get(oid)).filter(Boolean)
          };
        }
        return baseQ;
      });
      currentIndex = Math.min(savedState.currentIndex || 0, orderedQuestions.length - 1);
      userAnswers = savedState.userAnswers || {};
      visitedIds = new Set(savedState.visitedIds || []);
      markedIds = new Set(savedState.markedIds || []);
      initialSeconds = typeof savedState.remainingSeconds === 'number' && savedState.remainingSeconds > 0
        ? savedState.remainingSeconds
        : initialSeconds;
      showToast('Restored active exam session and timer.', 'info');
    } else {
      let qList = [...rawQuestions];
      if (!examMeta.source && prefs.randomizeQuestions) {
        qList = shuffleArray(qList);
      }
      orderedQuestions = qList.map(q => ({
        ...q,
        options: !examMeta.source && prefs.randomizeOptions ? shuffleArray(q.options) : [...q.options]
      }));
      currentIndex = 0;
      userAnswers = {};
      visitedIds = new Set([orderedQuestions[0].id]);
      markedIds = new Set();
      persistState(initialSeconds);
    }

    if (loadingEl) loadingEl.style.display = 'none';
    if (workspaceEl) workspaceEl.style.display = 'grid';

    timer = new ExamTimer({
      initialSeconds,
      onTick: (rem) => persistState(rem),
      onWarning15: () => showToast('15 minutes remaining in this examination.', 'warning'),
      onWarning5: () => showToast('Urgent: Only 5 minutes remaining! Review unanswered items.', 'error'),
      onExpire: () => {
        showToast('Time expired! Automatically submitting your examination...', 'warning');
        finalizeSubmission(true);
      }
    });
    timer.start();

    bindControls();
    renderCurrentQuestion();
    renderNavigator();
  } catch (err) {
    if (loadingEl) {
      loadingEl.innerHTML = `
        <div class="card" style="max-width:560px;margin:3rem auto;text-align:center;">
          <i class="fas fa-exclamation-circle" style="font-size:2.5rem;color:#ef4444;margin-bottom:1rem;"></i>
          <h2>Unable to Load Examination</h2>
          <p style="color:var(--text-secondary);margin:0.75rem 0 1.5rem;">${escapeHtml(err.message)}</p>
          <a href="exams.html" class="btn btn-primary">Return to Exam Library</a>
        </div>
      `;
    }
  }
}

function persistState(remainingSeconds) {
  if (!examMeta || isSubmitting) return;
  const optionOrders = {};
  orderedQuestions.forEach(q => {
    optionOrders[q.id] = q.options.map(o => o.id);
  });
  saveActiveExamProgress(examMeta.id, {
    questionOrder: orderedQuestions.map(q => q.id),
    optionOrders,
    currentIndex,
    userAnswers,
    visitedIds: Array.from(visitedIds),
    markedIds: Array.from(markedIds),
    remainingSeconds: typeof remainingSeconds === 'number' ? remainingSeconds : (timer ? timer.getRemaining() : 7200)
  });
}

function renderCurrentQuestion() {
  const q = orderedQuestions[currentIndex];
  if (!q) return;
  visitedIds.add(q.id);
  persistState();

  const total = orderedQuestions.length;
  const answeredCount = Object.keys(userAnswers).filter(k => Array.isArray(userAnswers[k]) && userAnswers[k].length > 0).length;
  const pct = Math.round((answeredCount / total) * 100);

  document.getElementById('exam-progress-text').textContent = `${answeredCount}/${total} (${pct}%)`;
  document.getElementById('q-number-label').textContent = `Question ${currentIndex + 1} of ${total}`;
  document.getElementById('q-domain-badge').textContent = q.domain;

  const diffBadge = document.getElementById('q-difficulty-badge');
  diffBadge.hidden = Boolean(q.sourceNumber);
  diffBadge.textContent = q.difficulty;
  diffBadge.className = `badge ${q.difficulty === 'Hard' ? 'badge-danger' : q.difficulty === 'Medium' ? 'badge-warning' : 'badge-success'}`;

  document.querySelector('.scenario-label').textContent = q.scenarioTitle || 'Scenario';
  document.getElementById('q-scenario-text').textContent = q.scenario;
  if (q.sourceNumber) document.getElementById('q-number-label').textContent += ` · PDF ${q.sourceNumber}`;
  document.getElementById('q-stem-text').textContent = q.question;

  const reqCount = getRequiredSelectionsCount(q);
  const hintEl = document.getElementById('q-selection-hint');
  if (q.type === 'multiple') {
    hintEl.innerHTML = `<i class="fas fa-check-double"></i> Multiple-response question: Select exactly ${reqCount} options.`;
  } else {
    hintEl.innerHTML = `<i class="far fa-dot-circle"></i> Single-choice question: Select one best option.`;
  }

  const bmBtn = document.getElementById('btn-bookmark-q');
  if (bmBtn) {
    const activeBm = isBookmarked(q.id);
    bmBtn.innerHTML = `<i class="${activeBm ? 'fas' : 'far'} fa-bookmark"></i> ${activeBm ? 'Bookmarked' : 'Bookmark'}`;
  }

  const markBtn = document.getElementById('btn-mark-review');
  const isMarked = markedIds.has(q.id);
  markBtn.innerHTML = `<i class="fas fa-flag"></i> ${isMarked ? 'Unmark Review' : 'Mark for Review'}`;
  markBtn.className = isMarked ? 'btn btn-cyan btn-sm' : 'btn btn-secondary btn-sm';

  const selected = userAnswers[q.id] || [];
  const optionsContainer = document.getElementById('q-options-list');
  optionsContainer.innerHTML = q.options.map(opt => {
    const isSel = selected.includes(opt.id);
    return `
      <button type="button" class="option-card ${q.type === 'multiple' ? 'multi' : ''} ${isSel ? 'selected' : ''}" data-opt-id="${opt.id}" aria-pressed="${isSel}">
        <span class="option-marker">${opt.id}</span>
        <span class="option-text">${escapeHtml(opt.text)}</span>
      </button>
    `;
  }).join('');

  optionsContainer.querySelectorAll('.option-card').forEach(btn => {
    btn.addEventListener('click', () => handleOptionSelect(q, btn.dataset.optId));
  });

  document.getElementById('btn-prev-q').disabled = currentIndex === 0;
  const nextBtn = document.getElementById('btn-next-q');
  if (currentIndex === total - 1) {
    nextBtn.innerHTML = `Review &amp; Submit <i class="fas fa-check-circle"></i>`;
  } else {
    nextBtn.innerHTML = `Next <i class="fas fa-arrow-right"></i>`;
  }
}

function handleOptionSelect(question, optionId) {
  const current = Array.isArray(userAnswers[question.id]) ? [...userAnswers[question.id]] : [];

  if (question.type === 'single') {
    userAnswers[question.id] = [optionId];
  } else {
    const maxRequired = getRequiredSelectionsCount(question);
    const idx = current.indexOf(optionId);
    if (idx >= 0) {
      current.splice(idx, 1);
      if (current.length === 0) delete userAnswers[question.id];
      else userAnswers[question.id] = current;
    } else {
      if (current.length >= maxRequired) {
        showToast(`You can select at most ${maxRequired} options for this question. Deselect one first.`, 'warning');
        return;
      }
      current.push(optionId);
      userAnswers[question.id] = current;
    }
  }

  persistState();
  renderCurrentQuestion();
  renderNavigator();
}

function renderNavigator() {
  const grid = document.getElementById('question-nav-grid');
  if (!grid) return;

  let answered = 0;
  let unanswered = 0;
  let marked = 0;

  grid.innerHTML = orderedQuestions.map((q, idx) => {
    const isCurrent = idx === currentIndex;
    const isAns = Array.isArray(userAnswers[q.id]) && userAnswers[q.id].length > 0;
    const isMark = markedIds.has(q.id);
    const isVis = visitedIds.has(q.id);

    if (isAns) answered++;
    else unanswered++;
    if (isMark) marked++;

    let stateClass = 'state-unvisited';
    if (isMark) stateClass = 'state-marked';
    else if (isAns) stateClass = 'state-answered';
    else if (isVis) stateClass = 'state-unanswered-visited';

    if (isCurrent) stateClass += ' state-current';

    return `<button type="button" class="q-grid-btn ${stateClass}" data-q-idx="${idx}" title="Question ${idx + 1}">${idx + 1}</button>`;
  }).join('');

  grid.querySelectorAll('.q-grid-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentIndex = Number(btn.dataset.qIdx);
      renderCurrentQuestion();
      renderNavigator();
    });
  });

  document.getElementById('stat-answered').textContent = answered;
  document.getElementById('stat-unanswered').textContent = unanswered;
  document.getElementById('stat-marked').textContent = marked;
  document.getElementById('stat-total').textContent = orderedQuestions.length;
}

function openSubmitModal() {
  const total = orderedQuestions.length;
  const answered = Object.keys(userAnswers).filter(k => Array.isArray(userAnswers[k]) && userAnswers[k].length > 0).length;
  const unanswered = total - answered;
  const marked = markedIds.size;
  const rem = timer ? formatDuration(timer.getRemaining()) : '00:00:00';

  document.getElementById('modal-total-q').textContent = total;
  document.getElementById('modal-answered-q').textContent = answered;
  document.getElementById('modal-unanswered-q').textContent = unanswered;
  document.getElementById('modal-marked-q').textContent = marked;
  document.getElementById('modal-remaining-time').textContent = rem;

  document.getElementById('submit-confirm-modal').classList.add('open');
}

function finalizeSubmission(autoSubmitted = false) {
  if (isSubmitting) return;
  isSubmitting = true;
  if (timer) timer.stop();

  const totalAllowedSeconds = examMeta.durationMinutes * 60;
  const remaining = timer ? timer.getRemaining() : 0;
  const timeTakenSeconds = autoSubmitted ? totalAllowedSeconds : Math.max(1, totalAllowedSeconds - remaining);

  const result = evaluateExam({
    examMeta,
    questions: orderedQuestions,
    userAnswers,
    timeTakenSeconds
  });

  addExamResult(result);
  clearActiveExamProgress(examMeta.id);

  window.location.href = `results.html?attempt=${encodeURIComponent(result.attemptId)}`;
}

function bindControls() {
  document.getElementById('btn-prev-q').addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex -= 1;
      renderCurrentQuestion();
      renderNavigator();
    }
  });

  document.getElementById('btn-next-q').addEventListener('click', () => {
    if (currentIndex < orderedQuestions.length - 1) {
      currentIndex += 1;
      renderCurrentQuestion();
      renderNavigator();
    } else {
      openSubmitModal();
    }
  });

  document.getElementById('btn-clear-answer').addEventListener('click', () => {
    const q = orderedQuestions[currentIndex];
    delete userAnswers[q.id];
    persistState();
    renderCurrentQuestion();
    renderNavigator();
    showToast('Selection cleared for current question.', 'info');
  });

  document.getElementById('btn-mark-review').addEventListener('click', () => {
    const q = orderedQuestions[currentIndex];
    if (markedIds.has(q.id)) markedIds.delete(q.id);
    else markedIds.add(q.id);
    persistState();
    renderCurrentQuestion();
    renderNavigator();
  });

  const bmBtn = document.getElementById('btn-bookmark-q');
  if (bmBtn) {
    bmBtn.addEventListener('click', () => {
      const q = orderedQuestions[currentIndex];
      const added = toggleBookmark(q.id);
      renderCurrentQuestion();
      showToast(added ? `Bookmarked ${q.id} for later review.` : `Removed ${q.id} from bookmarks.`, 'info');
    });
  }

  document.getElementById('btn-open-submit').addEventListener('click', openSubmitModal);
  document.getElementById('btn-cancel-submit').addEventListener('click', () => {
    document.getElementById('submit-confirm-modal').classList.remove('open');
  });
  document.getElementById('btn-confirm-submit').addEventListener('click', () => {
    finalizeSubmission(false);
  });

  document.addEventListener('keydown', (e) => {
    if (document.getElementById('submit-confirm-modal').classList.contains('open')) return;
    if (e.key === 'ArrowRight') {
      if (currentIndex < orderedQuestions.length - 1) {
        currentIndex += 1;
        renderCurrentQuestion();
        renderNavigator();
      }
    } else if (e.key === 'ArrowLeft') {
      if (currentIndex > 0) {
        currentIndex -= 1;
        renderCurrentQuestion();
        renderNavigator();
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', initExamEngine);
