// dashboard.js - Personalized Analytics Dashboard & Chart.js Visualizations

import { initLayout } from './navigation.js';
import {
  EXAM_CATALOG,
  DOMAINS,
  formatDate,
  escapeHtml,
  showToast
} from './utilities.js';
import {
  getUserProfile,
  getExamHistory,
  getMostRecentInProgressExam,
  deleteHistoryAttempt
} from './storage.js';

let completionChartInstance = null;
let domainChartInstance = null;

function initDashboard() {
  initLayout('Candidate Analytics Dashboard');
  renderDashboard();

  window.addEventListener('themechange', () => {
    renderCharts();
  });
}

function renderDashboard() {
  const profile = getUserProfile();
  const history = getExamHistory();
  const inProgress = getMostRecentInProgressExam();

  document.getElementById('dash-welcome-name').textContent = `Welcome back, ${profile.displayName}`;

  const totalAttempts = history.length;
  const uniqueCompletedExams = new Set(history.map(h => Number(h.examId)));
  const completionPct = Math.round((uniqueCompletedExams.size / EXAM_CATALOG.length) * 100);

  const avgScore = totalAttempts > 0
    ? (history.reduce((acc, h) => acc + Number(h.percentage), 0) / totalAttempts).toFixed(1)
    : '0.0';
  const highestScore = totalAttempts > 0
    ? Math.max(...history.map(h => Number(h.percentage))).toFixed(1)
    : '0.0';

  const totalCorrect = history.reduce((acc, h) => acc + Number(h.correctCount || 0), 0);
  const totalIncorrect = history.reduce((acc, h) => acc + Number(h.incorrectCount || 0), 0);

  document.getElementById('kpi-completed').textContent = `${uniqueCompletedExams.size} / ${EXAM_CATALOG.length}`;
  document.getElementById('kpi-completed-sub').textContent = `${totalAttempts} total attempt(s)`;
  document.getElementById('kpi-avg-score').textContent = `${avgScore}%`;
  document.getElementById('kpi-high-score').textContent = `${highestScore}%`;
  document.getElementById('kpi-correct').textContent = totalCorrect;
  document.getElementById('kpi-incorrect').textContent = totalIncorrect;
  document.getElementById('kpi-completion-pct').textContent = `${completionPct}%`;
  document.getElementById('overall-progress-fill').style.width = `${completionPct}%`;

  const continueBox = document.getElementById('continue-exam-card');
  if (inProgress) {
    const meta = EXAM_CATALOG.find(e => e.id === Number(inProgress.examId));
    const answeredCount = inProgress.userAnswers ? Object.keys(inProgress.userAnswers).length : 0;
    continueBox.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
        <div>
          <span class="badge badge-cyan"><i class="fas fa-clock"></i> In-Progress Session Saved</span>
          <h3 style="margin-top:0.4rem;">${meta ? `${meta.code}: ${escapeHtml(meta.title)}` : `Exam ${inProgress.examId}`}</h3>
          <p style="font-size:0.86rem;color:var(--text-secondary);">Answered ${answeredCount} of 60 questions &bull; Saved ${formatDate(inProgress.lastSavedAt)}</p>
        </div>
        <a href="exam.html?exam=${inProgress.examId}" class="btn btn-primary"><i class="fas fa-play"></i> Resume Examination</a>
      </div>
    `;
  } else {
    continueBox.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
        <div>
          <span class="badge badge-neutral">No Active Session</span>
          <h3 style="margin-top:0.4rem;">Ready for Your Next Architecture Simulation</h3>
          <p style="font-size:0.86rem;color:var(--text-secondary);">Choose a timed mock exam to start tracking your progress.</p>
        </div>
        <a href="exams.html" class="btn btn-primary"><i class="fas fa-layer-group"></i> Explore Mock Exams</a>
      </div>
    `;
  }

  const nextUncompleted = EXAM_CATALOG.find(e => !uniqueCompletedExams.has(e.id)) || EXAM_CATALOG.at(-1);
  document.getElementById('recommended-exam-card').innerHTML = `
    <span class="badge badge-indigo">Recommended Next Step</span>
    <h3 style="margin-top:0.5rem;">${nextUncompleted.code} &ndash; ${escapeHtml(nextUncompleted.title)}</h3>
    <p style="font-size:0.88rem;color:var(--text-secondary);margin:0.5rem 0 1rem;">${escapeHtml(nextUncompleted.description)}</p>
    <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap;">
      <span class="badge badge-neutral">${nextUncompleted.difficulty}</span>
      <span style="font-size:0.82rem;color:var(--text-muted);">60 Questions &bull; 120 Mins</span>
      <a href="exam.html?exam=${nextUncompleted.id}" class="btn btn-cyan btn-sm" style="margin-left:auto;">Start ${nextUncompleted.code}</a>
    </div>
  `;

  renderHistoryTable(history);
  renderCharts();
}

function renderHistoryTable(history) {
  const tbody = document.getElementById('history-table-body');
  if (history.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:2rem;">No completed examinations yet. Start Exam 01 to record your first benchmark!</td></tr>`;
    return;
  }

  tbody.innerHTML = history.map(item => `
    <tr>
      <td><strong>${escapeHtml(item.examCode)}</strong>: ${escapeHtml(item.examTitle)}</td>
      <td>${formatDate(item.completedAt)}</td>
      <td><strong>${item.score}/${item.totalQuestions}</strong> (${item.percentage}%)</td>
      <td>
        <span class="badge ${item.passedBenchmark ? 'badge-success' : 'badge-warning'}">
          ${item.passedBenchmark ? 'Benchmark Met' : 'Needs Practice'}
        </span>
      </td>
      <td>
        <a href="results.html?attempt=${encodeURIComponent(item.attemptId)}" class="btn btn-secondary btn-sm">Review</a>
      </td>
      <td>
        <button type="button" class="btn btn-danger btn-sm btn-del-attempt" data-attempt="${escapeHtml(item.attemptId)}" title="Delete Record">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-del-attempt').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteHistoryAttempt(btn.dataset.attempt);
      showToast('Examination attempt deleted from local history.', 'info');
      renderDashboard();
    });
  });
}

function renderCharts() {
  const history = getExamHistory();
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';

  const domainTotals = {};
  DOMAINS.forEach(d => { domainTotals[d.name] = { correct: 0, total: 0 }; });
  history.forEach(attempt => {
    (attempt.domainBreakdown || []).forEach(db => {
      if (!domainTotals[db.domain]) domainTotals[db.domain] = { correct: 0, total: 0 };
      domainTotals[db.domain].correct += db.correct;
      domainTotals[db.domain].total += db.total;
    });
  });

  const domainLabels = DOMAINS.map(d => d.name.split('&')[0].trim());
  const domainScores = DOMAINS.map(d => {
    const stat = domainTotals[d.name];
    return stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
  });

  const examLabels = EXAM_CATALOG.map(e => e.code);
  const examBestScores = EXAM_CATALOG.map(e => {
    const matches = history.filter(h => Number(h.examId) === e.id);
    return matches.length > 0 ? Math.max(...matches.map(m => m.percentage)) : 0;
  });

  if (window.Chart) {
    const ctx1 = document.getElementById('examCompletionChart');
    const ctx2 = document.getElementById('domainPerformanceChart');

    if (completionChartInstance) completionChartInstance.destroy();
    if (domainChartInstance) domainChartInstance.destroy();

    if (ctx1) {
      completionChartInstance = new window.Chart(ctx1, {
        type: 'bar',
        data: {
          labels: examLabels,
          datasets: [{
            label: 'Best Score (%)',
            data: examBestScores,
            backgroundColor: 'rgba(99, 102, 241, 0.78)',
            borderColor: '#6366f1',
            borderWidth: 1,
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
            x: { ticks: { color: textColor }, grid: { display: false } }
          },
          plugins: { legend: { labels: { color: textColor } } }
        }
      });
    }

    if (ctx2) {
      domainChartInstance = new window.Chart(ctx2, {
        type: 'radar',
        data: {
          labels: domainLabels,
          datasets: [{
            label: 'Domain Accuracy (%)',
            data: domainScores,
            backgroundColor: 'rgba(6, 182, 212, 0.22)',
            borderColor: '#06b6d4',
            pointBackgroundColor: '#06b6d4',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            r: {
              beginAtZero: true,
              max: 100,
              ticks: { color: textColor, backdropColor: 'transparent' },
              pointLabels: { color: textColor, font: { size: 11 } },
              grid: { color: gridColor },
              angleLines: { color: gridColor }
            }
          },
          plugins: { legend: { labels: { color: textColor } } }
        }
      });
    }
  } else {
    const fallback1 = document.getElementById('chart1-fallback');
    const fallback2 = document.getElementById('chart2-fallback');
    if (fallback1) {
      fallback1.innerHTML = EXAM_CATALOG.map((e, idx) => `
        <div class="domain-row">
          <div class="domain-row-header"><span>${e.code}: ${escapeHtml(e.title)}</span><span>${examBestScores[idx]}%</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${examBestScores[idx]}%;"></div></div>
        </div>
      `).join('');
    }
    if (fallback2) {
      fallback2.innerHTML = DOMAINS.map((d, idx) => `
        <div class="domain-row">
          <div class="domain-row-header"><span>${escapeHtml(d.name)}</span><span>${domainScores[idx]}%</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${domainScores[idx]}%;"></div></div>
        </div>
      `).join('');
    }
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);
