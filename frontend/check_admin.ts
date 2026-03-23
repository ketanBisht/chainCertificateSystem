import * as anchor from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
const PROGRAM_ID = '9epZrp6UCR3pbTcZDhJW3qLZn4p5pqoxvRVxvQmvvezk';

async function checkAdmin() {
    console.log(`Checking Admin for Program: ${PROGRAM_ID}`);
    const connection = new anchor.web3.Connection('https://api.devnet.solana.com');
    const programId = new PublicKey(PROGRAM_ID);
    
    const [adminStatePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from('admin')],
        programId
    );
    
    console.log(`Admin State PDA: ${adminStatePDA.toBase58()}`);
    
    try {
        const accountInfo = await connection.getAccountInfo(adminStatePDA);
        if (accountInfo) {
            // The first 8 bytes are the Anchor discriminator. 
            // The next 32 bytes are the Admin Pubkey.
            const adminPubkeyBytes = accountInfo.data.subarray(8, 40);
            const adminPubkey = new PublicKey(adminPubkeyBytes);
            console.log(`✅ On-Chain Admin Wallet is: ${adminPubkey.toBase58()}`);
        } else {
            console.log('❌ Admin State PDA is NOT initialized yet.');
        }
    } catch (e) {
        console.error('Error fetching account:', e);
    }
}

checkAdmin();
