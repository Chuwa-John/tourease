$newContent = @'
import { db, auth } from './firebase-config.js';
import { initReviews } from './reviews.js';
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

let allPackages = [];
let activeFilter = 'all';
let activeCountry = 'all';
let activeSort = 'featured';

const urlParams = new URLSearchParams(window.location.search);
const urlDestRaw = urlParams.get('dest') || '';const urlDest = urlDestRaw.split(',')[0].trim();
const urlCat = urlParams.get('cat') || '';

// AUTH NAV
onAuthStateChanged(auth, (user) => {
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;
  if (user) {
    navActions.innerHTML = `
      <a href="dashboard.html" class="btn btn-outline" style="border-color:var(--earth);color:var(--earth);">My Trips</a>
      <a href="register.html" class="btn btn-primary">Get Started</a>
    `;
  }
});

// LOAD PACKAGES
async function loadPackages() {
  try {
    const q = query(collection(db, 'packages'), orderBy('rating', 'desc'));
    const snap = await getDocs(q);
    allPackages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    document.getElementById('loading-grid').style.display = 'none';
    document.getElementById('packages-grid').style.display = 'grid';
    if (urlCat) {
      activeFilter = urlCat;
      document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === urlCat);
      });
    }
    if (urlDest) {
      const filtered = allPackages.filter(p =>
        p.destination.toLowerCase().includes(urlDest) ||
        p.country.toLowerCase().includes(urlDest) ||
        p.title.toLowerCase().includes(urlDest)
      );
      renderPackages(filtered);
      document.getElementById('filter-count').textContent =
        filtered.length + ' package' + (filtered.length !== 1 ? 's' : '') + ' found for "' + urlDest + '"';
    } else {
      applyFilters();
    }
  } catch (err) {
    console.error('Error loading packages:', err);
    showToast('Failed to load packages. Please refresh.', 'error');
  }
}

// FILTER & SORT
function applyFilters() {
  let filtered = [...allPackages];
  if (activeFilter !== 'all') {
    filtered = filtered.filter(p => p.category === activeFilter);
  }
  if (activeCountry !== 'all') {
    filtered = filtered.filter(p => p.country === activeCountry);
  }
  switch (activeSort) {
    case 'price-low': filtered.sort((a, b) => a.price - b.price); break;
    case 'price-high': filtered.sort((a, b) => b.price - a.price); break;
    case 'rating': filtered.sort((a, b) => b.rating - a.rating); break;
    case 'duration': filtered.sort((a, b) => a.duration - b.duration); break;
    default: filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }
  renderPackages(filtered);
  document.getElementById('filter-count').textContent = filtered.length + ' package' + (filtered.length !== 1 ? 's' : '') + ' found';
}

// RENDER
function renderPackages(packages) {
  const grid = document.getElementById('packages-grid');
  if (packages.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>No packages found</h3>
        <p>Try adjusting your filters to see more results.</p>
      </div>`;
    return;
  }
  grid.innerHTML = packages.map(pkg => {
    const discount = pkg.originalPrice ? Math.round((1 - pkg.price / pkg.originalPrice) * 100) : 0;
    return `
      <div class="pkg-card" data-id="${pkg.id}">
        <div class="pkg-img-wrap">
          <img src="${pkg.image}" alt="${pkg.title}" loading="lazy" />
          <span class="pkg-badge">${pkg.category}</span>
          ${pkg.featured ? '<span class="pkg-featured">⭐ Featured</span>' : ''}
          ${discount > 0 ? `<span class="pkg-discount">-${discount}%</span>` : ''}
        </div>
        <div class="pkg-body">
          <div class="pkg-meta">
            <span>📍 ${pkg.destination}, ${pkg.country}</span>
            <span>🕒 ${pkg.duration} days</span>
            <span>👥 Max ${pkg.groupSize}</span>
          </div>
          <h3 class="pkg-title">${pkg.title}</h3>
          <p class="pkg-desc">${pkg.description}</p>
          <div class="pkg-highlights">
            ${pkg.highlights.slice(0, 3).map(h => `<span class="pkg-tag">${h}</span>`).join('')}
          </div>
          <div class="pkg-footer">
            <div class="pkg-price-wrap">
              ${pkg.originalPrice ? `<div class="pkg-price-original">KES ${pkg.originalPrice.toLocaleString()}</div>` : ''}
              <div class="pkg-price">KES ${pkg.price.toLocaleString()} <span>/ person</span></div>
            </div>
            <div class="pkg-rating">⭐ ${pkg.rating} <span style="color:var(--muted);font-weight:400;">(${pkg.reviewCount})</span></div>
          </div>
          <button class="btn-book" data-id="${pkg.id}">View & Book →</button>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.btn-book').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pkg = allPackages.find(p => p.id === btn.dataset.id);
      if (pkg) openModal(pkg);
    });
  });
}

// MODAL
function openModal(pkg) {
  const discount = pkg.originalPrice ? Math.round((1 - pkg.price / pkg.originalPrice) * 100) : 0;
  document.getElementById('modal-img').src = pkg.image;
  document.getElementById('modal-img').alt = pkg.title;
  document.getElementById('modal-category').textContent = pkg.category + ' · ' + pkg.country;
  document.getElementById('modal-title').textContent = pkg.title;
  document.getElementById('modal-desc').textContent = pkg.description;
  document.getElementById('modal-meta').innerHTML = `
    <div class="modal-meta-item">📍 ${pkg.destination}, ${pkg.country}</div>
    <div class="modal-meta-item">🕒 ${pkg.duration} days</div>
    <div class="modal-meta-item">👥 Max ${pkg.groupSize} people</div>
    <div class="modal-meta-item">⭐ ${pkg.rating} (${pkg.reviewCount} reviews)</div>
  `;
  document.getElementById('modal-highlights').innerHTML = pkg.highlights.map(h => `<li>${h}</li>`).join('');
  document.getElementById('modal-includes').innerHTML = pkg.includes.map(i => `<li>${i}</li>`).join('');
  document.getElementById('modal-original-price').textContent = pkg.originalPrice ? 'KES ' + pkg.originalPrice.toLocaleString() : '';
  document.getElementById('modal-price').innerHTML = 'KES ' + pkg.price.toLocaleString() + ' <span>/ person</span>';
  document.getElementById('modal-book-btn').onclick = () => {
    window.location.href = 'booking.html?pkg=' + pkg.id;
  };
  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  initReviews(pkg.id, '#modal-reviews');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('modal-close')?.addEventListener('click', closeModal);
document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    applyFilters();
  });
});

document.getElementById('sort-select')?.addEventListener('change', (e) => {
  activeSort = e.target.value;
  applyFilters();
});

document.getElementById('country-select')?.addEventListener('change', (e) => {
  activeCountry = e.target.value;
  applyFilters();
});

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = 'toast ' + type + ' show';
  setTimeout(() => toast.classList.remove('show'), 3200);
}

loadPackages();
'@
[System.IO.File]::WriteAllText("$PWD\frontend\js\destinations.js", $newContent, [System.Text.Encoding]::UTF8)