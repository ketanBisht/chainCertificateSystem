import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
    await mongoose.connect(process.env.DATABASE_URL as string);
    const User = mongoose.model('User', new mongoose.Schema({ wallet: String, role: String }));
    const Credential = mongoose.model('Credential', new mongoose.Schema({ userWallet: String, skillId: String }));

    const users = await User.find({});
    const credentials = await Credential.find({});

    console.log('--- DATABASE STATUS ---');
    console.log('Total Users:', users.length);
    console.log('Total Credentials:', credentials.length);
    
    users.forEach(u => {
        console.log(`User: ${u.wallet} | Role: ${u.role}`);
    });

    process.exit(0);
}
run().catch(console.error);
