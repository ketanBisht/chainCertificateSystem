import { useState, useCallback } from 'react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import * as anchor from '@coral-xyz/anchor';
const { PublicKey, SystemProgram } = anchor.web3;
import { IDL, PROGRAM_ID } from '../lib/idl';
import { uploadMetadata, logCredential } from '../lib/api';

export interface MintParams {
    recipientWallet: string;
    credentialName: string;
    description: string;
    skillId: string;
    tag: string;
}

export type MintStatus = 'idle' | 'uploading' | 'minting' | 'logging' | 'success' | 'error';

export function useMintCredential() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<MintStatus>('idle');
    const [txSignature, setTxSignature] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mint = useCallback(async (params: MintParams) => {
        if (!wallet.publicKey || !wallet.signTransaction) {
            setError('Wallet not connected');
            return;
        }

        setStatus('uploading');
        setError(null);
        setTxSignature(null);

        try {
            // 1. Upload metadata to IPFS
            const { uri } = await uploadMetadata({
                name: params.credentialName,
                description: params.description,
                issuer: wallet.publicKey.toBase58(),
                skillId: params.skillId,
            });

            // 2. Mint on-chain via Anchor
            setStatus('minting');
            const programId = new PublicKey(PROGRAM_ID);
            if (!anchorWallet) throw new Error("Anchor wallet not found");
            const provider = new anchor.AnchorProvider(connection, anchorWallet, {
                commitment: 'confirmed',
            });

            // Anchor 0.29 Program constructor
            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const issuerPubkey = wallet.publicKey;
            const userPubkey = new PublicKey(params.recipientWallet);

            const encoder = new TextEncoder();
            // Derive PDAs
            const [issuerStatePDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('issuer'), issuerPubkey.toBytes()],
                programId
            );

            const skillIdBytes = encoder.encode(params.skillId).slice(0, 32);
            const [credentialPDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('credential'), userPubkey.toBytes(), skillIdBytes],
                programId
            );

            const tx = await program.methods
                .mintCredential(uri, params.skillId, params.tag)
                .accounts({
                    signer: issuerPubkey,
                    issuerState: issuerStatePDA,
                    user: userPubkey,
                    credential: credentialPDA,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            setTxSignature(tx);

            // 3. Log credential to backend
            setStatus('logging');
            await logCredential({
                txHash: tx,
                issuerWallet: issuerPubkey.toBase58(),
                userWallet: params.recipientWallet,
                skillId: params.skillId,
                metadataUri: uri,
                tag: params.tag,
            });

            setStatus('success');
        } catch (err: any) {
            console.error('Mint error:', err);
            setError(err?.stack?.toString() || err?.message || 'An unknown error occurred');
            setStatus('error');
        }
    }, [connection, wallet]);

    const reset = useCallback(() => {
        setStatus('idle');
        setError(null);
        setTxSignature(null);
    }, []);

    return { mint, status, txSignature, error, reset };
}
