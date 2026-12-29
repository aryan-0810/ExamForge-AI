/* ==========================================================================
   ExamForge AI — Faculty Dashboard Controller
   ========================================================================== */

let currentUser = null;
let currentDraft = null;
let scheduleFilter = 'all';

const VIEW_TITLES = {
  generator: 'AI Exam Generator',
  performance: 'Students Performance',
  schedule: 'Schedule Exams',
  materials: 'Upload Study Materials'
};

document.addEventListener('DOMContentLoaded', async () => {
  await Store.init();
  currentUser = Store.requireAuth('faculty');
  if (!currentUser) return;

  hydrateIcons();
  populateUserChrome();
  updateEngineBadge();
  updateCounts();
  bindNavigation();
  bindGeneratorEvents();
  bindPerformanceEvents();
  bindScheduleEvents();
  bindMaterialsEvents();

  renderPerformance();
  renderSchedule();
  renderMaterials();
});

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    const name = el.getAttribute('data-icon');
    if (name) el.innerHTML = icon(name);
  });
}

function populateUserChrome() {
  document.getElementById('faculty-name').textContent = currentUser.name;
  document.getElementById('faculty-dept').textContent = currentUser.department || 'Faculty';
  document.getElementById('faculty-avatar').textContent = initials(currentUser.name);
}

function updateEngineBadge() {
  const cfg = Store.getAIConfig();
  const dot = document.getElementById('engine-dot');
  const label = document.getElementById('engine-label');
  if (cfg.provider === 'gemini' && cfg.apiKey) {
    dot.className = 'status-dot';
    label.textContent = `Gemini · ${cfg.model || '2.0-flash'}`;
  } else if (cfg.provider === 'openai' && cfg.apiKey) {
    dot.className = 'status-dot';
    label.textContent = `OpenAI · ${cfg.model || 'gpt-4o-mini'}`;
  } else if (Store.backendOnline) {
    dot.className = 'status-dot';
    label.textContent = 'Backend Agentic AI';
  } else {
    dot.className = 'status-dot local';
    label.textContent = 'Built-in Agentic AI';
  }
}

function updateCounts() {
  const db = Store.load();
  document.getElementById('count-exams').textContent = db.exams.length;
  document.getElementById('count-attempts').textContent = db.attempts.length;
  document.getElementById('count-materials').textContent = db.materials.length;

  const hint = document.getElementById('rag-material-hint');
  if (hint) {
    hint.textContent = db.materials.length
      ? `${db.materials.length} study material(s) indexed for RAG retrieval.`
      : 'Upload PDF/TXT notes in Study Materials to enable RAG grounding.';
  }
}

function switchView(viewId) {
  document.querySelectorAll('.view-panel').forEach(p => p.classList.toggle('active', p.id === `view-${viewId}`));
  document.querySelectorAll('.nav-item[data-view]').forEach(n => n.classList.toggle('active', n.dataset.view === viewId));
  document.getElementById('topbar-title').textContent = VIEW_TITLES[viewId] || 'Faculty Dashboard';
  closeMobileSidebar();

  if (viewId === 'performance') renderPerformance();
  if (viewId === 'schedule') renderSchedule();
  if (viewId === 'materials') renderMaterials();
  updateCounts();
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

function bindNavigation() {
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('open');
  });
  document.getElementById('sidebar-overlay').addEventListener('click', closeMobileSidebar);

  document.getElementById('btn-signout').addEventListener('click', () => {
    Store.clearSession();
    window.location.href = 'index.html';
  });

  document.getElementById('btn-reset-demo').addEventListener('click', () => {
    Store.resetDemo();
    updateCounts();
    renderPerformance();
    renderSchedule();
    renderMaterials();
    showToast('Demo exams, attempts, and study materials restored.', 'info');
  });

  document.getElementById('btn-open-ai-settings').addEventListener('click', openAISettingsModal);
  document.getElementById('engine-badge').addEventListener('click', openAISettingsModal);
  document.getElementById('btn-new-manual-exam').addEventListener('click', () => switchView('generator'));
}

/* ==========================================================================
   1. AGENTIC AI EXAM GENERATOR
   ========================================================================== */
function bindGeneratorEvents() {
  document.querySelectorAll('.preset-chip[data-preset]').forEach(chip => {
    chip.addEventListener('click', () => {
      document.getElementById('ai-prompt').value = chip.dataset.preset;
      const numMatch = chip.dataset.preset.match(/\b(\d{1,2})\b/);
      if (numMatch) document.getElementById('ai-count').value = numMatch[1];
    });
  });

  document.getElementById('generate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const prompt = document.getElementById('ai-prompt').value.trim();
    const count = Math.min(20, Math.max(2, parseInt(document.getElementById('ai-count').value, 10) || 10));
    const difficulty = document.getElementById('ai-difficulty').value;
    const durationMinutes = Math.max(5, parseInt(document.getElementById('ai-duration').value, 10) || 15);
    const passingScore = Math.min(100, Math.max(30, parseInt(document.getElementById('ai-passing').value, 10) || 60));
    const useMaterials = document.getElementById('ai-use-materials').checked;

    if (!prompt) {
      showToast('Please enter a topic or prompt for the AI.', 'error');
      return;
    }

    const genBtn = document.getElementById('btn-generate-exam');
    genBtn.disabled = true;
    genBtn.innerHTML = `<span class="spinner"></span> Running 4 Agents…`;

    const logBox = document.getElementById('agent-log-box');
    logBox.classList.remove('hidden');
    logBox.innerHTML = '';

    document.querySelectorAll('.agent-step').forEach(s => {
      s.classList.remove('running', 'done');
      s.querySelector('.step-state').textContent = 'Queued';
    });

    const qualityBadge = document.getElementById('quality-badge');
    qualityBadge.className = 'badge badge-amber';
    qualityBadge.textContent = 'Running…';
    document.getElementById('pipeline-status-text').textContent = 'Collaborating agents are authoring your exam…';

    try {
      const result = await AgenticAI.generateExam({
        prompt,
        count,
        difficulty,
        useMaterials,
        materials: Store.getMaterials(),
        onStep: ({ stepIdx, state, note, log }) => {
          const stepEl = document.querySelector(`.agent-step[data-step="${stepIdx}"]`);
          if (stepEl) {
            stepEl.classList.remove('running', 'done');
            stepEl.classList.add(state);
            stepEl.querySelector('.step-state').textContent = state === 'running' ? 'Working' : 'Done';
            stepEl.querySelector('.agent-step-note').textContent = note;
          }
          if (log) {
            const line = document.createElement('div');
            line.textContent = log;
            logBox.appendChild(line);
            logBox.scrollTop = logBox.scrollHeight;
          }
        }
      });

      currentDraft = {
        id: generateId('ex'),
        ...result,
        durationMinutes,
        passingScore,
        status: 'draft',
        scheduledStart: new Date().toISOString().slice(0, 16),
        scheduledEnd: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
        createdBy: currentUser.id,
        createdByName: currentUser.name,
        createdAt: new Date().toISOString()
      };

      qualityBadge.className = 'badge badge-success';
      qualityBadge.textContent = `Quality ${result.aiQualityScore}/100`;
      document.getElementById('pipeline-status-text').textContent = `Completed via ${result.engineUsed} · Ready to review & publish`;

      renderGeneratedDraft();
      showToast(`Generated ${currentDraft.questions.length} MCQs for "${currentDraft.topic}"!`, 'success');
    } catch (err) {
      qualityBadge.className = 'badge badge-danger';
      qualityBadge.textContent = 'Error';
      showToast(`Generation failed: ${err.message}`, 'error');
    } finally {
      genBtn.disabled = false;
      genBtn.innerHTML = `${icon('sparkles')} Run Agentic AI Pipeline`;
    }
  });
}

function renderGeneratedDraft() {
  const host = document.getElementById('generated-output');
  if (!currentDraft) return;

  const cardsHtml = currentDraft.questions.map((q, idx) => `
    <div class="question-card" data-qidx="${idx}">
      <div class="question-card-head">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="question-num">Q${idx + 1}</span>
          <span class="badge badge-neutral">${escapeHtml(q.difficulty || 'Medium')}</span>
          <span class="badge badge-primary">${escapeHtml(q.subtopic || currentDraft.topic)}</span>
        </div>
        <div style="display:flex;gap:4px;">
          <button type="button" class="icon-btn btn-edit-q" data-qidx="${idx}" title="Edit question">${icon('edit')}</button>
          <button type="button" class="icon-btn btn-del-q" data-qidx="${idx}" title="Remove question" style="color:var(--danger);">${icon('trash')}</button>
        </div>
      </div>
      <div class="question-stem">${escapeHtml(q.question)}</div>
      <div class="options-preview">
        ${q.options.map((opt, oi) => `
          <div class="option-pill ${oi === q.correctIndex ? 'correct' : ''}">
            <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
            <span>${escapeHtml(opt)}</span>
          </div>
        `).join('')}
      </div>
      <div class="question-explanation"><strong>Answer Rationale:</strong> ${escapeHtml(q.explanation)}</div>
    </div>
  `).join('');

  host.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <div class="card-header">
        <div style="flex:1;min-width:290px;">
          <input type="text" id="draft-title-input" class="form-control" value="${escapeHtml(currentDraft.title)}" style="width:100%;font-weight:700;font-size:1.05rem;margin-bottom:6px;" />
          <p>${currentDraft.questions.length} MCQs · ${currentDraft.durationMinutes} mins · Passing ${currentDraft.passingScore}%</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-save-draft">Save Draft</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-publish-now">${icon('check')} Publish to Students</button>
        </div>
      </div>
      <div class="card-body" style="padding:14px 22px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:var(--bg-surface-hover);">
        <span style="font-size:0.83rem;color:var(--text-secondary);">
          Engine: <strong>${escapeHtml(currentDraft.engineUsed)}</strong>
          ${currentDraft.sourceMaterials?.length ? ` · Grounded in ${currentDraft.sourceMaterials.length} study material(s)` : ''}
        </span>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-add-custom-q">${icon('plus')} Add Question</button>
      </div>
    </div>

    <div class="question-list">${cardsHtml}</div>
  `;

  document.getElementById('draft-title-input').addEventListener('input', (e) => {
    currentDraft.title = e.target.value;
  });

  document.getElementById('btn-save-draft').addEventListener('click', () => {
    currentDraft.title = document.getElementById('draft-title-input').value.trim() || `${currentDraft.topic} Assessment`;
    currentDraft.status = 'draft';
    Store.saveExam(currentDraft);
    updateCounts();
    showToast(`Saved "${currentDraft.title}" to Schedule Exams as a draft.`, 'success');
  });

  document.getElementById('btn-publish-now').addEventListener('click', () => {
    currentDraft.title = document.getElementById('draft-title-input').value.trim() || `${currentDraft.topic} Assessment`;
    currentDraft.status = 'published';
    currentDraft.scheduledStart = new Date(Date.now() - 60000).toISOString().slice(0, 16);
    currentDraft.scheduledEnd = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16);
    Store.saveExam(currentDraft);
    updateCounts();
    showToast(`Published "${currentDraft.title}"! Students can now take it in Give Exam.`, 'success');
  });

  document.getElementById('btn-add-custom-q').addEventListener('click', () => openQuestionEditModal(-1));

  host.querySelectorAll('.btn-edit-q').forEach(btn => {
    btn.addEventListener('click', () => openQuestionEditModal(parseInt(btn.dataset.qidx, 10)));
  });

  host.querySelectorAll('.btn-del-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.qidx, 10);
      currentDraft.questions.splice(idx, 1);
      renderGeneratedDraft();
      showToast('Question removed from draft.', 'info');
    });
  });
}

function openQuestionEditModal(qIdx) {
  const isNew = qIdx < 0;
  const q = isNew
    ? { question: '', options: ['', '', '', ''], correctIndex: 0, difficulty: 'Medium', subtopic: currentDraft.topic, explanation: '' }
    : currentDraft.questions[qIdx];

  openModal({
    title: isNew ? 'Add New Question' : `Edit Question Q${qIdx + 1}`,
    size: 'lg',
    body: `
      <form id="q-edit-form" style="display:flex;flex-direction:column;gap:14px;">
        <div class="form-group">
          <label class="form-label">Question Stem</label>
          <textarea name="question" class="form-control" rows="3" required>${escapeHtml(q.question)}</textarea>
        </div>
        <div class="form-grid-2">
          ${[0, 1, 2, 3].map(i => `
            <div class="form-group">
              <label class="form-label">Option ${String.fromCharCode(65 + i)}</label>
              <input type="text" name="opt_${i}" class="form-control" value="${escapeHtml(q.options[i] || '')}" required />
            </div>
          `).join('')}
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Correct Answer</label>
            <select name="correctIndex" class="form-control">
              ${[0, 1, 2, 3].map(i => `<option value="${i}" ${q.correctIndex === i ? 'selected' : ''}>Option ${String.fromCharCode(65 + i)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Difficulty</label>
            <select name="difficulty" class="form-control">
              ${['Easy', 'Medium', 'Hard'].map(d => `<option ${q.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Subtopic</label>
            <input type="text" name="subtopic" class="form-control" value="${escapeHtml(q.subtopic || '')}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Explanation / Rationale</label>
          <textarea name="explanation" class="form-control" rows="2">${escapeHtml(q.explanation || '')}</textarea>
        </div>
      </form>
    `,
    confirmText: isNew ? 'Add Question' : 'Save Changes',
    onConfirm: () => {
      const form = document.getElementById('q-edit-form');
      if (!form.reportValidity()) return false;
      const fd = new FormData(form);
      const updated = {
        id: isNew ? generateId('q') : q.id,
        question: fd.get('question').trim(),
        options: [0, 1, 2, 3].map(i => fd.get(`opt_${i}`).trim()),
        correctIndex: parseInt(fd.get('correctIndex'), 10),
        difficulty: fd.get('difficulty'),
        subtopic: fd.get('subtopic').trim() || currentDraft.topic,
        explanation: fd.get('explanation').trim()
      };
      if (isNew) currentDraft.questions.push(updated);
      else currentDraft.questions[qIdx] = updated;
      renderGeneratedDraft();
      return true;
    }
  });
}

/* ==========================================================================
   2. STUDENTS PERFORMANCE ANALYTICS
   ========================================================================== */
function bindPerformanceEvents() {
  document.getElementById('perf-search').addEventListener('input', renderPerformanceTable);
  document.getElementById('perf-filter-exam').addEventListener('change', renderPerformanceTable);
  document.getElementById('btn-export-csv').addEventListener('click', exportPerformanceCSV);
}

function renderPerformance() {
  const db = Store.load();
  const attempts = db.attempts;
  const students = db.users.filter(u => u.role === 'student');
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : 0;
  const passRate = attempts.length ? Math.round((attempts.filter(a => a.passed).length / attempts.length) * 100) : 0;

  document.getElementById('perf-kpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Registered Students ${icon('users')}</div>
      <div class="kpi-value">${students.length}</div>
      <div class="kpi-foot">${new Set(attempts.map(a => a.studentId)).size} actively attempting exams</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Submissions ${icon('clipboard')}</div>
      <div class="kpi-value">${attempts.length}</div>
      <div class="kpi-foot">Across ${db.exams.length} authored exams</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Average Score ${icon('award')}</div>
      <div class="kpi-value">${avg}%</div>
      <div class="kpi-foot">Target cohort benchmark: 75%</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Pass Rate ${icon('checkCircle')}</div>
      <div class="kpi-value">${passRate}%</div>
      <div class="kpi-foot">${attempts.filter(a => a.passed).length} passed · ${attempts.filter(a => !a.passed).length} need support</div>
    </div>
  `;

  // Average score by exam chart
  const examStats = db.exams.map(ex => {
    const exAtt = attempts.filter(a => a.examId === ex.id);
    const mean = exAtt.length ? Math.round(exAtt.reduce((s, a) => s + a.percent, 0) / exAtt.length) : 0;
    return { title: ex.title, mean, count: exAtt.length };
  });
  document.getElementById('chart-exam-avg').innerHTML = examStats.length
    ? examStats.map(s => `
      <div class="bar-row">
        <div class="bar-row-label" title="${escapeHtml(s.title)}">${escapeHtml(s.title)}</div>
        <div class="bar-track"><div class="bar-fill ${s.mean < 60 ? 'danger' : s.mean < 75 ? 'amber' : ''}" style="width:${s.mean}%"></div></div>
        <div class="bar-row-val">${s.count ? `${s.mean}%` : '—'}</div>
      </div>
    `).join('')
    : `<p style="font-size:0.86rem;color:var(--text-muted);">No exam submissions yet.</p>`;

  // Score distribution chart
  const brackets = [
    { label: '0–49%', count: attempts.filter(a => a.percent < 50).length },
    { label: '50–64%', count: attempts.filter(a => a.percent >= 50 && a.percent < 65).length },
    { label: '65–79%', count: attempts.filter(a => a.percent >= 65 && a.percent < 80).length },
    { label: '80–89%', count: attempts.filter(a => a.percent >= 80 && a.percent < 90).length },
    { label: '90–100%', count: attempts.filter(a => a.percent >= 90).length }
  ];
  const maxC = Math.max(1, ...brackets.map(b => b.count));
  document.getElementById('chart-score-dist').innerHTML = brackets.map(b => `
    <div class="dist-col">
      <div class="dist-count">${b.count}</div>
      <div class="dist-bar" style="height:${Math.max(8, (b.count / maxC) * 100)}%"></div>
      <div class="dist-label">${b.label}</div>
    </div>
  `).join('');

  // Populate exam filter dropdown
  const select = document.getElementById('perf-filter-exam');
  const prev = select.value;
  select.innerHTML = `<option value="all">All Exams</option>` + db.exams.map(e => `<option value="${e.id}">${escapeHtml(e.title)}</option>`).join('');
  if (db.exams.some(e => e.id === prev)) select.value = prev;

  renderPerformanceTable();
}

function renderPerformanceTable() {
  const attempts = Store.getAttempts();
  const q = document.getElementById('perf-search').value.trim().toLowerCase();
  const examFilter = document.getElementById('perf-filter-exam').value;

  const filtered = attempts.filter(a => {
    if (examFilter !== 'all' && a.examId !== examFilter) return false;
    if (q && !`${a.studentName} ${a.examTitle} ${(a.weakSubtopics || []).join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = document.getElementById('perf-table-body');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:34px;color:var(--text-muted);">No matching student attempts found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(a => {
    const mins = Math.floor((a.durationSeconds || 0) / 60);
    const secs = (a.durationSeconds || 0) % 60;
    const focus = (a.weakSubtopics || []).length
      ? a.weakSubtopics.slice(0, 2).map(w => `<span class="badge badge-amber">${escapeHtml(w)}</span>`).join(' ')
      : `<span class="badge badge-success">Strong mastery</span>`;
    return `
      <tr style="cursor:pointer;" data-att-id="${a.id}">
        <td><strong>${escapeHtml(a.studentName)}</strong></td>
        <td>${escapeHtml(a.examTitle)}</td>
        <td class="mono"><strong>${a.percent}%</strong> <span style="color:var(--text-muted);font-size:0.78rem;">(${a.score}/${a.total})</span></td>
        <td><span class="badge ${a.passed ? 'badge-success' : 'badge-danger'}">${a.passed ? 'Passed' : 'Needs Review'}</span></td>
        <td class="mono" style="color:var(--text-secondary);">${mins}m ${String(secs).padStart(2, '0')}s</td>
        <td>${focus}</td>
        <td style="color:var(--text-muted);font-size:0.82rem;">${formatDateTime(a.submittedAt)}</td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('tr[data-att-id]').forEach(tr => {
    tr.addEventListener('click', () => openAttemptDetailModal(tr.dataset.attId));
  });
}

function openAttemptDetailModal(attId) {
  const att = Store.getAttempts().find(a => a.id === attId);
  if (!att) return;

  const missedHtml = (att.missedQuestions || []).length
    ? att.missedQuestions.map(m => `
        <div style="padding:12px;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-canvas);margin-bottom:10px;">
          <div style="font-weight:600;margin-bottom:6px;font-size:0.9rem;">${escapeHtml(m.question)}</div>
          <div style="font-size:0.82rem;color:var(--danger);">Selected: ${escapeHtml(m.yourAnswer)}</div>
          <div style="font-size:0.82rem;color:var(--success);font-weight:600;">Correct: ${escapeHtml(m.correctAnswer)}</div>
        </div>
      `).join('')
    : `<p style="font-size:0.88rem;color:var(--text-secondary);">${att.score === att.total ? 'Perfect score — no missed questions!' : 'Summary record logged from demo cohort.'}</p>`;

  openModal({
    title: `${att.studentName} — ${att.examTitle}`,
    body: `
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:18px;">
        <span class="badge ${att.passed ? 'badge-success' : 'badge-danger'}">${att.passed ? 'Passed' : 'Needs Review'}</span>
        <span class="mono" style="font-weight:700;">Score: ${att.score}/${att.total} (${att.percent}%)</span>
        <span style="color:var(--text-muted);font-size:0.84rem;">${formatDateTime(att.submittedAt)}</span>
      </div>
      <h4 style="margin-bottom:8px;">Weak Subtopics</h4>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px;">
        ${(att.weakSubtopics || []).length
          ? att.weakSubtopics.map(w => `<span class="badge badge-amber">${escapeHtml(w)}</span>`).join('')
          : `<span class="badge badge-success">None flagged</span>`}
      </div>
      <h4 style="margin-bottom:8px;">Missed Questions</h4>
      ${missedHtml}
    `,
    confirmText: 'Close',
    hideCancel: true
  });
}

function exportPerformanceCSV() {
  const attempts = Store.getAttempts();
  const rows = [['Student', 'Exam', 'Score', 'Total', 'Percent', 'Status', 'Weak Subtopics', 'Submitted At']];
  attempts.forEach(a => {
    rows.push([
      a.studentName, a.examTitle, a.score, a.total, `${a.percent}%`,
      a.passed ? 'Passed' : 'Needs Review',
      (a.weakSubtopics || []).join('; '),
      a.submittedAt
    ]);
  });
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `examforge-student-performance-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast('Student performance CSV downloaded.', 'success');
}

/* ==========================================================================
   3. SCHEDULE EXAMS
   ========================================================================== */
function bindScheduleEvents() {
  document.querySelectorAll('.filter-status').forEach(btn => {
    btn.addEventListener('click', () => {
      scheduleFilter = btn.dataset.status;
      document.querySelectorAll('.filter-status').forEach(b => {
        b.className = `btn btn-sm filter-status ${b.dataset.status === scheduleFilter ? 'btn-secondary active' : 'btn-ghost'}`;
      });
      renderSchedule();
    });
  });
  document.getElementById('schedule-search').addEventListener('input', renderSchedule);
}

function renderSchedule() {
  const exams = Store.getExams();
  const q = document.getElementById('schedule-search').value.trim().toLowerCase();
  const filtered = exams.filter(e => {
    if (scheduleFilter !== 'all' && e.status !== scheduleFilter) return false;
    if (q && !`${e.title} ${e.topic}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = document.getElementById('schedule-table-body');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:34px;color:var(--text-muted);">No exams match this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(ex => {
    const statusBadge = ex.status === 'published'
      ? `<span class="badge badge-success">Live Now</span>`
      : ex.status === 'scheduled'
        ? `<span class="badge badge-amber">Scheduled</span>`
        : `<span class="badge badge-neutral">Draft</span>`;
    return `
      <tr>
        <td>
          <strong>${escapeHtml(ex.title)}</strong>
          <div style="font-size:0.77rem;color:var(--text-muted);">${escapeHtml(ex.topic)} · ${escapeHtml(ex.difficulty || 'Intermediate')}</div>
        </td>
        <td class="mono">${(ex.questions || []).length} MCQs</td>
        <td class="mono">${ex.durationMinutes} min</td>
        <td style="font-size:0.8rem;color:var(--text-secondary);">
          <div>Start: ${formatDateTime(ex.scheduledStart)}</div>
          <div>End: ${formatDateTime(ex.scheduledEnd)}</div>
        </td>
        <td>${statusBadge}</td>
        <td style="text-align:right;white-space:nowrap;">
          <button type="button" class="btn btn-secondary btn-sm btn-sched-edit" data-id="${ex.id}">${icon('calendar')} Schedule</button>
          <button type="button" class="btn btn-ghost btn-sm btn-sched-toggle" data-id="${ex.id}">${ex.status === 'published' ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="icon-btn btn-sched-del" data-id="${ex.id}" title="Delete exam" style="color:var(--danger);">${icon('trash')}</button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.btn-sched-edit').forEach(btn => {
    btn.addEventListener('click', () => openScheduleModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.btn-sched-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = Store.getExams().find(e => e.id === btn.dataset.id);
      if (!ex) return;
      ex.status = ex.status === 'published' ? 'draft' : 'published';
      Store.saveExam(ex);
      renderSchedule();
      showToast(`"${ex.title}" is now ${ex.status === 'published' ? 'live for students' : 'moved to drafts'}.`, 'success');
    });
  });
  tbody.querySelectorAll('.btn-sched-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = Store.getExams().find(e => e.id === btn.dataset.id);
      if (!ex) return;
      openModal({
        title: 'Delete Exam',
        body: `<p>Are you sure you want to permanently remove <strong>${escapeHtml(ex.title)}</strong>?</p>`,
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          Store.deleteExam(ex.id);
          updateCounts();
          renderSchedule();
          showToast('Exam deleted.', 'info');
          return true;
        }
      });
    });
  });
}

function openScheduleModal(examId) {
  const ex = Store.getExams().find(e => e.id === examId);
  if (!ex) return;

  openModal({
    title: `Schedule: ${ex.title}`,
    body: `
      <form id="schedule-form" style="display:flex;flex-direction:column;gap:14px;">
        <div class="form-group">
          <label class="form-label">Exam Title</label>
          <input type="text" name="title" class="form-control" value="${escapeHtml(ex.title)}" required />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Start Date & Time</label>
            <input type="datetime-local" name="scheduledStart" class="form-control" value="${escapeHtml(ex.scheduledStart || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">End Date & Time</label>
            <input type="datetime-local" name="scheduledEnd" class="form-control" value="${escapeHtml(ex.scheduledEnd || '')}" />
          </div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Duration (min)</label>
            <input type="number" name="durationMinutes" class="form-control" min="5" max="180" value="${ex.durationMinutes}" />
          </div>
          <div class="form-group">
            <label class="form-label">Passing (%)</label>
            <input type="number" name="passingScore" class="form-control" min="30" max="100" value="${ex.passingScore || 60}" />
          </div>
          <div class="form-group">
            <label class="form-label">Visibility Status</label>
            <select name="status" class="form-control">
              <option value="published" ${ex.status === 'published' ? 'selected' : ''}>Live / Published</option>
              <option value="scheduled" ${ex.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="draft" ${ex.status === 'draft' ? 'selected' : ''}>Draft (Hidden)</option>
            </select>
          </div>
        </div>
      </form>
    `,
    confirmText: 'Save Schedule',
    onConfirm: () => {
      const form = document.getElementById('schedule-form');
      if (!form.reportValidity()) return false;
      const fd = new FormData(form);
      ex.title = fd.get('title').trim();
      ex.scheduledStart = fd.get('scheduledStart');
      ex.scheduledEnd = fd.get('scheduledEnd');
      ex.durationMinutes = parseInt(fd.get('durationMinutes'), 10) || 15;
      ex.passingScore = parseInt(fd.get('passingScore'), 10) || 60;
      ex.status = fd.get('status');
      Store.saveExam(ex);
      renderSchedule();
      showToast('Exam schedule updated.', 'success');
      return true;
    }
  });
}

/* ==========================================================================
   4. UPLOAD STUDY MATERIALS
   ========================================================================== */
function bindMaterialsEvents() {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('material-file-input');

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    if (e.dataTransfer.files?.length) handleMaterialFiles(e.dataTransfer.files);
  });

  input.addEventListener('change', (e) => {
    if (e.target.files?.length) {
      handleMaterialFiles(e.target.files);
      e.target.value = '';
    }
  });
}

async function handleMaterialFiles(fileList) {
  const topicInput = document.getElementById('mat-topic').value.trim();
  const customTitle = document.getElementById('mat-custom-title').value.trim();

  for (const file of Array.from(fileList)) {
    const ext = (file.name.split('.').pop() || 'txt').toLowerCase();
    let content = '';

    try {
      if (['txt', 'md', 'csv', 'json'].includes(ext)) {
        content = await file.text();
      } else if (ext === 'pdf') {
        // Attempt backend PDF extraction if Python server is running
        if (Store.backendOnline) {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('topic', topicInput || 'General');
          const res = await fetch('/api/materials/upload', { method: 'POST', body: fd });
          if (res.ok) {
            const d = await res.json();
            content = d.extractedText || '';
          }
        }
        if (!content) {
          content = `Uploaded PDF document "${file.name}" (${formatFileSize(file.size)}). Topic: ${topicInput || 'General'}. Connect the optional Python backend with pypdf installed for full automatic PDF text extraction, or upload a .txt/.md summary alongside it.`;
        }
      } else {
        content = `Uploaded study document "${file.name}" (${formatFileSize(file.size)}). Ready for student download.`;
      }
    } catch {
      content = `Uploaded study document "${file.name}".`;
    }

    const mat = {
      id: generateId('mat'),
      title: customTitle && fileList.length === 1 ? customTitle : file.name,
      topic: topicInput || inferTopicFromName(file.name),
      fileType: ext === 'pdf' ? 'pdf' : ext === 'md' ? 'md' : ['doc', 'docx'].includes(ext) ? 'doc' : 'txt',
      size: file.size,
      uploadedBy: currentUser.name,
      uploadedAt: new Date().toISOString(),
      content: content.slice(0, 12000)
    };
    Store.addMaterial(mat);
  }

  document.getElementById('mat-custom-title').value = '';
  updateCounts();
  renderMaterials();
  showToast(`Uploaded ${fileList.length} study material(s). Now indexed for students & RAG AI!`, 'success');
}

function inferTopicFromName(name) {
  const n = name.toLowerCase();
  if (n.includes('ml') || n.includes('machine')) return 'Machine Learning';
  if (n.includes('sql') || n.includes('dbms') || n.includes('data')) return 'DBMS & SQL';
  if (n.includes('algo') || n.includes('dsa')) return 'Data Structures & Algorithms';
  if (n.includes('python')) return 'Python';
  return 'General Course Material';
}

function renderMaterials() {
  const grid = document.getElementById('materials-grid');
  const materials = Store.getMaterials();
  if (!materials.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;"><div class="empty-state"><div class="empty-state-icon">${icon('folder')}</div><h3>No study materials yet</h3><p>Upload PDF, TXT, or Markdown lecture notes above to share with students and ground AI exam generation.</p></div></div>`;
    return;
  }

  grid.innerHTML = materials.map(m => `
    <div class="material-card">
      <div class="material-head">
        <div class="file-type-icon ${escapeHtml(m.fileType || 'txt')}">${escapeHtml((m.fileType || 'txt').slice(0, 4))}</div>
        <div class="material-meta">
          <h4>${escapeHtml(m.title)}</h4>
          <span>${escapeHtml(m.topic || 'General')} · ${formatFileSize(m.size)}</span>
        </div>
      </div>
      <div class="material-preview">${escapeHtml(m.content || 'No text preview available.')}</div>
      <div class="material-actions">
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-secondary btn-sm btn-mat-view" data-id="${m.id}">Preview</button>
          <button type="button" class="btn btn-ghost btn-sm btn-mat-dl" data-id="${m.id}">${icon('download')}</button>
        </div>
        <button type="button" class="icon-btn btn-mat-del" data-id="${m.id}" title="Delete material" style="color:var(--danger);">${icon('trash')}</button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.btn-mat-view').forEach(b => b.addEventListener('click', () => {
    const m = Store.getMaterials().find(x => x.id === b.dataset.id);
    if (!m) return;
    openModal({
      title: m.title,
      size: 'lg',
      body: `
        <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          <span class="badge badge-primary">${escapeHtml(m.topic || 'General')}</span>
          <span class="badge badge-neutral">${formatFileSize(m.size)}</span>
          <span class="badge badge-neutral">Uploaded by ${escapeHtml(m.uploadedBy)}</span>
        </div>
        <pre style="white-space:pre-wrap;font-family:var(--font-sans);font-size:0.9rem;line-height:1.65;background:var(--bg-canvas);padding:18px;border-radius:10px;border:1px solid var(--border-subtle);">${escapeHtml(m.content || '')}</pre>
      `,
      confirmText: 'Close',
      hideCancel: true
    });
  }));

  grid.querySelectorAll('.btn-mat-dl').forEach(b => b.addEventListener('click', () => {
    const m = Store.getMaterials().find(x => x.id === b.dataset.id);
    if (!m) return;
    const blob = new Blob([m.content || ''], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = m.title.endsWith('.txt') || m.title.endsWith('.md') ? m.title : `${m.title}.txt`;
    a.click();
  }));

  grid.querySelectorAll('.btn-mat-del').forEach(b => b.addEventListener('click', () => {
    Store.deleteMaterial(b.dataset.id);
    updateCounts();
    renderMaterials();
    showToast('Study material removed.', 'info');
  }));
}

/* ==========================================================================
   AI PROVIDER SETTINGS MODAL
   ========================================================================== */
function openAISettingsModal() {
  const cfg = Store.getAIConfig();
  openModal({
    title: 'LLM Model Settings',
    body: `
      <form id="ai-settings-form" style="display:flex;flex-direction:column;gap:14px;">
        <p style="font-size:0.86rem;">Choose how the Agentic AI generates exams and powers the student Study Coach. By default, the built-in engine works offline with zero setup.</p>
        <div class="form-group">
          <label class="form-label">LLM Provider</label>
          <select name="provider" id="cfg-provider" class="form-control">
            <option value="local" ${cfg.provider === 'local' ? 'selected' : ''}>Built-in Agentic AI Engine (Zero setup)</option>
            <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
            <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI API</option>
          </select>
        </div>
        <div id="cfg-external-fields" class="${cfg.provider === 'local' ? 'hidden' : ''}" style="display:flex;flex-direction:column;gap:14px;">
          <div class="form-group">
            <label class="form-label">API Key <span class="form-hint">Stored locally in your browser</span></label>
            <input type="password" name="apiKey" class="form-control" value="${escapeHtml(cfg.apiKey || '')}" placeholder="Paste API key…" />
          </div>
          <div class="form-group">
            <label class="form-label">Model Name</label>
            <input type="text" name="model" class="form-control" value="${escapeHtml(cfg.model || 'gemini-2.0-flash')}" placeholder="gemini-2.0-flash or gpt-4o-mini" />
          </div>
        </div>
      </form>
    `,
    confirmText: 'Save Model Settings',
    onConfirm: () => {
      const form = document.getElementById('ai-settings-form');
      const fd = new FormData(form);
      Store.saveAIConfig({
        provider: fd.get('provider'),
        apiKey: (fd.get('apiKey') || '').trim(),
        model: (fd.get('model') || 'gemini-2.0-flash').trim()
      });
      updateEngineBadge();
      showToast('LLM model settings saved.', 'success');
      return true;
    }
  });

  const sel = document.getElementById('cfg-provider');
  sel.addEventListener('change', () => {
    document.getElementById('cfg-external-fields').classList.toggle('hidden', sel.value === 'local');
  });
}

/* ==========================================================================
   SHARED MODAL HELPER
   ========================================================================== */
function openModal({ title, body, confirmText = 'Confirm', danger = false, hideCancel = false, size = '', onConfirm }) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal-backdrop">
      <div class="modal ${size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" id="modal-close-x" aria-label="Close">${icon('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">
          ${hideCancel ? '' : `<button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>`}
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-confirm">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { root.innerHTML = ''; };
  document.getElementById('modal-close-x').addEventListener('click', close);
  document.getElementById('modal-cancel')?.addEventListener('click', close);
  document.getElementById('active-modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'active-modal-backdrop') close();
  });
  document.getElementById('modal-confirm').addEventListener('click', () => {
    if (!onConfirm || onConfirm() !== false) close();
  });
}
