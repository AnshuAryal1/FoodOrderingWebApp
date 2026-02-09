/* ============================================
   FoodieExpress — Customer Frontend JS v2
   Modern, Feature-rich
   ============================================ */

const API = '';  // same origin
let token = localStorage.getItem('token');
let currentUser = null;
let cart = [];
let menuItems = [];
let categories = [];
let selectedCategory = 'all';
let searchQuery = '';
let vegOnly = false;
let appliedCoupon = null;
let reviewableItemIds = [];
const DELIVERY_FEE = 3.99;

/* ======== INIT ======== */
document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initMobileDrawer();
    initBackToTop();
    initStarInput();
    if (token) loadUser();
    else renderAuthUI();
    loadCategories();
    loadMenu();
    loadFeatured();
    loadTestimonials();
});

/* ======== NAVBAR ======== */
function initNavbar() {
    const nav = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.scrollY > 30);
    });
}

/* ======== MOBILE DRAWER ======== */
function initMobileDrawer() {
    const btn = document.getElementById('mobileMenuBtn');
    const close = document.getElementById('mobileDrawerClose');
    const overlay = document.getElementById('mobileDrawerOverlay');
    if (btn) btn.addEventListener('click', openMobileDrawer);
    if (close) close.addEventListener('click', closeMobileDrawer);
    if (overlay) overlay.addEventListener('click', closeMobileDrawer);
}
function openMobileDrawer() {
    document.getElementById('mobileDrawer').classList.add('open');
    document.getElementById('mobileDrawerOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeMobileDrawer() {
    document.getElementById('mobileDrawer').classList.remove('open');
    document.getElementById('mobileDrawerOverlay').classList.remove('open');
    document.body.style.overflow = '';
}
function handleMobileSearch() {
    const q = document.getElementById('mobileSearchInput').value;
    document.getElementById('searchInput').value = q;
    handleSearch();
}

/* ======== SEARCH ======== */
function handleSearch() {
    searchQuery = document.getElementById('searchInput').value.trim().toLowerCase();
    const clearBtn = document.getElementById('searchClear');
    if (clearBtn) clearBtn.classList.toggle('hidden', searchQuery.length === 0);
    renderMenu();
}
function clearSearch() {
    document.getElementById('searchInput').value = '';
    searchQuery = '';
    const clearBtn = document.getElementById('searchClear');
    if (clearBtn) clearBtn.classList.add('hidden');
    renderMenu();
}

/* ======== BACK TO TOP ======== */
function initBackToTop() {
    const btn = document.getElementById('backToTop');
    window.addEventListener('scroll', () => {
        btn.classList.toggle('visible', window.scrollY > 500);
    });
}

/* ======== STAR RATING INPUT ======== */
function initStarInput() {
    const container = document.getElementById('starInput');
    if (!container) return;
    const stars = container.querySelectorAll('i');
    stars.forEach(star => {
        star.addEventListener('click', () => {
            const rating = parseInt(star.dataset.rating);
            document.getElementById('reviewRating').value = rating;
            stars.forEach(s => {
                s.classList.toggle('active', parseInt(s.dataset.rating) <= rating);
            });
        });
        star.addEventListener('mouseenter', () => {
            const r = parseInt(star.dataset.rating);
            stars.forEach(s => {
                s.classList.toggle('active', parseInt(s.dataset.rating) <= r);
            });
        });
    });
    container.addEventListener('mouseleave', () => {
        const current = parseInt(document.getElementById('reviewRating').value) || 0;
        stars.forEach(s => {
            s.classList.toggle('active', parseInt(s.dataset.rating) <= current);
        });
    });
}

/* ======== AUTH ======== */
async function loadUser() {
    try {
        const res = await fetch(`${API}/api/auth/me`, { headers: authHeaders() });
        if (!res.ok) throw new Error();
        currentUser = await res.json();
        renderAuthUI();
        loadCart();
        loadReviewableItems();
    } catch {
        token = null;
        localStorage.removeItem('token');
        currentUser = null;
        renderAuthUI();
    }
}

function authHeaders() {
    const h = { 'Content-Type': 'application/json' };
    if (token) h['Authorization'] = `Bearer ${token}`;
    return h;
}

function renderAuthUI() {
    const sec = document.getElementById('authSection');
    const mobileSec = document.getElementById('mobileAuthSection');
    if (currentUser) {
        const name = currentUser.name ? currentUser.name.split(' ')[0] : 'User';
        sec.innerHTML = `
            <div class="user-menu">
                <button class="btn-icon" onclick="showOrders()" title="My Orders"><i class="fas fa-receipt"></i></button>
                <span class="user-name">${name}</span>
                <button class="btn-icon" onclick="logout()" title="Sign Out"><i class="fas fa-sign-out-alt"></i></button>
            </div>`;
        if (mobileSec) {
            mobileSec.innerHTML = `
                <p style="font-size:0.88rem;font-weight:600;color:var(--gray-700);margin-bottom:8px;">Hi, ${name}!</p>
                <button class="btn btn-outline btn-sm btn-full" onclick="showOrders(); closeMobileDrawer();" style="margin-bottom:8px"><i class="fas fa-receipt"></i> My Orders</button>
                <button class="btn btn-ghost btn-sm btn-full" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Sign Out</button>`;
        }
    } else {
        sec.innerHTML = `<button class="btn btn-primary btn-sm" onclick="openAuthModal()"><i class="fas fa-user"></i> Sign In</button>`;
        if (mobileSec) {
            mobileSec.innerHTML = `<button class="btn btn-primary btn-sm btn-full" onclick="openAuthModal(); closeMobileDrawer();"><i class="fas fa-user"></i> Sign In</button>`;
        }
    }
}

function openAuthModal() { document.getElementById('authModal').classList.add('open'); showLogin(); }
function closeAuthModal() { document.getElementById('authModal').classList.remove('open'); }
function showLogin() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('authModalTitle').textContent = 'Sign In';
    document.getElementById('authSubtitle').textContent = 'Welcome back! Enter your details';
    document.getElementById('authError').classList.add('hidden');
}
function showRegister() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.remove('hidden');
    document.getElementById('authModalTitle').textContent = 'Create Account';
    document.getElementById('authSubtitle').textContent = 'Join us and start ordering';
    document.getElementById('authError').classList.add('hidden');
}

async function handleLogin(e) {
    e.preventDefault();
    const body = { email: document.getElementById('loginEmail').value, password: document.getElementById('loginPassword').value };
    try {
        const res = await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Login failed');
        token = data.access_token;
        localStorage.setItem('token', token);
        await loadUser();
        closeAuthModal();
        showToast('Welcome back!', 'success');
    } catch (err) {
        const el = document.getElementById('authError');
        el.textContent = err.message;
        el.classList.remove('hidden');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const payload = {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        phone: document.getElementById('regPhone').value || null,
        address: document.getElementById('regAddress').value || null,
    };
    try {
        const res = await fetch(`${API}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Registration failed');
        // Register returns token directly
        token = data.access_token;
        localStorage.setItem('token', token);
        await loadUser();
        closeAuthModal();
        showToast('Account created!', 'success');
    } catch (err) {
        const el = document.getElementById('authError');
        el.textContent = err.message;
        el.classList.remove('hidden');
    }
}

function logout() {
    token = null;
    localStorage.removeItem('token');
    currentUser = null;
    cart = [];
    reviewableItemIds = [];
    renderAuthUI();
    renderCart();
    showToast('Signed out', 'info');
}

/* ======== CATEGORIES ======== */
async function loadCategories() {
    try {
        const res = await fetch(`${API}/api/categories`);
        categories = await res.json();
        renderCategories();
        renderFilterChips();
    } catch { }
}

function renderCategories() {
    const grid = document.getElementById('categoriesGrid');
    grid.innerHTML = categories.map(c => `
        <div class="category-card ${selectedCategory === String(c.id) ? 'active' : ''}" onclick="filterByCategory('${c.id}', null)">
            <img src="${c.image_url || 'https://via.placeholder.com/80?text=' + encodeURIComponent(c.name)}" alt="${c.name}">
            <h4>${c.name}</h4>
        </div>
    `).join('');
}

function renderFilterChips() {
    const cont = document.getElementById('menuFilters');
    const chips = [`<button class="filter-chip ${selectedCategory === 'all' ? 'active' : ''}" onclick="filterByCategory('all', this)"><i class="fas fa-border-all"></i> All</button>`];
    categories.forEach(c => {
        chips.push(`<button class="filter-chip ${selectedCategory === String(c.id) ? 'active' : ''}" onclick="filterByCategory('${c.id}', this)">${c.name}</button>`);
    });
    cont.innerHTML = chips.join('');
}

function filterByCategory(catId, btn) {
    selectedCategory = String(catId);
    renderCategories();
    renderFilterChips();
    renderMenu();
}

/* ======== VEG TOGGLE ======== */
function handleVegToggle() {
    vegOnly = document.getElementById('vegToggle').checked;
    renderMenu();
}

/* ======== MENU ======== */
async function loadMenu() {
    try {
        const res = await fetch(`${API}/api/menu`);
        menuItems = await res.json();
        renderMenu();
        // Update hero count
        const counter = document.getElementById('heroMenuCount');
        if (counter) counter.textContent = menuItems.length + '+';
    } catch { }
}

function renderMenu() {
    let items = [...menuItems];

    // Category filter
    if (selectedCategory !== 'all') {
        items = items.filter(i => String(i.category_id) === selectedCategory);
    }
    // Veg filter
    if (vegOnly) items = items.filter(i => i.is_veg);
    // Search filter
    if (searchQuery) {
        items = items.filter(i =>
            i.name.toLowerCase().includes(searchQuery) ||
            (i.description && i.description.toLowerCase().includes(searchQuery)) ||
            (i.category && i.category.name && i.category.name.toLowerCase().includes(searchQuery))
        );
    }

    const grid = document.getElementById('menuGrid');
    const empty = document.getElementById('emptyMenu');

    if (items.length === 0) {
        grid.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');

    grid.innerHTML = items.map(item => {
        const hasDiscount = item.discount_price && item.discount_price < item.price;
        const price = hasDiscount ? item.discount_price : item.price;
        const badges = [];
        if (item.is_featured) badges.push('<span class="card-badge badge-featured">Featured</span>');
        if (hasDiscount) badges.push(`<span class="card-badge badge-sale">${Math.round((1 - item.discount_price / item.price) * 100)}% OFF</span>`);
        if (item.is_veg) badges.push('<span class="card-badge badge-veg"><i class="fas fa-leaf"></i> Veg</span>');
        else badges.push('<span class="card-badge badge-nonveg">Non-Veg</span>');

        return `<div class="menu-card" onclick="openItemDetail(${item.id})">
            <div class="menu-card-img-wrap">
                <img class="menu-card-img" src="${item.image_url || 'https://via.placeholder.com/400x250?text=' + encodeURIComponent(item.name)}" alt="${item.name}" loading="lazy">
                <div class="menu-card-badges">${badges.join('')}</div>
            </div>
            <div class="menu-card-body">
                <div class="menu-card-top">
                    <h3>${item.name}</h3>
                </div>
                <p class="menu-card-desc">${item.description || ''}</p>
                <div class="menu-card-meta">
                    <span class="meta-star"><i class="fas fa-star"></i> ${item.rating.toFixed(1)}</span>
                    <span class="meta-reviews">(${item.total_reviews})</span>
                    <span><i class="fas fa-clock"></i> ${item.prep_time_minutes}min</span>
                    ${item.calories ? `<span><i class="fas fa-fire"></i> ${item.calories}cal</span>` : ''}
                </div>
                <div class="menu-card-footer">
                    <div class="menu-price">
                        ${hasDiscount ? `<span class="original-price">$${item.price.toFixed(2)}</span>` : ''}
                        $${price.toFixed(2)}
                    </div>
                    <button class="add-cart-btn" onclick="event.stopPropagation(); addToCart(${item.id})"><i class="fas fa-plus"></i> Add</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

/* ======== FEATURED ======== */
async function loadFeatured() {
    try {
        const res = await fetch(`${API}/api/menu`);
        let items = await res.json();
        if (!Array.isArray(items)) items = [];
        items = items.filter(i => i.is_featured);
        const grid = document.getElementById('featuredGrid');
        if (items.length === 0) {
            document.getElementById('featured').style.display = 'none';
            return;
        }
        grid.innerHTML = items.map(item => {
            const hasDiscount = item.discount_price && item.discount_price < item.price;
            const price = hasDiscount ? item.discount_price : item.price;
            return `<div class="featured-card" onclick="openItemDetail(${item.id})" style="cursor:pointer">
                ${hasDiscount ? `<span class="discount-ribbon">${Math.round((1 - item.discount_price / item.price) * 100)}% OFF</span>` : ''}
                <img src="${item.image_url || 'https://via.placeholder.com/400x220?text=' + encodeURIComponent(item.name)}" alt="${item.name}" loading="lazy">
                <div class="featured-card-body">
                    <h3>${item.name}</h3>
                    <p>${item.description || ''}</p>
                    <div class="featured-meta">
                        <span class="star-tag"><i class="fas fa-star"></i> ${item.rating.toFixed(1)}</span>
                        <span>${item.prep_time_minutes}min</span>
                        ${item.calories ? `<span>${item.calories}cal</span>` : ''}
                    </div>
                    <div class="featured-footer">
                        <div class="featured-price">
                            ${hasDiscount ? `<span class="original-price">$${item.price.toFixed(2)}</span>` : ''}
                            $${price.toFixed(2)}
                        </div>
                        <button class="add-cart-btn" onclick="event.stopPropagation(); addToCart(${item.id})"><i class="fas fa-plus"></i> Add</button>
                    </div>
                </div>
            </div>`;
        }).join('');
    } catch {}
}

/* ======== ITEM DETAIL MODAL ======== */
async function openItemDetail(id) {
    const item = menuItems.find(i => i.id === id);
    if (!item) return;
    const hasDiscount = item.discount_price && item.discount_price < item.price;
    const price = hasDiscount ? item.discount_price : item.price;

    // Fetch reviews for this item
    let reviews = [];
    try {
        const res = await fetch(`${API}/api/reviews/item/${id}`);
        if (res.ok) reviews = await res.json();
    } catch {}

    const container = document.getElementById('itemDetailContent');
    container.innerHTML = `
        <img class="item-detail-img" src="${item.image_url || 'https://via.placeholder.com/700x300?text=' + encodeURIComponent(item.name)}" alt="${item.name}">
        <div class="item-detail-body">
            <div class="item-detail-header">
                <h2>${item.name}</h2>
                <span class="item-price">
                    ${hasDiscount ? `<span class="original-price" style="font-size:1rem;">$${item.price.toFixed(2)}</span> ` : ''}
                    $${price.toFixed(2)}
                </span>
            </div>
            <div class="item-detail-badges">
                ${item.is_veg ? '<span class="badge-pill" style="background:#d1fae5;color:#065f46"><i class="fas fa-leaf"></i> Vegetarian</span>' : '<span class="badge-pill" style="background:#fde8e8;color:#991b1b">Non-Vegetarian</span>'}
                ${item.is_featured ? '<span class="badge-pill" style="background:#fff0eb;color:#e55a2b"><i class="fas fa-fire"></i> Featured</span>' : ''}
                <span class="badge-pill"><i class="fas fa-clock"></i> ${item.prep_time_minutes} min</span>
                ${item.calories ? `<span class="badge-pill"><i class="fas fa-fire"></i> ${item.calories} cal</span>` : ''}
                <span class="badge-pill"><i class="fas fa-star" style="color:#f59e0b"></i> ${item.rating.toFixed(1)} (${item.total_reviews} reviews)</span>
            </div>
            <p class="item-detail-desc">${item.description || 'A delicious dish prepared with fresh ingredients.'}</p>
            <div class="item-detail-actions">
                <button class="btn btn-primary" onclick="addToCart(${item.id}); closeItemModal();"><i class="fas fa-cart-plus"></i> Add to Cart — $${price.toFixed(2)}</button>
            </div>
            ${currentUser && reviewableItemIds.includes(item.id) ? `<div class="review-prompt"><i class="fas fa-star"></i> You've tried this! <a href="#" onclick="event.preventDefault(); closeItemModal(); openReviewModal(${item.id}, '${item.name.replace(/'/g, "\\\'")}');">Write a review</a></div>` : ''}
            ${currentUser && !reviewableItemIds.includes(item.id) ? '<div class="review-notice"><i class="fas fa-info-circle"></i> Reviews can be submitted after your order is delivered</div>' : ''}
            <div class="item-reviews-section">
                <h3><i class="fas fa-comments"></i> Reviews (${reviews.length})</h3>
                ${reviews.length === 0 ? '<p class="no-reviews">No reviews yet. Be the first to review!</p>' :
                reviews.map(r => `
                    <div class="review-card">
                        <div class="review-card-header">
                            <span class="review-author">${r.user ? r.user.name : 'Customer'}</span>
                            <span class="review-date">${new Date(r.created_at).toLocaleDateString()}</span>
                        </div>
                        <div class="review-stars">${renderStars(r.rating)}</div>
                        ${r.comment ? `<p class="review-text">${r.comment}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        </div>`;

    document.getElementById('itemModal').classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeItemModal() {
    document.getElementById('itemModal').classList.remove('open');
    document.body.style.overflow = '';
}

function renderStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        html += `<i class="fas fa-star ${i <= rating ? '' : 'empty'}"></i>`;
    }
    return html;
}

/* ======== REVIEWABLE ITEMS ======== */
async function loadReviewableItems() {
    if (!token) { reviewableItemIds = []; return; }
    try {
        const res = await fetch(`${API}/api/reviews/my-reviewable`, { headers: authHeaders() });
        if (res.ok) reviewableItemIds = await res.json();
        else reviewableItemIds = [];
    } catch { reviewableItemIds = []; }
}

/* ======== REVIEW MODAL ======== */
function openReviewModal(itemId, itemName, orderId) {
    if (!currentUser) { openAuthModal(); return; }
    document.getElementById('reviewItemId').value = itemId;
    document.getElementById('reviewOrderId').value = orderId || '';
    document.getElementById('reviewItemName').textContent = itemName;
    document.getElementById('reviewRating').value = 0;
    document.getElementById('reviewComment').value = '';
    // Reset stars
    document.querySelectorAll('#starInput i').forEach(s => s.classList.remove('active'));
    document.getElementById('reviewModal').classList.add('open');
}
function closeReviewModal() {
    document.getElementById('reviewModal').classList.remove('open');
}

async function submitReview(e) {
    e.preventDefault();
    const rating = parseInt(document.getElementById('reviewRating').value);
    if (rating < 1 || rating > 5) { showToast('Please select a rating', 'error'); return; }
    const orderId = document.getElementById('reviewOrderId').value;
    const payload = {
        menu_item_id: parseInt(document.getElementById('reviewItemId').value),
        rating: rating,
        comment: document.getElementById('reviewComment').value.trim() || null,
        order_id: orderId ? parseInt(orderId) : null,
    };
    try {
        const res = await fetch(`${API}/api/reviews`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Failed to submit review');
        showToast('Review submitted! Thank you for your feedback.', 'success');
        closeReviewModal();
        // Refresh menu items to get updated ratings
        await loadMenu();
        await loadTestimonials();
        await loadReviewableItems();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ======== TESTIMONIALS ======== */
async function loadTestimonials() {
    try {
        const res = await fetch(`${API}/api/reviews`);
        if (!res.ok) return;
        let reviews = await res.json();
        // Take top rated reviews (4+ stars), max 6
        reviews = reviews.filter(r => r.rating >= 4).slice(0, 6);
        const grid = document.getElementById('testimonialsGrid');
        if (reviews.length === 0) {
            document.getElementById('testimonials').style.display = 'none';
            return;
        }
        document.getElementById('testimonials').style.display = '';
        grid.innerHTML = reviews.map(r => {
            const name = r.user ? r.user.name : 'Happy Customer';
            const initial = name.charAt(0).toUpperCase();
            const itemName = menuItems.find(m => m.id === r.menu_item_id);
            return `<div class="testimonial-card">
                <div class="testimonial-stars">${renderStars(r.rating)}</div>
                <p class="testimonial-text">"${r.comment || 'Great food and excellent service!'}"</p>
                <div class="testimonial-author">
                    <div class="testimonial-avatar">${initial}</div>
                    <div>
                        <div class="testimonial-name">${name}</div>
                        <div class="testimonial-date">${itemName ? 'on ' + itemName.name + ' • ' : ''}${new Date(r.created_at).toLocaleDateString()}</div>
                    </div>
                </div>
            </div>`;
        }).join('');
    } catch {}
}

/* ======== CART ======== */
async function loadCart() {
    if (!token) return;
    try {
        const res = await fetch(`${API}/api/cart`, { headers: authHeaders() });
        if (!res.ok) throw new Error();
        cart = await res.json();
        renderCart();
    } catch {
        cart = [];
        renderCart();
    }
}

async function addToCart(itemId) {
    if (!token) { openAuthModal(); return; }
    try {
        const res = await fetch(`${API}/api/cart`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ menu_item_id: itemId, quantity: 1 })
        });
        if (!res.ok) {
            const d = await res.json();
            throw new Error(d.detail || 'Failed');
        }
        await loadCart();
        const item = menuItems.find(i => i.id === itemId);
        showToast(`${item ? item.name : 'Item'} added to cart!`, 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function updateCartQty(itemId, qty) {
    if (qty < 1) { removeFromCart(itemId); return; }
    try {
        const res = await fetch(`${API}/api/cart/${itemId}`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ quantity: qty })
        });
        if (!res.ok) throw new Error();
        await loadCart();
    } catch {
        showToast('Failed to update cart', 'error');
    }
}

async function removeFromCart(itemId) {
    try {
        await fetch(`${API}/api/cart/${itemId}`, { method: 'DELETE', headers: authHeaders() });
        await loadCart();
    } catch {
        showToast('Failed to remove item', 'error');
    }
}

function renderCart() {
    const itemsEl = document.getElementById('cartItems');
    const emptyEl = document.getElementById('cartEmpty');
    const footerEl = document.getElementById('cartFooter');
    const badge = document.getElementById('cartBadge');
    const mobileBadge = document.getElementById('mobileCartCount');

    const totalItems = cart.reduce((s, c) => s + c.quantity, 0);
    badge.textContent = totalItems;
    if (mobileBadge) mobileBadge.textContent = totalItems;

    if (cart.length === 0) {
        itemsEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
        footerEl.style.display = 'none';
        return;
    }
    emptyEl.classList.add('hidden');
    footerEl.style.display = '';

    itemsEl.innerHTML = cart.map(c => {
        const item = c.menu_item;
        const price = item.discount_price && item.discount_price < item.price ? item.discount_price : item.price;
        return `<div class="cart-item">
            <img class="cart-item-img" src="${item.image_url || 'https://via.placeholder.com/80?text=' + encodeURIComponent(item.name)}" alt="${item.name}">
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <span class="cart-item-price">$${(price * c.quantity).toFixed(2)}</span>
            </div>
            <div class="cart-item-qty">
                <button class="qty-btn" onclick="updateCartQty(${c.id}, ${c.quantity - 1})">−</button>
                <span>${c.quantity}</span>
                <button class="qty-btn" onclick="updateCartQty(${c.id}, ${c.quantity + 1})">+</button>
            </div>
        </div>`;
    }).join('');

    // Summary
    const subtotal = cart.reduce((s, c) => {
        const p = c.menu_item.discount_price && c.menu_item.discount_price < c.menu_item.price ? c.menu_item.discount_price : c.menu_item.price;
        return s + p * c.quantity;
    }, 0);

    const delivery = subtotal >= 30 ? 0 : DELIVERY_FEE;
    const total = subtotal + delivery;

    document.getElementById('cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cartDelivery').textContent = delivery === 0 ? 'FREE' : `$${delivery.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
}

function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('cartOverlay');
    const isOpen = sidebar.classList.contains('open');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.style.overflow = isOpen ? '' : 'hidden';
}

/* ======== CHECKOUT ======== */
function showCheckout() {
    if (!token) { openAuthModal(); return; }
    if (cart.length === 0) { showToast('Cart is empty', 'error'); return; }
    toggleCart(); // close cart
    appliedCoupon = null;
    document.getElementById('couponCode').value = '';
    document.getElementById('couponMsg').textContent = '';
    if (currentUser && currentUser.address) {
        document.getElementById('checkoutAddress').value = currentUser.address;
    }
    renderCheckoutSummary();
    document.getElementById('checkoutModal').classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeCheckoutModal() {
    document.getElementById('checkoutModal').classList.remove('open');
    document.body.style.overflow = '';
}

function renderCheckoutSummary() {
    const container = document.getElementById('checkoutSummary');
    const subtotal = cart.reduce((s, c) => {
        const p = c.menu_item.discount_price && c.menu_item.discount_price < c.menu_item.price ? c.menu_item.discount_price : c.menu_item.price;
        return s + p * c.quantity;
    }, 0);
    const delivery = subtotal >= 30 ? 0 : DELIVERY_FEE;

    let discount = 0;
    if (appliedCoupon && appliedCoupon.valid) {
        discount = appliedCoupon.discount; // This is a percentage or fixed value...
        // We'll treat it as percentage by default (server returns value only)
        discount = subtotal * (discount / 100);
    }
    const total = Math.max(0, subtotal + delivery - discount);

    let itemsHtml = cart.map(c => {
        const p = c.menu_item.discount_price && c.menu_item.discount_price < c.menu_item.price ? c.menu_item.discount_price : c.menu_item.price;
        return `<div class="checkout-item"><span>${c.menu_item.name} × ${c.quantity}</span><span>$${(p * c.quantity).toFixed(2)}</span></div>`;
    }).join('');

    container.innerHTML = `
        <h3>Order Summary</h3>
        ${itemsHtml}
        <hr class="checkout-divider">
        <div class="checkout-line"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
        <div class="checkout-line"><span>Delivery</span><span>${delivery === 0 ? 'FREE' : '$' + delivery.toFixed(2)}</span></div>
        ${discount > 0 ? `<div class="checkout-line discount-line"><span>Discount</span><span>-$${discount.toFixed(2)}</span></div>` : ''}
        <div class="checkout-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    `;
}

async function applyCoupon() {
    const code = document.getElementById('couponCode').value.trim().toUpperCase();
    if (!code) { showToast('Enter a coupon code', 'error'); return; }
    try {
        const res = await fetch(`${API}/api/coupons/apply`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ code })
        });
        const data = await res.json();
        const msg = document.getElementById('couponMsg');
        if (data.valid) {
            appliedCoupon = data;
            msg.textContent = data.message;
            msg.className = 'coupon-msg success';
            showToast(data.message, 'success');
        } else {
            appliedCoupon = null;
            msg.textContent = data.message;
            msg.className = 'coupon-msg error';
        }
        renderCheckoutSummary();
    } catch {
        showToast('Failed to apply coupon', 'error');
    }
}

async function handleCheckout(e) {
    e.preventDefault();
    const address = document.getElementById('checkoutAddress').value.trim();
    if (!address) { showToast('Please enter a delivery address', 'error'); return; }
    const payload = {
        delivery_address: address,
        payment_method: document.getElementById('paymentMethod').value,
        notes: document.getElementById('orderNotes').value.trim() || null,
        coupon_code: appliedCoupon && appliedCoupon.valid ? document.getElementById('couponCode').value.trim().toUpperCase() : null,
    };
    try {
        const res = await fetch(`${API}/api/orders`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Order failed');
        closeCheckoutModal();
        cart = [];
        renderCart();
        // Show success modal
        document.getElementById('successModal').classList.add('open');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('open');
    document.body.style.overflow = '';
}

/* ======== ORDERS ======== */
function showOrders() {
    if (!token) { openAuthModal(); return; }
    loadOrders();
    document.getElementById('ordersModal').classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeOrdersModal() {
    document.getElementById('ordersModal').classList.remove('open');
    document.body.style.overflow = '';
}

async function loadOrders() {
    try {
        const res = await fetch(`${API}/api/orders`, { headers: authHeaders() });
        if (!res.ok) throw new Error();
        const orders = await res.json();
        const list = document.getElementById('ordersList');
        const empty = document.getElementById('emptyOrders');
        if (orders.length === 0) {
            list.innerHTML = '';
            empty.classList.remove('hidden');
            return;
        }
        empty.classList.add('hidden');
        // Fetch reviewable for accurate button display
        await loadReviewableItems();
        list.innerHTML = orders.map(o => {
            const statusClass = 'status-' + o.status.replace(/ /g, '_').toLowerCase();
            const statusLabel = o.status.replace(/_/g, ' ');
            const steps = ['pending','confirmed','preparing','out_for_delivery','delivered'];
            const currentStep = steps.indexOf(o.status);
            const isCancelled = o.status === 'cancelled';
            const statusIcons = {pending:'fa-clock', confirmed:'fa-check', preparing:'fa-fire', out_for_delivery:'fa-truck', delivered:'fa-check-double', cancelled:'fa-times-circle'};
            return `<div class="order-card">
                <div class="order-card-header">
                    <span class="order-id"><i class="fas fa-receipt" style="color:var(--primary);margin-right:6px"></i>Order #${o.id}</span>
                    <span class="order-status ${statusClass}"><i class="fas ${statusIcons[o.status] || 'fa-circle'}"></i> ${statusLabel}</span>
                </div>
                ${!isCancelled ? `<div class="order-progress">
                    ${steps.map((s, i) => `<div class="progress-step ${i <= currentStep ? 'active' : ''} ${i === currentStep ? 'current' : ''}">
                        <div class="progress-dot"></div>
                        ${i < steps.length - 1 ? '<div class="progress-line"></div>' : ''}
                    </div>`).join('')}
                    <div class="progress-labels">
                        <span>Placed</span><span>Confirmed</span><span>Cooking</span><span>On way</span><span>Delivered</span>
                    </div>
                </div>` : ''}
                <div class="order-items-list">
                    ${o.items.map(it => `<div class="order-line"><span>${it.menu_item.name} × ${it.quantity}</span><span>$${(it.price_at_order * it.quantity).toFixed(2)}</span></div>`).join('')}
                </div>
                <div class="order-breakdown">
                    <div class="order-line-sm"><span>Subtotal</span><span>$${o.total_amount.toFixed(2)}</span></div>
                    <div class="order-line-sm"><span>Delivery</span><span>${o.delivery_fee === 0 ? 'FREE' : '$' + o.delivery_fee.toFixed(2)}</span></div>
                    ${o.discount_amount > 0 ? `<div class="order-line-sm discount"><span>Discount${o.coupon_code ? ' (' + o.coupon_code + ')' : ''}</span><span>-$${o.discount_amount.toFixed(2)}</span></div>` : ''}
                </div>
                <div class="order-card-footer">
                    <span class="order-total">$${o.final_amount.toFixed(2)}</span>
                    <span class="order-date"><i class="fas fa-calendar-alt"></i> ${new Date(o.created_at).toLocaleString()}</span>
                </div>
                ${o.status === 'delivered' ? `<div class="order-actions">
                    ${o.items.map(it => {
                        const canReview = reviewableItemIds.includes(it.menu_item.id);
                        if (canReview) {
                            return `<button class="btn btn-review-action" onclick="closeOrdersModal(); openReviewModal(${it.menu_item.id}, '${it.menu_item.name.replace(/'/g, "\\'") }', ${o.id})"><i class="fas fa-star"></i> Review ${it.menu_item.name}</button>`;
                        } else {
                            return `<span class="review-done-badge"><i class="fas fa-check-circle"></i> ${it.menu_item.name} reviewed</span>`;
                        }
                    }).join('')}
                </div>` : ''}
            </div>`;
        }).join('');
    } catch {
        showToast('Failed to load orders', 'error');
    }
}

/* ======== TOAST ======== */
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
