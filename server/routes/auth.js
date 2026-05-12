import { Router } from 'express';
import { authenticateUser, createSession, deleteSession, getSession } from '../middleware/auth.js';

const router = Router();

// Login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }
    
    const user = authenticateUser(username, password);
    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = createSession(user.id, user.role);
    res.json({ token, user });
});

// Logout
router.post('/logout', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
        deleteSession(token);
    }
    res.json({ message: 'Logged out successfully' });
});

// Get current user
router.get('/me', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const session = getSession(token);
    if (!session) {
        return res.status(401).json({ error: 'Invalid session' });
    }
    
    res.json({ userId: session.userId, role: session.role });
});

export default router;
