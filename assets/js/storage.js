// storage.js - LocalStorage & SessionStorage persistence layer

export const STORAGE_KEYS = {
  PROFILE: 'ccarf_user_profile',
  HISTORY: 'ccarf_exam_history',
  PROGRESS: 'ccarf_exam_progress',
  PREFERENCES: 'ccarf_preferences',
  THEME: 'ccarf_theme',
  BOOKMARKS: 'ccarf_bookmarks'
};

const DEFAULT_PROFILE = {
  displayName: 'Architect Candidate',
  role: 'AI Solutions Architect',
  targetDate: '',
  createdAt: new Date().toISOString()
};

const DEFAULT_PREFERENCES = {
  randomizeQuestions: false,
  randomizeOptions: false,
  confirmBeforeSubmit: true
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Storage read error for ${key}:`, err);
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`Storage write error for ${key}:`, err);
    return false;
  }
}

export function getTheme() {
  return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
}

export function setTheme(theme) {
  const valid = theme === 'dark' ? 'dark' : 'light';
  localStorage.setItem(STORAGE_KEYS.THEME, valid);
  document.documentElement.setAttribute('data-theme', valid);
  return valid;
}

export function getUserProfile() {
  return { ...DEFAULT_PROFILE, ...safeRead(STORAGE_KEYS.PROFILE, {}) };
}

export function saveUserProfile(updates) {
  const current = getUserProfile();
  const next = { ...current, ...updates, updatedAt: new Date().toISOString() };
  safeWrite(STORAGE_KEYS.PROFILE, next);
  return next;
}

export function getPreferences() {
  return { ...DEFAULT_PREFERENCES, ...safeRead(STORAGE_KEYS.PREFERENCES, {}) };
}

export function savePreferences(updates) {
  const current = getPreferences();
  const next = { ...current, ...updates };
  safeWrite(STORAGE_KEYS.PREFERENCES, next);
  return next;
}

export function getAllActiveProgress() {
  return safeRead(STORAGE_KEYS.PROGRESS, {});
}

export function getActiveExamProgress(examId) {
  const all = getAllActiveProgress();
  return all[String(examId)] || null;
}

export function saveActiveExamProgress(examId, state) {
  const all = getAllActiveProgress();
  all[String(examId)] = {
    ...state,
    examId: Number(examId),
    lastSavedAt: new Date().toISOString()
  };
  safeWrite(STORAGE_KEYS.PROGRESS, all);
  try {
    sessionStorage.setItem('ccarf_active_session_exam', String(examId));
  } catch (_) {}
}

export function clearActiveExamProgress(examId) {
  const all = getAllActiveProgress();
  delete all[String(examId)];
  safeWrite(STORAGE_KEYS.PROGRESS, all);
  try {
    if (sessionStorage.getItem('ccarf_active_session_exam') === String(examId)) {
      sessionStorage.removeItem('ccarf_active_session_exam');
    }
  } catch (_) {}
}

export function getMostRecentInProgressExam() {
  const all = getAllActiveProgress();
  const entries = Object.values(all);
  if (entries.length === 0) return null;
  entries.sort((a, b) => new Date(b.lastSavedAt) - new Date(a.lastSavedAt));
  return entries[0];
}

export function getExamHistory() {
  const list = safeRead(STORAGE_KEYS.HISTORY, []);
  return Array.isArray(list) ? list : [];
}

export function addExamResult(resultRecord) {
  const history = getExamHistory();
  history.unshift(resultRecord);
  safeWrite(STORAGE_KEYS.HISTORY, history);
  return resultRecord;
}

export function getResultById(attemptId) {
  const history = getExamHistory();
  return history.find(item => item.attemptId === attemptId) || null;
}

export function getLatestResultForExam(examId) {
  const history = getExamHistory();
  return history.find(item => Number(item.examId) === Number(examId)) || null;
}

export function getBestScoreForExam(examId) {
  const history = getExamHistory().filter(item => Number(item.examId) === Number(examId));
  if (history.length === 0) return null;
  return Math.max(...history.map(h => h.percentage));
}

export function deleteHistoryAttempt(attemptId) {
  const history = getExamHistory().filter(item => item.attemptId !== attemptId);
  safeWrite(STORAGE_KEYS.HISTORY, history);
}

export function getBookmarks() {
  const list = safeRead(STORAGE_KEYS.BOOKMARKS, []);
  return Array.isArray(list) ? list : [];
}

export function toggleBookmark(questionId) {
  const list = getBookmarks();
  const idx = list.indexOf(questionId);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(questionId);
  }
  safeWrite(STORAGE_KEYS.BOOKMARKS, list);
  return idx < 0;
}

export function isBookmarked(questionId) {
  return getBookmarks().includes(questionId);
}

export function resetAllLocalProgress() {
  Object.values(STORAGE_KEYS).forEach(key => {
    if (key !== STORAGE_KEYS.THEME) {
      localStorage.removeItem(key);
    }
  });
  try {
    sessionStorage.clear();
  } catch (_) {}
}

export function exportProgressJSON() {
  const payload = {
    schemaVersion: '1.0',
    platform: 'Claude CCAR-F Mock Exam Academy',
    exportedAt: new Date().toISOString(),
    profile: getUserProfile(),
    preferences: getPreferences(),
    history: getExamHistory(),
    progress: getAllActiveProgress(),
    bookmarks: getBookmarks()
  };
  return JSON.stringify(payload, null, 2);
}

export function importProgressJSON(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    throw new Error('Invalid JSON syntax in uploaded file.');
  }
  if (!parsed || typeof parsed !== 'object' || parsed.platform !== 'Claude CCAR-F Mock Exam Academy') {
    throw new Error('Unrecognized backup file format. Expected Claude CCAR-F Mock Exam Academy export.');
  }
  if (!Array.isArray(parsed.history)) {
    throw new Error('Invalid backup structure: missing exam history array.');
  }
  if (parsed.profile && typeof parsed.profile === 'object') {
    safeWrite(STORAGE_KEYS.PROFILE, parsed.profile);
  }
  if (parsed.preferences && typeof parsed.preferences === 'object') {
    safeWrite(STORAGE_KEYS.PREFERENCES, parsed.preferences);
  }
  safeWrite(STORAGE_KEYS.HISTORY, parsed.history);
  if (parsed.progress && typeof parsed.progress === 'object') {
    safeWrite(STORAGE_KEYS.PROGRESS, parsed.progress);
  }
  if (Array.isArray(parsed.bookmarks)) {
    safeWrite(STORAGE_KEYS.BOOKMARKS, parsed.bookmarks);
  }
  return true;
}
