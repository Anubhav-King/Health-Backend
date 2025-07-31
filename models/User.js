import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  mobile: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  mustChangePassword: {
    type: Boolean,
    default: true,
  },
  roles: {
    type: [String],
    default: ['Participant'],
  },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
