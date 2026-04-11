import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({ baseURL: API_URL });

export interface Credential {
    _id: string;
    txHash: string;
    issuerWallet: string;
    userWallet: string;
    skillId: string;
    tag: string;
    metadataUri: string;
    issuedAt: string;
}

export interface User {
    _id: string;
    wallet: string;
    role: 'USER' | 'ISSUER' | 'ADMIN';
    createdAt: string;
}

/** Register or fetch user by wallet. Call on wallet connect. */
export async function registerOrGetUser(wallet: string): Promise<User> {
    const { data } = await api.post<User>('/api/users', { wallet });
    return data;
}

/** Get user details (role) by wallet. */
export async function getUser(wallet: string): Promise<User> {
    const { data } = await api.get<User>(`/api/users/${wallet}`);
    return data;
}

/** Get all credentials for a given wallet. */
export async function getCredentials(wallet: string): Promise<Credential[]> {
    const { data } = await api.get<Credential[]>(`/api/credentials/${wallet}`);
    return data;
}

/** Upload metadata to IPFS via backend (Pinata). Returns the IPFS URI. */
export async function uploadMetadata(params: {
    name: string;
    description: string;
    issuer: string;
    skillId: string;
}): Promise<{ uri: string; cid: string; mock?: boolean }> {
    const { data } = await api.post('/api/metadata/upload', params);
    return data;
}

/** Log a credential issuance after a successful on-chain tx. */
export async function logCredential(params: {
    txHash: string;
    issuerWallet: string;
    userWallet: string;
    skillId: string;
    metadataUri: string;
    tag: string;
}): Promise<Credential> {
    const { data } = await api.post<Credential>('/api/credentials/log', params);
    return data;
}

/** Admin: approve an issuer. Requires JWT built via nonce auth. */
export async function approveIssuer(targetWallet: string, token: string): Promise<User> {
    const { data } = await api.post<User>('/api/issuers/approve', 
        { targetWallet },
        { headers: { Authorization: `Bearer ${token}` } }
    );
    return data;
}

/** Admin: revoke an issuer. Requires JWT built via nonce auth. */
export async function revokeIssuer(targetWallet: string, token: string): Promise<User> {
    const { data } = await api.patch<User>('/api/issuers/revoke', 
        { targetWallet },
        { headers: { Authorization: `Bearer ${token}` } }
    );
    return data;
}

/** Auth: Get a nonce for signing */
export async function getAuthNonce(wallet: string): Promise<{ nonce: string }> {
    const { data } = await api.get<{ nonce: string }>(`/api/auth/nonce/${wallet}`);
    return data;
}

/** Auth: Verify signature to get JWT */
export async function verifyAuthSignature(wallet: string, signature: string): Promise<{ token: string, user: User }> {
    const { data } = await api.post<{ token: string, user: User }>('/api/auth/verify', { wallet, signature });
    return data;
}

/** Get list of all approved issuers. */
export async function getIssuers(): Promise<Pick<User, '_id' | 'wallet' | 'createdAt'>[]> {
    const { data } = await api.get('/api/issuers');
    return data;
}

export default api;
