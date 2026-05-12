import { Router } from 'express';
import { getAll, getOne, run, generateOrderNumber } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Place new order (public - customer)
router.post('/', (req, res) => {
    const { table_id, items, notes, customer_name } = req.body;
    
    if (!table_id || !items || items.length === 0) {
        return res.status(400).json({ error: 'Table and items are required' });
    }
    
    const table = getOne('SELECT * FROM tables WHERE id = ?', [table_id]);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    
    const orderNumber = generateOrderNumber();
    
    // Calculate total
    let totalAmount = 0;
    const itemDetails = items.map(item => {
        const menuItem = getOne('SELECT * FROM menu_items WHERE id = ?', [item.menu_item_id]);
        if (!menuItem) throw new Error(`Item ${item.menu_item_id} not found`);
        
        const price = menuItem.is_in_offer && menuItem.offer_price ? menuItem.offer_price : menuItem.price;
        totalAmount += price * item.quantity;
        
        return { ...item, price, name: menuItem.name, cost_price: menuItem.cost_price };
    });
    
    // Create order
    const orderResult = run(
        `INSERT INTO orders (order_number, table_id, zone, total_amount, notes, customer_name)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderNumber, table_id, table.zone, totalAmount, notes || '', customer_name || '']
    );
    
    const orderId = orderResult.lastInsertRowid;
    
    // Add order items and update stock
    for (const item of itemDetails) {
        run(
            'INSERT INTO order_items (order_id, menu_item_id, quantity, price, notes) VALUES (?, ?, ?, ?, ?)',
            [orderId, item.menu_item_id, item.quantity, item.price, item.notes || '']
        );
        
        // Decrease stock
        run(
            'UPDATE stock SET quantity = MAX(0, quantity - ?), last_updated = CURRENT_TIMESTAMP WHERE menu_item_id = ?',
            [item.quantity, item.menu_item_id]
        );
    }
    
    // Mark table as occupied
    run('UPDATE tables SET is_occupied = 1 WHERE id = ?', [table_id]);
    
    const order = getOne('SELECT * FROM orders WHERE id = ?', [orderId]);
    const orderItems = getAll(
        `SELECT oi.*, mi.name as item_name FROM order_items oi
         JOIN menu_items mi ON mi.id = oi.menu_item_id
         WHERE oi.order_id = ?`,
        [orderId]
    );
    
    // Emit socket event (will be handled by the socket module)
    if (req.app.get('io')) {
        req.app.get('io').emit('order:new', { ...order, items: orderItems, table });
    }
    
    res.json({ order: { ...order, items: orderItems }, message: 'Order placed successfully!' });
});

// Get active orders for a table (public)
router.get('/table/:tableId', (req, res) => {
    const orders = getAll(
        `SELECT o.* FROM orders o
         WHERE o.table_id = ? AND o.status NOT IN ('served', 'cancelled')
         ORDER BY o.created_at DESC`,
        [req.params.tableId]
    );
    
    const result = orders.map(order => {
        const items = getAll(
            `SELECT oi.*, mi.name as item_name FROM order_items oi
             JOIN menu_items mi ON mi.id = oi.menu_item_id
             WHERE oi.order_id = ?`,
            [order.id]
        );
        return { ...order, items };
    });
    
    res.json(result);
});

// Get all active orders (kitchen)
router.get('/active', requireAuth('kitchen', 'admin'), (req, res) => {
    const orders = getAll(
        `SELECT o.*, t.table_number, t.zone FROM orders o
         JOIN tables t ON t.id = o.table_id
         WHERE o.status NOT IN ('served', 'cancelled')
         ORDER BY 
            CASE o.status 
                WHEN 'pending' THEN 1 
                WHEN 'accepted' THEN 2 
                WHEN 'preparing' THEN 3 
                WHEN 'ready' THEN 4 
            END,
            o.created_at ASC`
    );
    
    const result = orders.map(order => {
        const items = getAll(
            `SELECT oi.*, mi.name as item_name FROM order_items oi
             JOIN menu_items mi ON mi.id = oi.menu_item_id
             WHERE oi.order_id = ?`,
            [order.id]
        );
        return { ...order, items };
    });
    
    res.json(result);
});

// Update order status (kitchen/admin)
router.put('/:id/status', requireAuth('kitchen', 'admin'), (req, res) => {
    const { status, remarks } = req.body;
    const validStatuses = ['accepted', 'preparing', 'ready', 'served', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    
    // Require remarks for cancellation
    if (status === 'cancelled' && (!remarks || !remarks.trim())) {
        return res.status(400).json({ error: 'Cancellation remarks are required' });
    }
    
    const updateNotes = status === 'cancelled' ? `[CANCELLED] ${remarks}` : null;
    if (updateNotes) {
        run(
            'UPDATE orders SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, updateNotes, req.params.id]
        );
    } else {
        run(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, req.params.id]
        );
    }
    
    const order = getOne(
        `SELECT o.*, t.table_number, t.zone FROM orders o
         JOIN tables t ON t.id = o.table_id WHERE o.id = ?`,
        [req.params.id]
    );
    
    if (status === 'served' || status === 'cancelled') {
        // Check if table has any more active orders
        const activeOrders = getOne(
            `SELECT COUNT(*) as count FROM orders 
             WHERE table_id = ? AND status NOT IN ('served', 'cancelled')`,
            [order.table_id]
        );
        if (activeOrders.count === 0) {
            run('UPDATE tables SET is_occupied = 0 WHERE id = ?', [order.table_id]);
        }
    }
    
    // Emit socket event
    if (req.app.get('io')) {
        req.app.get('io').emit('order:status', { orderId: order.id, status, order, remarks });
        // Notify admin specifically on cancellation
        if (status === 'cancelled') {
            req.app.get('io').to('admin').emit('order:cancelled', {
                orderId: order.id, order, remarks,
                message: `Order #${order.order_number} (Table ${order.table_number}) was cancelled. Reason: ${remarks}`
            });
        }
    }
    
    res.json({ message: `Order ${status}`, order });
});

// Get order history (admin)
router.get('/history', requireAuth('admin'), (req, res) => {
    const { date, status, zone } = req.query;
    
    let sql = `SELECT o.*, t.table_number, t.zone FROM orders o
               JOIN tables t ON t.id = o.table_id WHERE 1=1`;
    const params = [];
    
    if (date) {
        sql += ` AND date(o.created_at) = ?`;
        params.push(date);
    }
    if (status) {
        sql += ` AND o.status = ?`;
        params.push(status);
    }
    if (zone) {
        sql += ` AND o.zone = ?`;
        params.push(zone);
    }
    
    sql += ' ORDER BY o.created_at DESC LIMIT 100';
    
    const orders = getAll(sql, params);
    const result = orders.map(order => {
        const items = getAll(
            `SELECT oi.*, mi.name as item_name FROM order_items oi
             JOIN menu_items mi ON mi.id = oi.menu_item_id
             WHERE oi.order_id = ?`,
            [order.id]
        );
        return { ...order, items };
    });
    
    res.json(result);
});

export default router;
