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
            name: 'addAdmin',
            accounts: [
                { name: 'adminState', isMut: true, isSigner: false },
                { name: 'admin', isMut: false, isSigner: true },
            ],
            args: [
                { name: 'newAdmin', type: 'publicKey' },
            ],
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
                { name: 'tag', type: 'string' },
            ],
        },
        {
            name: 'createPortfolio',
            accounts: [
                { name: 'user', isMut: true, isSigner: true },
                { name: 'portfolio', isMut: true, isSigner: false },
                { name: 'systemProgram', isMut: false, isSigner: false },
            ],
            args: [
                { name: '_portfolioId', type: 'string' },
                { name: 'employer', type: 'publicKey' },
                { name: 'skills', type: { vec: 'publicKey' } },
                { name: 'durationSeconds', type: 'i64' },
            ],
        },
    ],
    accounts: [
        {
            name: 'adminState',
            type: {
                kind: 'struct',
                fields: [{ name: 'admins', type: { vec: 'publicKey' } }],
            },
        },
        {
            name: 'issuerState',
            type: {
                kind: 'struct',
                fields: [
                    { name: 'issuer', type: 'publicKey' },
                    { name: 'isActive', type: 'bool' },
                ],
            },
        },
        {
            name: 'credential',
            type: {
                kind: 'struct',
                fields: [
                    { name: 'user', type: 'publicKey' },
                    { name: 'issuer', type: 'publicKey' },
                    { name: 'metadataUri', type: 'string' },
                    { name: 'skillId', type: 'string' },
                    { name: 'tag', type: 'string' },
                    { name: 'issuedAt', type: 'i64' },
                ],
            },
        },
        {
            name: 'portfolio',
            type: {
                kind: 'struct',
                fields: [
                    { name: 'user', type: 'publicKey' },
                    { name: 'employer', type: 'publicKey' },
                    { name: 'skills', type: { vec: 'publicKey' } },
                    { name: 'createdAt', type: 'i64' },
                    { name: 'expiresAt', type: 'i64' },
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
        {
            code: 6002,
            name: 'TooManySkills',
            msg: 'Cannot share more than 10 skills.',
        },
        {
            code: 6003,
            name: 'NotAnAdmin',
            msg: 'The signer is not an authorized admin.',
        },
        {
            code: 6004,
            name: 'TooManyAdmins',
            msg: 'Admin list is full.',
        },
        {
            code: 6005,
            name: 'AdminAlreadyExists',
            msg: 'This wallet is already an admin.',
        },
    ],
} as const;

export const PROGRAM_ID = (typeof process !== 'undefined' ? process.env.VITE_PROGRAM_ID : (import.meta as any).env?.VITE_PROGRAM_ID) || '2WQ3zorFekQHrTqpzutL8rvxKjPaFNuEHjCmrtvZMb9m';
