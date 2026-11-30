const ProductMongo = require('../models/ProductMongo');
const NotificationMongo = require('../models/NotificationMongo');

const productMongoController = {
  
  // 1. GET ALL
  getAll: async (req, res, next) => {
    try {
      const items = await ProductMongo.find().sort({ createdAt: -1 });
      res.json(items);
    } catch (error) {
      next(error);
    }
  },

  // 2. GET ONE
  getOne: async (req, res, next) => {
    try {
      const item = await ProductMongo.findById(req.params.id);
      if (!item) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      res.json(item);
    } catch (error) {
      next(error);
    }
  },

  // 3. CREATE (тут обязательно async)
  create: async (req, res, next) => {
    try {
      const { title, price, category, stores } = req.body;
      
      const newItem = new ProductMongo({
        title,
        price,
        category: category || 'Электроника',
        stores: stores || [],
        priceHistory: [{ price }]
      });
      const savedItem = await newItem.save();

      // Уведомление через WebSocket и сохранение в MongoDB
      const io = req.app.get('io');
      if (io) {
        const notifData = {
          title: '🔥 Обнаружен новый товар!',
          description: `Парсер добавил позицию: "${title}" по цене ${price} ₽`,
          time: new Date().toLocaleTimeString()
        };

        await NotificationMongo.create(notifData);
        io.emit('notification', notifData);
      }

      res.status(201).json(savedItem);
    } catch (error) {
      next(error);
    }
  },

  // 4. UPDATE (тут обязательно async)
  update: async (req, res, next) => {
    try {
      const updatedItem = await ProductMongo.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );
      if (!updatedItem) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      res.json(updatedItem);
    } catch (error) {
      next(error);
    }
  },

  // 5. REMOVE (тут обязательно async)
  remove: async (req, res, next) => {
    try {
      const deletedItem = await ProductMongo.findByIdAndDelete(req.params.id);
      if (!deletedItem) {
        return res.status(404).json({ message: 'Товар не найден' });
      }
      res.json({ message: 'Товар успешно удален из MongoDB' });
    } catch (error) {
      next(error);
    }
  },

  // 6. ADD PRICE HISTORY (тут обязательно async)
  addPriceHistory: async (req, res, next) => {
    try {
      const { price } = req.body;
      const item = await ProductMongo.findById(req.params.id);
      if (!item) {
        return res.status(404).json({ message: 'Товар не найден' });
      }

      item.priceHistory.push({ price });
      item.price = price;
      await item.save();

      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  }
};

module.exports = productMongoController;