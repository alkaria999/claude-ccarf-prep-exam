// app.js - Shared Page Controllers for Landing, Exam Library & Resources

import { initLayout } from './navigation.js';
import { EXAM_CATALOG, DOMAINS, escapeHtml } from './utilities.js';
import {
  getBestScoreForExam,
  getLatestResultForExam,
  getActiveExamProgress,
  getExamHistory
} from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;

  if (page === 'landing') {
    initLayout('Overview');
    initLandingPage();
  } else if (page === 'exams') {
    initLayout('Mock Exam Library');
    initExamsLibrary();
  } else if (page === 'resources') {
    initLayout('Learning Resources & Study Guide');
    initResourcesPage();
  }
});

function initLandingPage() {
  const domainsGrid = document.getElementById('landing-domains-grid');
  if (domainsGrid) {
    domainsGrid.innerHTML = DOMAINS.map((d, i) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
          <span class="badge badge-indigo">Domain 0${i + 1}</span>
          <span class="badge badge-cyan">${d.weight} Questions (${d.pct})</span>
        </div>
        <h3 style="font-size:1.05rem;margin-bottom:0.4rem;"><i class="fas ${d.icon}" style="color:var(--indigo-500);margin-right:0.4rem;"></i>${escapeHtml(d.name)}</h3>
        <a href="tutorials.html#domain-${i + 1}">Read the source chapter <span aria-hidden="true">→</span></a>
      </div>
    `).join('');
  }

  const previewGrid = document.getElementById('landing-exams-preview');
  if (previewGrid) {
    previewGrid.innerHTML = EXAM_CATALOG.map(e => `
      <div class="card" style="padding:1.15rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
          <span class="exam-num-badge">${e.code}</span>
          <span class="badge badge-neutral">${e.difficulty}</span>
        </div>
        <h4 style="font-size:0.98rem;margin-bottom:0.35rem;">${escapeHtml(e.title)}</h4>
        <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:0.75rem;">${escapeHtml(e.description)}</p>
        <a href="exam.html?exam=${e.id}" class="btn btn-secondary btn-sm">Launch ${e.code}</a>
      </div>
    `).join('');
  }

  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.setAttribute('aria-expanded', btn.parentElement.classList.toggle('open'));
    });
  });
}

function initExamsLibrary() {
  const grid = document.getElementById('exams-library-grid');
  const diffFilter = document.getElementById('lib-filter-difficulty');
  const statusFilter = document.getElementById('lib-filter-status');
  const catFilter = document.getElementById('lib-filter-category');

  function render() {
    const diff = diffFilter.value;
    const status = statusFilter.value;
    const cat = catFilter.value;

    const filtered = EXAM_CATALOG.filter(exam => {
      const best = getBestScoreForExam(exam.id);
      const inProg = getActiveExamProgress(exam.id);
      const isCompleted = best !== null;

      if (diff && exam.difficulty !== diff) return false;
      if (cat && exam.category !== cat) return false;
      if (status === 'completed' && !isCompleted) return false;
      if (status === 'in-progress' && !inProg) return false;
      if (status === 'not-started' && (isCompleted || inProg)) return false;
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:2.5rem;">No mock exams match the selected filters.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(exam => {
      const best = getBestScoreForExam(exam.id);
      const latest = getLatestResultForExam(exam.id);
      const inProg = getActiveExamProgress(exam.id);

      let statusBadge = `<span class="badge badge-neutral">Not Started</span>`;
      if (best !== null) statusBadge = `<span class="badge badge-success"><i class="fas fa-check-circle"></i> Completed</span>`;
      else if (inProg) statusBadge = `<span class="badge badge-warning"><i class="fas fa-clock"></i> In Progress</span>`;

      const diffBadge = exam.difficulty === 'Hard' ? 'badge-danger' : (exam.difficulty === 'Medium' ? 'badge-warning' : (exam.difficulty === 'Easy' ? 'badge-success' : 'badge-neutral'));

      return `
        <article class="exam-card${exam.source ? ' exam-card-feature' : ''}">
          <div>
            <div class="exam-card-top">
              <span class="exam-num-badge">${exam.code}</span>
              <div class="exam-card-badges">
                <span class="badge ${diffBadge}">${exam.difficulty}</span>
                ${statusBadge}
              </div>
            </div>
            <h3 class="exam-card-title">${escapeHtml(exam.title)}</h3>
            <div style="font-size:0.78rem;color:var(--indigo-500);font-weight:600;margin-top:0.2rem;">${escapeHtml(exam.category)}</div>
            <p class="exam-card-desc" style="margin-top:0.6rem;">${escapeHtml(exam.description)}</p>
          </div>

          <div>
            <div class="exam-meta-row">
              <span><i class="fas fa-list-ol"></i> ${exam.questionsCount} Questions</span>
              <span><i class="fas fa-hourglass-half"></i> ${exam.durationMinutes} Mins</span>
              <span><i class="fas fa-trophy"></i> Best: ${best !== null ? `${best}%` : '—'}</span>
            </div>

            <div class="exam-card-actions" style="margin-top:1rem;">
              <a href="exam.html?exam=${exam.id}" class="btn btn-primary btn-sm">
                <i class="fas fa-play"></i> ${inProg ? 'Resume Exam' : (best !== null ? 'Retake Exam' : 'Start Exam')}
              </a>
              ${latest ? `<a href="results.html?attempt=${encodeURIComponent(latest.attemptId)}" class="btn btn-secondary btn-sm"><i class="fas fa-chart-bar"></i> Review Results</a>` : ''}
              ${exam.source ? `<a href="${exam.source}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><i class="fas fa-file-alt"></i> Reference Guide &amp; Rationales</a>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  [diffFilter, statusFilter, catFilter].forEach(el => el.addEventListener('change', render));
  render();
}

function initResourcesPage() {
  const recContainer = document.getElementById('weak-area-recommendations');
  if (!recContainer) return;

  const history = getExamHistory();
  if (history.length === 0) {
    recContainer.innerHTML = `<p style="color:var(--text-secondary);">Complete at least one mock examination to receive personalized domain study recommendations based on your accuracy.</p>`;
    return;
  }

  const domainStats = {};
  DOMAINS.forEach(d => { domainStats[d.name] = { correct: 0, total: 0 }; });
  history.forEach(att => {
    (att.domainBreakdown || []).forEach(db => {
      if (domainStats[db.domain]) {
        domainStats[db.domain].correct += db.correct;
        domainStats[db.domain].total += db.total;
      }
    });
  });

  const ranked = Object.entries(domainStats)
    .map(([domain, st]) => ({
      domain,
      pct: st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0
    }))
    .sort((a, b) => a.pct - b.pct);

  recContainer.innerHTML = ranked.map(item => `
    <div class="domain-row">
      <div class="domain-row-header">
        <span>${escapeHtml(item.domain)} ${item.pct < 72 ? '<span class="badge badge-warning" style="margin-left:0.4rem;">Focus Area</span>' : '<span class="badge badge-success" style="margin-left:0.4rem;">Strong</span>'}</span>
        <span>${item.pct}% Accuracy</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${item.pct}%;"></div></div>
    </div>
  `).join('');
}
