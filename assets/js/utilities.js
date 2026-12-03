// utilities.js - Exam metadata, formatting helpers, UI notifications & validation

export const FEATURED_PRACTICE_EXAM = {
  id: 11,
  code: 'Exam 11',
  title: 'Official Sample Scenarios & Rationales',
  category: 'Comprehensive Mock',
  difficulty: 'Medium',
  questionsCount: 60,
  durationMinutes: 120,
  file: 'data/exam-11.json',
  source: 'assets/documents/practice-question-set.pdf',
  description: 'Matthew Purcell’s comprehensive six-scenario practice set (10 questions per scenario) with detailed architectural rationales.'
};

export const EXAM_CATALOG = [
  FEATURED_PRACTICE_EXAM,
  {
    id: 1,
    code: 'Exam 01',
    title: 'Enterprise AI Architecture',
    category: 'Architecture & Systems',
    difficulty: 'Medium',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-01.json',
    description: 'Foundational blueprint covering multi-tier Claude deployments, tool routing, structured outputs, and enterprise SLA reliability.'
  },
  {
    id: 2,
    code: 'Exam 02',
    title: 'Customer Support Agent Systems',
    category: 'Applied Agents',
    difficulty: 'Easy',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-02.json',
    description: 'Designing autonomous customer resolution pipelines, escalation handoffs, ticket triage schemas, and knowledge base grounding.'
  },
  {
    id: 3,
    code: 'Exam 03',
    title: 'Multi-Agent Orchestration',
    category: 'Architecture & Systems',
    difficulty: 'Hard',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-03.json',
    description: 'Deep dive into orchestrator-subagent topologies, Claude Agent SDK patterns, parallel task delegation, and state synchronization.'
  },
  {
    id: 4,
    code: 'Exam 04',
    title: 'MCP Architecture and Integrations',
    category: 'Tools & Protocols',
    difficulty: 'Medium',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-04.json',
    description: 'Model Context Protocol servers, stdio vs. SSE/Streamable HTTP transports, resource schemas, tool permissions, and security boundaries.'
  },
  {
    id: 5,
    code: 'Exam 05',
    title: 'Claude Code and Developer Productivity',
    category: 'Developer Workflows',
    difficulty: 'Medium',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-05.json',
    description: 'CLAUDE.md hierarchy, custom slash commands, hooks, headless CI/CD automation, MCP tool bindings, and repository context hygiene.'
  },
  {
    id: 6,
    code: 'Exam 06',
    title: 'Prompt Engineering and Structured Output',
    category: 'Prompt & Context',
    difficulty: 'Easy',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-06.json',
    description: 'XML tagging, system prompt contracts, JSON schema enforcement via tool_use, few-shot calibration, and deterministic extraction.'
  },
  {
    id: 7,
    code: 'Exam 07',
    title: 'Context Engineering and Reliability',
    category: 'Prompt & Context',
    difficulty: 'Medium',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-07.json',
    description: 'Prompt caching breakpoints, context window compaction, long-horizon memory pruning, rate-limit backoff, and hallucination mitigation.'
  },
  {
    id: 8,
    code: 'Exam 08',
    title: 'Financial Services and Enterprise Workflows',
    category: 'Applied Agents',
    difficulty: 'Hard',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-08.json',
    description: 'Regulated banking, insurance underwriting, audit trails, human-in-the-loop approval gates, and high-precision document synthesis.'
  },
  {
    id: 9,
    code: 'Exam 09',
    title: 'End-to-End Production Architecture',
    category: 'Architecture & Systems',
    difficulty: 'Hard',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-09.json',
    description: 'Full-lifecycle production engineering combining Agent SDK, MCP connectors, observability telemetry, cost governance, and failover.'
  },
  {
    id: 10,
    code: 'Exam 10',
    title: 'Comprehensive Certification Challenge',
    category: 'Comprehensive Mock',
    difficulty: 'Hard',
    questionsCount: 60,
    durationMinutes: 120,
    file: 'data/exam-10.json',
    description: 'Capstone full-length readiness simulation spanning all five CCAR-F domains with complex cross-cutting architectural scenarios.'
  }
];

export const QUESTION_COUNT = EXAM_CATALOG.reduce((total, exam) => total + exam.questionsCount, 0);

export const DOMAINS = [
  { name: 'Agentic Architecture & Orchestration', weight: 16, pct: '26.7%', icon: 'fa-network-wired' },
  { name: 'Tool Design & MCP Integration', weight: 11, pct: '18.3%', icon: 'fa-plug' },
  { name: 'Claude Code Configuration & Workflows', weight: 12, pct: '20.0%', icon: 'fa-terminal' },
  { name: 'Prompt Engineering & Structured Output', weight: 12, pct: '20.0%', icon: 'fa-code' },
  { name: 'Context Management & Reliability', weight: 9, pct: '15.0%', icon: 'fa-layer-group' }
];

export const BENCHMARK_SCORE = 72;

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map(v => String(v).padStart(2, '0')).join(':');
}

export function formatReadableTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    return `${hrs}h ${remM}m ${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

export function formatDate(isoString) {
  if (!isoString) return 'N/A';
  const d = new Date(isoString);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

export function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const iconMap = {
    success: 'fa-check-circle',
    warning: 'fa-exclamation-triangle',
    error: 'fa-times-circle',
    info: 'fa-info-circle'
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${iconMap[type] || iconMap.info}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3400);
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function loadExamData(examId) {
  const meta = EXAM_CATALOG.find(e => e.id === Number(examId));
  if (!meta) throw new Error(`Invalid exam ID: ${examId}`);
  const response = await fetch(meta.file);
  if (!response.ok) {
    throw new Error(`Failed to load ${meta.file} (HTTP ${response.status}). Ensure the site is served over HTTP/HTTPS.`);
  }
  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`Invalid question bank format in ${meta.file}`);
  }
  return { meta, questions: data };
}

export function getRequiredSelectionsCount(question) {
  if (question.type !== 'multiple') return 1;
  if (Array.isArray(question.correctAnswers) && question.correctAnswers.length > 1) {
    return question.correctAnswers.length;
  }
  const match = question.question.match(/select\s+(two|three|2|3)/i);
  if (match) {
    const word = match[1].toLowerCase();
    if (word === 'three' || word === '3') return 3;
  }
  return 2;
}
