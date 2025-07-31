import express from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import DailyProgress from '../models/DailyProgress.js'; // adjust path if needed

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post('/steps-skipping', upload.fields([
  { name: 'stepsImage', maxCount: 1 },
  { name: 'skippingImage', maxCount: 1 },
]), async (req, res) => {
  try {
    const { date, userId, steps, skipping } = req.body;

    // Validate userId is present and valid ObjectId
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid or missing userId' });
    }
    if (!date) {
      return res.status(400).json({ success: false, message: 'Missing date' });
    }

    const stepsImageFile = req.files['stepsImage'] ? req.files['stepsImage'][0] : null;
    const skippingImageFile = req.files['skippingImage'] ? req.files['skippingImage'][0] : null;

    if ((!steps && !skipping) || (!stepsImageFile && !skippingImageFile)) {
      return res.status(400).json({ success: false, message: 'Missing steps/skipping data or images' });
    }

    const updateData = {};

    if (steps) {
      updateData.steps = Number(steps);
      if (stepsImageFile) {
        updateData.stepsProof = `data:${stepsImageFile.mimetype};base64,${stepsImageFile.buffer.toString('base64')}`;
      }
    }

    if (skipping) {
      updateData.skipping = Number(skipping);
      if (skippingImageFile) {
        updateData.skippingProof = `data:${skippingImageFile.mimetype};base64,${skippingImageFile.buffer.toString('base64')}`;
      }
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);

    const updatedRecord = await DailyProgress.findOneAndUpdate(
      { user: userObjectId, date },
      { $set: updateData },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.json({
      success: true,
      updatedData: updatedRecord,
    });
  } catch (err) {
    console.error('Error saving steps-skipping data:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

export default router;
