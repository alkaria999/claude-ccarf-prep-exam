// navigation.js - Shared Topbar (desktop menu), Mobile Drawer, Theme Switcher & Footer injection

import { getTheme, setTheme } from './storage.js';
import { EXAM_CATALOG, QUESTION_COUNT, escapeHtml } from './utilities.js';

const NAV_ITEMS = [
  { href: 'index.html', icon: 'fa-home', label: 'Home', fullLabel: 'Home & Overview' },
  { href: 'dashboard.html', icon: 'fa-chart-line', label: 'Dashboard', fullLabel: 'Progress Dashboard' },
  { href: 'tutorials.html', icon: 'fa-graduation-cap', label: 'Learning Guide', fullLabel: 'Learning Guide' },
  { href: 'exams.html', icon: 'fa-layer-group', label: 'Exams', fullLabel: 'Mock Exam Library' },
  { href: 'review.html', icon: 'fa-search', label: 'Review', fullLabel: 'Question Bank & Review' },
  { href: 'resources.html', icon: 'fa-book-open', label: 'Resources', fullLabel: 'Resources' }
];

export function initLayout(pageTitle = 'Claude CCAR-F Mock Exam Academy') {
  const currentTheme = getTheme();
  setTheme(currentTheme);

  const currentPage = (window.location.pathname.split('/').filter(Boolean).pop() || 'index').replace(/\.html$/, '');

  const navLinks = (variant) => NAV_ITEMS.map(item => {
    const active = `${currentPage}.html` === item.href;
    const label = variant === 'topbar' ? item.label : item.fullLabel;
    return `
      <a href="${item.href}" class="nav-link${variant === 'topbar' ? '' : ' nav-link-vertical'}${active ? ' active' : ''}"${active ? ' aria-current="page"' : ''}>
        <i class="fas ${item.icon}" aria-hidden="true"></i>
        <span>${escapeHtml(label)}</span>
      </a>
    `;
  }).join('');

  const topbarContainer = document.getElementById('app-topbar');
  if (topbarContainer) {
    topbarContainer.innerHTML = `
      <div class="topbar-left">
        <button class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Open navigation menu" aria-expanded="false" aria-controls="app-sidebar">
          <i class="fas fa-bars" aria-hidden="true"></i>
        </button>
        <a class="topbar-brand" href="index.html" aria-label="Claude CCAR-F Mock Exam Academy home">
          <img src="assets/images/logo.svg" alt="">
          <span class="topbar-brand-text">
            <span class="topbar-brand-title">CCAR-F</span>
          </span>
        </a>
        <span class="topbar-page-title visually-hidden">${escapeHtml(pageTitle)}</span>
      </div>
      <nav class="topbar-nav" aria-label="Primary Navigation">${navLinks('topbar')}</nav>
      <div class="topbar-actions">
        <a href="https://buymeacoffee.com/alkaria999" target="_blank" rel="noopener" class="coffee-credit" title="Support the creator" aria-label="Buy the creator a coffee">
          <i class="fas fa-mug-hot" aria-hidden="true"></i>
          <span class="coffee-credit-text">Buy me a Coffee</span>
        </a>
        <button class="btn btn-secondary btn-sm" id="theme-toggle-btn" aria-label="Toggle Dark or Light Mode">
          <i class="fas ${currentTheme === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>
        </button>
      </div>
    `;
  }

  const sidebarContainer = document.getElementById('app-sidebar');
  if (sidebarContainer) {
    sidebarContainer.innerHTML = `
      <div class="sidebar-brand">
        <img src="assets/images/logo.svg" alt="Claude CCAR-F Academy Logo">
        <div class="brand-text">
          <span class="brand-title">CCAR-F</span>
        </div>
        <button class="sidebar-close" id="sidebar-close" aria-label="Close menu">
          <i class="fas fa-times" aria-hidden="true"></i>
        </button>
      </div>
      <nav class="sidebar-nav" aria-label="Mobile Navigation">
        ${navLinks('drawer')}
      </nav>
    `;

    if (!document.getElementById('sidebar-overlay')) {
      const overlay = document.createElement('div');
      overlay.id = 'sidebar-overlay';
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
    }
  }

  const footerContainer = document.getElementById('app-footer');
  if (footerContainer) {
    footerContainer.innerHTML = `
      <div style="max-width:1400px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.25rem;align-items:center;">
        <div>
          <strong style="color:var(--text-primary);">Claude CCAR-F Mock Exam Academy</strong> &mdash; Master Anthropic Claude Certified Architect &ndash; Foundations.
          <div style="margin-top:0.3rem;font-size:0.8rem;">
            Independent educational practice platform. Not affiliated with, endorsed by, or sponsored by Anthropic, PBC.
          </div>
        </div>
        <div style="display:flex;gap:1.25rem;flex-wrap:wrap;">
          <a href="exams.html">${EXAM_CATALOG.length} Mock Exams</a>
          <a href="review.html">${QUESTION_COUNT}-Question Bank</a>
          <a href="resources.html">Official Docs</a>
          <a href="tutorials.html">Learning Guide</a>
        </div>
      </div>
    `;
  }

  const menuBtn = document.getElementById('mobile-menu-toggle');
  const closeBtn = document.getElementById('sidebar-close');
  const overlay = document.getElementById('sidebar-overlay');

  function setMenu(open) {
    sidebarContainer?.classList.toggle('open', open);
    overlay?.classList.toggle('visible', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn && sidebarContainer) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenu(!sidebarContainer.classList.contains('open'));
    });
    closeBtn?.addEventListener('click', () => setMenu(false));
    overlay?.addEventListener('click', () => setMenu(false));
    sidebarContainer.querySelectorAll('.nav-link').forEach(link =>
      link.addEventListener('click', () => setMenu(false))
    );
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && sidebarContainer.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  const themeBtn = document.getElementById('theme-toggle-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      themeBtn.innerHTML = `<i class="fas ${next === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>`;
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
    });
  }
}
