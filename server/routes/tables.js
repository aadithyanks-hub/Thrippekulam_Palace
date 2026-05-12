import { Router } from 'express';
import { getAll, getOne, run } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import QRCode from 'qrcode';

const router = Router();

// Get all tables
router.get('/', (req, res) => {
    const { zone } = req.query;
    let sql = 'SELECT * FROM tables WHERE 1=1';
    const params = [];
    if (zone) { sql += ' AND zone = ?'; params.push(zone); }
    sql += ' ORDER BY zone, table_number';
    res.json(getAll(sql, params));
});

// Get single table
router.get('/:id', (req, res) => {
    const table = getOne('SELECT * FROM tables WHERE id = ?', [req.params.id]);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    res.json(table);
});

// Generate QR code for a table
router.get('/:id/qr', async (req, res) => {
    const table = getOne('SELECT * FROM tables WHERE id = ?', [req.params.id]);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    
    const baseUrl = req.query.baseUrl || `${req.protocol}://${req.get('host')}`;
    const orderUrl = `${baseUrl}/customer/menu.html?table=${table.id}&zone=${table.zone}&num=${table.table_number}`;
    
    try {
        const qrDataUrl = await QRCode.toDataURL(orderUrl, {
            width: 400, margin: 2,
            color: { dark: '#1B5E20', light: '#FFFFFF' }
        });
        run('UPDATE tables SET qr_code_data = ? WHERE id = ?', [orderUrl, table.id]);
        res.json({ qr: qrDataUrl, url: orderUrl, table });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate QR code' });
    }
});

// Add table (admin)
router.post('/', requireAuth('admin'), (req, res) => {
    const { table_number, zone, capacity } = req.body;
    if (!table_number || !zone) return res.status(400).json({ error: 'Table number and zone required' });
    try {
        const result = run('INSERT INTO tables (table_number, zone, capacity) VALUES (?, ?, ?)',
            [table_number, zone, capacity || 4]);
        res.json({ id: result.lastInsertRowid, message: 'Table added' });
    } catch (e) {
        res.status(400).json({ error: 'Table already exists' });
    }
});

// Update table
router.put('/:id', requireAuth('admin'), (req, res) => {
    const { is_active, capacity } = req.body;
    run('UPDATE tables SET is_active = COALESCE(?, is_active), capacity = COALESCE(?, capacity) WHERE id = ?',
        [is_active, capacity, req.params.id]);
    res.json({ message: 'Table updated' });
});

// Delete table
router.delete('/:id', requireAuth('admin'), (req, res) => {
    run('DELETE FROM tables WHERE id = ?', [req.params.id]);
    res.json({ message: 'Table deleted' });
});

export default router;
