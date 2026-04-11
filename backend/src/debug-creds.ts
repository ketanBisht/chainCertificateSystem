import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
    await mongoose.connect(process.env.DATABASE_URL as string);
    const Credential = mongoose.model('Credential', new mongoose.Schema({ userWallet: String, skillId: String }));

    const credentials = await Credential.find({});
    console.log('--- CREDENTIALS IN DB ---');
    credentials.forEach(c => {
        console.log(`User: ${c.userWallet} | Skill: ${c.skillId}`);
    });

    process.exit(0);
}
run().catch(console.error);
