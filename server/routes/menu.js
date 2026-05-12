import { Router } from 'express';
import { getAll, getOne, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Get full menu grouped by category (public)
router.get('/', (req, res) => {
    const categories = getAll('SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order');
    const result = categories.map(cat => {
        const items = getAll(
            `SELECT mi.*, s.quantity as stock_quantity, s.low_threshold, s.unit as stock_unit
             FROM menu_items mi
             LEFT JOIN stock s ON s.menu_item_id = mi.id
             WHERE mi.category_id = ? AND mi.is_available = 1
             ORDER BY mi.display_order`,
            [cat.id]
        );
        return { ...cat, items };
    });
    res.json(result);
});

// Get specials and offers (public)
router.get('/specials', (req, res) => {
    const specials = getAll(
        `SELECT mi.*, c.name as category_name
         FROM menu_items mi
         JOIN categories c ON c.id = mi.category_id
         WHERE (mi.is_special = 1 OR mi.is_in_offer = 1) AND mi.is_available = 1
         ORDER BY mi.is_special DESC, mi.display_order`
    );
    res.json(specials);
});

// Get single item (public)
router.get('/:id', (req, res) => {
    const item = getOne(
        `SELECT mi.*, c.name as category_name, s.quantity as stock_quantity
         FROM menu_items mi
         JOIN categories c ON c.id = mi.category_id
         LEFT JOIN stock s ON s.menu_item_id = mi.id
         WHERE mi.id = ?`,
        [req.params.id]
    );
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
});

// Add menu item (admin only)
router.post('/', requireAuth('admin'), (req, res) => {
    const { name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, image_url } = req.body;
    
    if (!name || !price || !category_id) {
        return res.status(400).json({ error: 'Name, price, and category are required' });
    }
    
    const result = run(
        `INSERT INTO menu_items (name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, description || '', price, category_id, is_veg || 0, is_special || 0, is_in_offer || 0, offer_price || null, cost_price || 0, image_url || '']
    );
    
    // Create stock entry
    run('INSERT INTO stock (menu_item_id, quantity, unit, low_threshold) VALUES (?, 0, ?, 5)',
        [result.lastInsertRowid, 'portions']);
    
    res.json({ id: result.lastInsertRowid, message: 'Item added successfully' });
});

// Update menu item (admin only)
router.put('/:id', requireAuth('admin'), (req, res) => {
    const { name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, is_available, image_url } = req.body;
    
    run(
        `UPDATE menu_items SET 
         name = COALESCE(?, name),
         description = COALESCE(?, description),
         price = COALESCE(?, price),
         category_id = COALESCE(?, category_id),
         is_veg = COALESCE(?, is_veg),
         is_special = COALESCE(?, is_special),
         is_in_offer = COALESCE(?, is_in_offer),
         offer_price = ?,
         cost_price = COALESCE(?, cost_price),
         is_available = COALESCE(?, is_available),
         image_url = COALESCE(?, image_url)
         WHERE id = ?`,
        [name, description, price, category_id, is_veg, is_special, is_in_offer, offer_price, cost_price, is_available, image_url, req.params.id]
    );
    
    res.json({ message: 'Item updated successfully' });
});

// Delete menu item (admin only)
router.delete('/:id', requireAuth('admin'), (req, res) => {
    run('DELETE FROM stock WHERE menu_item_id = ?', [req.params.id]);
    run('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    res.json({ message: 'Item deleted successfully' });
});

// Get all categories
router.get('/categories/all', (req, res) => {
    const categories = getAll('SELECT * FROM categories ORDER BY display_order');
    res.json(categories);
});

export default router;
