// review.js - Searchable 600-Question Bank Explorer, Incorrect & Bookmarked Question Review

import { initLayout } from './navigation.js';
import { EXAM_CATALOG, DOMAINS, escapeHtml, getQueryParam, showToast } from './utilities.js';
import { getExamHistory, getBookmarks, toggleBookmark } from './storage.js';

let allQuestions = [];
let filteredQuestions = [];
let currentPage = 1;
const PAGE_SIZE = 20;

async function initReviewExplorer() {
  initLayout('Question Bank & Review');

  const statusEl = document.getElementById('bank-loading-status');
  try {
    const promises = EXAM_CATALOG.map(exam => fetch(exam.file).then(res => res.json()));
    const results = await Promise.all(promises);
    allQuestions = results.flat();
    if (statusEl) {
      statusEl.textContent = `${allQuestions.length} practice questions across ${EXAM_CATALOG.length} mock exams.`;
    }
    populateFilters();
    applyFilters();
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:var(--danger-text);">Error loading question bank JSON files: ${escapeHtml(err.message)}</span>`;
    }
  }
}

function populateFilters() {
  const domainSel = document.getElementById('filter-domain');
  DOMAINS.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.name;
    opt.textContent = d.name;
    domainSel.appendChild(opt);
  });
  const initialDomain = getQueryParam('domain');
  if (DOMAINS.some(domain => domain.name === initialDomain)) domainSel.value = initialDomain;

  const examSel = document.getElementById('filter-exam');
  EXAM_CATALOG.forEach(e => {
    const opt = document.createElement('option');
    opt.value = String(e.id);
    opt.textContent = `${e.code} - ${e.title}`;
    examSel.appendChild(opt);
  });

  ['search-keyword', 'filter-domain', 'filter-difficulty', 'filter-exam', 'filter-mode'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => { currentPage = 1; applyFilters(); });
      el.addEventListener('change', () => { currentPage = 1; applyFilters(); });
    }
  });
}

function getIncorrectQuestionIds() {
  const history = getExamHistory();
  const incorrectSet = new Set();
  history.forEach(attempt => {
    (attempt.questionResults || []).forEach(qr => {
      if (!qr.isCorrect) incorrectSet.add(qr.questionId);
    });
  });
  return incorrectSet;
}

function applyFilters() {
  const kw = (document.getElementById('search-keyword').value || '').trim().toLowerCase();
  const domain = document.getElementById('filter-domain').value;
  const difficulty = document.getElementById('filter-difficulty').value;
  const examId = document.getElementById('filter-exam').value;
  const mode = document.getElementById('filter-mode').value;

  const bookmarks = new Set(getBookmarks());
  const incorrectIds = mode === 'incorrect' ? getIncorrectQuestionIds() : new Set();

  filteredQuestions = allQuestions.filter(q => {
    if (domain && q.domain !== domain) return false;
    if (difficulty && q.difficulty !== difficulty) return false;
    if (examId && String(q.examId) !== examId) return false;
    if (mode === 'bookmarked' && !bookmarks.has(q.id)) return false;
    if (mode === 'incorrect' && !incorrectIds.has(q.id)) return false;
    if (kw) {
      const blob = `${q.id} ${q.scenario} ${q.question} ${q.explanation} ${q.takeaway}`.toLowerCase();
      if (!blob.includes(kw)) return false;
    }
    return true;
  });

  renderQuestionList();
}

function renderQuestionList() {
  const listEl = document.getElementById('review-explorer-list');
  const countEl = document.getElementById('filtered-count-label');
  const paginationEl = document.getElementById('review-pagination');

  countEl.textContent = `Showing ${filteredQuestions.length} matching question(s)`;

  if (filteredQuestions.length === 0) {
    listEl.innerHTML = `<div class="card" style="text-align:center;padding:2.5rem;">No questions match your current filter criteria.</div>`;
    paginationEl.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredQuestions.slice(start, start + PAGE_SIZE);
  const bookmarks = new Set(getBookmarks());

  listEl.innerHTML = pageItems.map(q => {
    const bm = bookmarks.has(q.id);
    return `
      <div class="card" style="margin-bottom:1.15rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.75rem;">
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
            <span class="exam-num-badge">${escapeHtml(q.id)}</span>
            <span class="badge badge-neutral">Exam ${String(q.examId).padStart(2, '0')}</span>
            <span class="badge badge-indigo">${escapeHtml(q.domain)}</span>
            <span class="badge ${q.difficulty === 'Hard' ? 'badge-danger' : q.difficulty === 'Medium' ? 'badge-warning' : 'badge-success'}">${escapeHtml(q.difficulty)}</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm btn-bm-toggle" data-qid="${q.id}">
            <i class="${bm ? 'fas' : 'far'} fa-bookmark"></i> ${bm ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>

        <div class="scenario-box" style="margin-bottom:0.85rem;">
          <span class="scenario-label">${escapeHtml(q.scenarioTitle || 'Scenario')}</span>
          ${escapeHtml(q.scenario)}
        </div>

        <p style="font-weight:700;margin-bottom:0.85rem;">${escapeHtml(q.question)}</p>

        <details style="margin-top:0.5rem;">
          <summary style="cursor:pointer;font-weight:600;color:var(--indigo-500);font-size:0.9rem;">
            Reveal Options, Correct Answer &amp; Architectural Explanation
          </summary>
          <div style="margin-top:0.85rem;">
            ${q.options.map(opt => {
              const isCorr = q.correctAnswers.includes(opt.id);
              return `
                <div class="option-review-item ${isCorr ? 'is-correct' : ''}">
                  <strong>${opt.id}.</strong> ${escapeHtml(opt.text)}
                  ${isCorr ? '<span class="badge badge-success" style="margin-left:0.5rem;">Correct</span>' : ''}
                  ${q.optionExplanations?.[opt.id] ? `<div style="font-size:0.82rem;color:var(--text-secondary);margin-top:0.25rem;">${escapeHtml(q.optionExplanations[opt.id])}</div>` : ''}
                </div>
              `;
            }).join('')}
            <div style="margin-top:0.75rem;font-size:0.88rem;color:var(--text-secondary);">
              <strong>Explanation:</strong> ${escapeHtml(q.explanation)}
            </div>
            ${q.distractorExplanation || q.takeaway ? `<div class="review-rationale">
              <strong>${q.distractorExplanation ? 'Why not the others:' : 'Takeaway:'}</strong> ${escapeHtml(q.distractorExplanation || q.takeaway)}
            </div>` : ''}
          </div>
        </details>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.btn-bm-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.qid;
      const added = toggleBookmark(qid);
      btn.innerHTML = `<i class="${added ? 'fas' : 'far'} fa-bookmark"></i> ${added ? 'Bookmarked' : 'Bookmark'}`;
      showToast(added ? `Bookmarked ${qid}` : `Removed ${qid} from bookmarks`, 'info');
    });
  });

  paginationEl.innerHTML = `
    <div style="display:flex;justify-content:center;align-items:center;gap:1rem;margin-top:1.5rem;">
      <button type="button" class="btn btn-secondary btn-sm" id="pg-prev" ${currentPage <= 1 ? 'disabled' : ''}>Previous</button>
      <span style="font-size:0.88rem;">Page ${currentPage} of ${totalPages}</span>
      <button type="button" class="btn btn-secondary btn-sm" id="pg-next" ${currentPage >= totalPages ? 'disabled' : ''}>Next</button>
    </div>
  `;

  document.getElementById('pg-prev')?.addEventListener('click', () => {
    if (currentPage > 1) { currentPage--; renderQuestionList(); window.scrollTo(0, 0); }
  });
  document.getElementById('pg-next')?.addEventListener('click', () => {
    if (currentPage < totalPages) { currentPage++; renderQuestionList(); window.scrollTo(0, 0); }
  });
}

document.addEventListener('DOMContentLoaded', initReviewExplorer);
