import mongoose from "mongoose";

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Database connected");
  } catch (error) {
    console.log("Database not connected");
  }
};

export default connectDatabase;
