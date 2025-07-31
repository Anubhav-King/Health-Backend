import DailyProgress from '../models/DailyProgress.js';
import moment from 'moment';

// POST /api/progress
export const upsertProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { steps, skipping, skippingProof, date } = req.body;
    const day = date || moment().format('YYYY-MM-DD');

    const updated = await DailyProgress.findOneAndUpdate(
      { user: userId, date: day },
      { steps, skipping, skippingProof },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json(updated);
  } catch (err) {
    console.error('Error in upsertProgress:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/progress/me?date=YYYY-MM-DD
export const getMyProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = req.query.date || moment().format('YYYY-MM-DD');

    const entry = await DailyProgress.findOne({ user: userId, date });
    res.json(entry || {});
  } catch (err) {
    console.error('Error in getMyProgress:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// GET /api/progress/me/range?start=YYYY-MM-DD&end=YYYY-MM-DD
export const getMyProgressRange = async (req, res) => {
  try {
    const userId = req.user.id;
    const { start, end } = req.query;

    const entries = await DailyProgress.find({
      user: userId,
      date: {
        $gte: start,
        $lte: end,
      },
    }).sort({ date: 1 });

    res.json(entries);
  } catch (err) {
    console.error('Error in getMyProgressRange:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
