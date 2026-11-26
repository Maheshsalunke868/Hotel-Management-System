const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const app = require('./app');
const User = require('./models/User');
const { syncCustomerProfile } = require('./services/customerSyncService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  // Ensure any existing Customer users are reflected in the `customers` collection
  const customerUsers = await User.find({ role: 'Customer' });
  for (const custUser of customerUsers) {
    await syncCustomerProfile(custUser);
  }

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  app.set('io', io);

  io.on('connection', (socket) => {
    socket.on('joinRole', (role) => {
      if (role) socket.join(`role:${role}`);
    });
    socket.on('joinOrder', (orderId) => {
      if (orderId) socket.join(`order:${orderId}`);
    });
  });

  server.listen(PORT, () => {
    console.log(`[Server] SaffronPlate RMS running on http://localhost:${PORT}`);
  });
};

startServer();

