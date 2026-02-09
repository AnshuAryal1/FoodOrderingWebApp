/* ============================================
   FoodieExpress Admin Dashboard - JavaScript
   ============================================ */

const API = '';
let TOKEN = null;
let CURRENT_USER = null;
let revenueChart = null;
let analyticsRevenueChart = null;
let orderStatusChart = null;
let categoriesCache = [];

// ==================== AUTH ====================

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';
    try {
        const res = await fetch(`${API}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Login failed');
        if (data.user.role !== 'admin') throw new Error('Admin access only');
        TOKEN = data.access_token;
        CURRENT_USER = data.user;
        localStorage.setItem('admin_token', TOKEN);
        localStorage.setItem('admin_user', JSON.stringify(CURRENT_USER));
        showDashboard();
    } catch (err) {
        errEl.textContent = err.message;
    }
});

function authHeaders() {
    return { 'Authorization': `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
}

async function apiFetch(url, opts = {}) {
    opts.headers = { ...authHeaders(), ...opts.headers };
    const res = await fetch(`${API}${url}`, opts);
    if (res.status === 401) { logout(); throw new Error('Session expired'); }
    return res;
}

function logout() {
    TOKEN = null;
    CURRENT_USER = null;
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
}

document.getElementById('logout-btn').addEventListener('click', logout);

function showDashboard() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('admin-name').textContent = CURRENT_USER.name;
    loadOverview();
}

// Auto-login from stored token
(function initAuth() {
    const saved = localStorage.getItem('admin_token');
    const savedUser = localStorage.getItem('admin_user');
    if (saved && savedUser) {
        TOKEN = saved;
        CURRENT_USER = JSON.parse(savedUser);
        showDashboard();
    }
})();

// ==================== NAVIGATION ====================

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.dataset.page;
        switchPage(page);
    });
});

function switchPage(page) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (navEl) navEl.classList.add('active');

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');

    const titles = {
        overview: 'Overview', orders: 'Orders', menu: 'Menu Items',
        categories: 'Categories', customers: 'Customers', coupons: 'Coupons',
        analytics: 'Analytics', reviews: 'Reviews', activity: 'Activity Log'
    };
    document.getElementById('page-title').textContent = titles[page] || page;

    const loaders = {
        overview: loadOverview, orders: loadOrders, menu: loadMenu,
        categories: loadCategories, customers: loadCustomers, coupons: loadCoupons,
        analytics: loadAnalytics, reviews: loadReviews, activity: loadActivity
    };
    if (loaders[page]) loaders[page]();

    // close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
}

// Mobile toggle
document.getElementById('mobile-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
});

// Refresh button
document.getElementById('refresh-btn').addEventListener('click', () => {
    const active = document.querySelector('.nav-item.active');
    if (active) switchPage(active.dataset.page);
});

// ==================== TOAST ====================

function toast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    const icons = { success: 'check-circle', error: 'exclamation-circle', info: 'info-circle' };
    el.innerHTML = `<i class="fas fa-${icons[type] || icons.info}"></i><span>${msg}</span>`;
    container.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3500);
}

// ==================== MODAL ====================

function openModal(title, bodyHTML) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHTML;
    document.getElementById('modal-overlay').classList.add('show');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('show');
}

document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
});

// ==================== HELPERS ====================

function formatDate(d) {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function shortDate(d) {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function badge(text, cls) {
    return `<span class="badge badge-${cls || text}">${text.replace(/_/g, ' ')}</span>`;
}

function starsHTML(rating) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return '<span class="stars">' +
        '&#9733;'.repeat(full) +
        (half ? '&#9734;' : '') +
        '&#9734;'.repeat(empty) +
        ` ${rating.toFixed(1)}</span>`;
}

// ==================== OVERVIEW ====================

async function loadOverview() {
    try {
        const [dashRes, recentRes, analyticsRes] = await Promise.all([
            apiFetch('/api/admin/dashboard'),
            apiFetch('/api/admin/recent-orders'),
            apiFetch('/api/admin/analytics?days=30')
        ]);

        const stats = await dashRes.json();
        const recent = await recentRes.json();
        const analytics = await analyticsRes.json();

        // Stats
        document.getElementById('stat-orders').textContent = stats.total_orders;
        document.getElementById('stat-revenue').textContent = `$${stats.total_revenue.toFixed(2)}`;
        document.getElementById('stat-customers').textContent = stats.total_customers;
        document.getElementById('stat-pending').textContent = stats.pending_orders;
        document.getElementById('stat-menu').textContent = stats.total_menu_items;
        document.getElementById('stat-avg').textContent = `$${stats.avg_order_value.toFixed(2)}`;
        document.getElementById('pending-badge').textContent = stats.pending_orders;

        // Revenue Chart
        renderRevenueChart(analytics.revenue_chart);

        // Top Items
        const topEl = document.getElementById('top-items-list');
        topEl.innerHTML = analytics.top_items.slice(0, 5).map((it, i) => `
            <div class="top-item">
                <div class="top-item-rank">${i + 1}</div>
                <div class="top-item-info">
                    <div class="top-item-name">${it.name}</div>
                    <div class="top-item-sold">${it.total_sold} sold</div>
                </div>
                <div class="top-item-revenue">$${it.revenue.toFixed(2)}</div>
            </div>
        `).join('');

        // Recent Orders
        const tbody = document.getElementById('recent-orders-body');
        tbody.innerHTML = recent.slice(0, 8).map(o => `
            <tr>
                <td>#${o.id}</td>
                <td>${o.user ? o.user.name : 'N/A'}</td>
                <td>${o.items.length} item(s)</td>
                <td>$${o.final_amount.toFixed(2)}</td>
                <td>${badge(o.status)}</td>
                <td>${shortDate(o.created_at)}</td>
            </tr>
        `).join('');

    } catch (err) {
        console.error('Overview error:', err);
        toast('Failed to load overview', 'error');
    }
}

function renderRevenueChart(data) {
    const ctx = document.getElementById('revenue-chart');
    if (!ctx) return;
    if (revenueChart) revenueChart.destroy();

    revenueChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => shortDate(d.date)),
            datasets: [{
                label: 'Revenue ($)',
                data: data.map(d => d.revenue),
                borderColor: '#6c5ce7',
                backgroundColor: 'rgba(108, 92, 231, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointHoverRadius: 5,
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: '#5a5e72', maxTicksLimit: 10 }, grid: { color: 'rgba(42,45,58,0.5)' } },
                y: { ticks: { color: '#5a5e72', callback: v => '$' + v }, grid: { color: 'rgba(42,45,58,0.5)' }, beginAtZero: true }
            }
        }
    });
}

// ==================== ORDERS ====================

async function loadOrders() {
    const filter = document.getElementById('order-status-filter').value;
    const q = filter ? `?status=${filter}` : '';
    try {
        const res = await apiFetch(`/api/admin/orders${q}`);
        const orders = await res.json();
        const tbody = document.getElementById('orders-body');
        tbody.innerHTML = orders.map(o => `
            <tr>
                <td>#${o.id}</td>
                <td>${o.user ? o.user.name : 'N/A'}</td>
                <td>${o.items.length}</td>
                <td>$${o.total_amount.toFixed(2)}</td>
                <td>$${o.final_amount.toFixed(2)}</td>
                <td>${badge(o.payment_status, o.payment_status === 'paid' ? 'paid' : 'pending')}</td>
                <td>
                    <select class="status-select" onchange="updateOrderStatus(${o.id}, this.value)">
                        ${['pending','confirmed','preparing','out_for_delivery','delivered','cancelled'].map(s =>
                            `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ')}</option>`
                        ).join('')}
                    </select>
                </td>
                <td>${shortDate(o.created_at)}</td>
                <td>
                    <div class="action-group">
                        <button class="action-btn view" onclick="viewOrder(${o.id})" title="View"><i class="fas fa-eye"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        toast('Failed to load orders', 'error');
    }
}

document.getElementById('order-status-filter').addEventListener('change', loadOrders);

async function updateOrderStatus(orderId, status) {
    try {
        const res = await apiFetch(`/api/admin/orders/${orderId}/status`, {
            method: 'PUT', body: JSON.stringify({ status })
        });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast(`Order #${orderId} → ${status.replace(/_/g, ' ')}`);
        loadOrders();
    } catch (err) {
        toast(err.message, 'error');
        loadOrders(); // reset select
    }
}

async function viewOrder(orderId) {
    try {
        const orders = await (await apiFetch('/api/admin/orders')).json();
        const o = orders.find(x => x.id === orderId);
        if (!o) return toast('Order not found', 'error');

        const html = `
            <div class="order-detail-grid">
                <div class="order-detail-item"><label>Order ID</label><span>#${o.id}</span></div>
                <div class="order-detail-item"><label>Customer</label><span>${o.user ? o.user.name : 'N/A'}</span></div>
                <div class="order-detail-item"><label>Status</label><span>${badge(o.status)}</span></div>
                <div class="order-detail-item"><label>Payment</label><span>${badge(o.payment_status, o.payment_status === 'paid' ? 'paid' : 'pending')}</span></div>
                <div class="order-detail-item"><label>Subtotal</label><span>$${o.total_amount.toFixed(2)}</span></div>
                <div class="order-detail-item"><label>Discount</label><span>-$${o.discount_amount.toFixed(2)}</span></div>
                <div class="order-detail-item"><label>Tax</label><span>$${o.tax_amount.toFixed(2)}</span></div>
                <div class="order-detail-item"><label>Delivery Fee</label><span>$${o.delivery_fee.toFixed(2)}</span></div>
                <div class="order-detail-item"><label>Final Total</label><span>$${o.final_amount.toFixed(2)}</span></div>
                <div class="order-detail-item"><label>Coupon</label><span>${o.coupon_code || 'None'}</span></div>
                <div class="order-detail-item"><label>Address</label><span>${o.delivery_address}</span></div>
                <div class="order-detail-item"><label>Date</label><span>${formatDate(o.created_at)}</span></div>
            </div>
            <div class="order-items-list">
                <h4>Items</h4>
                ${o.items.map(it => `
                    <div class="order-item-row">
                        <span>${it.menu_item.name} x${it.quantity}</span>
                        <span>$${(it.price_at_order * it.quantity).toFixed(2)}</span>
                    </div>
                `).join('')}
            </div>
            ${o.notes ? `<div style="margin-top:12px;padding:10px;background:var(--bg-secondary);border-radius:8px;font-size:13px;color:var(--text-secondary)"><strong>Notes:</strong> ${o.notes}</div>` : ''}
        `;
        openModal(`Order #${o.id}`, html);
    } catch (err) {
        toast('Failed to load order', 'error');
    }
}

// ==================== MENU ITEMS ====================

async function loadMenu() {
    try {
        const [menuRes, catRes] = await Promise.all([
            apiFetch('/api/menu/all'),
            apiFetch('/api/categories/all')
        ]);
        const items = await menuRes.json();
        categoriesCache = await catRes.json();

        const tbody = document.getElementById('menu-body');
        tbody.innerHTML = items.map(it => `
            <tr>
                <td>${it.image_url ? `<img src="${it.image_url}" class="menu-img" alt="">` : '<span style="color:var(--text-muted)">No img</span>'}</td>
                <td><strong>${it.name}</strong><br><span style="font-size:11px;color:var(--text-muted)">${it.description ? it.description.substring(0, 40) + '...' : ''}</span></td>
                <td>${it.category ? it.category.name : 'N/A'}</td>
                <td>$${it.price.toFixed(2)}</td>
                <td>${it.discount_price ? `<span style="color:var(--success)">$${it.discount_price.toFixed(2)}</span>` : '-'}</td>
                <td>${starsHTML(it.rating)}</td>
                <td>${badge(it.is_featured ? 'yes' : 'no')}</td>
                <td>${badge(it.is_available ? 'active' : 'inactive')}</td>
                <td>
                    <div class="action-group">
                        <button class="action-btn edit" onclick="editMenuItem(${it.id})" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="action-btn delete" onclick="deleteMenuItem(${it.id})" title="Delete"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        toast('Failed to load menu', 'error');
    }
}

function categoryOptions(selectedId) {
    return categoriesCache.map(c => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.name}</option>`).join('');
}

function menuFormHTML(item = null) {
    const v = item || { name: '', description: '', price: '', discount_price: '', image_url: '', category_id: '', is_veg: false, is_featured: false, prep_time_minutes: 20, calories: '', is_available: true };
    return `
        <form id="menu-form" onsubmit="saveMenuItem(event, ${item ? item.id : 'null'})">
            <div class="form-group"><label>Name</label><input name="name" value="${v.name}" required></div>
            <div class="form-group"><label>Description</label><textarea name="description" rows="2">${v.description || ''}</textarea></div>
            <div class="modal-body form-row" style="padding:0">
                <div class="form-group"><label>Price ($)</label><input name="price" type="number" step="0.01" value="${v.price}" required></div>
                <div class="form-group"><label>Discount Price ($)</label><input name="discount_price" type="number" step="0.01" value="${v.discount_price || ''}"></div>
            </div>
            <div class="form-group"><label>Category</label><select name="category_id" required>${categoryOptions(v.category_id)}</select></div>
            <div class="form-group"><label>Image URL</label><input name="image_url" value="${v.image_url || ''}"></div>
            <div class="modal-body form-row" style="padding:0">
                <div class="form-group"><label>Prep Time (min)</label><input name="prep_time_minutes" type="number" value="${v.prep_time_minutes}"></div>
                <div class="form-group"><label>Calories</label><input name="calories" type="number" value="${v.calories || ''}"></div>
            </div>
            <div style="display:flex;gap:20px;margin-bottom:16px">
                <div class="form-check"><input type="checkbox" name="is_veg" id="m-veg" ${v.is_veg ? 'checked' : ''}><label for="m-veg">Vegetarian</label></div>
                <div class="form-check"><input type="checkbox" name="is_featured" id="m-feat" ${v.is_featured ? 'checked' : ''}><label for="m-feat">Featured</label></div>
                <div class="form-check"><input type="checkbox" name="is_available" id="m-avail" ${v.is_available !== false ? 'checked' : ''}><label for="m-avail">Available</label></div>
            </div>
            <button type="submit" class="btn btn-primary btn-full"><i class="fas fa-save"></i> ${item ? 'Update' : 'Create'} Item</button>
        </form>
    `;
}

function openMenuModal(item = null) {
    if (categoriesCache.length === 0) {
        apiFetch('/api/categories/all').then(r => r.json()).then(cats => {
            categoriesCache = cats;
            openModal(item ? 'Edit Menu Item' : 'Add Menu Item', menuFormHTML(item));
        });
    } else {
        openModal(item ? 'Edit Menu Item' : 'Add Menu Item', menuFormHTML(item));
    }
}

async function editMenuItem(id) {
    try {
        const res = await apiFetch(`/api/menu/${id}`);
        const item = await res.json();
        openMenuModal(item);
    } catch (err) { toast('Failed to load item', 'error'); }
}

async function saveMenuItem(e, id) {
    e.preventDefault();
    const f = e.target;
    const body = {
        name: f.name.value,
        description: f.description.value || null,
        price: parseFloat(f.price.value),
        discount_price: f.discount_price.value ? parseFloat(f.discount_price.value) : null,
        image_url: f.image_url.value || null,
        category_id: parseInt(f.category_id.value),
        is_veg: f.is_veg.checked,
        is_featured: f.is_featured.checked,
        is_available: f.is_available.checked,
        prep_time_minutes: parseInt(f.prep_time_minutes.value) || 20,
        calories: f.calories.value ? parseInt(f.calories.value) : null,
    };
    try {
        const url = id ? `/api/menu/${id}` : '/api/menu';
        const method = id ? 'PUT' : 'POST';
        const res = await apiFetch(url, { method, body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).detail);
        closeModal();
        toast(id ? 'Item updated!' : 'Item created!');
        loadMenu();
    } catch (err) { toast(err.message, 'error'); }
}

async function deleteMenuItem(id) {
    if (!confirm('Delete this menu item?')) return;
    try {
        const res = await apiFetch(`/api/menu/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast('Item deleted');
        loadMenu();
    } catch (err) { toast(err.message, 'error'); }
}

// ==================== CATEGORIES ====================

async function loadCategories() {
    try {
        const res = await apiFetch('/api/categories/all');
        categoriesCache = await res.json();
        const grid = document.getElementById('categories-grid');
        grid.innerHTML = categoriesCache.map(c => `
            <div class="category-card">
                ${c.image_url ? `<img src="${c.image_url}" class="category-img" alt="">` : '<div class="category-img" style="background:var(--accent-light);display:flex;align-items:center;justify-content:center"><i class="fas fa-tags" style="color:var(--accent)"></i></div>'}
                <div class="category-info">
                    <h4>${c.name} ${badge(c.is_active ? 'active' : 'inactive')}</h4>
                    <p>${c.description || 'No description'}</p>
                </div>
                <div class="category-actions">
                    <button class="action-btn edit" onclick="editCategory(${c.id})" title="Edit"><i class="fas fa-edit"></i></button>
                    <button class="action-btn delete" onclick="deleteCategory(${c.id})" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');
    } catch (err) { toast('Failed to load categories', 'error'); }
}

function categoryFormHTML(cat = null) {
    const v = cat || { name: '', description: '', image_url: '', sort_order: 0, is_active: true };
    return `
        <form id="cat-form" onsubmit="saveCategory(event, ${cat ? cat.id : 'null'})">
            <div class="form-group"><label>Name</label><input name="name" value="${v.name}" required></div>
            <div class="form-group"><label>Description</label><textarea name="description" rows="2">${v.description || ''}</textarea></div>
            <div class="form-group"><label>Image URL</label><input name="image_url" value="${v.image_url || ''}"></div>
            <div class="form-group"><label>Sort Order</label><input name="sort_order" type="number" value="${v.sort_order}"></div>
            <div class="form-check" style="margin-bottom:16px"><input type="checkbox" name="is_active" id="c-active" ${v.is_active !== false ? 'checked' : ''}><label for="c-active">Active</label></div>
            <button type="submit" class="btn btn-primary btn-full"><i class="fas fa-save"></i> ${cat ? 'Update' : 'Create'} Category</button>
        </form>
    `;
}

function openCategoryModal(cat = null) {
    openModal(cat ? 'Edit Category' : 'Add Category', categoryFormHTML(cat));
}

async function editCategory(id) {
    const cat = categoriesCache.find(c => c.id === id);
    if (cat) openCategoryModal(cat);
}

async function saveCategory(e, id) {
    e.preventDefault();
    const f = e.target;
    const body = {
        name: f.name.value,
        description: f.description.value || null,
        image_url: f.image_url.value || null,
        sort_order: parseInt(f.sort_order.value) || 0,
        is_active: f.is_active.checked,
    };
    try {
        const url = id ? `/api/categories/${id}` : '/api/categories';
        const method = id ? 'PUT' : 'POST';
        const res = await apiFetch(url, { method, body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).detail);
        closeModal();
        toast(id ? 'Category updated!' : 'Category created!');
        loadCategories();
    } catch (err) { toast(err.message, 'error'); }
}

async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;
    try {
        const res = await apiFetch(`/api/categories/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast('Category deleted');
        loadCategories();
    } catch (err) { toast(err.message, 'error'); }
}

// ==================== CUSTOMERS ====================

async function loadCustomers() {
    try {
        const res = await apiFetch('/api/admin/users');
        const users = await res.json();
        const tbody = document.getElementById('customers-body');
        tbody.innerHTML = users.map(u => `
            <tr>
                <td><strong>${u.name}</strong></td>
                <td>${u.email}</td>
                <td>${u.phone || '-'}</td>
                <td>${badge(u.role)}</td>
                <td>${badge(u.is_active ? 'active' : 'inactive')}</td>
                <td>${shortDate(u.created_at)}</td>
                <td>
                    <div class="action-group">
                        <button class="action-btn edit" onclick="editCustomer(${u.id})" title="Edit"><i class="fas fa-edit"></i></button>
                        ${u.role !== 'admin' ? `<button class="action-btn delete" onclick="deleteCustomer(${u.id})" title="Delete"><i class="fas fa-trash"></i></button>` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) { toast('Failed to load customers', 'error'); }
}

async function editCustomer(id) {
    try {
        const res = await apiFetch(`/api/admin/users/${id}`);
        const u = await res.json();
        const html = `
            <form id="user-form" onsubmit="saveCustomer(event, ${id})">
                <div class="form-group"><label>Name</label><input name="name" value="${u.name}" required></div>
                <div class="form-group"><label>Phone</label><input name="phone" value="${u.phone || ''}"></div>
                <div class="form-group"><label>Address</label><textarea name="address" rows="2">${u.address || ''}</textarea></div>
                <div class="form-group"><label>Role</label>
                    <select name="role"><option value="customer" ${u.role==='customer'?'selected':''}>Customer</option><option value="admin" ${u.role==='admin'?'selected':''}>Admin</option></select>
                </div>
                <div class="form-check" style="margin-bottom:16px"><input type="checkbox" name="is_active" id="u-active" ${u.is_active ? 'checked' : ''}><label for="u-active">Active</label></div>
                <button type="submit" class="btn btn-primary btn-full"><i class="fas fa-save"></i> Update User</button>
            </form>
        `;
        openModal('Edit User', html);
    } catch (err) { toast('Failed to load user', 'error'); }
}

async function saveCustomer(e, id) {
    e.preventDefault();
    const f = e.target;
    const body = {
        name: f.name.value,
        phone: f.phone.value || null,
        address: f.address.value || null,
        role: f.role.value,
        is_active: f.is_active.checked,
    };
    try {
        const res = await apiFetch(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).detail);
        closeModal();
        toast('User updated!');
        loadCustomers();
    } catch (err) { toast(err.message, 'error'); }
}

async function deleteCustomer(id) {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    try {
        const res = await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast('User deleted');
        loadCustomers();
    } catch (err) { toast(err.message, 'error'); }
}

// ==================== COUPONS ====================

async function loadCoupons() {
    try {
        const res = await apiFetch('/api/coupons');
        const coupons = await res.json();
        const tbody = document.getElementById('coupons-body');
        tbody.innerHTML = coupons.map(c => `
            <tr>
                <td><strong style="font-family:monospace;letter-spacing:1px">${c.code}</strong></td>
                <td>${c.description || '-'}</td>
                <td>${badge(c.discount_type)}</td>
                <td>${c.discount_type === 'percentage' ? c.discount_value + '%' : '$' + c.discount_value.toFixed(2)}</td>
                <td>$${c.min_order_amount.toFixed(2)}</td>
                <td>${c.used_count}${c.usage_limit ? '/' + c.usage_limit : '/∞'}</td>
                <td>${badge(c.is_active ? 'active' : 'inactive')}</td>
                <td>
                    <div class="action-group">
                        <button class="action-btn edit" onclick="editCoupon(${c.id})" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="action-btn delete" onclick="deleteCoupon(${c.id})" title="Delete"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) { toast('Failed to load coupons', 'error'); }
}

let couponsCache = [];

function couponFormHTML(c = null) {
    const v = c || { code: '', description: '', discount_type: 'percentage', discount_value: '', min_order_amount: 0, max_discount: '', usage_limit: '', is_active: true, valid_from: '', valid_until: '' };
    return `
        <form id="coupon-form" onsubmit="saveCoupon(event, ${c ? c.id : 'null'})">
            <div class="form-group"><label>Code</label><input name="code" value="${v.code}" required style="text-transform:uppercase;font-family:monospace;letter-spacing:1px"></div>
            <div class="form-group"><label>Description</label><input name="description" value="${v.description || ''}"></div>
            <div class="modal-body form-row" style="padding:0">
                <div class="form-group"><label>Type</label>
                    <select name="discount_type"><option value="percentage" ${v.discount_type==='percentage'?'selected':''}>Percentage (%)</option><option value="flat" ${v.discount_type==='flat'?'selected':''}>Flat ($)</option></select>
                </div>
                <div class="form-group"><label>Value</label><input name="discount_value" type="number" step="0.01" value="${v.discount_value}" required></div>
            </div>
            <div class="modal-body form-row" style="padding:0">
                <div class="form-group"><label>Min Order ($)</label><input name="min_order_amount" type="number" step="0.01" value="${v.min_order_amount}"></div>
                <div class="form-group"><label>Max Discount ($)</label><input name="max_discount" type="number" step="0.01" value="${v.max_discount || ''}"></div>
            </div>
            <div class="form-group"><label>Usage Limit (empty = unlimited)</label><input name="usage_limit" type="number" value="${v.usage_limit || ''}"></div>
            <div class="modal-body form-row" style="padding:0">
                <div class="form-group"><label>Valid From</label><input name="valid_from" type="datetime-local" value="${v.valid_from ? v.valid_from.slice(0,16) : ''}"></div>
                <div class="form-group"><label>Valid Until</label><input name="valid_until" type="datetime-local" value="${v.valid_until ? v.valid_until.slice(0,16) : ''}"></div>
            </div>
            <div class="form-check" style="margin-bottom:16px"><input type="checkbox" name="is_active" id="cp-active" ${v.is_active !== false ? 'checked' : ''}><label for="cp-active">Active</label></div>
            <button type="submit" class="btn btn-primary btn-full"><i class="fas fa-save"></i> ${c ? 'Update' : 'Create'} Coupon</button>
        </form>
    `;
}

function openCouponModal(c = null) {
    openModal(c ? 'Edit Coupon' : 'Create Coupon', couponFormHTML(c));
}

async function editCoupon(id) {
    try {
        const res = await apiFetch(`/api/coupons/${id}`);
        const c = await res.json();
        openCouponModal(c);
    } catch (err) { toast('Failed to load coupon', 'error'); }
}

async function saveCoupon(e, id) {
    e.preventDefault();
    const f = e.target;
    const body = {
        code: f.code.value.toUpperCase(),
        description: f.description.value || null,
        discount_type: f.discount_type.value,
        discount_value: parseFloat(f.discount_value.value),
        min_order_amount: parseFloat(f.min_order_amount.value) || 0,
        max_discount: f.max_discount.value ? parseFloat(f.max_discount.value) : null,
        usage_limit: f.usage_limit.value ? parseInt(f.usage_limit.value) : null,
        is_active: f.is_active.checked,
        valid_from: f.valid_from.value ? new Date(f.valid_from.value).toISOString() : null,
        valid_until: f.valid_until.value ? new Date(f.valid_until.value).toISOString() : null,
    };
    try {
        const url = id ? `/api/coupons/${id}` : '/api/coupons';
        const method = id ? 'PUT' : 'POST';
        const res = await apiFetch(url, { method, body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).detail);
        closeModal();
        toast(id ? 'Coupon updated!' : 'Coupon created!');
        loadCoupons();
    } catch (err) { toast(err.message, 'error'); }
}

async function deleteCoupon(id) {
    if (!confirm('Delete this coupon?')) return;
    try {
        const res = await apiFetch(`/api/coupons/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast('Coupon deleted');
        loadCoupons();
    } catch (err) { toast(err.message, 'error'); }
}

// ==================== ANALYTICS ====================

async function loadAnalytics() {
    const days = document.getElementById('analytics-days').value;
    try {
        const [analyticsRes, dashRes] = await Promise.all([
            apiFetch(`/api/admin/analytics?days=${days}`),
            apiFetch('/api/admin/dashboard')
        ]);
        const data = await analyticsRes.json();
        const stats = await dashRes.json();

        // Revenue trend chart
        const ctx1 = document.getElementById('analytics-revenue-chart');
        if (analyticsRevenueChart) analyticsRevenueChart.destroy();
        analyticsRevenueChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: data.revenue_chart.map(d => shortDate(d.date)),
                datasets: [{
                    label: 'Revenue ($)',
                    data: data.revenue_chart.map(d => d.revenue),
                    borderColor: '#6c5ce7',
                    backgroundColor: 'rgba(108, 92, 231, 0.1)',
                    fill: true, tension: 0.4, pointRadius: 2, borderWidth: 2,
                }, {
                    label: 'Orders',
                    data: data.revenue_chart.map(d => d.orders),
                    borderColor: '#00b894',
                    backgroundColor: 'rgba(0, 184, 148, 0.1)',
                    fill: false, tension: 0.4, pointRadius: 2, borderWidth: 2,
                    yAxisID: 'y1',
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#8b8fa3' } } },
                scales: {
                    x: { ticks: { color: '#5a5e72', maxTicksLimit: 10 }, grid: { color: 'rgba(42,45,58,0.5)' } },
                    y: { ticks: { color: '#5a5e72', callback: v => '$' + v }, grid: { color: 'rgba(42,45,58,0.5)' }, beginAtZero: true, position: 'left' },
                    y1: { ticks: { color: '#5a5e72' }, grid: { display: false }, beginAtZero: true, position: 'right' },
                }
            }
        });

        // Order status pie chart
        const ctx2 = document.getElementById('order-status-chart');
        if (orderStatusChart) orderStatusChart.destroy();
        const colors = { pending: '#fdcb6e', confirmed: '#74b9ff', preparing: '#6c5ce7', out_for_delivery: '#00ced1', delivered: '#00b894', cancelled: '#e17055' };
        orderStatusChart = new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: data.order_status_breakdown.map(s => s.status.replace(/_/g, ' ')),
                datasets: [{
                    data: data.order_status_breakdown.map(s => s.count),
                    backgroundColor: data.order_status_breakdown.map(s => colors[s.status] || '#5a5e72'),
                    borderWidth: 0,
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: '#8b8fa3', padding: 16 } },
                }
            }
        });

        // Top items table
        const topTbody = document.getElementById('analytics-top-items');
        topTbody.innerHTML = data.top_items.map((it, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${it.name}</td>
                <td>${it.total_sold}</td>
                <td>$${it.revenue.toFixed(2)}</td>
            </tr>
        `).join('');

        // Key metrics
        document.getElementById('repeat-rate').textContent = data.repeat_customer_rate.toFixed(1) + '%';
        document.getElementById('orders-today-metric').textContent = stats.orders_today;
        document.getElementById('revenue-today-metric').textContent = '$' + stats.revenue_today.toFixed(2);
        document.getElementById('delivered-metric').textContent = stats.delivered_orders;

    } catch (err) {
        console.error('Analytics error:', err);
        toast('Failed to load analytics', 'error');
    }
}

// ==================== REVIEWS ====================

async function loadReviews() {
    try {
        const res = await apiFetch('/api/admin/reviews');
        const reviews = await res.json();
        const tbody = document.getElementById('reviews-body');
        tbody.innerHTML = reviews.length ? reviews.map(r => `
            <tr>
                <td>${r.user ? r.user.name : 'User #' + r.user_id}</td>
                <td>${starsHTML(r.rating)}</td>
                <td>${r.comment || '<span style="color:var(--text-muted)">No comment</span>'}</td>
                <td>${shortDate(r.created_at)}</td>
                <td>
                    <button class="action-btn delete" onclick="deleteReview(${r.id})" title="Delete"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted)">No reviews yet</td></tr>';
    } catch (err) { toast('Failed to load reviews', 'error'); }
}

async function deleteReview(id) {
    if (!confirm('Delete this review?')) return;
    try {
        const res = await apiFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).detail);
        toast('Review deleted');
        loadReviews();
    } catch (err) { toast(err.message, 'error'); }
}

// ==================== ACTIVITY LOG ====================

async function loadActivity() {
    try {
        const res = await apiFetch('/api/admin/activity-logs');
        const logs = await res.json();
        const tbody = document.getElementById('activity-body');
        tbody.innerHTML = logs.length ? logs.map(l => `
            <tr>
                <td><strong>${l.action.replace(/_/g, ' ')}</strong></td>
                <td>${l.details || '-'}</td>
                <td>${formatDate(l.created_at)}</td>
            </tr>
        `).join('') : '<tr><td colspan="3" style="text-align:center;padding:24px;color:var(--text-muted)">No activity logs</td></tr>';
    } catch (err) { toast('Failed to load activity logs', 'error'); }
}
