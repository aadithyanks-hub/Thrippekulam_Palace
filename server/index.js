import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getDb } from './db/database.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import orderRoutes from './routes/orders.js';
import tableRoutes from './routes/tables.js';
import stockRoutes from './routes/stock.js';
import analyticsRoutes from './routes/analytics.js';
import { setupSocket } from './socket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Store io instance for routes to use
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, '..', 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/analytics', analyticsRoutes);

// Initialize database
getDb();

// Setup WebSocket
setupSocket(io);

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║     🌴 Thrippekulam Palace Server 🌴        ║
║                                              ║
║  Server running on http://localhost:${PORT}     ║
║                                              ║
║  📱 Customer Menu:  /customer/menu.html      ║
║  🍳 Kitchen:        /kitchen/dashboard.html  ║
║  👑 Admin:          /admin/dashboard.html    ║
╚══════════════════════════════════════════════╝
    `);
});
