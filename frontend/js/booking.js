import { db, auth } from './firebase-config.js';
import { doc, getDoc, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const params = new URLSearchParams(window.location.search);
const pkgId = params.get('pkg');

let currentUser = null;
let currentPackage = null;
let selectedDate = null;
let guestCount = 2;

// AUTH
onAuthStateChanged(auth, async (user) => {
  const navActions = document.getElementById('nav-actions');
  if (user) {
    currentUser = user;
    if (navActions) {
      navActions.innerHTML = `<a href="dashboard.html" class="btn btn-outline" style="border-color:var(--earth);color:var(--earth);">My Trips</a>`;
    }
    await prefillUserData(user);
  } else {
    document.getElementById('auth-required').style.display = 'block';
    document.getElementById('booking-form-inner').style.opacity = '0.4';
    document.getElementById('booking-form-inner').style.pointerEvents = 'none';
  }
});

async function prefillUserData(user) {
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      const data = snap.data();
      document.getElementById('firstName').value = data.firstName || '';
      document.getElementById('lastName').value = data.lastName || '';
      document.getElementById('email').value = data.email || '';
      document.getElementById('phone').value = data.phone || '';
    }
  } catch (e) {}
}

// LOAD PACKAGE
async function loadPackage() {
  if (!pkgId) {
    window.location.href = 'destinations.html';
    return;
  }
  try {
    const snap = await getDoc(doc(db, 'packages', pkgId));
    if (!snap.exists()) {
      window.location.href = 'destinations.html';
      return;
    }
    currentPackage = { id: snap.id, ...snap.data() };
    renderSummary(currentPackage);
    renderDates(currentPackage.startDates || []);
  } catch (err) {
    showToast('Failed to load package. Please try again.', 'error');
  }
}

function renderSummary(pkg) {
  const card = document.getElementById('summary-card');
  card.innerHTML = `
    <div class="summary-img">
      <img src="${pkg.image}" alt="${pkg.title}" />
    </div>
    <div class="summary-body">
      <span class="summary-badge">${pkg.category}</span>
      <h3 class="summary-title">${pkg.title}</h3>
      <ul class="summary-details">
        <li><span>📍 Destination</span><span>${pkg.destination}, ${pkg.country}</span></li>
        <li><span>🕒 Duration</span><span>${pkg.duration} days</span></li>
        <li><span>👥 Group Size</span><span>Max ${pkg.groupSize}</span></li>
        <li><span>⭐ Rating</span><span>${pkg.rating} (${pkg.reviewCount} reviews)</span></li>
        <li><span>👤 Guests</span><span id="summary-guests">${guestCount} people</span></li>
        <li><span>📅 Date</span><span id="summary-date">Not selected</span></li>
      </ul>
      <div class="summary-total">
        <div>
          <div class="summary-total-label">Total Price</div>
          <div style="font-size:0.78rem;color:var(--muted);">KES ${pkg.price.toLocaleString()} × <span id="summary-guests-calc">${guestCount}</span> guests</div>
        </div>
        <div class="summary-total-price" id="summary-total">KES ${(pkg.price * guestCount).toLocaleString()}</div>
      </div>
    </div>
  `;
}

function renderDates(dates) {
  const container = document.getElementById('start-dates');
  if (!dates.length) {
    container.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;">No upcoming dates available.</p>';
    return;
  }
  container.innerHTML = dates.map(d => {
    const formatted = new Date(d).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
    return `<button class="date-chip" data-date="${d}">${formatted}</button>`;
  }).join('');

  container.querySelectorAll('.date-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      container.querySelectorAll('.date-chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
      selectedDate = chip.dataset.date;
      const el = document.getElementById('summary-date');
      if (el) el.textContent = new Date(selectedDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
    });
  });
}

// GUEST COUNTER
document.getElementById('guests-minus')?.addEventListener('click', () => {
  if (guestCount > 1) {
    guestCount--;
    updateGuestDisplay();
  }
});

document.getElementById('guests-plus')?.addEventListener('click', () => {
  if (currentPackage && guestCount < currentPackage.groupSize) {
    guestCount++;
    updateGuestDisplay();
  }
});

function updateGuestDisplay() {
  document.getElementById('guests-display').textContent = guestCount;
  const sg = document.getElementById('summary-guests');
  const sgc = document.getElementById('summary-guests-calc');
  const st = document.getElementById('summary-total');
  if (sg) sg.textContent = `${guestCount} people`;
  if (sgc) sgc.textContent = guestCount;
  if (st && currentPackage) st.textContent = `KES ${(currentPackage.price * guestCount).toLocaleString()}`;
}

// VALIDATION
function validate() {
  let valid = true;
  const fields = [
    { id: 'firstName', check: v => v.length > 0 },
    { id: 'lastName', check: v => v.length > 0 },
    { id: 'email', check: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
    { id: 'phone', check: v => v.length >= 9 }
  ];
  fields.forEach(({ id, check }) => {
    const el = document.getElementById(id);
    const err = document.getElementById(`${id}-error`);
    const ok = check(el.value.trim());
    el.classList.toggle('error', !ok);
    err?.classList.toggle('visible', !ok);
    if (!ok) valid = false;
  });
  if (!selectedDate) {
    document.getElementById('date-error').classList.add('visible');
    valid = false;
  } else {
    document.getElementById('date-error').classList.remove('visible');
  }
  return valid;
}

// SUBMIT
document.getElementById('submit-btn')?.addEventListener('click', async () => {
  if (!currentUser) {
    showToast('Please sign in to book a trip.', 'error');
    return;
  }
  if (!validate()) return;

  const btn = document.getElementById('submit-btn');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    const booking = {
      userId: currentUser.uid,
      userEmail: currentUser.email,
      packageId: currentPackage.id,
      packageTitle: currentPackage.title,
      destination: currentPackage.destination,
      country: currentPackage.country,
      category: currentPackage.category,
      image: currentPackage.image,
      duration: currentPackage.duration,
      firstName: document.getElementById('firstName').value.trim(),
      lastName: document.getElementById('lastName').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      requests: document.getElementById('requests').value.trim(),
      startDate: selectedDate,
      guests: guestCount,
      pricePerPerson: currentPackage.price,
      totalPrice: currentPackage.price * guestCount,
      currency: 'KES',
      status: 'pending',
      paymentStatus: 'unpaid',
      createdAt: serverTimestamp()
    };

    const ref = await addDoc(collection(db, 'bookings'), booking);
    showToast('Booking saved! Redirecting to payment...', 'success');
    setTimeout(() => {
      window.location.href = `payment.html?booking=${ref.id}`;
    }, 1500);
  } catch (err) {
    showToast('Booking failed. Please try again.', 'error');
    btn.classList.remove('loading');
    btn.disabled = false;
  }
});

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}

loadPackage();