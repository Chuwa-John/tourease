import { auth } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// NAV SCROLL
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar?.classList.toggle('scrolled', window.scrollY > 60);
});

// HAMBURGER
document.getElementById('hamburger')?.addEventListener('click', () => {
  document.querySelector('.nav-links')?.classList.toggle('open');
});

// AUTH STATE — update navbar buttons
onAuthStateChanged(auth, (user) => {
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;
  if (user) {
    navActions.innerHTML = `
      <a href="dashboard.html" class="btn btn-outline">My Trips</a>
      <button class="btn btn-primary" id="signout-btn">Sign Out</button>
    `;
    document.getElementById('signout-btn')?.addEventListener('click', () => {
      signOut(auth).then(() => showToast('Signed out successfully', 'success'));
    });
  } else {
    navActions.innerHTML = `
      <a href="login.html" class="btn btn-outline">Sign In</a>
      <a href="register.html" class="btn btn-primary">Get Started</a>
    `;
  }
});

// DESTINATIONS
const sampleDestinations = [
  { name: "Maasai Mara", country: "Kenya", tag: "Safari", img: "https://images.unsplash.com/photo-1546268060-2592ff93ee24?w=600&q=80", packages: 12 },
  { name: "Zanzibar", country: "Tanzania", tag: "Beach", img: "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=600&q=80", packages: 8 },
  { name: "Serengeti", country: "Tanzania", tag: "Safari", img: "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=600&q=80", packages: 10 },
  { name: "Cape Town", country: "South Africa", tag: "Adventure", img: "https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=600&q=80", packages: 6 },
  { name: "Bwindi Forest", country: "Uganda", tag: "Wildlife", img: "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=600&q=80", packages: 4 },
  { name: "Victoria Falls", country: "Zambia", tag: "Adventure", img: "https://images.unsplash.com/photo-1590523278191-995cbcda646b?w=600&q=80", packages: 5 },
];

function renderDestinations(data) {
  const grid = document.getElementById('dest-grid');
  if (!grid) return;
  grid.innerHTML = data.map(d => `
    <div class="dest-card">
      <img src="${d.img}" alt="${d.name}" loading="lazy" />
      <div class="dest-card-overlay"></div>
      <span class="dest-tag">${d.tag}</span>
      <div class="dest-card-info">
        <h3>${d.name}</h3>
        <p>📍 ${d.country} &nbsp;·&nbsp; ${d.packages} packages</p>
      </div>
    </div>
  `).join('');
}

renderDestinations(sampleDestinations);

// SEARCH
function handleSearch() {  const dest = document.getElementById('search-dest')?.value.trim().toLowerCase();  const cat = document.getElementById('search-cat')?.value;  const params = new URLSearchParams();  if (dest) params.set('dest', dest);  if (cat && cat !== 'all') params.set('cat', cat);  window.location.href = `destinations.html?${params.toString()}`;}

// SEARCH BUTTON
document.getElementById('search-btn')?.addEventListener('click', handleSearch);

// TOAST
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// Set min date
const dateInput = document.getElementById('search-date');
if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];

window.showToast = showToast;