import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config();

const ADMIN_WALLET = '7M9wyyUqdYiNiQ4DvuY67SjPjoVxhLSxysRigkufhxPB';

async function run() {
    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL not found in .env');
        process.exit(1);
    }

    await mongoose.connect(process.env.DATABASE_URL as string);
    const db = mongoose.connection;
    const collection = db.collection('users');
    
    // 1. Set everyone to USER
    await collection.updateMany({}, { $set: { role: 'USER' } });
    
    // 2. Set the specific wallet to ADMIN
    const result = await collection.updateOne(
        { wallet: ADMIN_WALLET }, 
        { $set: { role: 'ADMIN' } },
        { upsert: true }
    );
    
    console.log(`Role reset complete. Wallet ${ADMIN_WALLET} is now ADMIN.`);
    console.log(`Updated status: ${JSON.stringify(result)}`);
    
    process.exit(0);
}

run().catch(console.error);
