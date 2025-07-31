import mongoose from 'mongoose';

const mealUploadSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  mealType: {
    type: String,
    enum: ['Breakfast', 'Lunch', 'Dinner'],
    required: true,
  },
  imageBase64s: {
    type: [String], // base64 strings
    required: true,
  },
  date: {
    type: Date, // YYYY-MM-DD
    required: true,
  },
}, { timestamps: true });

export default mongoose.model('MealUpload', mealUploadSchema);
