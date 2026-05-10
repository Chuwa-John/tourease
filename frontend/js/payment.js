import { db, auth } from './firebase-config.js';
import { doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const params = new URLSearchParams(window.location.search);
const bookingId = params.get('booking');

let bookingData = null;

// AUTH
onAuthStateChanged(auth, (user) => {
  if (!user) window.location.href = 'login.html';
});

// LOAD BOOKING
async function loadBooking() {
  if (!bookingId) { window.location.href = 'dashboard.html'; return; }
  try {
    const snap = await getDoc(doc(db, 'bookings', bookingId));
    if (!snap.exists()) { window.location.href = 'dashboard.html'; return; }
    bookingData = snap.data();
    renderSummary(bookingData);
    if (bookingData.phone) {
      const phone = bookingData.phone.replace(/^\+254|^0/, '');
      document.getElementById('phone-input').value = phone;
    }
  } catch (err) {
    showToast('Failed to load booking.', 'error');
  }
}

function renderSummary(b) {
  document.getElementById('sum-package').textContent = b.packageTitle || '—';
  document.getElementById('sum-guests').textContent = `${b.guests} ${b.guests === 1 ? 'person' : 'people'}`;
  document.getElementById('sum-date').textContent = b.startDate
    ? new Date(b.startDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';
  document.getElementById('sum-total').textContent = `KES ${b.totalPrice?.toLocaleString() || '—'}`;
}

// PAY BUTTON
document.getElementById('pay-btn')?.addEventListener('click', () => {
  const phone = document.getElementById('phone-input').value.trim();
  if (!phone || phone.length < 9) {
    showToast('Enter a valid 9-digit phone number.', 'error');
    return;
  }
  startPaymentFlow(`+254${phone}`);
});

// RETRY
document.getElementById('retry-btn')?.addEventListener('click', () => {
  document.getElementById('fail-screen').classList.remove('active');
  document.getElementById('phone-screen').style.display = 'block';
  resetProcessingSteps();
});

// PAYMENT SIMULATION FLOW
function startPaymentFlow(phone) {
  const btn = document.getElementById('pay-btn');
  btn.classList.add('loading');
  btn.disabled = true;

  setTimeout(() => {
    document.getElementById('phone-screen').style.display = 'none';
    document.getElementById('processing-screen').classList.add('active');
    runProcessingSteps();
  }, 1500);
}

function runProcessingSteps() {
  const steps = ['ps-1', 'ps-2', 'ps-3', 'ps-4'];
  let current = 0;

  const advance = () => {
    if (current > 0) {
      const prev = document.getElementById(steps[current - 1]);
      prev.classList.remove('active');
      prev.classList.add('done');
      prev.querySelector('.step-dot').textContent = '✓';
    }
    if (current < steps.length) {
      document.getElementById(steps[current]).classList.add('active');
      current++;
      setTimeout(advance, current === 2 ? 3000 : 1500);
    } else {
      setTimeout(() => completePayment(true), 1000);
    }
  };

  advance();
}

function resetProcessingSteps() {
  ['ps-1', 'ps-2', 'ps-3', 'ps-4'].forEach((id, i) => {
    const el = document.getElementById(id);
    el.className = i === 0 ? 'active' : '';
    el.querySelector('.step-dot').textContent = '';
  });
  const btn = document.getElementById('pay-btn');
  btn.classList.remove('loading');
  btn.disabled = false;
}

async function completePayment(success) {
  document.getElementById('processing-screen').classList.remove('active');

  if (success) {
    const ref = generateMpesaRef();
    document.getElementById('mpesa-ref').textContent = ref;
    document.getElementById('booking-ref').textContent = `TE-${bookingId?.slice(-6).toUpperCase()}`;
    document.getElementById('success-screen').classList.add('active');

    // Update step indicators
    const step3 = document.getElementById('step-3');
    step3.classList.remove('active');
    step3.classList.add('done');
    step3.querySelector('.step-circle').textContent = '✓';
    document.getElementById('line-2').classList.add('done');
    document.getElementById('line-3').classList.add('done');
    document.getElementById('step-4').classList.add('active');

    // Save to Firestore
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        paymentStatus: 'paid',
        status: 'confirmed',
        mpesaRef: ref,
        paidAt: serverTimestamp()
      });
    } catch (e) {}

  } else {
    document.getElementById('fail-screen').classList.add('active');
  }
}

function generateMpesaRef() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}

loadBooking();