import mongoose from 'mongoose';

export async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
  } catch (error) {
    if (error.code === 18 || /bad auth|authentication failed/i.test(error.message)) {
      throw new Error(
        'MongoDB authentication failed. In MongoDB Atlas, verify the database user and password under Database Access (these are not your Atlas website credentials). Update MONGODB_URI in backend/.env, URL-encode any special characters in the username or password, and restart the backend.'
      );
    }
    throw error;
  }
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
