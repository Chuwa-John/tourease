import { db, auth } from './firebase-config.js';
import {
  collection, getDocs, doc, getDoc,
  addDoc, updateDoc, deleteDoc,
  orderBy, query, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

let currentUser = null;
let editingPkgId = null;

// AUTH & ADMIN CHECK
onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'login.html'; return; }
  currentUser = user;
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists() || snap.data().role !== 'admin') {
    document.getElementById('admin-main').innerHTML = `
      <div class="access-denied">
        <div style="font-size:3rem;">🔒</div>
        <h2>Access Denied</h2>
        <p>You don't have admin privileges.</p>
        <a href="dashboard.html" style="color:var(--earth);">Go to Dashboard</a>
      </div>`;
    return;
  }
  loadTab('overview');
});

// SIGN OUT
document.getElementById('admin-signout')?.addEventListener('click', () => {
  signOut(auth).then(() => window.location.href = 'index.html');
});

// TABS
document.querySelectorAll('.admin-nav-item[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadTab(btn.dataset.tab);
  });
});

async function loadTab(tab) {
  const main = document.getElementById('admin-main');
  switch (tab) {
    case 'overview': await renderOverview(main); break;
    case 'packages': await renderPackages(main); break;
    case 'bookings': await renderBookings(main); break;
    case 'users': await renderUsers(main); break;
  }
}

// OVERVIEW
async function renderOverview(main) {
  const [pkgs, bookings, users] = await Promise.all([
    getDocs(collection(db, 'packages')),
    getDocs(collection(db, 'bookings')),
    getDocs(collection(db, 'users'))
  ]);

  const totalRevenue = bookings.docs
    .filter(d => d.data().paymentStatus === 'paid')
    .reduce((sum, d) => sum + (d.data().totalPrice || 0), 0);

  main.innerHTML = `
    <div class="admin-header">
      <div>
        <h1>Overview</h1>
        <p>Platform performance at a glance</p>
      </div>
    </div>
    <div class="admin-stats">
      <div class="admin-stat">
        <div class="admin-stat-num">${pkgs.size}</div>
        <div class="admin-stat-label">📦 Total Packages</div>
      </div>
      <div class="admin-stat">
        <div class="admin-stat-num">${bookings.size}</div>
        <div class="admin-stat-label">🗓️ Total Bookings</div>
      </div>
      <div class="admin-stat">
        <div class="admin-stat-num">${users.size}</div>
        <div class="admin-stat-label">👥 Registered Users</div>
      </div>
      <div class="admin-stat">
        <div class="admin-stat-num">KES ${(totalRevenue / 1000).toFixed(0)}K</div>
        <div class="admin-stat-label">💰 Total Revenue</div>
      </div>
    </div>
    <div class="admin-table-card">
      <div class="admin-table-header">
        <h3>Recent Bookings</h3>
      </div>
      <table>
        <thead>
          <tr>
            <th>Guest</th>
            <th>Package</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.docs.slice(0, 8).map(d => {
            const b = d.data();
            return `<tr>
              <td>${b.firstName} ${b.lastName}</td>
              <td>${b.packageTitle}</td>
              <td>${b.startDate || '—'}</td>
              <td>KES ${b.totalPrice?.toLocaleString()}</td>
              <td><span class="badge badge-${b.status || 'pending'}">${b.status || 'pending'}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// PACKAGES
async function renderPackages(main) {
  const snap = await getDocs(query(collection(db, 'packages'), orderBy('title')));
  main.innerHTML = `
    <div class="admin-header">
      <div><h1>Packages</h1><p>Manage all travel packages</p></div>
      <button class="btn-add" id="add-pkg-btn">+ Add Package</button>
    </div>
    <div class="admin-table-card">
      <table>
        <thead>
          <tr>
            <th>Image</th>
            <th>Title</th>
            <th>Category</th>
            <th>Destination</th>
            <th>Price</th>
            <th>Duration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${snap.docs.map(d => {
            const p = d.data();
            return `<tr>
              <td><img class="td-img" src="${p.image}" alt="${p.title}" /></td>
              <td><strong>${p.title}</strong></td>
              <td>${p.category}</td>
              <td>${p.destination}, ${p.country}</td>
              <td>KES ${p.price?.toLocaleString()}</td>
              <td>${p.duration} days</td>
              <td>
                <button class="btn-sm btn-sm-edit" data-id="${d.id}">Edit</button>
                <button class="btn-sm btn-sm-delete" data-id="${d.id}">Delete</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('add-pkg-btn')?.addEventListener('click', () => openPkgModal());

  main.querySelectorAll('.btn-sm-edit').forEach(btn => {
    btn.addEventListener('click', async () => {
      const snap = await getDoc(doc(db, 'packages', btn.dataset.id));
      openPkgModal(btn.dataset.id, snap.data());
    });
  });

  main.querySelectorAll('.btn-sm-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this package? This cannot be undone.')) return;
      await deleteDoc(doc(db, 'packages', btn.dataset.id));
      showToast('Package deleted.', 'success');
      renderPackages(main);
    });
  });
}

// BOOKINGS
async function renderBookings(main) {
  const snap = await getDocs(collection(db, 'bookings'));
  main.innerHTML = `
    <div class="admin-header">
      <div><h1>All Bookings</h1><p>${snap.size} total bookings</p></div>
    </div>
    <div class="admin-table-card">
      <table>
        <thead>
          <tr>
            <th>Guest</th>
            <th>Package</th>
            <th>Travel Date</th>
            <th>Guests</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${snap.docs.map(d => {
            const b = d.data();
            return `<tr>
              <td>
                <strong>${b.firstName} ${b.lastName}</strong><br>
                <span style="font-size:0.78rem;color:var(--muted);">${b.email}</span>
              </td>
              <td>${b.packageTitle}</td>
              <td>${b.startDate || '—'}</td>
              <td>${b.guests}</td>
              <td>KES ${b.totalPrice?.toLocaleString()}</td>
              <td><span class="badge badge-${b.paymentStatus === 'paid' ? 'paid' : 'unpaid'}">${b.paymentStatus || 'unpaid'}</span></td>
              <td><span class="badge badge-${b.status || 'pending'}">${b.status || 'pending'}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// USERS
async function renderUsers(main) {
  const snap = await getDocs(collection(db, 'users'));
  main.innerHTML = `
    <div class="admin-header">
      <div><h1>Users</h1><p>${snap.size} registered users</p></div>
    </div>
    <div class="admin-table-card">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          ${snap.docs.map(d => {
            const u = d.data();
            return `<tr>
              <td><strong>${u.firstName} ${u.lastName}</strong></td>
              <td>${u.email}</td>
              <td>${u.phone || '—'}</td>
              <td><span class="badge ${u.role === 'admin' ? 'badge-confirmed' : 'badge-pending'}">${u.role || 'user'}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// PACKAGE MODAL
function openPkgModal(id = null, data = {}) {
  editingPkgId = id;
  document.getElementById('pkg-modal-title').textContent = id ? 'Edit Package' : 'Add Package';
  document.getElementById('pkg-title').value = data.title || '';
  document.getElementById('pkg-category').value = data.category || 'Safari';
  document.getElementById('pkg-destination').value = data.destination || '';
  document.getElementById('pkg-country').value = data.country || '';
  document.getElementById('pkg-price').value = data.price || '';
  document.getElementById('pkg-original-price').value = data.originalPrice || '';
  document.getElementById('pkg-duration').value = data.duration || '';
  document.getElementById('pkg-group-size').value = data.groupSize || '';
  document.getElementById('pkg-image').value = data.image || '';
  document.getElementById('pkg-description').value = data.description || '';
  document.getElementById('pkg-highlights').value = (data.highlights || []).join(', ');
  document.getElementById('pkg-includes').value = (data.includes || []).join(', ');
  document.getElementById('pkg-modal-overlay').classList.add('open');
}

function closePkgModal() {
  document.getElementById('pkg-modal-overlay').classList.remove('open');
  editingPkgId = null;
}

document.getElementById('pkg-modal-cancel')?.addEventListener('click', closePkgModal);
document.getElementById('pkg-modal-overlay')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('pkg-modal-overlay')) closePkgModal();
});

document.getElementById('pkg-modal-save')?.addEventListener('click', async () => {
  const pkgData = {
    title: document.getElementById('pkg-title').value.trim(),
    category: document.getElementById('pkg-category').value,
    destination: document.getElementById('pkg-destination').value.trim(),
    country: document.getElementById('pkg-country').value.trim(),
    price: Number(document.getElementById('pkg-price').value),
    originalPrice: Number(document.getElementById('pkg-original-price').value),
    duration: Number(document.getElementById('pkg-duration').value),
    groupSize: Number(document.getElementById('pkg-group-size').value),
    image: document.getElementById('pkg-image').value.trim(),
    description: document.getElementById('pkg-description').value.trim(),
    highlights: document.getElementById('pkg-highlights').value.split(',').map(s => s.trim()).filter(Boolean),
    includes: document.getElementById('pkg-includes').value.split(',').map(s => s.trim()).filter(Boolean),
    rating: 4.5,
    reviewCount: 0,
    featured: false,
    availability: true,
    updatedAt: serverTimestamp()
  };

  try {
    if (editingPkgId) {
      await updateDoc(doc(db, 'packages', editingPkgId), pkgData);
      showToast('Package updated!', 'success');
    } else {
      await addDoc(collection(db, 'packages'), pkgData);
      showToast('Package added!', 'success');
    }
    closePkgModal();
    loadTab('packages');
  } catch (err) {
    showToast('Failed to save package.', 'error');
  }
});

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}