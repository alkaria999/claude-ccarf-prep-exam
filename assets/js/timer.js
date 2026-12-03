// timer.js - Persistent 120-minute countdown timer with warnings & auto-submit

import { formatDuration } from './utilities.js';

export class ExamTimer {
  constructor({ initialSeconds = 7200, onTick, onWarning15, onWarning5, onExpire }) {
    this.remainingSeconds = initialSeconds;
    this.onTick = onTick || (() => {});
    this.onWarning15 = onWarning15 || (() => {});
    this.onWarning5 = onWarning5 || (() => {});
    this.onExpire = onExpire || (() => {});
    this.intervalId = null;
    this.warned15 = initialSeconds <= 900;
    this.warned5 = initialSeconds <= 300;
  }

  start() {
    if (this.intervalId) return;
    this.render();
    this.intervalId = setInterval(() => {
      this.remainingSeconds -= 1;
      if (this.remainingSeconds <= 900 && !this.warned15) {
        this.warned15 = true;
        this.onWarning15();
      }
      if (this.remainingSeconds <= 300 && !this.warned5) {
        this.warned5 = true;
        this.onWarning5();
      }
      this.render();
      this.onTick(this.remainingSeconds);

      if (this.remainingSeconds <= 0) {
        this.stop();
        this.onExpire();
      }
    }, 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  getRemaining() {
    return Math.max(0, this.remainingSeconds);
  }

  render() {
    const el = document.getElementById('exam-timer-display');
    const pill = document.getElementById('exam-timer-pill');
    if (el) {
      el.textContent = formatDuration(this.remainingSeconds);
    }
    if (pill) {
      pill.classList.remove('warning', 'urgent');
      if (this.remainingSeconds <= 300) {
        pill.classList.add('urgent');
      } else if (this.remainingSeconds <= 900) {
        pill.classList.add('warning');
      }
    }
  }
}
