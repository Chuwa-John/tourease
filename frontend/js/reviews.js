import { db, auth } from './firebase-config.js';
import {
  collection, addDoc, getDocs, query,
  where, orderBy, serverTimestamp, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

let selectedRating = 0;

export async function initReviews(packageId, containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  container.innerHTML = `
    <div class="reviews-section">
      <h3>Guest Reviews</h3>
      <div class="rating-summary" id="rating-summary-${packageId}">
        <div class="rating-big" id="avg-rating-${packageId}">—</div>
        <div>
          <div class="rating-stars-row" id="avg-stars-${packageId}">☆☆☆☆☆</div>
          <div class="rating-count" id="review-count-${packageId}">No reviews yet</div>
        </div>
      </div>
      <div id="review-form-${packageId}"></div>
      <div class="review-list" id="review-list-${packageId}">
        <div class="no-reviews">Loading reviews...</div>
      </div>
    </div>
  `;

  await loadReviews(packageId);
  renderReviewForm(packageId);
}

async function loadReviews(packageId) {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('packageId', '==', packageId),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    const reviews = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    const list = document.getElementById(`review-list-${packageId}`);
    const avgEl = document.getElementById(`avg-rating-${packageId}`);
    const starsEl = document.getElementById(`avg-stars-${packageId}`);
    const countEl = document.getElementById(`review-count-${packageId}`);

    if (reviews.length === 0) {
      list.innerHTML = '<div class="no-reviews">No reviews yet. Be the first to review!</div>';
      return;
    }

    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    avgEl.textContent = avg.toFixed(1);
    starsEl.textContent = renderStars(avg);
    countEl.textContent = `${reviews.length} review${reviews.length !== 1 ? 's' : ''}`;

    list.innerHTML = reviews.map(r => {
      const initials = (r.userName || 'A').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      const date = r.createdAt?.toDate
        ? r.createdAt.toDate().toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';
      return `
        <div class="review-card">
          <div class="review-card-header">
            <div class="reviewer-info">
              <div class="reviewer-avatar">${initials}</div>
              <div>
                <div class="reviewer-name">${r.userName || 'Anonymous'}</div>
                <div class="reviewer-date">${date}</div>
              </div>
            </div>
            <div class="review-stars">${renderStars(r.rating)}</div>
          </div>
          <div class="review-text">${r.text}</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Reviews load error:', err);
  }
}

function renderReviewForm(packageId) {
  const formContainer = document.getElementById(`review-form-${packageId}`);
  if (!formContainer) return;

  const user = auth.currentUser;
  if (!user) {
    formContainer.innerHTML = `
      <div class="review-form-card">
        <p style="color:var(--muted);font-size:0.88rem;">
          <a href="login.html" style="color:var(--earth);">Sign in</a> to leave a review.
        </p>
      </div>`;
    return;
  }

  formContainer.innerHTML = `
    <div class="review-form-card">
      <h4>Write a Review</h4>
      <div class="star-picker" id="star-picker-${packageId}">
        <span data-val="1">★</span>
        <span data-val="2">★</span>
        <span data-val="3">★</span>
        <span data-val="4">★</span>
        <span data-val="5">★</span>
      </div>
      <textarea class="review-textarea" id="review-text-${packageId}" placeholder="Share your experience..."></textarea>
      <button class="btn-review-submit" id="review-submit-${packageId}">Submit Review</button>
    </div>
  `;

  const picker = document.getElementById(`star-picker-${packageId}`);
  picker.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
      selectedRating = parseInt(star.dataset.val);
      picker.querySelectorAll('span').forEach((s, i) => {
        s.classList.toggle('active', i < selectedRating);
      });
    });
  });

  document.getElementById(`review-submit-${packageId}`)?.addEventListener('click', async () => {
    const text = document.getElementById(`review-text-${packageId}`).value.trim();
    if (!selectedRating) { alert('Please select a star rating.'); return; }
    if (!text) { alert('Please write a review.'); return; }

    const btn = document.getElementById(`review-submit-${packageId}`);
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
      await addDoc(collection(db, 'reviews'), {
        packageId,
        userId: user.uid,
        userName: user.displayName || user.email.split('@')[0],
        rating: selectedRating,
        text,
        createdAt: serverTimestamp()
      });
      await loadReviews(packageId);
      renderReviewForm(packageId);
    } catch (err) {
      alert('Failed to submit review. Please try again.');
      btn.disabled = false;
      btn.textContent = 'Submit Review';
    }
  });
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}