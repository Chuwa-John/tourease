import { db, auth } from './firebase-config.js';
import {
  collection, query, where, orderBy, getDocs,
  doc, getDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'login.html'; return; }
  currentUser = user;
  await loadUserProfile(user);
  await loadBookings(user.uid);
});

// SIGN OUT
document.getElementById('signout-btn')?.addEventListener('click', () => {
  signOut(auth).then(() => window.location.href = 'index.html');
});

// TABS
document.querySelectorAll('.sidebar-nav-item[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('tab-bookings').style.display = tab === 'bookings' ? 'block' : 'none';
    document.getElementById('tab-profile').style.display = tab === 'profile' ? 'block' : 'none';
  });
});

// LOAD PROFILE
async function loadUserProfile(user) {
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    const data = snap.exists() ? snap.data() : {};
    const firstName = data.firstName || user.displayName?.split(' ')[0] || 'Traveler';
    const lastName = data.lastName || '';
    const initials = (firstName[0] + (lastName[0] || '')).toUpperCase();

    document.getElementById('sidebar-avatar').textContent = initials;
    document.getElementById('sidebar-name').textContent = `${firstName} ${lastName}`.trim();
    document.getElementById('sidebar-email').textContent = user.email;
    document.getElementById('welcome-msg').textContent = `Welcome back, ${firstName}!`;

    document.getElementById('prof-firstName').value = firstName;
    document.getElementById('prof-lastName').value = lastName;
    document.getElementById('prof-email').value = user.email;
    document.getElementById('prof-phone').value = data.phone || '';
  } catch (e) {}
}

// SAVE PROFILE
document.getElementById('save-profile-btn')?.addEventListener('click', async () => {
  if (!currentUser) return;
  try {
    await updateDoc(doc(db, 'users', currentUser.uid), {
      firstName: document.getElementById('prof-firstName').value.trim(),
      lastName: document.getElementById('prof-lastName').value.trim(),
      phone: document.getElementById('prof-phone').value.trim(),
      updatedAt: serverTimestamp()
    });
    showToast('Profile updated successfully!', 'success');
  } catch (e) {
    showToast('Failed to update profile.', 'error');
  }
});

// LOAD BOOKINGS
async function loadBookings(uid) {
  try {
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    const bookings = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    const now = new Date();
    const upcoming = bookings.filter(b =>
      b.status !== 'cancelled' && new Date(b.startDate) >= now
    );
    const history = bookings.filter(b =>
      b.status === 'cancelled' || new Date(b.startDate) < now
    );

    const totalSpent = bookings
      .filter(b => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    document.getElementById('stat-total').textContent = bookings.length;
    document.getElementById('stat-upcoming').textContent = upcoming.length;
    document.getElementById('stat-completed').textContent = history.length;
    document.getElementById('stat-spent').textContent = totalSpent > 0
      ? (totalSpent / 1000).toFixed(0) + 'K'
      : '0';

    renderBookingList('upcoming-list', upcoming, true);
    renderBookingList('history-list', history, false);

  } catch (err) {
    console.error(err);
    showToast('Failed to load bookings.', 'error');
  }
}

function renderBookingList(containerId, bookings, isUpcoming) {
  const container = document.getElementById(containerId);
  if (!bookings.length) {
    container.innerHTML = `
      <div class="empty-dash">
        <div class="empty-icon">${isUpcoming ? '✈️' : '📋'}</div>
        <h3>${isUpcoming ? 'No upcoming trips' : 'No past bookings'}</h3>
        <p>${isUpcoming ? 'Your next adventure is just a booking away.' : 'Start exploring and book your first trip!'}</p>
        <a href="destinations.html" class="btn-explore">Browse Packages</a>
      </div>`;
    return;
  }

  container.innerHTML = bookings.map(b => {
    const date = b.startDate
      ? new Date(b.startDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';
    const countdown = getCountdown(b.startDate);
    const statusBadge = getStatusBadge(b.status);
    const paymentBadge = getPaymentBadge(b.paymentStatus);

    return `
      <div class="booking-card">
        <div class="booking-card-img">
          <img src="${b.image || ''}" alt="${b.packageTitle}" loading="lazy" />
        </div>
        <div>
          <div class="booking-card-title">${b.packageTitle}</div>
          <div class="booking-card-meta">
            <span>📍 ${b.destination}, ${b.country}</span>
            <span>📅 ${date}</span>
            <span>👥 ${b.guests} ${b.guests === 1 ? 'guest' : 'guests'}</span>
            <span>🕒 ${b.duration} days</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${statusBadge}
            ${paymentBadge}
            ${countdown ? `<span class="countdown-chip">${countdown}</span>` : ''}
          </div>
        </div>
        <div class="booking-card-actions">
          <div class="booking-price">KES ${b.totalPrice?.toLocaleString()}</div>
          ${b.status !== 'cancelled' && isUpcoming
            ? `<button class="btn-cancel" data-id="${b.id}">Cancel</button>`
            : ''}
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-cancel').forEach(btn => {
    btn.addEventListener('click', () => cancelBooking(btn.dataset.id));
  });
}

async function cancelBooking(bookingId) {
  if (!confirm('Are you sure you want to cancel this booking?')) return;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'cancelled',
      cancelledAt: serverTimestamp()
    });
    showToast('Booking cancelled.', 'success');
    await loadBookings(currentUser.uid);
  } catch (e) {
    showToast('Failed to cancel booking.', 'error');
  }
}

function getCountdown(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date();
  if (diff <= 0) return null;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days === 1 ? 'Tomorrow!' : `${days} days to go`;
}

function getStatusBadge(status) {
  const map = {
    confirmed: '<span class="badge badge-confirmed">✓ Confirmed</span>',
    pending: '<span class="badge badge-pending">⏳ Pending</span>',
    cancelled: '<span class="badge badge-cancelled">✕ Cancelled</span>'
  };
  return map[status] || map.pending;
}

function getPaymentBadge(status) {
  return status === 'paid'
    ? '<span class="badge badge-paid">💳 Paid</span>'
    : '<span class="badge badge-unpaid">💳 Unpaid</span>';
}

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}