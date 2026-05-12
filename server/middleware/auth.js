import bcrypt from 'bcryptjs';
import { getOne } from '../db/database.js';

// Simple token-based auth (stored in memory for simplicity)
const sessions = new Map();

export function generateToken() {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export function createSession(userId, role) {
    const token = generateToken();
    sessions.set(token, { userId, role, createdAt: Date.now() });
    return token;
}

export function getSession(token) {
    return sessions.get(token);
}

export function deleteSession(token) {
    sessions.delete(token);
}

// Middleware to check authentication
export function requireAuth(...roles) {
    return (req, res, next) => {
        const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
        if (!token) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        
        const session = getSession(token);
        if (!session) {
            return res.status(401).json({ error: 'Invalid or expired session' });
        }
        
        if (roles.length > 0 && !roles.includes(session.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        
        req.user = session;
        next();
    };
}

export function authenticateUser(username, password) {
    const user = getOne('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) return null;
    
    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) return null;
    
    return { id: user.id, username: user.username, role: user.role, displayName: user.display_name };
}
