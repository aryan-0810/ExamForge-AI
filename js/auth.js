/* ==========================================================================
   ExamForge AI — Authentication Portal Controller
   Handles Student & Faculty Sign In / Sign Up, Role Switching, Demo Logins
   ========================================================================== */

let currentMode = 'signin';   // 'signin' | 'signup'
let currentRole = 'faculty';  // 'faculty' | 'student'

document.addEventListener('DOMContentLoaded', async () => {
  await Store.init();

  // Already signed in? Route straight to the appropriate dashboard
  const existing = Store.getSession();
  if (existing && !window.location.search.includes('stay=1')) {
    window.location.href = existing.role === 'faculty' ? 'faculty.html' : 'student.html';
    return;
  }

  hydrateStaticIcons();
  updateStorageBadge();
  bindEvents();
  renderFormState();
});

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => {
    el.innerHTML = icon(el.getAttribute('data-icon'));
  });
}

function updateStorageBadge() {
  const el = document.getElementById('storage-status');
  if (!el) return;
  if (Store.backendOnline) {
    el.innerHTML = `<span class="status-dot"></span> Connected to Python Agentic AI Backend`;
  } else {
    el.innerHTML = `<span class="status-dot local"></span> Standalone Mode (Local Storage + Built-in AI)`;
  }
}

function bindEvents() {
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentMode = btn.dataset.mode;
      hideAlert();
      renderFormState();
    });
  });

  document.querySelectorAll('[data-role]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentRole = btn.dataset.role;
      hideAlert();
      renderFormState();
    });
  });

  document.getElementById('auth-form').addEventListener('submit', handleSubmit);

  document.getElementById('demo-faculty-btn').addEventListener('click', () => {
    const res = Store.signIn({ email: 'faculty@examforge.ai', password: 'faculty123', role: 'faculty' });
    if (res.user) window.location.href = 'faculty.html';
  });

  document.getElementById('demo-student-btn').addEventListener('click', () => {
    const res = Store.signIn({ email: 'student@examforge.ai', password: 'student123', role: 'student' });
    if (res.user) window.location.href = 'student.html';
  });
}

function renderFormState() {
  document.querySelectorAll('[data-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === currentMode);
  });
  document.querySelectorAll('[data-role]').forEach(b => {
    b.classList.toggle('selected', b.dataset.role === currentRole);
  });

  const isSignUp = currentMode === 'signup';
  const isStudent = currentRole === 'student';

  document.getElementById('auth-title').textContent = isSignUp
    ? `Create ${isStudent ? 'Student' : 'Faculty'} Account`
    : 'Welcome back';
  document.getElementById('auth-subtitle').textContent = isSignUp
    ? (isStudent
        ? 'Join your course exams and get personalized coaching from our AI tutor.'
        : 'Generate exams with Agentic AI, upload materials, and track student progress.')
    : `Sign in to your ${isStudent ? 'student' : 'faculty'} workspace to continue.`;

  document.getElementById('signup-fields').classList.toggle('hidden', !isSignUp);
  document.getElementById('rollno-group').classList.toggle('hidden', !isSignUp || !isStudent);

  const nameInput = document.getElementById('auth-name');
  nameInput.required = isSignUp;

  const submitBtn = document.getElementById('auth-submit');
  submitBtn.innerHTML = isSignUp
    ? `Create ${isStudent ? 'Student' : 'Faculty'} Account ${icon('arrowRight')}`
    : `Sign In as ${isStudent ? 'Student' : 'Faculty'} ${icon('arrowRight')}`;

  document.getElementById('auth-password').setAttribute('autocomplete', isSignUp ? 'new-password' : 'current-password');
  document.getElementById('dept-label').textContent = isStudent ? 'Program / Semester' : 'Department';
  document.getElementById('auth-dept').placeholder = isStudent ? 'e.g. B.Tech CSE · Sem 6' : 'e.g. Computer Science & AI';
}

function showAlert(msg) {
  const el = document.getElementById('auth-alert');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideAlert() {
  document.getElementById('auth-alert').classList.add('hidden');
}

function handleSubmit(e) {
  e.preventDefault();
  hideAlert();

  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;

  if (!email || !password) {
    showAlert('Please enter both your email address and password.');
    return;
  }

  if (currentMode === 'signup') {
    const name = document.getElementById('auth-name').value.trim();
    const department = document.getElementById('auth-dept').value.trim();
    const rollNo = document.getElementById('auth-rollno').value.trim();
    if (name.length < 2) {
      showAlert('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      showAlert('Password must be at least 6 characters long.');
      return;
    }
    const res = Store.signUp({ name, email, password, role: currentRole, department, rollNo });
    if (res.error) {
      showAlert(res.error);
      return;
    }
    window.location.href = currentRole === 'faculty' ? 'faculty.html' : 'student.html';
  } else {
    const res = Store.signIn({ email, password, role: currentRole });
    if (res.error) {
      showAlert(res.error);
      return;
    }
    window.location.href = currentRole === 'faculty' ? 'faculty.html' : 'student.html';
  }
}
