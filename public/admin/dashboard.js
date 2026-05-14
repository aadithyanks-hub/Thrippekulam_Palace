// Admin Dashboard JS
const token = localStorage.getItem('tp_token');
if (!token || localStorage.getItem('tp_role') !== 'admin') window.location.href = '/';

let salesChart, categoryChart, profitChart;
let allCategories = [];

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dateDisplay').textContent = new Date().toLocaleDateString('en-IN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    const socket = connectSocket();
    if (socket) {
        socket.emit('join:admin');
        socket.on('order:new', () => { loadDashboard(); showToast('🔔 New order received!', 'info'); });
        socket.on('order:cancelled', (data) => {
            loadDashboard();
            showToast(`❌ ${data.message}`, 'error', 10000); // 10 second duration for visibility
        });
    }
    loadDashboard();
});

async function loadDashboard() {
    try {
        const [today, daily, popular, lowStock, profitData] = await Promise.all([
            api('/analytics/today'), api('/analytics/daily?days=7'),
            api('/analytics/popular?days=7'), api('/stock/low'),
            api('/analytics/profit-loss?days=7')
        ]);
        renderStats(today);
        renderSalesChart(daily);
        renderCategoryChart(profitData.categories);
        renderPopular(popular);
        renderLowStock(lowStock);
        renderProfitChart(profitData.daily);
    } catch (err) { showToast('Failed to load dashboard: ' + err.message, 'error'); }
}

function renderStats(data) {
    document.getElementById('statSales').textContent = formatCurrency(data.total_sales);
    document.getElementById('statOrders').textContent = data.total_orders;
    document.getElementById('statCustomers').textContent = data.total_customers;
    document.getElementById('statAvg').textContent = formatCurrency(data.avg_order_value);
    const changeEl = document.getElementById('statSalesChange');
    const change = data.sales_change;
    changeEl.className = `stat-change ${change >= 0 ? 'positive' : 'negative'}`;
    changeEl.textContent = `${change >= 0 ? '↑' : '↓'} ${Math.abs(change)}% vs yesterday`;
}

function renderSalesChart(data) {
    const ctx = document.getElementById('salesChart').getContext('2d');
    if (salesChart) salesChart.destroy();
    salesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })),
            datasets: [{
                label: 'Sales (₹)', data: data.map(d => d.total_sales),
                backgroundColor: 'rgba(212, 160, 23, 0.3)', borderColor: '#D4A017',
                borderWidth: 2, borderRadius: 8, barPercentage: 0.6
            }]
        },
        options: {
            responsive: true, plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6B6B75', callback: v => '₹' + v.toLocaleString() } },
                x: { grid: { display: false }, ticks: { color: '#6B6B75' } }
            }
        }
    });
}

function renderCategoryChart(data) {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    if (categoryChart) categoryChart.destroy();
    const colors = ['#D4A017','#FFD700','#B8860B','#F0C040','#C7A600','#E6C200','#FFE44D'];
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(d => d.category),
            datasets: [{ data: data.map(d => d.revenue), backgroundColor: colors.slice(0, data.length), borderWidth: 0 }]
        },
        options: {
            responsive: true, cutout: '65%',
            plugins: { legend: { position: 'bottom', labels: { color: '#A0A0A8', padding: 12, usePointStyle: true } } }
        }
    });
}

function renderPopular(items) {
    const el = document.getElementById('popularItems');
    if (items.length === 0) { el.innerHTML = '<div class="empty-state"><p>No data yet</p></div>'; return; }
    el.innerHTML = items.slice(0, 5).map((item, i) => `
        <div class="popular-item">
            <div class="popular-rank ${i < 3 ? 'top' : ''}">${i + 1}</div>
            <div class="popular-info">
                <div class="popular-name">${item.name}</div>
                <div class="popular-meta">${item.category_name} • ${formatCurrency(item.total_revenue)}</div>
            </div>
            <div class="popular-count">${item.total_ordered} sold</div>
        </div>`).join('');
}

function renderLowStock(items) {
    const el = document.getElementById('lowStockAlerts');
    if (items.length === 0) { el.innerHTML = '<div class="empty-state"><div class="empty-icon">✅</div><p>All items stocked</p></div>'; return; }
    el.innerHTML = items.map(s => `
        <div class="low-stock-item">
            <div><div class="low-stock-name">${s.item_name}</div>
            <div style="font-size:0.75rem; color:var(--text-muted)">${s.category_name}</div></div>
            <span class="low-stock-qty ${s.quantity <= 0 ? 'critical' : 'warning'}">${Math.round(s.quantity)} ${s.unit}</span>
        </div>`).join('');
}

function renderProfitChart(data) {
    const ctx = document.getElementById('profitChart').getContext('2d');
    if (profitChart) profitChart.destroy();
    profitChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })),
            datasets: [
                { label: 'Revenue', data: data.map(d => d.revenue), borderColor: '#D4A017', backgroundColor: 'rgba(212,160,23,0.1)', fill: true, tension: 0.4, pointRadius: 4 },
                { label: 'Cost', data: data.map(d => d.cost), borderColor: '#F44336', backgroundColor: 'rgba(244,67,54,0.1)', fill: true, tension: 0.4, pointRadius: 4 },
                { label: 'Profit', data: data.map(d => d.profit), borderColor: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.4, pointRadius: 4 }
            ]
        },
        options: {
            responsive: true,
            plugins: { legend: { labels: { color: '#A0A0A8', usePointStyle: true } } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6B6B75', callback: v => '₹' + v.toLocaleString() } },
                x: { grid: { display: false }, ticks: { color: '#6B6B75' } }
            }
        }
    });
}

// Page Navigation
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    if (page === 'orders') loadOrderHistory();
    if (page === 'menu') loadMenuManage();
    if (page === 'tables') loadTables();
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// Orders History
async function loadOrderHistory() {
    try {
        const today = new Date().toISOString().slice(0, 10);
        const orders = await api(`/orders/history?date=${today}`);
        document.getElementById('ordersBody').innerHTML = orders.map(o => `
            <tr>
                <td style="font-weight:600;color:var(--primary-light)">#${o.order_number}</td>
                <td>Table ${o.table_number} (${o.zone})</td>
                <td>${o.items.map(i => `${i.quantity}× ${i.item_name}`).join(', ')}</td>
                <td style="font-weight:600">${formatCurrency(o.total_amount)}</td>
                <td><span class="badge badge-${o.status === 'served' ? 'success' : o.status === 'cancelled' ? 'danger' : 'warning'}">${o.status}</span></td>
                <td style="color:var(--text-muted)">${timeAgo(o.created_at)}</td>
            </tr>`).join('') || '<tr><td colspan="6" class="empty-state">No orders today</td></tr>';
    } catch (err) { showToast('Failed to load orders', 'error'); }
}

// Menu Management
async function loadMenuManage() {
    try {
        const [menu, cats] = await Promise.all([api('/menu'), api('/menu/categories/all')]);
        allCategories = cats;
        const grid = document.getElementById('menuManageGrid');
        let html = '';
        menu.forEach(cat => {
            cat.items.forEach(item => {
                html += `
                <div class="menu-card">
                    <div class="menu-card-head">
                        <div>
                            <div class="menu-card-name">${item.is_veg ? '🟢' : '🔴'} ${item.name}</div>
                            <div class="menu-card-cat">${cat.icon} ${cat.name}</div>
                        </div>
                        <div class="menu-card-price">${formatCurrency(item.is_in_offer && item.offer_price ? item.offer_price : item.price)}</div>
                    </div>
                    <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:6px">${item.description || ''}</p>
                    <div style="display:flex; gap:4px; flex-wrap:wrap">
                        ${item.is_special ? '<span class="badge badge-danger">Special</span>' : ''}
                        ${item.is_in_offer ? '<span class="badge badge-accent">Offer</span>' : ''}
                        ${!item.is_available ? '<span class="badge badge-warning">Unavailable</span>' : ''}
                    </div>
                    <div class="menu-card-actions">
                        <button class="btn btn-secondary btn-sm" onclick='editItem(${JSON.stringify(item).replace(/'/g, "\\'")})'>✏️ Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteItem(${item.id})">🗑️</button>
                    </div>
                </div>`;
            });
        });
        grid.innerHTML = html || '<div class="empty-state"><p>No menu items</p></div>';
    } catch (err) { showToast('Failed to load menu', 'error'); }
}

function openAddItemModal() {
    document.getElementById('itemModalTitle').textContent = 'Add Menu Item';
    document.getElementById('editItemId').value = '';
    document.getElementById('itemForm').reset();
    populateCategorySelect();
    document.getElementById('itemModal').classList.add('active');
}

function editItem(item) {
    document.getElementById('itemModalTitle').textContent = 'Edit Menu Item';
    document.getElementById('editItemId').value = item.id;
    document.getElementById('itemName').value = item.name;
    document.getElementById('itemPrice').value = item.price;
    document.getElementById('itemCost').value = item.cost_price || 0;
    document.getElementById('itemDesc').value = item.description || '';
    document.getElementById('itemOfferPrice').value = item.offer_price || '';
    document.getElementById('itemVeg').checked = item.is_veg;
    document.getElementById('itemSpecial').checked = item.is_special;
    document.getElementById('itemOffer').checked = item.is_in_offer;
    populateCategorySelect(item.category_id);
    document.getElementById('itemModal').classList.add('active');
}

function populateCategorySelect(selectedId) {
    const sel = document.getElementById('itemCategory');
    sel.innerHTML = allCategories.map(c => `<option value="${c.id}" ${c.id == selectedId ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('');
}

function closeItemModal() { document.getElementById('itemModal').classList.remove('active'); }

async function saveItem(e) {
    e.preventDefault();
    const id = document.getElementById('editItemId').value;
    const body = {
        name: document.getElementById('itemName').value,
        price: parseFloat(document.getElementById('itemPrice').value),
        cost_price: parseFloat(document.getElementById('itemCost').value) || 0,
        category_id: parseInt(document.getElementById('itemCategory').value),
        description: document.getElementById('itemDesc').value,
        offer_price: parseFloat(document.getElementById('itemOfferPrice').value) || null,
        is_veg: document.getElementById('itemVeg').checked ? 1 : 0,
        is_special: document.getElementById('itemSpecial').checked ? 1 : 0,
        is_in_offer: document.getElementById('itemOffer').checked ? 1 : 0,
    };
    try {
        if (id) { await api(`/menu/${id}`, { method: 'PUT', body: JSON.stringify(body) }); }
        else { await api('/menu', { method: 'POST', body: JSON.stringify(body) }); }
        closeItemModal(); loadMenuManage();
        showToast(id ? 'Item updated!' : 'Item added!', 'success');
    } catch (err) { showToast(err.message, 'error'); }
}

async function deleteItem(id) {
    if (!confirm('Delete this item?')) return;
    try { await api(`/menu/${id}`, { method: 'DELETE' }); loadMenuManage(); showToast('Item deleted', 'success'); }
    catch (err) { showToast(err.message, 'error'); }
}

// Tables & QR
async function loadTables() {
    try {
        const tables = await api('/tables');
        document.getElementById('tablesGrid').innerHTML = tables.map(t => `
            <div class="table-card">
                <div class="table-num">${t.table_number}</div>
                <div class="table-zone">${t.zone} Cabin • ${t.capacity} seats</div>
                <span class="badge ${t.is_occupied ? 'badge-danger' : 'badge-success'}">${t.is_occupied ? 'Occupied' : 'Available'}</span>
                <div class="qr-container" id="qr-${t.id}"><span class="spinner"></span></div>
                <button class="btn btn-primary btn-sm btn-full" onclick="genQR(${t.id})" style="margin-top:10px">Generate QR</button>
            </div>`).join('');
        tables.forEach(t => genQR(t.id));
    } catch (err) { showToast('Failed to load tables', 'error'); }
}

async function genQR(tableId) {
    try {
        const data = await api(`/tables/${tableId}/qr?baseUrl=${encodeURIComponent(window.location.origin)}`);
        document.getElementById(`qr-${tableId}`).innerHTML = `<img src="${data.qr}" alt="QR Code" style="border-radius:8px">`;
    } catch (err) { document.getElementById(`qr-${tableId}`).innerHTML = '❌'; }
}

// Auto-refresh
setInterval(loadDashboard, 30000);
