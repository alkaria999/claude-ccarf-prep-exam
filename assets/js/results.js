// results.js - Detailed Results, Domain Breakdown & Question-by-Question Review

import { initLayout } from './navigation.js';
import { getQueryParam, formatReadableTime, formatDate, escapeHtml, showToast } from './utilities.js';
import { getResultById, getExamHistory, toggleBookmark, isBookmarked } from './storage.js';

let currentResult = null;
let filterIncorrectOnly = false;

function initResultsPage() {
  initLayout('Examination Results & Diagnostic Report');
  const attemptId = getQueryParam('attempt');
  const history = getExamHistory();

  currentResult = attemptId ? getResultById(attemptId) : history[0];

  const container = document.getElementById('results-root');
  if (!currentResult) {
    container.innerHTML = `
      <div class="card" style="text-align:center;padding:3rem 1.5rem;">
        <i class="fas fa-clipboard-list" style="font-size:2.75rem;color:var(--text-muted);margin-bottom:1rem;"></i>
        <h2>No Examination Attempt Found</h2>
        <p style="color:var(--text-secondary);margin:0.75rem 0 1.5rem;">Complete a mock examination to generate a full diagnostic report.</p>
        <a href="exams.html" class="btn btn-primary">Browse Mock Exams</a>
      </div>
    `;
    return;
  }

  renderResultsDashboard();
}

function renderResultsDashboard() {
  const r = currentResult;
  const container = document.getElementById('results-root');

  const statusBadge = r.passedBenchmark
    ? `<span class="badge badge-success" style="font-size:0.85rem;padding:0.4rem 0.9rem;"><i class="fas fa-award"></i> Practice Target Achieved (&ge;72%)</span>`
    : `<span class="badge badge-warning" style="font-size:0.85rem;padding:0.4rem 0.9rem;"><i class="fas fa-chart-line"></i> Additional Practice Recommended (&lt;72% Target)</span>`;

  container.innerHTML = `
    <div class="card" style="margin-bottom:1.5rem;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1.25rem;">
        <div>
          <span class="badge badge-indigo">${escapeHtml(r.examCode)}</span>
          <h2 style="font-size:1.55rem;margin-top:0.4rem;">${escapeHtml(r.examTitle)}</h2>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-top:0.25rem;">
            Attempt ID: <span class="mono">${escapeHtml(r.attemptId)}</span> &bull; Completed: ${formatDate(r.completedAt)}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.5rem;">
          ${statusBadge}
          <span style="font-size:0.75rem;color:var(--text-muted);">72% is an internal practice benchmark, not an official Anthropic passing score.</span>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-header"><span>Final Score</span><span class="kpi-icon badge-indigo"><i class="fas fa-percentage"></i></span></div>
          <div class="kpi-value">${r.percentage}%</div>
          <div class="kpi-sub">${r.score} / ${r.totalQuestions} points</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span>Correct Answers</span><span class="kpi-icon badge-success"><i class="fas fa-check"></i></span></div>
          <div class="kpi-value" style="color:var(--success-text);">${r.correctCount}</div>
          <div class="kpi-sub">1 point each</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span>Incorrect Answers</span><span class="kpi-icon badge-danger"><i class="fas fa-times"></i></span></div>
          <div class="kpi-value" style="color:var(--danger-text);">${r.incorrectCount}</div>
          <div class="kpi-sub">Review explanations below</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span>Unanswered</span><span class="kpi-icon badge-warning"><i class="fas fa-minus-circle"></i></span></div>
          <div class="kpi-value">${r.unansweredCount}</div>
          <div class="kpi-sub">Time taken: ${formatReadableTime(r.timeTakenSeconds)}</div>
        </div>
      </div>

      <div class="no-print" style="display:flex;flex-wrap:wrap;gap:0.75rem;padding-top:1rem;border-top:1px solid var(--border-color);">
        <a href="exam.html?exam=${r.examId}&restart=1" class="btn btn-primary btn-sm"><i class="fas fa-redo"></i> Retake Exam</a>
        <a href="dashboard.html" class="btn btn-secondary btn-sm"><i class="fas fa-chart-line"></i> Back to Dashboard</a>
        <button type="button" id="btn-toggle-incorrect" class="btn btn-secondary btn-sm">
          <i class="fas fa-filter"></i> ${filterIncorrectOnly ? 'Show All 60 Questions' : 'Review Incorrect Answers Only'}
        </button>
        <button type="button" id="btn-export-pdf" class="btn btn-cyan btn-sm"><i class="fas fa-file-pdf"></i> Download Results as PDF</button>
        <button type="button" id="btn-print-results" class="btn btn-secondary btn-sm"><i class="fas fa-print"></i> Print Report</button>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:1.75rem;">
      <div class="card">
        <h3 style="font-size:1.05rem;margin-bottom:1rem;"><i class="fas fa-sitemap" style="color:var(--indigo-500);"></i> Domain-Wise Performance</h3>
        ${r.domainBreakdown.map(d => `
          <div class="domain-row">
            <div class="domain-row-header">
              <span>${escapeHtml(d.domain)}</span>
              <span>${d.correct}/${d.total} (${d.percentage}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${d.percentage}%;"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <h3 style="font-size:1.05rem;margin-bottom:1rem;"><i class="fas fa-signal" style="color:var(--cyan-500);"></i> Difficulty-Wise Performance</h3>
        ${r.difficultyBreakdown.map(df => `
          <div class="domain-row">
            <div class="domain-row-header">
              <span>${escapeHtml(df.difficulty)}</span>
              <span>${df.correct}/${df.total} (${df.percentage}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${df.percentage}%;"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div style="margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;">
      <h3 style="font-size:1.2rem;">Question-by-Question Architectural Review</h3>
      <span class="badge badge-neutral" id="review-count-badge"></span>
    </div>
    <div id="question-review-list"></div>
  `;

  renderQuestionReviewList();

  document.getElementById('btn-toggle-incorrect').addEventListener('click', () => {
    filterIncorrectOnly = !filterIncorrectOnly;
    document.getElementById('btn-toggle-incorrect').innerHTML =
      `<i class="fas fa-filter"></i> ${filterIncorrectOnly ? 'Show All 60 Questions' : 'Review Incorrect Answers Only'}`;
    renderQuestionReviewList();
  });

  document.getElementById('btn-print-results').addEventListener('click', () => {
    window.print();
  });

  document.getElementById('btn-export-pdf').addEventListener('click', () => {
    if (window.html2pdf) {
      showToast('Generating PDF diagnostic report...', 'info');
      const opt = {
        margin: 0.4,
        filename: `${r.examCode.replace(/\s+/g, '-')}-Results-${r.attemptId}.pdf`,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 1.5 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
      };
      window.html2pdf().set(opt).from(container).save();
    } else {
      showToast('Opening browser print-to-PDF dialog...', 'info');
      window.print();
    }
  });
}

function renderQuestionReviewList() {
  const listEl = document.getElementById('question-review-list');
  const badgeEl = document.getElementById('review-count-badge');
  const items = currentResult.questionResults
    .map((q, i) => ({ ...q, number: i + 1 }))
    .filter(q => !filterIncorrectOnly || !q.isCorrect);

  badgeEl.textContent = `Showing ${items.length} of ${currentResult.totalQuestions} questions`;

  if (items.length === 0) {
    listEl.innerHTML = `<div class="card" style="text-align:center;padding:2rem;"><strong>Outstanding!</strong> You answered every question correctly.</div>`;
    return;
  }

  listEl.innerHTML = items.map(q => {
    const statusClass = !q.isAnswered ? 'unanswered' : (q.isCorrect ? 'correct' : 'incorrect');
    const statusBadge = !q.isAnswered
      ? `<span class="badge badge-warning"><i class="fas fa-minus-circle"></i> Unanswered</span>`
      : (q.isCorrect
        ? `<span class="badge badge-success"><i class="fas fa-check-circle"></i> Correct (+1)</span>`
        : `<span class="badge badge-danger"><i class="fas fa-times-circle"></i> Incorrect (0)</span>`);

    const userAnsText = q.selectedAnswers.length > 0 ? q.selectedAnswers.join(', ') : 'None';
    const correctAnsText = q.correctAnswers.join(', ');
    const bm = isBookmarked(q.questionId);

    return `
      <article class="review-q-card ${statusClass}">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.85rem;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
            <strong>Q${q.number} (${escapeHtml(q.questionId)})</strong>
            <span class="badge badge-indigo">${escapeHtml(q.domain)}</span>
            <span class="badge badge-neutral">${escapeHtml(q.difficulty)}</span>
            ${statusBadge}
          </div>
          <button type="button" class="btn btn-secondary btn-sm no-print btn-bm-review" data-qid="${q.questionId}">
            <i class="${bm ? 'fas' : 'far'} fa-bookmark"></i> ${bm ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>

        <div class="scenario-box" style="margin-bottom:1rem;">
          <span class="scenario-label">${escapeHtml(q.scenarioTitle || 'Scenario')}</span>
          ${escapeHtml(q.scenario)}
        </div>

        <p style="font-weight:700;font-size:1.02rem;margin-bottom:1rem;">${escapeHtml(q.question)}</p>

        <div style="margin-bottom:1rem;">
          ${q.options.map(opt => {
            const isCorr = q.correctAnswers.includes(opt.id);
            const isUserSel = q.selectedAnswers.includes(opt.id);
            let cls = '';
            let tag = '';
            if (isCorr) {
              cls = 'is-correct';
              tag = `<span class="badge badge-success" style="margin-left:0.5rem;">Correct Answer</span>`;
            } else if (isUserSel) {
              cls = 'is-wrong-selected';
              tag = `<span class="badge badge-danger" style="margin-left:0.5rem;">Your Selection</span>`;
            }
            const optExp = q.optionExplanations && q.optionExplanations[opt.id] ? q.optionExplanations[opt.id] : '';
            return `
              <div class="option-review-item ${cls}">
                <div><strong>${opt.id}.</strong> ${escapeHtml(opt.text)} ${tag}</div>
                ${optExp ? `<div style="font-size:0.83rem;color:var(--text-secondary);margin-top:0.35rem;padding-left:1.1rem;">${escapeHtml(optExp)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div style="display:flex;gap:1.5rem;flex-wrap:wrap;font-size:0.86rem;margin-bottom:0.85rem;padding:0.65rem 0.9rem;background:var(--bg-tertiary);border-radius:var(--radius-sm);">
          <span><strong>Your Answer:</strong> ${escapeHtml(userAnsText)}</span>
          <span><strong>Correct Answer:</strong> ${escapeHtml(correctAnsText)}</span>
        </div>

        <div style="margin-bottom:0.75rem;font-size:0.9rem;">
          <strong>Technical Explanation:</strong>
          <p style="color:var(--text-secondary);margin-top:0.25rem;">${escapeHtml(q.explanation)}</p>
        </div>

        ${q.distractorExplanation || q.takeaway ? `<div class="review-rationale">
          <strong>${q.distractorExplanation ? 'Why not the others:' : 'Takeaway:'}</strong> ${escapeHtml(q.distractorExplanation || q.takeaway)}
        </div>` : ''}
      </article>
    `;
  }).join('');

  listEl.querySelectorAll('.btn-bm-review').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.qid;
      const added = toggleBookmark(qid);
      btn.innerHTML = `<i class="${added ? 'fas' : 'far'} fa-bookmark"></i> ${added ? 'Bookmarked' : 'Bookmark'}`;
      showToast(added ? `Bookmarked ${qid}` : `Removed bookmark for ${qid}`, 'info');
    });
  });
}

document.addEventListener('DOMContentLoaded', initResultsPage);
