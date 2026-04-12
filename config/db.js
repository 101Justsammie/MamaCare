const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mamacare_v2');

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes for better performance
    await createIndexes();
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('🔄 Please start MongoDB manually: mongod');
    console.log('💡 Or install MongoDB: https://www.mongodb.com/try/download/community');
    // Don't crash the server - continue without DB for testing
  }
};

const createIndexes = async () => {
  try {
    // Patient indexes
    await mongoose.connection.db.collection('patients').createIndex({ email: 1 }, { unique: true });
    await mongoose.connection.db.collection('patients').createIndex({ phone: 1 }, { unique: true });
    
    // Appointment indexes
    await mongoose.connection.db.collection('appointments').createIndex({ patientId: 1, date: 1 });
    await mongoose.connection.db.collection('appointments').createIndex({ providerId: 1, date: 1 });
    
    // Payment indexes
    await mongoose.connection.db.collection('payments').createIndex({ transactionId: 1 }, { unique: true });
    await mongoose.connection.db.collection('payments').createIndex({ phoneNumber: 1 });
    
    console.log('✅ Database indexes created successfully');
  } catch (error) {
    console.error('❌ Error creating indexes:', error.message);
  }
};

module.exports = connectDB;
