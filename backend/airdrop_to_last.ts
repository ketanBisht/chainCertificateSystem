import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import { execSync } from 'child_process';

dotenv.config();

async function run() {
    await mongoose.connect(process.env.DATABASE_URL as string);
    const db = mongoose.connection;
    const collection = db.collection('users');
    
    // Get the most recently created/updated user
    const lastUser = await collection.findOne({}, { sort: { _id: -1 } });
    
    if (lastUser && lastUser.wallet) {
        console.log(`Found wallet: ${lastUser.wallet}`);
        console.log('Requesting airdrop on Devnet...');
        
        try {
            const output = execSync(`solana airdrop 2 ${lastUser.wallet} --url devnet`);
            console.log(output.toString());
        } catch (e: any) {
            console.error('Airdrop failed. The devnet faucet might be rate-limited.');
            if (e.stdout) console.error(e.stdout.toString());
            if (e.stderr) console.error(e.stderr.toString());
        }
    } else {
        console.log('No user found in database.');
    }
    
    process.exit(0);
}

run().catch(console.error);
