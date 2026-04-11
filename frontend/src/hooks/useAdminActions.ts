import { useCallback, useState } from 'react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import * as anchor from '@coral-xyz/anchor';
const { PublicKey, SystemProgram } = anchor.web3;
import { IDL, PROGRAM_ID } from '../lib/idl';
import { approveIssuer, getAuthNonce, verifyAuthSignature } from '../lib/api';
import bs58 from 'bs58';

type ActionStatus = 'idle' | 'pending' | 'success' | 'error';

// ─── Initialize Admin ────────────────────────────────────────────────────────

export function useInitializeAdmin() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<ActionStatus>('idle');
    const [error, setError] = useState<string | null>(null);

    const initializeAdmin = useCallback(async () => {
        if (!wallet.publicKey || !wallet.signTransaction) {
            setError('Wallet not connected');
            return;
        }
        setStatus('pending');
        setError(null);
        try {
            const programId = new PublicKey(PROGRAM_ID);
            if (!anchorWallet) throw new Error("Anchor wallet not found");
            const provider = new anchor.AnchorProvider(connection, anchorWallet, { commitment: 'confirmed' });
            
            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const [adminStatePDA] = PublicKey.findProgramAddressSync(
                [new TextEncoder().encode('admin')],
                programId
            );

            await program.methods
                .initializeAdmin()
                .accounts({
                    adminState: adminStatePDA,
                    signer: wallet.publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            setStatus('success');
        } catch (err: any) {
            console.error('initializeAdmin error:', err);
            setError(err?.stack?.toString() || err?.message || 'Failed to initialize admin');
            setStatus('error');
        }
    }, [connection, wallet]);

    const reset = useCallback(() => { setStatus('idle'); setError(null); }, []);
    return { initializeAdmin, status, error, reset };
}

// ─── Register Issuer ─────────────────────────────────────────────────────────

export function useRegisterIssuer() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<ActionStatus>('idle');
    const [error, setError] = useState<string | null>(null);

    const registerIssuer = useCallback(async (issuerWalletStr: string) => {
        if (!wallet.publicKey || !wallet.signTransaction || !wallet.signMessage) {
            setError('Wallet not connected or does not support message signing');
            return;
        }
        setStatus('pending');
        setError(null);
        try {
            const programId = new PublicKey(PROGRAM_ID);
            if (!anchorWallet) throw new Error("Anchor wallet not found");
            const provider = new anchor.AnchorProvider(connection, anchorWallet, { commitment: 'confirmed' });
            
            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const issuerPubkey = new PublicKey(issuerWalletStr);
            const adminPubkey = wallet.publicKey;

            const encoder = new TextEncoder();
            const [adminStatePDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('admin')],
                programId
            );
            const [issuerStatePDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('issuer'), issuerPubkey.toBytes()],
                programId
            );

            // 1. Register on-chain
            await program.methods
                .registerIssuer()
                .accounts({
                    adminState: adminStatePDA,
                    admin: adminPubkey,
                    issuer: issuerPubkey,
                    issuerState: issuerStatePDA,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            // 2. Auth via Nonce signature
            const { nonce } = await getAuthNonce(adminPubkey.toBase58());
            const message = new TextEncoder().encode(`Sign this message to authenticate with SkillsOnChain:\n\n${nonce}`);
            const signatureBytes = await wallet.signMessage(message);
            const signature = bs58.encode(signatureBytes);
            const { token } = await verifyAuthSignature(adminPubkey.toBase58(), signature);

            // 3. Sync to backend DB using JWT
            await approveIssuer(issuerWalletStr, token);

            setStatus('success');
        } catch (err: any) {
            console.error('registerIssuer error:', err);
            setError(err?.stack?.toString() || err?.message || 'Failed to register issuer');
            setStatus('error');
        }
    }, [connection, wallet]);

    const reset = useCallback(() => { setStatus('idle'); setError(null); }, []);
    return { registerIssuer, status, error, reset };
}

// ─── Revoke Issuer ────────────────────────────────────────────────────────────

export function useRevokeIssuer() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<ActionStatus>('idle');
    const [error, setError] = useState<string | null>(null);

    const revokeIssuer = useCallback(async (issuerWalletStr: string) => {
        if (!wallet.publicKey || !wallet.signTransaction || !wallet.signMessage) {
            setError('Wallet not connected or does not support message signing');
            return;
        }
        setStatus('pending');
        setError(null);
        try {
            const programId = new PublicKey(PROGRAM_ID);
            if (!anchorWallet) throw new Error('Anchor wallet not found');
            const provider = new anchor.AnchorProvider(connection, anchorWallet, { commitment: 'confirmed' });

            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const issuerPubkey = new PublicKey(issuerWalletStr);
            const adminPubkey = wallet.publicKey;

            const encoder = new TextEncoder();
            const [adminStatePDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('admin')],
                programId
            );
            const [issuerStatePDA] = PublicKey.findProgramAddressSync(
                [encoder.encode('issuer'), issuerPubkey.toBytes()],
                programId
            );

            // 1. Revoke on-chain
            await program.methods
                .revokeIssuer()
                .accounts({
                    adminState: adminStatePDA,
                    admin: adminPubkey,
                    issuer: issuerPubkey,
                    issuerState: issuerStatePDA,
                })
                .rpc();

            // 2. Auth via Nonce signature
            const { nonce } = await getAuthNonce(adminPubkey.toBase58());
            const message = new TextEncoder().encode(`Sign this message to authenticate with SkillsOnChain:\n\n${nonce}`);
            const signatureBytes = await wallet.signMessage(message);
            const signature = bs58.encode(signatureBytes);
            const { token } = await verifyAuthSignature(adminPubkey.toBase58(), signature);

            // 3. Sync to backend DB using JWT
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/issuers/revoke`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ targetWallet: issuerWalletStr }),
            });
            if (!res.ok) throw new Error((await res.json()).error || 'Failed to sync revocation');

            setStatus('success');
        } catch (err: any) {
            console.error('revokeIssuer error:', err);
            setError(err?.stack?.toString() || err?.message || 'Failed to revoke issuer');
            setStatus('error');
        }
    }, [connection, wallet, anchorWallet]);

    const reset = useCallback(() => { setStatus('idle'); setError(null); }, []);
    return { revokeIssuer, status, error, reset };
}

// ─── Add Admin ──────────────────────────────────────────────────────────────

export function useAddAdmin() {
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();
    const [status, setStatus] = useState<ActionStatus>('idle');
    const [error, setError] = useState<string | null>(null);

    const addAdmin = useCallback(async (newAdminWalletStr: string) => {
        if (!wallet.publicKey || !wallet.signTransaction) {
            setError('Wallet not connected');
            return;
        }
        setStatus('pending');
        setError(null);
        try {
            const programId = new PublicKey(PROGRAM_ID);
            if (!anchorWallet) throw new Error("Anchor wallet not found");
            const provider = new anchor.AnchorProvider(connection, anchorWallet, { commitment: 'confirmed' });
            
            // @ts-expect-error
            const program = new anchor.Program(IDL, programId, provider);

            const [adminStatePDA] = PublicKey.findProgramAddressSync(
                [new TextEncoder().encode('admin')],
                programId
            );

            await program.methods
                .addAdmin(new PublicKey(newAdminWalletStr))
                .accounts({
                    adminState: adminStatePDA,
                    admin: wallet.publicKey,
                })
                .rpc();

            setStatus('success');
        } catch (err: any) {
            console.error('addAdmin error:', err);
            setError(err?.message || 'Failed to add admin');
            setStatus('error');
        }
    }, [connection, wallet, anchorWallet]);

    const reset = useCallback(() => { setStatus('idle'); setError(null); }, []);
    return { addAdmin, status, error, reset };
}

