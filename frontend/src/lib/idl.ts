/**
 * Anchor IDL for the skills_on_chain program.
 * Program ID: 9epZrp6UCR3pbTcZDhJW3qLZn4p5pqoxvRVxvQmvvezk
 * Deployed: Solana Devnet — March 2026
 *
 * This IDL mirrors the Rust program structure and is used by @coral-xyz/anchor
 * to build typed instructions on the client side.
 */

export const IDL = {
    version: '0.1.0',
    name: 'skills_on_chain',
    instructions: [
        {
            name: 'initializeAdmin',
            accounts: [
                { name: 'adminState', isMut: true, isSigner: false },
                { name: 'signer', isMut: true, isSigner: true },
                { name: 'systemProgram', isMut: false, isSigner: false },
            ],
            args: [],
        },
        {
            name: 'registerIssuer',
            accounts: [
                { name: 'adminState', isMut: false, isSigner: false },
                { name: 'admin', isMut: true, isSigner: true },
                { name: 'issuer', isMut: false, isSigner: false },
                { name: 'issuerState', isMut: true, isSigner: false },
                { name: 'systemProgram', isMut: false, isSigner: false },
            ],
            args: [],
        },
        {
            name: 'revokeIssuer',
            accounts: [
                { name: 'adminState', isMut: false, isSigner: false },
                { name: 'admin', isMut: true, isSigner: true },
                { name: 'issuer', isMut: false, isSigner: false },
                { name: 'issuerState', isMut: true, isSigner: false },
            ],
            args: [],
        },
        {
            name: 'mintCredential',
            accounts: [
                { name: 'signer', isMut: true, isSigner: true },
                { name: 'issuerState', isMut: false, isSigner: false },
                { name: 'user', isMut: false, isSigner: false },
                { name: 'credential', isMut: true, isSigner: false },
                { name: 'systemProgram', isMut: false, isSigner: false },
            ],
            args: [
                { name: 'metadataUri', type: 'string' },
                { name: 'skillId', type: 'string' },
            ],
        },
    ],
    accounts: [
        {
            name: 'AdminState',
            type: {
                kind: 'struct',
                fields: [{ name: 'admin', type: 'publicKey' }],
            },
        },
        {
            name: 'IssuerState',
            type: {
                kind: 'struct',
                fields: [
                    { name: 'issuer', type: 'publicKey' },
                    { name: 'isActive', type: 'bool' },
                ],
            },
        },
        {
            name: 'Credential',
            type: {
                kind: 'struct',
                fields: [
                    { name: 'user', type: 'publicKey' },
                    { name: 'issuer', type: 'publicKey' },
                    { name: 'metadataUri', type: 'string' },
                    { name: 'skillId', type: 'string' },
                    { name: 'issuedAt', type: 'i64' },
                ],
            },
        },
    ],
    errors: [
        {
            code: 6000,
            name: 'UnauthorizedIssuer',
            msg: 'Issuer is not authorized or active.',
        },
        {
            code: 6001,
            name: 'IssuerAlreadyRevoked',
            msg: 'Issuer is already revoked.',
        },
    ],
} as const;

export const PROGRAM_ID = (typeof process !== 'undefined' ? process.env.VITE_PROGRAM_ID : (import.meta as any).env?.VITE_PROGRAM_ID) || '6k7epNDuEU7YW5rqR6bsd9y1nSxmm136FYTphjMNmynY';
