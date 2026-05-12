// Customer Menu Logic - Thrippekulam Palace
const tableId = getParam('table') || '1';
const zone = getParam('zone') || 'AC';
const tableNum = getParam('num') || '1';

let cart = {};
let menuData = [];
let socket = null;
let customerPhone = '';
let customerName = '';

// Init
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tableBadgeModal').textContent = `Table ${tableNum}`;
    document.getElementById('tableTag').textContent = `🪑 Table ${tableNum}`;

    const savedPhone = sessionStorage.getItem('tp_customer_phone');
    if (savedPhone) {
        customerPhone = savedPhone;
        customerName = sessionStorage.getItem('tp_customer_name') || '';
        showMenu();
    }
});

function handlePhoneSubmit(e) {
    e.preventDefault();
    customerPhone = document.getElementById('phoneInput').value;
    customerName = document.getElementById('customerName').value;
    sessionStorage.setItem('tp_customer_phone', customerPhone);
    sessionStorage.setItem('tp_customer_name', customerName);
    showMenu();
}

async function showMenu() {
    document.getElementById('phoneModal').style.opacity = '0';
    document.getElementById('phoneModal').style.pointerEvents = 'none';
    document.getElementById('menuApp').style.display = 'block';

    socket = connectSocket();
    if (socket) {
        socket.emit('join:table', tableId);
        socket.on('order:status', handleOrderStatusUpdate);
    }

    await loadMenu();
    loadActiveOrders();
}

async function loadMenu() {
    try {
        menuData = await api('/menu');
        renderOffers();
        renderCategories();
        renderMenuSections();
    } catch (err) {
        showToast('Failed to load menu', 'error');
    }
}

function renderOffers() {
    const offers = [];
    menuData.forEach(cat => {
        cat.items.forEach(item => {
            if (item.is_in_offer && item.offer_price) {
                offers.push(item);
            }
        });
    });

    const specials = [];
    menuData.forEach(cat => {
        cat.items.forEach(item => {
            if (item.is_special) specials.push(item);
        });
    });

    const allOffers = [...offers, ...specials];
    const container = document.getElementById('offersScroll');
    if (allOffers.length === 0) {
        document.getElementById('offersSection').style.display = 'none';
        return;
    }

    container.innerHTML = allOffers.map(item => {
        const discount = item.is_in_offer ? Math.round((1 - item.offer_price / item.price) * 100) : 0;
        return `
        <div class="offer-card" onclick="scrollToItem(${item.id})">
            ${discount > 0 ? `<span class="offer-badge">${discount}% OFF</span>` : '<span class="offer-badge">⭐ SPECIAL</span>'}
            <div class="offer-name">${item.name}</div>
            <div class="offer-desc">${item.description}</div>
            <div class="offer-price">
                ${item.is_in_offer ? `<span class="offer-original">₹${item.price}</span>` : ''}
                <span class="offer-new">₹${item.is_in_offer ? item.offer_price : item.price}</span>
            </div>
        </div>`;
    }).join('');
}

function renderCategories() {
    const container = document.getElementById('categoryPills');
    container.innerHTML = menuData
        .filter(cat => cat.items.length > 0)
        .map((cat, i) => `
            <button class="cat-pill ${i === 0 ? 'active' : ''}" data-cat="${cat.id}" onclick="scrollToCategory(${cat.id})">
                ${cat.icon} ${cat.name}
            </button>
        `).join('');
}

function renderMenuSections() {
    const container = document.getElementById('menuSections');
    container.innerHTML = menuData
        .filter(cat => cat.items.length > 0)
        .map(cat => `
            <section class="menu-section" id="cat-${cat.id}">
                <div class="section-header">
                    <span class="section-icon">${cat.icon}</span>
                    <h2 class="section-title">${cat.name}</h2>
                    <span class="section-count">${cat.items.length} items</span>
                </div>
                ${cat.items.map(item => renderMenuItem(item)).join('')}
            </section>
        `).join('');
}

function renderMenuItem(item) {
    const inCart = cart[item.id];
    const effectivePrice = item.is_in_offer && item.offer_price ? item.offer_price : item.price;
    const discount = item.is_in_offer && item.offer_price ? Math.round((1 - item.offer_price / item.price) * 100) : 0;

    return `
    <div class="menu-item" id="item-${item.id}">
        <div class="item-info">
            <div class="item-header">
                <div class="veg-indicator ${item.is_veg ? 'veg' : 'non-veg'}"></div>
                <span class="item-name">${item.name}</span>
            </div>
            <div class="item-tags">
                ${item.is_special ? '<span class="item-tag special">🔥 Special</span>' : ''}
                ${item.is_in_offer ? `<span class="item-tag bestseller">🏷️ ${discount}% OFF</span>` : ''}
            </div>
            <p class="item-desc">${item.description || ''}</p>
            <div class="item-price-row">
                <span class="item-price">₹${effectivePrice}</span>
                ${discount > 0 ? `<span class="item-original-price">₹${item.price}</span>` : ''}
            </div>
        </div>
        <div class="item-action">
            ${inCart ? `
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateQty(${item.id}, -1)">−</button>
                    <span class="qty-value">${inCart.qty}</span>
                    <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
                </div>
            ` : `
                <button class="add-btn" onclick="addToCart(${item.id})">ADD</button>
            `}
        </div>
    </div>`;
}

// Cart Logic
function addToCart(itemId) {
    let item = null;
    menuData.forEach(cat => {
        cat.items.forEach(i => { if (i.id === itemId) item = i; });
    });
    if (!item) return;

    const price = item.is_in_offer && item.offer_price ? item.offer_price : item.price;
    cart[itemId] = { ...item, qty: 1, effectivePrice: price };
    updateUI();
    showToast(`${item.name} added`, 'success', 1500);
}

function updateQty(itemId, delta) {
    if (!cart[itemId]) return;
    cart[itemId].qty += delta;
    if (cart[itemId].qty <= 0) delete cart[itemId];
    updateUI();
}

function updateUI() {
    // Re-render item buttons
    Object.keys(cart).forEach(id => {
        const el = document.getElementById(`item-${id}`);
        if (el) {
            const actionDiv = el.querySelector('.item-action');
            actionDiv.innerHTML = `
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateQty(${id}, -1)">−</button>
                    <span class="qty-value">${cart[id].qty}</span>
                    <button class="qty-btn" onclick="updateQty(${id}, 1)">+</button>
                </div>`;
        }
    });

    // Check for removed items
    document.querySelectorAll('.add-btn').forEach(btn => {
        const itemId = btn.getAttribute('onclick').match(/\d+/)?.[0];
        // already handled
    });

    // Refresh items that were removed from cart
    menuData.forEach(cat => {
        cat.items.forEach(item => {
            if (!cart[item.id]) {
                const el = document.getElementById(`item-${item.id}`);
                if (el) {
                    const actionDiv = el.querySelector('.item-action');
                    if (actionDiv.querySelector('.qty-control')) {
                        actionDiv.innerHTML = `<button class="add-btn" onclick="addToCart(${item.id})">ADD</button>`;
                    }
                }
            }
        });
    });

    updateCartBar();
}

function updateCartBar() {
    const items = Object.values(cart);
    const count = items.reduce((s, i) => s + i.qty, 0);
    const total = items.reduce((s, i) => s + i.effectivePrice * i.qty, 0);

    document.getElementById('cartCount').textContent = count;
    document.getElementById('cartTotal').textContent = formatCurrency(total);

    const bar = document.getElementById('cartBar');
    if (count > 0) bar.classList.add('visible');
    else bar.classList.remove('visible');
}

// Cart Drawer
function openCart() {
    const items = Object.values(cart);
    if (items.length === 0) return;

    const container = document.getElementById('cartItems');
    container.innerHTML = items.map(item => `
        <div class="cart-item">
            <div class="veg-indicator ${item.is_veg ? 'veg' : 'non-veg'}"></div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">₹${item.effectivePrice} × ${item.qty}</div>
            </div>
            <div class="qty-control" style="width:80px;height:32px">
                <button class="qty-btn" onclick="updateQty(${item.id}, -1); openCart()">−</button>
                <span class="qty-value">${item.qty}</span>
                <button class="qty-btn" onclick="updateQty(${item.id}, 1); openCart()">+</button>
            </div>
            <div class="cart-item-total">${formatCurrency(item.effectivePrice * item.qty)}</div>
        </div>
    `).join('');

    const total = items.reduce((s, i) => s + i.effectivePrice * i.qty, 0);
    document.getElementById('subtotal').textContent = formatCurrency(total);

    document.getElementById('cartOverlay').classList.add('active');
    document.getElementById('cartDrawer').classList.add('active');
}

function closeCart() {
    document.getElementById('cartOverlay').classList.remove('active');
    document.getElementById('cartDrawer').classList.remove('active');
}

// Place Order
async function placeOrder() {
    const items = Object.values(cart);
    if (items.length === 0) return;

    const btn = document.getElementById('placeOrderBtn');
    btn.innerHTML = '<span class="spinner"></span> Placing order...';
    btn.disabled = true;

    try {
        const orderData = {
            table_id: parseInt(tableId),
            customer_name: customerName || customerPhone,
            notes: document.getElementById('orderNotes').value,
            items: items.map(i => ({
                menu_item_id: i.id,
                quantity: i.qty,
            }))
        };

        const result = await api('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });

        cart = {};
        updateUI();
        closeCart();
        showToast('🎉 Order placed successfully!', 'success');
        showOrderTracker(result.order);
    } catch (err) {
        showToast(err.message || 'Failed to place order', 'error');
    } finally {
        btn.innerHTML = 'Place Order';
        btn.disabled = false;
    }
}

// Order Status Tracker
function showOrderTracker(order) {
    const tracker = document.getElementById('orderTracker');
    tracker.style.display = 'block';
    renderTrackerOrders();
}

async function loadActiveOrders() {
    try {
        const orders = await api(`/orders/table/${tableId}`);
        if (orders.length > 0) {
            document.getElementById('orderTracker').style.display = 'block';
            renderTrackerOrders(orders);
        }
    } catch (e) { /* no active orders */ }
}

function renderTrackerOrders(orders) {
    if (!orders) {
        api(`/orders/table/${tableId}`).then(o => renderTrackerOrders(o)).catch(() => {});
        return;
    }

    const container = document.getElementById('trackerOrders');
    const statusSteps = ['pending', 'accepted', 'preparing', 'ready', 'served'];

    container.innerHTML = orders.map(order => {
        const currentIdx = statusSteps.indexOf(order.status);
        const isCancelled = order.status === 'cancelled';

        return `
        <div class="tracker-order">
            <div class="tracker-order-header">
                <span class="tracker-order-id">#${order.order_number}</span>
                <span class="tracker-order-time">${timeAgo(order.created_at)}</span>
            </div>
            ${isCancelled ? `
                <div class="cancel-info">❌ Order was cancelled</div>
            ` : `
                <div class="tracker-steps">
                    ${statusSteps.slice(0, 4).map((s, i) => `
                        <div class="tracker-step ${i < currentIdx ? 'done' : ''} ${i === currentIdx ? 'active' : ''}"></div>
                    `).join('')}
                </div>
                <div class="tracker-status-label" style="color:${
                    order.status === 'pending' ? 'var(--danger)' :
                    order.status === 'accepted' ? 'var(--accent)' :
                    order.status === 'preparing' ? 'var(--warning)' :
                    order.status === 'ready' ? 'var(--success)' : 'var(--text-muted)'
                }">
                    ${order.status === 'pending' ? '⏳ Order placed, waiting...' :
                      order.status === 'accepted' ? '✅ Order accepted by kitchen' :
                      order.status === 'preparing' ? '🍳 Being prepared...' :
                      order.status === 'ready' ? '🔔 Ready! Serving soon' :
                      order.status === 'served' ? '✨ Served. Enjoy!' : order.status}
                </div>
            `}
            <div class="tracker-items-list">
                ${order.items.map(i => `${i.quantity}× ${i.item_name}`).join(' · ')}
            </div>
        </div>`;
    }).join('');

    // Adjust padding for tracker
    if (orders.length > 0) {
        document.querySelector('.menu-app').style.paddingBottom = '180px';
    }
}

function handleOrderStatusUpdate(data) {
    showToast(
        data.status === 'accepted' ? '✅ Kitchen accepted your order!' :
        data.status === 'preparing' ? '🍳 Your food is being prepared!' :
        data.status === 'ready' ? '🔔 Your order is ready!' :
        data.status === 'served' ? '✨ Enjoy your meal!' :
        data.status === 'cancelled' ? '❌ Order was cancelled' :
        `Order updated: ${data.status}`,
        data.status === 'cancelled' ? 'error' : 'success'
    );
    loadActiveOrders();
}

function toggleTracker() {
    const body = document.getElementById('trackerBody');
    const toggle = document.getElementById('trackerToggle');
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
    toggle.textContent = body.style.display === 'none' ? '▼' : '▲';
}

// Scroll helpers
function scrollToCategory(catId) {
    document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-cat="${catId}"]`)?.classList.add('active');
    document.getElementById(`cat-${catId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToItem(itemId) {
    document.getElementById(`item-${itemId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Intersection observer for sticky category highlighting
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const catId = entry.target.id.replace('cat-', '');
            document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
            document.querySelector(`[data-cat="${catId}"]`)?.classList.add('active');
        }
    });
}, { rootMargin: '-100px 0px -70% 0px' });

// Observe sections after load
setTimeout(() => {
    document.querySelectorAll('.menu-section').forEach(s => observer.observe(s));
}, 500);
