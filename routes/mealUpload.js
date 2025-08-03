import express from 'express';
import multer from 'multer';
import MealUpload from '../models/MealUpload.js';
import DailyProgress from '../models/DailyProgress.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// Multer memory storage for base64
const storage = multer.memoryStorage();
const upload = multer({ storage });

// POST /api/fitness/meals — upload meal images
router.post(
  '/',
  authenticateUser,
  upload.array('mealImages', 5),
  async (req, res) => {
    try {
      const { mealType, date } = req.body;
      if (!mealType || !['Breakfast', 'Lunch', 'Dinner'].includes(mealType)) {
        return res.status(400).json({ success: false, message: 'Invalid or missing mealType' });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'At least one image is required' });
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const uploadDate = date || todayStr;

      const existing = await MealUpload.findOne({
        user: req.user.userId,
        mealType,
        date: uploadDate,
      });

      if (existing) {
        return res.status(409).json({ success: false, message: 'Meal already uploaded for today' });
      }

      const imageBase64s = req.files.map(file => `data:${file.mimetype};base64,${file.buffer.toString('base64')}`);

      const newUpload = new MealUpload({
        user: req.user.userId,
        mealType,
        imageBase64s,
        date: uploadDate,
      });

      await newUpload.save();

      res.status(201).json({ success: true, message: 'Meal uploaded', saved: newUpload });
    } catch (err) {
      console.error('Meal upload error:', err);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// GET /api/fitness/meals/user-uploads/:userId
// routes/meals.js

router.get('/user-uploads/:userId', authenticateUser, async (req, res) => {
  const { period, page = 1, limit = 4, refDate } = req.query;
  const { userId } = req.params;

  //console.log('📥 Incoming request:', { userId, period, refDate, page });

  // Use refDate if provided, else use today's date
  const today = refDate ? new Date(refDate) : new Date();
  today.setHours(0, 0, 0, 0);

  let startDate = new Date(today);
  let endDate;

  if (period === 'mtd') {
    startDate.setDate(1);
    endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 1);
  } else if (period === 'wtd') {
    const day = today.getDay();
    const diff = day === 0 ? 6 : day - 1;
    startDate.setDate(today.getDate() - diff);
    endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 1);
  } else if (period === 'yesterday') {
    startDate.setDate(today.getDate() - 1);
    endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
  } else if (period === 'lastMonth') {
    const ref = new Date(refDate);
    startDate = new Date(ref.getFullYear(), ref.getMonth(), 1);
    endDate = new Date(ref.getFullYear(), ref.getMonth() + 1, 1);
  } else if (period === 'today' || !period) {
    startDate = new Date(today);
    endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 1);
  } else {
    // Assume custom date (e.g. from calendar UI)
    startDate = new Date(refDate);
    endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
  }

  //console.log(`📆 Date filter: ${startDate.toISOString()} → ${endDate.toISOString()}`);

  const dateFilter = {
    $gte: startDate,
    $lt: endDate || new Date(today.getTime() + 24 * 60 * 60 * 1000),
  };


  const progressList = await DailyProgress.find({
    user: userId,
    date: dateFilter,
  }).sort({ date: -1 }).select('stepsProof skippingProof date');

  const meals = await MealUpload.find({
    user: userId,
    date: dateFilter,
  })
    .sort({ date: -1 })
    .skip((page - 1) * limit)
    .limit(limit * 10);

  //console.log(`📊 Found ${progressList.length} progress entries`);
  //console.log(`🍽️ Found ${meals.length} meal entries`);

  const mealsByDate = meals.reduce((acc, meal) => {
    const dateStr = new Date(meal.date).toISOString().split('T')[0];
    if (!acc[dateStr]) {
      acc[dateStr] = { Breakfast: [], Lunch: [], Dinner: [] };
    }
    acc[dateStr][meal.mealType].push(...meal.imageBase64s);
    return acc;
  }, {});

  const progressByDate = progressList.reduce((acc, entry) => {
    const dateStr = new Date(entry.date).toISOString().split('T')[0];
    acc[dateStr] = entry;
    return acc;
  }, {});

  res.json({
    success: true,
    mealsByDate,
    progressList,
    progressByDate,
    page,
  });
});





export default router;
