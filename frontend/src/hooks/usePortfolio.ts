import { useState, useCallback } from 'react';
import { useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import * as anchor from '@coral-xyz/anchor';
const { PublicKey, SystemProgram } = anchor.web3;
import { IDL, PROGRAM_ID } from '../lib/idl';

export interface PortfolioParams {
    employerWallet: string;
    skills: string[]; // Array of skill credential PDAs
    durationSeconds: number;
}

export function usePortfolio() {
    const { connection } = useConnection();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
    const [txSignature, setTxSignature] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const createPortfolio = useCallback(async (params: PortfolioParams) => {
        if (!anchorWallet) {
            setError('Wallet not connected');
            return;
        }

        setStatus('pending');
        setError(null);

        try {
            const programId = new PublicKey(PROGRAM_ID);
            const provider = new anchor.AnchorProvider(connection, anchorWallet, {
                commitment: 'confirmed',
            });

            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const userPubkey = anchorWallet.publicKey;
            const employerPubkey = new PublicKey(params.employerWallet);
            const skillPubkeys = params.skills.map(s => new PublicKey(s));

            // Generate a clean 8-character portfolio ID
            const portfolioId = Math.random().toString(36).substring(2, 10).padEnd(8, '0');
            const encoder = new TextEncoder();

            // Derive Portfolio PDA using browser-native bytes
            const [portfolioPDA] = PublicKey.findProgramAddressSync(
                [
                    encoder.encode('portfolio'),
                    userPubkey.toBytes(),
                    encoder.encode(portfolioId)
                ],
                programId
            );

            console.log('Step 1: Preparation', { 
                portfolioId, 
                employerPubkey: employerPubkey.toBase58(), 
                skillPubkeys: skillPubkeys.map(k => k.toBase58()),
                duration: params.durationSeconds 
            });

            console.log('Step 2: Building Instruction Natively...');
            
            // 1. Discriminator for createPortfolio
            const discriminator = [54, 26, 137, 113, 59, 182, 53, 225];
            const idBytes = encoder.encode(portfolioId);
            
            // Calculate exact buffer size needed
            const size = 8 + 4 + idBytes.length + 32 + 4 + (skillPubkeys.length * 32) + 8;
            const dataBuffer = new Uint8Array(size);
            const view = new DataView(dataBuffer.buffer);
            
            let offset = 0;
            
            // Write Discriminator
            dataBuffer.set(discriminator, offset);
            offset += 8;
            
            // Write _portfolioId (String: u32 length + bytes)
            view.setUint32(offset, idBytes.length, true);
            offset += 4;
            dataBuffer.set(idBytes, offset);
            offset += idBytes.length;
            
            // Write employer (Pubkey: 32 bytes)
            dataBuffer.set(employerPubkey.toBytes(), offset);
            offset += 32;
            
            // Write skills (Vec<Pubkey>: u32 length + 32 bytes per pubkey)
            view.setUint32(offset, skillPubkeys.length, true);
            offset += 4;
            for (const sp of skillPubkeys) {
                dataBuffer.set(sp.toBytes(), offset);
                offset += 32;
            }
            
            // Write durationSeconds (i64: 8 bytes little endian)
            const durationBN = new anchor.BN(params.durationSeconds.toString());
            dataBuffer.set(durationBN.toArray('le', 8), offset);
            
            // Construct the Raw TransactionInstruction
            const ix = new anchor.web3.TransactionInstruction({
                programId: program.programId,
                keys: [
                    { pubkey: userPubkey, isSigner: true, isWritable: true },
                    { pubkey: portfolioPDA, isSigner: false, isWritable: true },
                    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
                ],
                data: Buffer.from(dataBuffer)
            });

            console.log('Step 3: Creating Transaction...', { ixDataLength: size });
            const tx = new anchor.web3.Transaction().add(ix);
            
            console.log('Step 4: Sending Transaction via Provider...');
            const txSignature = await provider.sendAndConfirm(tx);
            console.log('Step 5: Transaction sent', txSignature);

            setTxSignature(txSignature);
            setStatus('success');
            return { tx: txSignature, portfolioPDA: portfolioPDA.toBase58() };
        } catch (err: any) {
            console.error('Portfolio error:', err);
            setError(err?.message || 'Failed to create portfolio');
            setStatus('error');
        }
    }, [connection, anchorWallet]);

    const reset = useCallback(() => {
        setStatus('idle');
        setError(null);
        setTxSignature(null);
    }, []);

    return { createPortfolio, status, txSignature, error, reset };
}
