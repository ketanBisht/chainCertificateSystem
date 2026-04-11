import * as anchor from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import fs from 'fs';

const IDL = JSON.parse(fs.readFileSync('../contracts/target/idl/skills_on_chain.json', 'utf8'));

async function test() {
    console.log("Starting serialization test...");
    
    // We mock the provider and program just to test IDL coder serialization.
    const programId = new PublicKey('11111111111111111111111111111111');
    const program = new anchor.Program(IDL, programId, { connection: null });
    
    const portfolioId = "abcdefgh";
    const employerPubkey = new PublicKey(programId);
    const skillPubkeys = [new PublicKey(programId)];
    const duration = new anchor.BN("3600");
    
    try {
        const coder = program.coder.instruction;
        const ixData = coder.encode("createPortfolio", {
            _portfolioId: portfolioId,
            employer: employerPubkey,
            skills: skillPubkeys,
            durationSeconds: duration
        });
        
        console.log("Success! Encoded length:", ixData.length);
    } catch (e) {
        console.error("Failed serialization:", e.message);
        console.error(e.stack);
    }
}

test();
