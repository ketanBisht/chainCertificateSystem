import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import FormData from 'form-data';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

app.use(cors());
app.use(express.json());

// ------------- Nonce Store (in-memory, 5-min TTL) -------------

const nonceStore = new Map<string, { nonce: string; expiresAt: number }>();
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of nonceStore.entries()) if (v.expiresAt < now) nonceStore.delete(k);
}, 60_000);

// ------------- Auth Middleware -------------

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing auth token' });
    try {
        const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET) as { wallet: string };
        (req as any).wallet = decoded.wallet;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

// ------------- MongoDB Models -------------

const UserSchema = new mongoose.Schema({
    wallet: { type: String, required: true, unique: true },
    role: { type: String, enum: ['USER', 'ISSUER', 'ADMIN'], default: 'USER' },
    createdAt: { type: Date, default: Date.now },
});
const User = mongoose.model('User', UserSchema);

const CredentialSchema = new mongoose.Schema({
    txHash: { type: String, required: true, unique: true },
    issuerWallet: { type: String, required: true },
    userWallet: { type: String, required: true },
    skillId: { type: String, required: true },
    tag: { type: String, default: 'General' },
    metadataUri: { type: String, required: true },
    issuedAt: { type: Date, default: Date.now },
});
const Credential = mongoose.model('Credential', CredentialSchema);

// ------------- DB Connection -------------

mongoose.connect(process.env.DATABASE_URL as string)
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection error:', err));

// ------------- User Routes -------------

// Create or Get User (called on wallet connect)
app.post('/api/users', async (req, res) => {
    const { wallet } = req.body;
    if (!wallet) return res.status(400).json({ error: 'wallet is required' });
    try {
        let user = await User.findOne({ wallet });
        if (!user) {
            user = await User.create({ wallet });
        }
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to find or create user' });
    }
});

// Get user by wallet
app.get('/api/users/:wallet', async (req, res) => {
    try {
        const user = await User.findOne({ wallet: req.params.wallet });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// ------------- Auth Routes -------------

app.get('/api/auth/nonce/:wallet', (req, res) => {
    const { wallet } = req.params;
    if (!wallet) return res.status(400).json({ error: 'wallet is required' });
    const nonce = randomBytes(32).toString('hex');
    nonceStore.set(wallet, { nonce, expiresAt: Date.now() + 5 * 60_000 });
    res.json({ nonce });
});

app.post('/api/auth/verify', async (req, res) => {
    const { wallet, signature } = req.body;
    if (!wallet || !signature) return res.status(400).json({ error: 'wallet and signature are required' });
    
    const store = nonceStore.get(wallet);
    if (!store) return res.status(400).json({ error: 'Nonce expired or not found' });
    
    try {
        const messageBytes = new TextEncoder().encode(`Sign this message to authenticate with SkillsOnChain:\n\n${store.nonce}`);
        const signatureBytes = bs58.decode(signature);
        const publicKeyBytes = bs58.decode(wallet);
        
        const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
        if (!isValid) return res.status(401).json({ error: 'Invalid signature' });
        
        nonceStore.delete(wallet);
        let user = await User.findOne({ wallet });
        if (!user) user = await User.create({ wallet });
        
        const token = jwt.sign({ wallet, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user });
    } catch (err) {
        res.status(401).json({ error: 'Signature verification failed' });
    }
});

// ------------- Issuer Routes -------------

// Admin approves an issuer
app.post('/api/issuers/approve', requireAuth, async (req, res) => {
    const adminWallet = (req as any).wallet;
    const { targetWallet } = req.body;
    try {
        const admin = await User.findOne({ wallet: adminWallet });
        if (admin?.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        // Upsert: create target user if they don't exist, then set ISSUER role
        const updatedUser = await User.findOneAndUpdate(
            { wallet: targetWallet },
            { role: 'ISSUER' },
            { new: true, upsert: true }
        );
        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: 'Failed to approve issuer' });
    }
});

// Admin revokes an issuer
app.patch('/api/issuers/revoke', requireAuth, async (req, res) => {
    const adminWallet = (req as any).wallet;
    const { targetWallet } = req.body;
    try {
        const admin = await User.findOne({ wallet: adminWallet });
        if (admin?.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const updatedUser = await User.findOneAndUpdate(
            { wallet: targetWallet, role: 'ISSUER' },
            { role: 'USER' },
            { new: true }
        );
        if (!updatedUser) return res.status(404).json({ error: 'Issuer not found' });
        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: 'Failed to revoke issuer' });
    }
});


// List all issuers
app.get('/api/issuers', async (_req, res) => {
    try {
        const issuers = await User.find({ role: 'ISSUER' }).select('wallet createdAt');
        res.json(issuers);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch issuers' });
    }
});

// ------------- IPFS / Metadata Routes -------------

// Upload skill metadata JSON to Pinata IPFS, returns the IPFS URI
app.post('/api/metadata/upload', async (req, res) => {
    const { name, description, issuer, skillId, image } = req.body;
    if (!name || !skillId) {
        return res.status(400).json({ error: 'name and skillId are required' });
    }

    const metadata = {
        name,
        description: description || '',
        attributes: [
            { trait_type: 'Skill ID', value: skillId },
            { trait_type: 'Issuer', value: issuer || 'Unknown' },
        ],
        ...(image ? { image } : {}),
    };

    const PINATA_API_KEY = process.env.PINATA_API_KEY;
    const PINATA_API_SECRET = process.env.PINATA_API_SECRET;

    // If no Pinata keys, return a mock URI for local testing
    if (!PINATA_API_KEY || !PINATA_API_SECRET) {
        const mockCid = `localtest-${Date.now()}`;
        console.warn('[IPFS] Pinata keys not set — returning mock CID for local dev');
        return res.json({ uri: `ipfs://${mockCid}`, cid: mockCid, mock: true });
    }

    try {
        const form = new FormData();
        const blob = Buffer.from(JSON.stringify(metadata, null, 2));
        form.append('file', blob, { filename: `${skillId}-metadata.json`, contentType: 'application/json' });
        form.append('pinataMetadata', JSON.stringify({ name: `${skillId}-metadata` }));

        const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', form, {
            headers: {
                ...form.getHeaders(),
                pinata_api_key: PINATA_API_KEY,
                pinata_secret_api_key: PINATA_API_SECRET,
            },
        });
        const cid = response.data.IpfsHash;
        res.json({ uri: `ipfs://${cid}`, cid });
    } catch (error: any) {
        console.error('[IPFS] Pinata upload error:', error?.response?.data || error.message);
        res.status(500).json({ error: 'Failed to upload metadata to IPFS' });
    }
});

// ------------- Credential Routes -------------

// Log a credential issuance (called after on-chain mint succeeds)
app.post('/api/credentials/log', async (req, res) => {
    const { txHash, issuerWallet, userWallet, skillId, metadataUri, tag } = req.body;
    if (!txHash || !issuerWallet || !userWallet || !skillId || !metadataUri) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    try {
        const credential = await Credential.create({ txHash, issuerWallet, userWallet, skillId, metadataUri, tag: tag || 'General' });
        res.json(credential);
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'Credential already logged' });
        }
        res.status(500).json({ error: 'Failed to log credential' });
    }
});

// Get all credentials for a wallet
app.get('/api/credentials/:wallet', async (req, res) => {
    try {
        const credentials = await Credential.find({ userWallet: req.params.wallet }).sort({ issuedAt: -1 });
        res.json(credentials);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch credentials' });
    }
});

// ------------- Start server -------------

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
