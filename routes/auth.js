import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// Register
// routes/auth.js or wherever your auth routes are defined

router.post('/register', async (req, res) => {
  try {
    const { name, mobile, role, passcode } = req.body;

    //console.log("Received registration request:", { name, mobile, role, passcode });


    if (!name || !mobile || !role)
      return res.status(400).json({ message: 'Name, mobile, and role are required' });

    if (!['Participant', 'Excom'].includes(role))
      return res.status(400).json({ message: 'Invalid role selected' });

    if (role === 'Excom' && passcode !== 'FI3@2025')
      return res.status(403).json({ message: 'Invalid Excom passcode' });

    const existing = await User.findOne({ mobile });
    if (existing)
      return res.status(400).json({ message: 'Mobile already registered' });

    const hashedPassword = await bcrypt.hash('Monday01', 10);

    const user = new User({
      name,
      mobile,
      password: hashedPassword,
      mustChangePassword: true,
      roles: [role],
    });

    await user.save();
    res.status(201).json({ message: 'Registered with default password' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Registration error' });
  }
});


// Login
router.post('/login', async (req, res) => {
  try {
    const { mobile, password } = req.body;
    const user = await User.findOne({ mobile });
    if (!user) return res.status(400).json({ message: 'Invalid mobile or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid mobile or password' });

    const token = jwt.sign(
      {
        userId: user._id,
        name: user.name,
        roles: user.roles,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        mobile: user.mobile,
        mustChangePassword: user.mustChangePassword,
        roles: user.roles,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Login error' });
  }
});

// Change password
router.post('/change-password', authenticateUser, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password incorrect' });

    const hashedNew = await bcrypt.hash(newPassword, 10);
    user.password = hashedNew;
    user.mustChangePassword = false;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error changing password' });
  }
});
export default router;