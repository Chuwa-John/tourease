import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const page = window.location.pathname;
const isRegister = page.includes('register');
const isLogin = page.includes('login');

// Redirect if already logged in
onAuthStateChanged(auth, (user) => {
  if (user && (isRegister || isLogin)) {
    window.location.href = 'dashboard.html';
  }
});

// UTILS
function showAlert(msg, type = 'error') {
  const alert = document.getElementById('auth-alert');
  const alertMsg = document.getElementById('alert-msg');
  if (!alert || !alertMsg) return;
  alertMsg.textContent = msg;
  alert.className = `auth-alert visible ${type}`;
  setTimeout(() => alert.classList.remove('visible'), 5000);
}

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.classList.toggle('loading', loading);
  btn.disabled = loading;
}

function showFieldError(fieldId, show) {
  const input = document.getElementById(fieldId);
  const error = document.getElementById(`${fieldId}-error`);
  input?.classList.toggle('error', show);
  error?.classList.toggle('visible', show);
}

function clearErrors() {
  document.querySelectorAll('.field-error').forEach(e => e.classList.remove('visible'));
  document.querySelectorAll('input').forEach(i => i.classList.remove('error'));
}

// PASSWORD TOGGLE
document.querySelectorAll('.toggle-password').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    btn.textContent = input.type === 'password' ? '👁' : '🙈';
  });
});

// PASSWORD STRENGTH (register only)
const passwordInput = document.getElementById('password');
if (isRegister && passwordInput) {
  passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    const strength = getStrength(val);
    updateStrengthBar(strength);
  });
}

function getStrength(val) {
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  return score;
}

function updateStrengthBar(score) {
  const colors = ['', '#e53935', '#ff9800', '#43a047', '#2e7d32'];
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  for (let i = 1; i <= 4; i++) {
    const seg = document.getElementById(`s${i}`);
    if (seg) seg.style.background = i <= score ? colors[score] : '#E0D8CC';
  }
  const label = document.getElementById('strength-label');
  if (label) {
    label.textContent = score > 0 ? labels[score] : '';
    label.style.color = colors[score];
  }
}

// SAVE USER TO FIRESTORE
async function saveUserToFirestore(user, extra = {}) {
  const ref = doc(db, 'users', user.uid);
  const existing = await getDoc(ref);
  if (!existing.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: user.email,
      firstName: extra.firstName || user.displayName?.split(' ')[0] || '',
      lastName: extra.lastName || user.displayName?.split(' ')[1] || '',
      phone: extra.phone || '',
      role: 'user',
      createdAt: serverTimestamp(),
      photoURL: user.photoURL || ''
    });
  }
}

// FIREBASE ERROR MESSAGES
function friendlyError(code) {
  const map = {
    'auth/email-already-in-use': 'This email is already registered. Try signing in.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-credential': 'Incorrect email or password. Please try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
    'auth/network-request-failed': 'Network error. Check your connection.'
  };
  return map[code] || 'Something went wrong. Please try again.';
}

// GOOGLE SIGN IN
const googleProvider = new GoogleAuthProvider();
document.getElementById('google-btn')?.addEventListener('click', async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await saveUserToFirestore(result.user);
    showToast('Welcome! Redirecting...', 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 1200);
  } catch (err) {
    showAlert(friendlyError(err.code));
  }
});

// ── REGISTER ─────────────────────────────────────────────────
if (isRegister) {
  document.getElementById('register-btn')?.addEventListener('click', async () => {
    clearErrors();
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const terms = document.getElementById('terms').checked;

    let valid = true;

    if (!firstName) { showFieldError('firstName', true); valid = false; }
    if (!lastName) { showFieldError('lastName', true); valid = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('email', true); valid = false; }
    if (!phone || phone.length < 9) { showFieldError('phone', true); valid = false; }
    if (!password || password.length < 8) { showFieldError('password', true); valid = false; }
    if (password !== confirmPassword) { showFieldError('confirmPassword', true); valid = false; }
    if (!terms) { showAlert('Please accept the Terms of Service to continue.'); valid = false; }

    if (!valid) return;

    setLoading('register-btn', true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await saveUserToFirestore(cred.user, { firstName, lastName, phone });
      showToast('Account created! Redirecting...', 'success');
      setTimeout(() => window.location.href = 'dashboard.html', 1500);
    } catch (err) {
      showAlert(friendlyError(err.code));
      setLoading('register-btn', false);
    }
  });
}

// ── LOGIN ─────────────────────────────────────────────────────
if (isLogin) {
  document.getElementById('login-btn')?.addEventListener('click', async () => {
    clearErrors();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    let valid = true;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('email', true); valid = false; }
    if (!password) { showFieldError('password', true); valid = false; }
    if (!valid) return;

    setLoading('login-btn', true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Welcome back! Redirecting...', 'success');
      setTimeout(() => window.location.href = 'dashboard.html', 1200);
    } catch (err) {
      showAlert(friendlyError(err.code));
      setLoading('login-btn', false);
    }
  });

  // Allow Enter key to submit
  document.getElementById('password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('login-btn')?.click();
  });
}