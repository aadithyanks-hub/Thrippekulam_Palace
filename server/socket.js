export function setupSocket(io) {
    io.on('connection', (socket) => {
        console.log('🔌 Client connected:', socket.id);

        // Join table-specific room
        socket.on('join:table', (tableId) => {
            socket.join(`table:${tableId}`);
            console.log(`📱 Socket ${socket.id} joined table:${tableId}`);
        });

        // Join kitchen room
        socket.on('join:kitchen', () => {
            socket.join('kitchen');
            console.log(`🍳 Socket ${socket.id} joined kitchen`);
        });

        // Join admin room
        socket.on('join:admin', () => {
            socket.join('admin');
            console.log(`👑 Socket ${socket.id} joined admin`);
        });

        socket.on('disconnect', () => {
            console.log('🔌 Client disconnected:', socket.id);
        });
    });
}
