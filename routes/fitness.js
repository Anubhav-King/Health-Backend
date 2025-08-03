import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import DailyProgress from '../models/DailyProgress.js';

const router = express.Router();

// 1️⃣ Memory storage for images:
const imageUpload = multer(); // default is memoryStorage()

// 2️⃣ Disk storage for video:
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/proof';
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const unique = Date.now() + '-' + Math.round(Math.random()*1e9);
    cb(null, unique + ext);
  }
});
const videoUpload = multer({ storage: videoStorage });

/**
 * POST /api/fitness/steps-skipping
 * (images handled in memory, converted to base64)
 */
router.post(
  '/steps-skipping',
  imageUpload.fields([
    { name: 'stepsImage', maxCount: 1 },
    { name: 'skippingImage', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { date, userId, steps, skipping } = req.body;
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ success: false, message: 'Invalid userId' });
      }
      if (!date) {
        return res.status(400).json({ success: false, message: 'Missing date' });
      }

      const stepsFile = req.files['stepsImage']?.[0];
      const skipFile  = req.files['skippingImage']?.[0];
      if ((!steps && !skipping) || (!stepsFile && !skipFile)) {
        return res.status(400).json({ success: false, message: 'Nothing to update' });
      }

      const updateData = {};
      if (steps) {
        updateData.steps = Number(steps);
        if (stepsFile) {
          updateData.stepsProof = `data:${stepsFile.mimetype};base64,${stepsFile.buffer.toString('base64')}`;
        }
      }
      if (skipping) {
        updateData.skipping = Number(skipping);
        if (skipFile) {
          updateData.skippingProof = `data:${skipFile.mimetype};base64,${skipFile.buffer.toString('base64')}`;
        }
      }

      const userObj = new mongoose.Types.ObjectId(userId);
      const updated = await DailyProgress.findOneAndUpdate(
        { user: userObj, date },
        { $set: updateData },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );

      return res.json({ success: true, updatedData: updated });
    } catch (err) {
      console.error('Error saving steps-skipping data:', err);
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

/**
 * POST /api/fitness/upload-video
 * (video saved to disk + skipping count)
 */
router.post(
  '/upload-video',
  videoUpload.single('video'),
  async (req, res) => {
    try {
      const { date, userId, skipping } = req.body;
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ success: false, message: 'Invalid userId' });
      }
      if (!date) {
        return res.status(400).json({ success: false, message: 'Missing date' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Video is required' });
      }
      if (!skipping && skipping !== '0') {
        return res.status(400).json({ success: false, message: 'Skipping count is required' });
      }

      // store only URL in DB
      const videoUrl = `/uploads/proof/${req.file.filename}`;
      const updateData = {
        skipping: Number(skipping),
        skippingProof: videoUrl,
      };

      const userObj = new mongoose.Types.ObjectId(userId);
      const updated = await DailyProgress.findOneAndUpdate(
        { user: userObj, date },
        { $set: updateData },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );

      return res.json({
        success: true,
        message: 'Video & skipping updated',
        updatedData: updated
      });
    } catch (err) {
      console.error('Error uploading video:', err);
      return res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

export default router;
