import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import progressRoutes from './routes/progress.js';
import dashboardRoutes from './routes/dashboard.js';
import leaderboardRouter from './routes/leaderboard.js';
import fitnessRoutes from './routes/fitness.js';
import mealUploadRoutes from './routes/mealUpload.js';


dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads', {
  setHeaders: (res, path) => {
    if (path.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
    }
  }
}));


app.get('/', (req, res) => {
  res.send('Backend server is running!');
});

app.use('/api/auth', authRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api', dashboardRoutes);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/fitness', fitnessRoutes);
app.use('/api/meals', mealUploadRoutes);


const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    //console.log('MongoDB connected');
    app.listen(PORT, () => {
      //console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => console.error('DB connection failed:', err));
