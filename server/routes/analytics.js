import { Router } from 'express';
import { getAll, getOne } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/today', requireAuth('admin'), (req, res) => {
    const today = getOne(
        `SELECT COALESCE(SUM(total_amount), 0) as total_sales, COUNT(*) as total_orders,
            COUNT(DISTINCT table_id) as total_customers, COALESCE(AVG(total_amount), 0) as avg_order_value
         FROM orders WHERE date(created_at) = date('now', 'localtime') AND status NOT IN ('cancelled')`
    );
    const yesterday = getOne(
        `SELECT COALESCE(SUM(total_amount), 0) as total_sales, COUNT(*) as total_orders
         FROM orders WHERE date(created_at) = date('now', 'localtime', '-1 day') AND status NOT IN ('cancelled')`
    );
    const costData = getOne(
        `SELECT COALESCE(SUM(oi.quantity * mi.cost_price), 0) as total_cost
         FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id
         JOIN orders o ON o.id = oi.order_id
         WHERE date(o.created_at) = date('now', 'localtime') AND o.status NOT IN ('cancelled')`
    );
    const salesChange = yesterday.total_sales > 0 
        ? ((today.total_sales - yesterday.total_sales) / yesterday.total_sales * 100).toFixed(1) : 0;
    res.json({ ...today, total_cost: costData.total_cost, total_profit: today.total_sales - costData.total_cost,
        sales_change: parseFloat(salesChange), yesterday_sales: yesterday.total_sales });
});

router.get('/daily', requireAuth('admin'), (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const summaries = getAll(`SELECT * FROM daily_summary WHERE date >= date('now', 'localtime', '-${days} days') ORDER BY date ASC`);
    const liveData = getAll(
        `SELECT date(created_at) as date, COALESCE(SUM(total_amount), 0) as total_sales,
            COUNT(*) as total_orders, COUNT(DISTINCT table_id) as total_customers
         FROM orders WHERE date(created_at) >= date('now', 'localtime', '-${days} days')
         AND status NOT IN ('cancelled') GROUP BY date(created_at) ORDER BY date ASC`
    );
    const dateMap = new Map();
    summaries.forEach(s => dateMap.set(s.date, s));
    liveData.forEach(d => dateMap.set(d.date, { ...dateMap.get(d.date), ...d }));
    res.json(Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date)));
});

router.get('/popular', requireAuth('admin'), (req, res) => {
    const days = parseInt(req.query.days) || 7;
    res.json(getAll(
        `SELECT mi.id, mi.name, mi.price, c.name as category_name,
            SUM(oi.quantity) as total_ordered, SUM(oi.quantity * oi.price) as total_revenue
         FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id
         JOIN categories c ON c.id = mi.category_id JOIN orders o ON o.id = oi.order_id
         WHERE date(o.created_at) >= date('now', 'localtime', '-${days} days')
         AND o.status NOT IN ('cancelled') GROUP BY mi.id ORDER BY total_ordered DESC LIMIT 10`
    ));
});

router.get('/profit-loss', requireAuth('admin'), (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const daily = getAll(
        `SELECT date(o.created_at) as date, COALESCE(SUM(oi.quantity * oi.price), 0) as revenue,
            COALESCE(SUM(oi.quantity * mi.cost_price), 0) as cost,
            COALESCE(SUM(oi.quantity * oi.price) - SUM(oi.quantity * mi.cost_price), 0) as profit
         FROM orders o JOIN order_items oi ON oi.order_id = o.id
         JOIN menu_items mi ON mi.id = oi.menu_item_id
         WHERE date(o.created_at) >= date('now', 'localtime', '-${days} days')
         AND o.status NOT IN ('cancelled') GROUP BY date(o.created_at) ORDER BY date ASC`
    );
    const categories = getAll(
        `SELECT c.name as category, COALESCE(SUM(oi.quantity * oi.price), 0) as revenue,
            COALESCE(SUM(oi.quantity), 0) as items_sold
         FROM order_items oi JOIN menu_items mi ON mi.id = oi.menu_item_id
         JOIN categories c ON c.id = mi.category_id JOIN orders o ON o.id = oi.order_id
         WHERE date(o.created_at) >= date('now', 'localtime', '-${days} days')
         AND o.status NOT IN ('cancelled') GROUP BY c.id ORDER BY revenue DESC`
    );
    res.json({ daily, categories });
});

router.get('/hourly', requireAuth('admin'), (req, res) => {
    res.json(getAll(
        `SELECT CAST(strftime('%H', created_at) AS INTEGER) as hour,
            COUNT(*) as order_count, COALESCE(SUM(total_amount), 0) as revenue
         FROM orders WHERE date(created_at) >= date('now', 'localtime', '-7 days')
         AND status NOT IN ('cancelled') GROUP BY hour ORDER BY hour`
    ));
});

router.get('/zones', requireAuth('admin'), (req, res) => {
    res.json(getAll(
        `SELECT zone, COUNT(*) as total_orders, COALESCE(SUM(total_amount), 0) as total_revenue,
            COALESCE(AVG(total_amount), 0) as avg_order
         FROM orders WHERE date(created_at) >= date('now', 'localtime', '-30 days')
         AND status NOT IN ('cancelled') GROUP BY zone`
    ));
});

export default router;
