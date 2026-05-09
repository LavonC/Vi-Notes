import 'dotenv/config'; // MUST BE VERY FIRST IMPORT
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

import authRoutes from './routes/auth';
import documentsRoutes from './routes/documents';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentsRoutes);

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vinotes';

// Database Connection
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err: any) => {
    console.error('❌ Atlas connection failed:', err.message);
    console.log('\n⚠️ HOW TO FIX:');
    console.log('1. Go to mongodb.com and log in to Atlas.');
    console.log('2. On the left sidebar, click "Network Access".');
    console.log('3. Click "Add IP Address" -> "Allow Access From Anywhere" (0.0.0.0/0).');
    console.log('4. Confirm and wait 30 seconds for it to become Active, then restart this server.');
  });