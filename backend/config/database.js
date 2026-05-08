// Database Configuration
const { MongoClient, ObjectId } = require('mongodb');

let db;
let client;

async function connectToDatabase() {
    try {
        // Use MongoDB Atlas URI from environment
        const uri = process.env.MONGODB_URI;
        if (!uri) {
            console.error('No MONGODB_URI found in environment');
            return null;
        }
        
        console.log('Connecting to MongoDB Atlas...');
        
        const options = {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
            family: 4,
            connectTimeoutMS: 10000,
            retryWrites: true,
            w: 'majority'
        };
        
        client = new MongoClient(uri, options);
        await client.connect();
        db = client.db('mamacare');
        console.log('Connected to MongoDB Atlas successfully');
        return db;
    } catch (error) {
        console.error('MongoDB connection error:', error);
        console.log('Starting without database connection...');
        return null;
    }
}

function getDatabase() {
    return db;
}

function getClient() {
    return client;
}

module.exports = {
    connectToDatabase,
    getDatabase,
    getClient,
    ObjectId
};
