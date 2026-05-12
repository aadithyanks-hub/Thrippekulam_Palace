import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = process.env.DB_PATH || join(__dirname, 'palace.db');

let db;

export function getDb() {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
        initializeDb();
    }
    return db;
}

function initializeDb() {
    // Run schema
    const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf-8');
    db.exec(schema);

    // Check if users exist
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    if (userCount.count === 0) {
        // Hash passwords and run seed
        const adminHash = bcrypt.hashSync('admin123', 10);
        const kitchenHash = bcrypt.hashSync('kitchen123', 10);
        
        let seed = readFileSync(join(__dirname, 'seed.sql'), 'utf-8');
        seed = seed.replace('$ADMIN_HASH$', adminHash);
        seed = seed.replace('$KITCHEN_HASH$', kitchenHash);
        
        db.exec(seed);
        console.log('✅ Database seeded with initial data');
    }
}

// Helper functions
export function getAll(sql, params = []) {
    return getDb().prepare(sql).all(...params);
}

export function getOne(sql, params = []) {
    return getDb().prepare(sql).get(...params);
}

export function run(sql, params = []) {
    return getDb().prepare(sql).run(...params);
}

export function generateOrderNumber() {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const count = getOne(
        "SELECT COUNT(*) as count FROM orders WHERE date(created_at) = date('now', 'localtime')"
    );
    const num = (count?.count || 0) + 1;
    return `TP${dateStr}${String(num).padStart(3, '0')}`;
}

export default { getDb, getAll, getOne, run, generateOrderNumber };
