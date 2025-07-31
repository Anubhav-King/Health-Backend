import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import DailyProgress from '../models/DailyProgress.js';
import moment from 'moment';

const router = express.Router();

router.get('/dashboard', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }
    const token = authHeader.split(' ')[1];

    // Verify token using your secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const userId = decoded.userId || decoded.id;

    // Fetch user details
    const user = await User.findById(userId).select('name mobile mustChangePassword roles');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Dates
    const today = moment().format('YYYY-MM-DD');
    const weekStart = moment().startOf('week').format('YYYY-MM-DD');
    const weekEnd = moment().endOf('week').format('YYYY-MM-DD');

    // Fetch today's progress
    const todayProgress = await DailyProgress.findOne({ user: userId, date: today }) || {};

    // Fetch weekly progress entries
    const weeklyProgress = await DailyProgress.find({
      user: userId,
      date: { $gte: weekStart, $lte: weekEnd },
    });

    // Sum weekly steps/skips
    const weeklySteps = weeklyProgress.reduce((sum, entry) => sum + (entry.steps || 0), 0);
    const weeklySkips = weeklyProgress.reduce((sum, entry) => sum + (entry.skipping || 0), 0);

    // Assume stepGoal and skipGoal are fixed or stored in user doc or elsewhere
    const stepGoal = 15000; // example fixed goal
    const skipGoal = 300;  // example fixed goal

    // Send response matching frontend expectations
    res.json({
      user: {
        id: user._id,
        name: user.name,
        mobile: user.mobile,
        mustChangePassword: user.mustChangePassword,
        roles: user.roles,
      },
      todaySteps: todayProgress.steps || 0,
      todaySkips: todayProgress.skipping || 0,
      weeklySteps,
      weeklySkips,
      stepGoal,
      skipGoal,
    });
  } catch (err) {
    console.error('Error in /dashboard:', err);
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
