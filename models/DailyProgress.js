import mongoose from 'mongoose';

const dailyProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date, // Format: YYYY-MM-DD
    required: true,
  },
  steps: {
    type: Number,
    default: 0,
  },
  skipping: {
    type: Number,
    default: 0,
  },
  stepsProof: {
    type: String, // URL or base64 string for steps image proof
  },
  skippingProof: {
    type: String, // URL or base64 string for skipping image proof
  },
  verified: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

dailyProgressSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('DailyProgress', dailyProgressSchema);
