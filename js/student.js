/* ==========================================================================
   ExamForge AI — Student Dashboard Controller
   Give Exam, Live Exam Runner, Results Review, Friendly AI Study Coach
   ========================================================================== */

let currentUser = null;
let activeExam = null;
let runnerState = null; // { examId, qIndex, answers, flagged, remainingSec, startedAt, timerId }
let chatHistory = [];

const VIEW_TITLES = {
  exams: 'Give Exam',
  runner: 'Exam in Progress',
  review: 'Exam Results & Review',
  coach: 'AI Study Coach',
  results: 'My Results',
  materials: 'Study Materials'
};

document.addEventListener('DOMContentLoaded', async () => {
  await Store.init();
  currentUser = Store.requireAuth('student');
  if (!currentUser) return;

  hydrateIcons();
  populateUserChrome();
  bindNavigation();
  bindCoachEvents();
  updateCountsAndBanner();
  renderExamsGrid();
  renderResults();
  renderMaterials();
  initCoachGreeting();
});

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    const name = el.getAttribute('data-icon');
    if (name) el.innerHTML = icon(name);
  });
}

function populateUserChrome() {
  document.getElementById('student-name').textContent = currentUser.name;
  document.getElementById('student-dept').textContent = currentUser.rollNo || currentUser.department || 'Student';
  document.getElementById('student-avatar').textContent = initials(currentUser.name);
  const first = currentUser.name.split(' ')[0];
  document.getElementById('welcome-heading').textContent = `Welcome back, ${first}`;
}

function getMyAttempts() {
  return Store.getAttempts().filter(a => a.studentId === currentUser.id);
}

function updateCountsAndBanner() {
  const exams = Store.getExams().filter(e => e.status === 'published' || e.status === 'scheduled');
  const myAtt = getMyAttempts();
  const mats = Store.getMaterials();

  document.getElementById('count-available-exams').textContent = exams.filter(e => e.status === 'published').length;
  document.getElementById('count-my-attempts').textContent = myAtt.length;
  document.getElementById('count-stu-materials').textContent = mats.length;

  const avgPill = document.getElementById('student-avg-pill');
  if (myAtt.length) {
    const avg = Math.round(myAtt.reduce((s, a) => s + a.percent, 0) / myAtt.length);
    avgPill.textContent = `Avg Score: ${avg}%`;
  } else {
    avgPill.textContent = 'Avg Score: —';
  }
}

function switchView(viewId) {
  if (runnerState && viewId !== 'runner') {
    clearInterval(runnerState.timerId);
    runnerState = null;
  }

  document.querySelectorAll('.view-panel').forEach(p => p.classList.toggle('active', p.id === `view-${viewId}`));
  document.querySelectorAll('.nav-item[data-view]').forEach(n => n.classList.toggle('active', n.dataset.view === viewId));
  document.getElementById('topbar-title').textContent = VIEW_TITLES[viewId] || 'Student Dashboard';
  document.getElementById('fab-coach').classList.toggle('hidden', viewId === 'coach' || viewId === 'runner');
  closeMobileSidebar();

  if (viewId === 'exams') renderExamsGrid();
  if (viewId === 'results') renderResults();
  if (viewId === 'materials') renderMaterials();
  if (viewId === 'coach') {
    if (chatHistory.length <= 1) initCoachGreeting();
    else renderCoachSnapshot();
  }
  updateCountsAndBanner();
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

function bindNavigation() {
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('fab-coach').addEventListener('click', () => switchView('coach'));
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('open');
  });
  document.getElementById('sidebar-overlay').addEventListener('click', closeMobileSidebar);

  document.getElementById('btn-signout').addEventListener('click', () => {
    Store.clearSession();
    window.location.href = 'index.html';
  });

  document.getElementById('btn-submit-exam-top').addEventListener('click', confirmSubmitExam);
  document.getElementById('btn-exit-exam').addEventListener('click', () => {
    clearInterval(runnerState?.timerId);
    runnerState = null;
    switchView('exams');
  });
}

/* ==========================================================================
   1. GIVE EXAM — CATALOG
   ========================================================================== */
function renderExamsGrid() {
  const grid = document.getElementById('student-exam-grid');
  const exams = Store.getExams().filter(e => e.status === 'published' || e.status === 'scheduled');
  const myAttempts = getMyAttempts();

  if (!exams.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;"><div class="empty-state"><div class="empty-state-icon">${icon('clipboard')}</div><h3>No exams published yet</h3><p>Check back once your faculty publishes an AI-generated assessment.</p></div></div>`;
    return;
  }

  grid.innerHTML = exams.map(ex => {
    const prevAttempts = myAttempts.filter(a => a.examId === ex.id);
    const best = prevAttempts.length ? Math.max(...prevAttempts.map(a => a.percent)) : null;
    const isLive = ex.status === 'published';

    return `
      <article class="exam-card">
        <div class="exam-card-top">
          <span class="badge ${isLive ? 'badge-success' : 'badge-amber'}">${isLive ? 'Live Now' : 'Scheduled'}</span>
          <span class="badge badge-neutral">${escapeHtml(ex.difficulty || 'Intermediate')}</span>
        </div>
        <div>
          <h3>${escapeHtml(ex.title)}</h3>
          <p class="exam-card-desc" style="margin-top:6px;">${escapeHtml(ex.description || `Assessment covering ${ex.topic}.`)}</p>
        </div>
        <div class="exam-specs">
          <span>${icon('fileText')} ${(ex.questions || []).length} MCQs</span>
          <span>${icon('clock')} ${ex.durationMinutes} mins</span>
          <span>${icon('award')} Pass ${ex.passingScore || 60}%</span>
        </div>
        ${!isLive ? `<div style="font-size:0.78rem;color:var(--amber-ink);background:var(--amber-soft);padding:7px 10px;border-radius:7px;">Opens: ${formatDateTime(ex.scheduledStart)}</div>` : ''}
        <div class="exam-card-actions">
          <span style="font-size:0.8rem;color:var(--text-muted);">
            ${best !== null ? `Best Score: <strong style="color:var(--primary);">${best}%</strong>` : `By ${escapeHtml(ex.createdByName || 'Faculty')}`}
          </span>
          <button type="button" class="btn ${isLive ? 'btn-primary' : 'btn-secondary'} btn-sm btn-start-exam" data-id="${ex.id}" ${!isLive ? 'disabled' : ''}>
            ${isLive ? (best !== null ? 'Retake Exam' : 'Start Exam') : 'Upcoming'} ${isLive ? icon('arrowRight') : ''}
          </button>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.btn-start-exam').forEach(btn => {
    btn.addEventListener('click', () => startExam(btn.dataset.id));
  });
}

/* ==========================================================================
   2. LIVE EXAM RUNNER
   ========================================================================== */
function startExam(examId) {
  const ex = Store.getExams().find(e => e.id === examId);
  if (!ex || !ex.questions?.length) {
    showToast('This exam has no questions yet.', 'error');
    return;
  }

  activeExam = ex;
  runnerState = {
    examId: ex.id,
    qIndex: 0,
    answers: {},
    flagged: new Set(),
    remainingSec: (ex.durationMinutes || 15) * 60,
    startedAt: Date.now(),
    timerId: null
  };

  document.getElementById('runner-exam-title').textContent = ex.title;
  switchView('runner');
  renderRunnerQuestion();
  renderPalette();
  updateTimerDisplay();

  runnerState.timerId = setInterval(() => {
    if (!runnerState) return;
    runnerState.remainingSec -= 1;
    updateTimerDisplay();
    if (runnerState.remainingSec <= 0) {
      clearInterval(runnerState.timerId);
      showToast('Time is up! Submitting your exam automatically.', 'info');
      submitExamNow();
    }
  }, 1000);
}

function updateTimerDisplay() {
  if (!runnerState) return;
  const s = Math.max(0, runnerState.remainingSec);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  document.getElementById('timer-display').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  document.getElementById('runner-timer').classList.toggle('urgent', s <= 60);
}

function renderRunnerQuestion() {
  const idx = runnerState.qIndex;
  const total = activeExam.questions.length;
  const q = activeExam.questions[idx];
  const selected = runnerState.answers[idx];
  const isFlagged = runnerState.flagged.has(idx);

  document.getElementById('runner-progress-label').textContent = `Question ${idx + 1} of ${total}`;

  const card = document.getElementById('runner-question-card');
  card.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="question-num">Q${idx + 1} / ${total}</span>
        <span class="badge badge-neutral">${escapeHtml(q.difficulty || 'Medium')}</span>
        <span class="badge badge-primary">${escapeHtml(q.subtopic || activeExam.topic)}</span>
      </div>
      <button type="button" class="btn btn-sm ${isFlagged ? 'btn-amber-soft' : 'btn-ghost'}" id="btn-flag-q">
        ${icon('flag')} ${isFlagged ? 'Flagged' : 'Flag for Review'}
      </button>
    </div>

    <div class="runner-stem">${escapeHtml(q.question)}</div>

    <div class="runner-options">
      ${q.options.map((opt, oi) => `
        <button type="button" class="runner-option ${selected === oi ? 'selected' : ''}" data-opt="${oi}">
          <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
          <span>${escapeHtml(opt)}</span>
        </button>
      `).join('')}
    </div>

    <div class="runner-nav-bar">
      <button type="button" class="btn btn-secondary" id="btn-prev-q" ${idx === 0 ? 'disabled' : ''}>${icon('arrowLeft')} Previous</button>
      <div style="display:flex;gap:10px;">
        ${idx < total - 1
          ? `<button type="button" class="btn btn-primary" id="btn-next-q">Next Question ${icon('arrowRight')}</button>`
          : `<button type="button" class="btn btn-primary" id="btn-finish-exam">${icon('check')} Submit Exam</button>`}
      </div>
    </div>
  `;

  card.querySelectorAll('.runner-option').forEach(btn => {
    btn.addEventListener('click', () => {
      runnerState.answers[idx] = parseInt(btn.dataset.opt, 10);
      renderRunnerQuestion();
      renderPalette();
    });
  });

  document.getElementById('btn-flag-q').addEventListener('click', () => {
    if (runnerState.flagged.has(idx)) runnerState.flagged.delete(idx);
    else runnerState.flagged.add(idx);
    renderRunnerQuestion();
    renderPalette();
  });

  document.getElementById('btn-prev-q')?.addEventListener('click', () => {
    runnerState.qIndex = Math.max(0, idx - 1);
    renderRunnerQuestion();
    renderPalette();
  });
  document.getElementById('btn-next-q')?.addEventListener('click', () => {
    runnerState.qIndex = Math.min(total - 1, idx + 1);
    renderRunnerQuestion();
    renderPalette();
  });
  document.getElementById('btn-finish-exam')?.addEventListener('click', confirmSubmitExam);
}

function renderPalette() {
  const total = activeExam.questions.length;
  const answeredCount = Object.keys(runnerState.answers).length;
  document.getElementById('palette-summary').textContent = `${answeredCount} of ${total} answered`;

  const grid = document.getElementById('palette-grid');
  grid.innerHTML = activeExam.questions.map((_, i) => {
    const cls = ['palette-btn'];
    if (runnerState.answers[i] !== undefined) cls.push('answered');
    if (runnerState.flagged.has(i)) cls.push('flagged');
    if (i === runnerState.qIndex) cls.push('current');
    return `<button type="button" class="${cls.join(' ')}" data-jump="${i}">${i + 1}</button>`;
  }).join('');

  grid.querySelectorAll('.palette-btn').forEach(b => {
    b.addEventListener('click', () => {
      runnerState.qIndex = parseInt(b.dataset.jump, 10);
      renderRunnerQuestion();
      renderPalette();
    });
  });
}

function confirmSubmitExam() {
  if (!runnerState) return;
  const total = activeExam.questions.length;
  const answered = Object.keys(runnerState.answers).length;
  const unanswered = total - answered;

  openModal({
    title: 'Submit Exam?',
    body: `<p>You have answered <strong>${answered} of ${total}</strong> questions.${unanswered > 0 ? ` <strong style="color:var(--amber-ink);">${unanswered} unanswered question(s)</strong> will be marked incorrect.` : ' Great job answering every question!'}</p>`,
    confirmText: 'Submit & Grade',
    onConfirm: () => {
      submitExamNow();
      return true;
    }
  });
}

function submitExamNow() {
  if (!runnerState || !activeExam) return;
  clearInterval(runnerState.timerId);

  let score = 0;
  const missedQuestions = [];
  const weakSet = new Set();

  activeExam.questions.forEach((q, idx) => {
    const chosen = runnerState.answers[idx];
    if (chosen === q.correctIndex) {
      score++;
    } else {
      weakSet.add(q.subtopic || activeExam.topic);
      missedQuestions.push({
        question: q.question,
        yourAnswer: chosen !== undefined ? q.options[chosen] : 'Not answered',
        correctAnswer: q.options[q.correctIndex],
        subtopic: q.subtopic || activeExam.topic,
        explanation: q.explanation || ''
      });
    }
  });

  const total = activeExam.questions.length;
  const percent = Math.round((score / total) * 100);
  const passed = percent >= (activeExam.passingScore || 60);
  const durationSeconds = Math.max(5, Math.round((Date.now() - runnerState.startedAt) / 1000));

  const attempt = {
    id: generateId('att'),
    examId: activeExam.id,
    examTitle: activeExam.title,
    topic: activeExam.topic,
    studentId: currentUser.id,
    studentName: currentUser.name,
    answers: { ...runnerState.answers },
    score,
    total,
    percent,
    passed,
    durationSeconds,
    weakSubtopics: Array.from(weakSet),
    missedQuestions,
    submittedAt: new Date().toISOString()
  };

  Store.addAttempt(attempt);
  runnerState = null;
  updateCountsAndBanner();
  renderReview(attempt, activeExam);
  switchView('review');
  showToast(passed ? `Congratulations! You scored ${percent}%.` : `Exam submitted (${percent}%). Ask Sage how to improve!`, passed ? 'success' : 'info');
}

function renderReview(attempt, exam) {
  const container = document.getElementById('review-container');
  const mins = Math.floor((attempt.durationSeconds || 0) / 60);
  const secs = (attempt.durationSeconds || 0) % 60;

  const qBlocks = (exam?.questions || []).map((q, idx) => {
    const chosen = attempt.answers?.[idx];
    const isCorrect = chosen === q.correctIndex;
    return `
      <div class="question-card">
        <div class="question-card-head">
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="question-num">Q${idx + 1}</span>
            <span class="badge ${isCorrect ? 'badge-success' : 'badge-danger'}">${isCorrect ? 'Correct' : 'Incorrect'}</span>
            <span class="badge badge-neutral">${escapeHtml(q.subtopic || attempt.topic)}</span>
          </div>
        </div>
        <div class="question-stem">${escapeHtml(q.question)}</div>
        <div class="options-preview">
          ${q.options.map((opt, oi) => {
            const cls = oi === q.correctIndex ? 'correct' : (oi === chosen && !isCorrect ? '' : '');
            const style = oi === chosen && !isCorrect ? 'border-color:var(--danger-border);background:var(--danger-soft);color:var(--danger);' : '';
            return `<div class="option-pill ${cls}" style="${style}"><span class="option-letter">${String.fromCharCode(65 + oi)}</span><span>${escapeHtml(opt)}</span></div>`;
          }).join('')}
        </div>
        ${q.explanation ? `<div class="question-explanation"><strong>Explanation:</strong> ${escapeHtml(q.explanation)}</div>` : ''}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="result-hero">
      <div>
        <h2>${escapeHtml(attempt.examTitle)}</h2>
        <p>${attempt.passed ? 'Great job passing this exam! Review any missed concepts below.' : 'Good effort! Use your AI Study Coach to turn missed questions into strengths.'}</p>
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="btn-ask-coach-review">${icon('chat')} Ask Sage How to Improve</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-back-to-exams">Back to Give Exam</button>
        </div>
      </div>
      <div class="result-score-ring ${attempt.passed ? '' : 'fail'}">
        <strong>${attempt.percent}%</strong>
        <span>${attempt.score}/${attempt.total} · ${mins}m ${secs}s</span>
      </div>
    </div>

    ${attempt.weakSubtopics?.length ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <strong>Recommended Focus Topics:</strong>
            <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px;">
              ${attempt.weakSubtopics.map(w => `<span class="badge badge-amber">${escapeHtml(w)}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>
    ` : ''}

    <div class="question-list">${qBlocks || `<div class="card"><div class="card-body"><p>Detailed question breakdown unavailable for this summary record.</p></div></div>`}</div>
  `;

  document.getElementById('btn-ask-coach-review').addEventListener('click', () => {
    switchView('coach');
    sendCoachMessage(`Analyze my recent ${attempt.examTitle} exam (${attempt.percent}%) and tell me how I can improve!`);
  });
  document.getElementById('btn-back-to-exams').addEventListener('click', () => switchView('exams'));
}

/* ==========================================================================
   3. FRIENDLY AI STUDY COACH CHATBOT (SAGE)
   ========================================================================== */
function bindCoachEvents() {
  document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendCoachMessage(text);
  });

  document.querySelectorAll('#chat-suggestions [data-ask]').forEach(chip => {
    chip.addEventListener('click', () => sendCoachMessage(chip.dataset.ask));
  });

  document.getElementById('btn-clear-chat').addEventListener('click', () => {
    chatHistory = [];
    initCoachGreeting();
  });
}

function initCoachGreeting() {
  const first = currentUser.name.split(' ')[0];
  const myAtt = getMyAttempts();
  const avg = myAtt.length ? Math.round(myAtt.reduce((s, a) => s + a.percent, 0) / myAtt.length) : null;

  const greeting = avg !== null
    ? `Hi **${first}**! I'm **Sage**, your friendly AI Study Coach.\n\nI just checked your recent results — you're averaging **${avg}%** across **${myAtt.length} completed exam(s)**. Ask me what to revise first, request a **5-day study plan**, or ask me to explain any tricky concept simply!`
    : `Hi **${first}**! I'm **Sage**, your friendly AI Study Coach.\n\nTake your first exam under **Give Exam**, or ask me anything right now — like *"Explain overfitting simply"* or *"Share smart MCQ exam-day tips"*!`;

  chatHistory = [{ role: 'bot', text: greeting }];
  renderChatMessages();
  renderCoachSnapshot();
}

function renderCoachSnapshot() {
  const myAtt = getMyAttempts();
  const avg = myAtt.length ? Math.round(myAtt.reduce((s, a) => s + a.percent, 0) / myAtt.length) : 0;
  const weakMap = {};
  myAtt.forEach(a => (a.weakSubtopics || []).forEach(w => { weakMap[w] = (weakMap[w] || 0) + 1; }));
  const topWeak = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).slice(0, 4);

  document.getElementById('coach-snapshot').innerHTML = `
    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px;">
      <span style="font-size:0.82rem;color:var(--text-muted);font-weight:600;">Average Accuracy</span>
      <strong class="mono" style="font-size:1.5rem;color:var(--primary);">${myAtt.length ? `${avg}%` : '—'}</strong>
    </div>
    <div class="bar-track" style="margin-bottom:18px;"><div class="bar-fill" style="width:${avg}%"></div></div>
    <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);margin-bottom:8px;">Topics to Strengthen</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;">
      ${topWeak.length
        ? topWeak.map(([topic]) => `<span class="badge badge-amber">${escapeHtml(topic)}</span>`).join('')
        : `<span class="badge badge-success">${myAtt.length ? 'Balanced mastery!' : 'Take an exam first'}</span>`}
    </div>
  `;
}

async function sendCoachMessage(text) {
  chatHistory.push({ role: 'user', text });
  chatHistory.push({ role: 'typing', text: '' });
  renderChatMessages();

  const sendBtn = document.getElementById('chat-send-btn');
  sendBtn.disabled = true;

  try {
    const reply = await AgenticAI.askStudyCoach({
      message: text,
      student: currentUser,
      attempts: Store.getAttempts(),
      exams: Store.getExams(),
      materials: Store.getMaterials()
    });
    chatHistory = chatHistory.filter(m => m.role !== 'typing');
    chatHistory.push({ role: 'bot', text: reply });
  } catch {
    chatHistory = chatHistory.filter(m => m.role !== 'typing');
    chatHistory.push({ role: 'bot', text: 'Oops, I hit a quick hiccup! Try asking again in a moment.' });
  } finally {
    sendBtn.disabled = false;
    renderChatMessages();
  }
}

function formatBotMarkdown(text) {
  const esc = escapeHtml(text);
  const lines = esc.split('\n');
  let html = '';
  let inList = false;

  lines.forEach(line => {
    const t = line.trim();
    const isBullet = /^[-*•]\s+/.test(t) || /^\d+\.\s+/.test(t);
    if (isBullet) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${t.replace(/^([-*•]|\d+\.)\s+/, '')}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      if (t) html += `<p>${t}</p>`;
    }
  });
  if (inList) html += '</ul>';

  return html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

function renderChatMessages() {
  const box = document.getElementById('chat-messages');
  box.innerHTML = chatHistory.map(m => {
    if (m.role === 'typing') {
      return `
        <div class="msg bot">
          <div class="msg-avatar">AI</div>
          <div class="msg-bubble"><span class="typing-dots"><span></span><span></span><span></span></span></div>
        </div>
      `;
    }
    const isUser = m.role === 'user';
    return `
      <div class="msg ${isUser ? 'user' : 'bot'}">
        <div class="msg-avatar">${isUser ? initials(currentUser.name) : 'AI'}</div>
        <div class="msg-bubble">${isUser ? escapeHtml(m.text) : formatBotMarkdown(m.text)}</div>
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

/* ==========================================================================
   4. MY RESULTS
   ========================================================================== */
function renderResults() {
  const myAtt = getMyAttempts();
  const avg = myAtt.length ? Math.round(myAtt.reduce((s, a) => s + a.percent, 0) / myAtt.length) : 0;
  const best = myAtt.length ? Math.max(...myAtt.map(a => a.percent)) : 0;
  const passed = myAtt.filter(a => a.passed).length;

  document.getElementById('stu-kpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Exams Completed ${icon('clipboard')}</div>
      <div class="kpi-value">${myAtt.length}</div>
      <div class="kpi-foot">${passed} passed overall</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Average Score ${icon('chart')}</div>
      <div class="kpi-value">${myAtt.length ? `${avg}%` : '—'}</div>
      <div class="kpi-foot">Keep aiming for 85%+</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Personal Best ${icon('award')}</div>
      <div class="kpi-value">${myAtt.length ? `${best}%` : '—'}</div>
      <div class="kpi-foot">Highest recorded attempt</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Pass Rate ${icon('checkCircle')}</div>
      <div class="kpi-value">${myAtt.length ? `${Math.round((passed / myAtt.length) * 100)}%` : '—'}</div>
      <div class="kpi-foot">Based on exam thresholds</div>
    </div>
  `;

  const tbody = document.getElementById('stu-results-body');
  if (!myAtt.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:34px;color:var(--text-muted);">No attempts yet — head to <strong>Give Exam</strong> to start your first test!</td></tr>`;
    return;
  }

  tbody.innerHTML = myAtt.map(a => {
    const mins = Math.floor((a.durationSeconds || 0) / 60);
    const secs = (a.durationSeconds || 0) % 60;
    return `
      <tr>
        <td><strong>${escapeHtml(a.examTitle)}</strong></td>
        <td class="mono"><strong>${a.percent}%</strong> <span style="color:var(--text-muted);font-size:0.78rem;">(${a.score}/${a.total})</span></td>
        <td><span class="badge ${a.passed ? 'badge-success' : 'badge-danger'}">${a.passed ? 'Passed' : 'Needs Review'}</span></td>
        <td class="mono" style="color:var(--text-secondary);">${mins}m ${String(secs).padStart(2, '0')}s</td>
        <td style="font-size:0.82rem;color:var(--text-muted);">${formatDateTime(a.submittedAt)}</td>
        <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm btn-review-att" data-id="${a.id}">Review</button></td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.btn-review-att').forEach(b => b.addEventListener('click', () => {
    const att = myAtt.find(x => x.id === b.dataset.id);
    const ex = Store.getExams().find(e => e.id === att.examId);
    renderReview(att, ex);
    switchView('review');
  }));
}

/* ==========================================================================
   5. STUDY MATERIALS (READ / DOWNLOAD)
   ========================================================================== */
function renderMaterials() {
  const grid = document.getElementById('stu-materials-grid');
  const mats = Store.getMaterials();
  if (!mats.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;"><div class="empty-state"><div class="empty-state-icon">${icon('book')}</div><h3>No materials uploaded yet</h3><p>When faculty uploads lecture notes, PDFs, or cheat sheets, you'll find them here.</p></div></div>`;
    return;
  }

  grid.innerHTML = mats.map(m => `
    <div class="material-card">
      <div class="material-head">
        <div class="file-type-icon ${escapeHtml(m.fileType || 'txt')}">${escapeHtml((m.fileType || 'txt').slice(0, 4))}</div>
        <div class="material-meta">
          <h4>${escapeHtml(m.title)}</h4>
          <span>${escapeHtml(m.topic || 'General')} · ${formatFileSize(m.size)}</span>
        </div>
      </div>
      <div class="material-preview">${escapeHtml(m.content || 'Document ready to download.')}</div>
      <div class="material-actions">
        <button type="button" class="btn btn-secondary btn-sm btn-smat-view" data-id="${m.id}">Read Notes</button>
        <button type="button" class="btn btn-ghost btn-sm btn-smat-dl" data-id="${m.id}">${icon('download')} Download</button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.btn-smat-view').forEach(b => b.addEventListener('click', () => {
    const m = mats.find(x => x.id === b.dataset.id);
    openModal({
      title: m.title,
      size: 'lg',
      body: `<pre style="white-space:pre-wrap;font-family:var(--font-sans);font-size:0.92rem;line-height:1.68;background:var(--bg-canvas);padding:18px;border-radius:10px;border:1px solid var(--border-subtle);">${escapeHtml(m.content || '')}</pre>`,
      confirmText: 'Close',
      hideCancel: true
    });
  }));
  grid.querySelectorAll('.btn-smat-dl').forEach(b => b.addEventListener('click', () => {
    const m = mats.find(x => x.id === b.dataset.id);
    const blob = new Blob([m.content || ''], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = m.title.endsWith('.txt') || m.title.endsWith('.md') ? m.title : `${m.title}.txt`;
    a.click();
  }));
}

/* ==========================================================================
   MODAL HELPER
   ========================================================================== */
function openModal({ title, body, confirmText = 'OK', hideCancel = false, size = '', onConfirm }) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" id="stu-modal-backdrop">
      <div class="modal ${size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" id="stu-modal-close">${icon('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">
          ${hideCancel ? '' : `<button type="button" class="btn btn-secondary" id="stu-modal-cancel">Cancel</button>`}
          <button type="button" class="btn btn-primary" id="stu-modal-confirm">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    </div>
  `;
  const close = () => { root.innerHTML = ''; };
  document.getElementById('stu-modal-close').addEventListener('click', close);
  document.getElementById('stu-modal-cancel')?.addEventListener('click', close);
  document.getElementById('stu-modal-backdrop').addEventListener('click', e => {
    if (e.target.id === 'stu-modal-backdrop') close();
  });
  document.getElementById('stu-modal-confirm').addEventListener('click', () => {
    if (!onConfirm || onConfirm() !== false) close();
  });
}
