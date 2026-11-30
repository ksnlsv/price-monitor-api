require('dotenv').config();
const express = require('express');
const http = require('http'); 
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/auth');
const NotificationMongo = require('./models/NotificationMongo');

const app = express();
const server = http.createServer(app); 
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
const PORT = 3000;

app.set('io', io);

// Middleware (CORS и JSON)
app.use(cors());
app.use(express.json());

// Подключение MongoDB Atlas
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Atlas connected successfully!'))
  .catch(err => console.error('MongoDB connection error:', err));


// --- 4. НАСТРОЙКА СОБЫТИЙ WEBSOCKET (SOCKET.IO) ---
io.on('connection', async (socket) => {
  console.log('Пользователь подключился по WebSocket ID:', socket.id);

    // ПРИ ПОДКЛЮЧЕНИИ ОТДАЕМ ИСТОРИЮ УВЕДОМЛЕНИЙ ИЗ MONGODB
  try {
    const history = await NotificationMongo.find().sort({ createdAt: -1 }).limit(10);
    socket.emit('init_history', history);
  } catch (err) {
    console.error('Ошибка загрузки истории сокетов:', err);
  }

  socket.on('disconnect', () => {
    console.log('Пользователь отключился:', socket.id);
  });

  // Уведомляем всех остальных о новом пользователе
  socket.broadcast.emit('notification', {
    title: 'Новый пользователь',
    description: `Пользователь (${socket.id.slice(0, 4)}...) подключился к системе мониторинга`,
    time: new Date().toLocaleTimeString()
  });

  // Обработка события изменения цены / скидки (рассылка всем)
  socket.on('price_drop_alert', (data) => {
    console.log('Внимание! Изменение цены:', data);
    // Рассылаем уведомление всем подключенным клиентам (Broadcast)
    io.emit('notification', {
      title: `🔥 Снижение цены: ${data.title}`,
      description: `Товар в магазине ${data.store} упал в цене до ${data.price} ₽!`,
      time: new Date().toLocaleTimeString()
    });
  });

  socket.on('disconnect', () => {
    console.log('Пользователь отключился:', socket.id);
  });
});

// Маршруты (Роуты)
app.use('/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/mongo/items', require('./routes/productMongoRoutes')); // <--- ТЕПЕРЬ ВСЁ ОК, app уже создан

app.get('/', (req, res) => {
  res.send('<h1>Система мониторинга цен работает</h1>');
});

server.listen(PORT, () => {
  console.log(`Сервер с WebSocket запущен на http://localhost:${PORT}`);
});

//app.listen(PORT, () => {
  //console.log(`Сервер запущен на http://localhost:${PORT}`);
//});