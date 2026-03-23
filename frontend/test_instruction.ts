import * as anchor from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, Keypair } from '@solana/web3.js';
import { IDL, PROGRAM_ID } from './src/lib/idl.ts';

const test = async () => {
    try {
        console.log("Setting up test...");
        const programId = new PublicKey(PROGRAM_ID);
        
        // Mock wallet
        const mockWallet: anchor.Wallet = {
            publicKey: Keypair.generate().publicKey,
            signTransaction: async (tx) => tx,
            signAllTransactions: async (txs) => txs,
            payer: Keypair.generate()
        };
        
        const connection = new anchor.web3.Connection('https://api.devnet.solana.com');
        const provider = new anchor.AnchorProvider(connection, mockWallet, { commitment: 'confirmed' });
        
        console.log("Initializing Program...");
        const program = new anchor.Program(IDL as any, programId, provider);
        
        console.log("Setting up variables...");
        const issuerPubkey = mockWallet.publicKey;
        const userPubkey = Keypair.generate().publicKey;
        const skillId = "test-skill";
        const metadataUri = "ipfs://test";

        const [issuerStatePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from('issuer'), issuerPubkey.toBuffer()],
            programId
        );

        const skillIdBytes = Buffer.from(skillId, 'utf8').slice(0, 32);
        const [credentialPDA] = PublicKey.findProgramAddressSync(
            [Buffer.from('credential'), userPubkey.toBuffer(), skillIdBytes],
            programId
        );

        console.log("Calling program.methods.mintCredential...");
        const ix = await program.methods
            .mintCredential(metadataUri, skillId)
            .accounts({
                signer: issuerPubkey,
                issuerState: issuerStatePDA,
                user: userPubkey,
                credential: credentialPDA,
                systemProgram: SystemProgram.programId,
            })
            .rpc();
            
        console.log("RPC called successfully!");

        // Also test admin actions just in case
        console.log("Calling program.methods.initializeAdmin...");
        const [adminStatePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from('admin')],
            programId
        );
        const ix2 = await program.methods
            .initializeAdmin()
            .accounts({
                adminState: adminStatePDA,
                signer: issuerPubkey,
                systemProgram: SystemProgram.programId,
            })
            .instruction();
            
        console.log("Admin Instruction generated successfully!");

    } catch (e: any) {
        console.error("Caught Error:", e);
        console.error("Stack:", e.stack);
    }
};

test();
