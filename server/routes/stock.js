import { Router } from 'express';
import { getAll, getOne, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Get all stock levels
router.get('/', requireAuth('kitchen', 'admin'), (req, res) => {
    const stock = getAll(
        `SELECT s.*, mi.name as item_name, mi.is_available, mi.price, c.name as category_name
         FROM stock s
         JOIN menu_items mi ON mi.id = s.menu_item_id
         JOIN categories c ON c.id = mi.category_id
         ORDER BY s.quantity ASC`
    );
    res.json(stock);
});

// Get low stock items
router.get('/low', requireAuth('kitchen', 'admin'), (req, res) => {
    const lowStock = getAll(
        `SELECT s.*, mi.name as item_name, mi.is_available, c.name as category_name
         FROM stock s
         JOIN menu_items mi ON mi.id = s.menu_item_id
         JOIN categories c ON c.id = mi.category_id
         WHERE s.quantity <= s.low_threshold
         ORDER BY s.quantity ASC`
    );
    res.json(lowStock);
});

// Update stock quantity (kitchen)
router.put('/:itemId', requireAuth('kitchen', 'admin'), (req, res) => {
    const { quantity, action } = req.body;
    
    if (action === 'add') {
        run(
            'UPDATE stock SET quantity = quantity + ?, last_updated = CURRENT_TIMESTAMP WHERE menu_item_id = ?',
            [quantity, req.params.itemId]
        );
    } else if (action === 'set') {
        run(
            'UPDATE stock SET quantity = ?, last_updated = CURRENT_TIMESTAMP WHERE menu_item_id = ?',
            [quantity, req.params.itemId]
        );
    } else {
        run(
            'UPDATE stock SET quantity = MAX(0, quantity - ?), last_updated = CURRENT_TIMESTAMP WHERE menu_item_id = ?',
            [quantity, req.params.itemId]
        );
    }
    
    // Check if stock is 0, mark item unavailable
    const stock = getOne('SELECT * FROM stock WHERE menu_item_id = ?', [req.params.itemId]);
    if (stock && stock.quantity <= 0) {
        run('UPDATE menu_items SET is_available = 0 WHERE id = ?', [req.params.itemId]);
    } else {
        run('UPDATE menu_items SET is_available = 1 WHERE id = ?', [req.params.itemId]);
    }
    
    res.json({ message: 'Stock updated', stock });
});

// Set low stock threshold
router.put('/:itemId/threshold', requireAuth('kitchen', 'admin'), (req, res) => {
    const { threshold } = req.body;
    run('UPDATE stock SET low_threshold = ? WHERE menu_item_id = ?', [threshold, req.params.itemId]);
    res.json({ message: 'Threshold updated' });
});

// Toggle item availability
router.put('/:itemId/availability', requireAuth('kitchen', 'admin'), (req, res) => {
    const { is_available } = req.body;
    run('UPDATE menu_items SET is_available = ? WHERE id = ?', [is_available ? 1 : 0, req.params.itemId]);
    
    if (req.app.get('io')) {
        req.app.get('io').emit('menu:update', { itemId: req.params.itemId, is_available });
    }
    
    res.json({ message: `Item ${is_available ? 'enabled' : 'disabled'}` });
});

export default router;
