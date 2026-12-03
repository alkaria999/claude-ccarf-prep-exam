import { initLayout } from './navigation.js';
import { DOMAINS, escapeHtml, showToast } from './utilities.js';

initLayout('Learning Guide');

const DOMAIN_COLORS = {
  D1: '#4f46e5',
  D2: '#0891b2',
  D3: '#7c3aed',
  D4: '#d97706',
  D5: '#dc2626'
};

const solvedDomains = new Set();

function renderGuide(data) {
  // 1. Domain weight distribution bar & legend
  const weightBar = document.getElementById('weight-bar');
  const weightLegend = document.getElementById('weight-legend');
  if (weightBar && weightLegend) {
    weightBar.innerHTML = data.domains.map(d =>
      `<div style="width:${d.weight}%;background:${DOMAIN_COLORS[d.id] || '#4f46e5'}" title="Domain ${d.number}: ${escapeHtml(d.title)} (${d.weight}%)"></div>`
    ).join('');

    weightLegend.innerHTML = data.domains.map(d =>
      `<span><i class="tutorial-dot" style="background:${DOMAIN_COLORS[d.id] || '#4f46e5'}"></i>D${d.number}: ${escapeHtml(d.title)} (${d.weight}%)</span>`
    ).join('');
  }

  // 2. Golden Rules & 6 Production Scenarios
  const blueprintEl = document.getElementById('tutorial-blueprint-content');
  if (blueprintEl) {
    blueprintEl.innerHTML = `
      <div class="tutorial-rules-grid">
        ${data.meta.goldenRules.map((rule, idx) => `
          <div class="tutorial-rule-card">
            <h4>${idx + 1}. ${escapeHtml(rule.title)}</h4>
            <p>${escapeHtml(rule.description)}</p>
          </div>
        `).join('')}
      </div>
      <div class="tutorial-scenarios-grid">
        ${data.meta.scenarios.map(s => `
          <div class="tutorial-scenario-card">
            <div class="scenario-card-head">
              <strong>Scenario ${s.id}: ${escapeHtml(s.name)}</strong>
              <div class="scenario-badges">
                ${s.domains.map(dom => `<span class="scenario-dom-badge">${escapeHtml(dom)}</span>`).join('')}
              </div>
            </div>
            <p>${escapeHtml(s.summary)}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  // 3. Sticky Sidebar Navigation + Search + Mastery Meter
  const navEl = document.getElementById('tutorial-index');
  if (navEl) {
    navEl.innerHTML = `
      <p class="tutorial-kicker"><i class="fas fa-compass" aria-hidden="true"></i> Domain Blueprints</p>
      <div class="tutorial-search">
        <i class="fas fa-search" aria-hidden="true"></i>
        <input type="search" id="guide-search" placeholder="Filter tasks, flags, tools..." aria-label="Filter study guide">
      </div>
      <ol role="list">
        ${data.domains.map(d => `
          <li>
            <a href="#domain-${escapeHtml(d.id)}">
              <span class="idx-num">0${d.number}</span>
              <span class="idx-label">${escapeHtml(d.title.split('&')[0].trim())}</span>
              <span class="idx-pct">${d.weight}%</span>
            </a>
          </li>
        `).join('')}
        <li>
          <a href="#cheat-sheet-section">
            <span class="idx-num"><i class="fas fa-bolt" aria-hidden="true"></i></span>
            <span class="idx-label">One-Page Cheat Sheet</span>
            <span class="idx-pct">${data.cheatSheet.length}</span>
          </a>
        </li>
      </ol>
      <div class="tutorial-mastery">
        <div class="tutorial-mastery-head">
          <span>Self-Check Mastery</span>
          <strong id="mastery-count">0 / ${data.domains.length}</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="mastery-fill" style="width:0%;"></div>
        </div>
      </div>
    `;
  }

  // 4. Domain Cards & Cheat Sheet
  const lessonsEl = document.getElementById('tutorial-lessons');
  if (lessonsEl) {
    lessonsEl.innerHTML = data.domains.map((d, idx) => {
      const domainMeta = DOMAINS[idx] || { icon: 'fa-layer-group', name: d.title };
      return `
        <section class="card tutorial-lesson searchable-block" id="domain-${escapeHtml(d.id)}" aria-labelledby="title-${escapeHtml(d.id)}">
          <div class="lesson-header-row">
            <p class="tutorial-kicker"><i class="fas ${domainMeta.icon}" aria-hidden="true"></i> Domain 0${d.number} • ${d.weight}% Exam Weight</p>
            <span class="badge badge-indigo">${d.tasks.length} Task Statements</span>
          </div>
          <h3 id="title-${escapeHtml(d.id)}">${escapeHtml(d.title)}</h3>
          <p class="tutorial-lesson-tagline">${escapeHtml(d.tagline)}</p>

          <div class="tutorial-task-list">
            ${d.tasks.map((task, tIdx) => `
              <details class="tutorial-task-item" ${tIdx < 2 ? 'open' : ''}>
                <summary class="tutorial-task-summary">
                  <span class="tutorial-task-code">Task ${escapeHtml(task.code)}</span>
                  <span>${escapeHtml(task.title)}</span>
                </summary>
                <ul class="tutorial-task-points">
                  ${task.points.map(pt => `<li>${escapeHtml(pt)}</li>`).join('')}
                </ul>
              </details>
            `).join('')}
          </div>

          <div class="tutorial-table-wrap">
            <table class="tutorial-table">
              <thead>
                <tr>${d.table.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${d.table.rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>

          <div class="tutorial-trap">
            <div class="tutorial-trap-title"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> Common Exam Trap</div>
            <p>${escapeHtml(d.examTrap)}</p>
          </div>

          <div class="tutorial-quiz" data-domain="${escapeHtml(d.id)}" data-correct="${d.quiz.correctIndex}">
            <div class="tutorial-quiz-kicker"><i class="fas fa-circle-question" aria-hidden="true"></i> Quick Diagnostic Check</div>
            <p class="tutorial-quiz-q">${escapeHtml(d.quiz.question)}</p>
            <div class="tutorial-quiz-opts">
              ${d.quiz.options.map((opt, optIdx) => `
                <button type="button" class="tutorial-quiz-opt" data-idx="${optIdx}">
                  ${String.fromCharCode(65 + optIdx)}. ${escapeHtml(opt)}
                </button>
              `).join('')}
            </div>
            <p class="tutorial-quiz-feedback">${escapeHtml(d.quiz.explanation)}</p>
          </div>

          <div class="lesson-footer-actions">
            <a class="btn btn-primary btn-sm" href="review.html?domain=${encodeURIComponent(domainMeta.name)}">
              Practice ${escapeHtml(d.title.split('&')[0].trim())} Questions <i class="fas fa-arrow-right" aria-hidden="true"></i>
            </a>
          </div>
        </section>
      `;
    }).join('') + `
      <section class="card tutorial-lesson searchable-block" id="cheat-sheet-section" aria-labelledby="cheat-sheet-title">
        <div class="lesson-header-row">
          <p class="tutorial-kicker"><i class="fas fa-bolt" aria-hidden="true"></i> Rapid Revision</p>
          <button type="button" class="btn btn-secondary btn-sm" id="copy-cheatsheet">
            <i class="fas fa-copy" aria-hidden="true"></i> Copy Cheat Sheet
          </button>
        </div>
        <h3 id="cheat-sheet-title">One-Page Cheat Sheet: Facts to Memorize</h3>
        <p class="tutorial-lesson-tagline">High-yield flags, file paths, tool_choice modes, and architectural distinctions.</p>
        <div class="tutorial-cheat-grid">
          ${data.cheatSheet.map(item => `
            <div class="tutorial-cheat-item">
              <strong>${escapeHtml(item.topic)}</strong>
              <span>${escapeHtml(item.fact)}</span>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  // 5. Diagnostic Quiz Handlers
  document.querySelectorAll('.tutorial-quiz').forEach(box => {
    const correctIdx = Number(box.dataset.correct);
    const domainId = box.dataset.domain;
    const feedback = box.querySelector('.tutorial-quiz-feedback');

    box.querySelectorAll('.tutorial-quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.idx);
        box.querySelectorAll('.tutorial-quiz-opt').forEach(b => b.classList.remove('correct', 'wrong'));

        if (chosen === correctIdx) {
          btn.classList.add('correct');
          solvedDomains.add(domainId);
          const countEl = document.getElementById('mastery-count');
          const fillEl = document.getElementById('mastery-fill');
          if (countEl) countEl.textContent = `${solvedDomains.size} / ${data.domains.length}`;
          if (fillEl) fillEl.style.width = `${(solvedDomains.size / data.domains.length) * 100}%`;
        } else {
          btn.classList.add('wrong');
          box.querySelector(`.tutorial-quiz-opt[data-idx="${correctIdx}"]`)?.classList.add('correct');
        }
        if (feedback) feedback.style.display = 'block';
      });
    });
  });

  // 6. Real-Time Search Filter
  const searchInput = document.getElementById('guide-search');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      const query = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.searchable-block').forEach(block => {
        const match = !query || block.textContent.toLowerCase().includes(query);
        block.style.display = match ? '' : 'none';
        if (query && match) {
          block.querySelectorAll('details').forEach(detail => { detail.open = true; });
        }
      });
    });
  }

  // 7. Copy Cheat Sheet to Clipboard
  const copyBtn = document.getElementById('copy-cheatsheet');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = data.cheatSheet.map(c => `${c.topic}: ${c.fact}`).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        showToast('Cheat sheet copied to clipboard!', 'success');
      } catch {
        showToast('Unable to copy automatically.', 'warning');
      }
    });
  }

  // Scroll to hash target if present
  if (window.location.hash) {
    const target = document.querySelector(window.location.hash);
    if (target) target.scrollIntoView();
  }
}

async function initTutorialsPage() {
  try {
    const res = await fetch('data/tutorials.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderGuide(data);
  } catch (err) {
    const lessonsEl = document.getElementById('tutorial-lessons');
    if (lessonsEl) {
      lessonsEl.innerHTML = `
        <div class="card">
          <h3>Unable to load study guide</h3>
          <p style="color:var(--text-secondary);margin-top:0.4rem;">
            Could not load <code>data/tutorials.json</code> (${escapeHtml(err.message)}). Ensure the site is served over HTTP/HTTPS.
          </p>
        </div>
      `;
    }
  }
}

initTutorialsPage();