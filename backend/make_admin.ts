import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

dotenv.config();

async function run() {
    await mongoose.connect(process.env.DATABASE_URL as string);
    const db = mongoose.connection;
    const collection = db.collection('users');
    
    const result = await collection.updateMany({}, { $set: { role: 'ADMIN' } });
    console.log(`Updated ${result.modifiedCount} users to ADMIN role.`);
    
    process.exit(0);
}

run().catch(console.error);
