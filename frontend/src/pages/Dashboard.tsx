import React, { useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import {
    ShieldCheck, Upload, FileSignature, ExternalLink,
    Loader2, AlertCircle, RefreshCw, XCircle,
    UserPlus, Crown, Users, Copy, Check, Share2, Lock
} from 'lucide-react';
import { getCredentials, registerOrGetUser, type Credential, type User } from '../lib/api';
import { useMintCredential } from '../hooks/useMintCredential';
import { useInitializeAdmin, useRegisterIssuer, useRevokeIssuer, useAddAdmin } from '../hooks/useAdminActions';
import { useIpfsMetadata } from '../hooks/useIpfsMetadata';
import { CredentialModal } from '../components/CredentialModal';
import { useToast } from '../components/ToastContext';
import { usePortfolio } from '../hooks/usePortfolio';
import { TagFilter } from '../components/TagFilter';

const Dashboard = () => {
    const { connected, publicKey } = useWallet();
    const [activeTab, setActiveTab] = useState<'credentials' | 'issue' | 'admin'>('credentials');
    const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null);
    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [user, setUser] = useState<User | null>(null);
    const [loadingCredentials, setLoadingCredentials] = useState(false);
    const [copied, setCopied] = useState(false);
    const [filterTag, setFilterTag] = useState<string>('All');

    // Portfolio Sharing State
    const [isSharingMode, setIsSharingMode] = useState(false);
    const [selectedSkills, setSelectedSkills] = useState<string[]>([]); // Array of credential IDs
    const [showPortfolioModal, setShowPortfolioModal] = useState(false);

    // Auto-register user on wallet connect
    useEffect(() => {
        if (!connected || !publicKey) return;
        registerOrGetUser(publicKey.toBase58()).then(setUser).catch(console.error);
    }, [connected, publicKey]);

    const fetchCredentials = useCallback(async () => {
        if (!publicKey) return;
        setLoadingCredentials(true);
        try {
            setCredentials(await getCredentials(publicKey.toBase58()));
        } catch (err) {
            console.error('Failed to fetch credentials', err);
        } finally {
            setLoadingCredentials(false);
        }
    }, [publicKey]);

    useEffect(() => {
        if (activeTab === 'credentials' && connected) fetchCredentials();
    }, [activeTab, connected, fetchCredentials]);

    if (!connected) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
                <div className="w-24 h-24 rounded-4xl bg-amber flex items-center justify-center mb-8">
                    <ShieldCheck className="w-10 h-10 text-ink" />
                </div>
                <h2 className="text-4xl font-black tracking-tightest text-ink mb-3">
                    Connect Your Wallet
                </h2>
                <p className="text-muted max-w-sm text-base leading-relaxed">
                    Connect your Solana wallet using the button in the top-right corner to view your credentials.
                </p>
            </div>
        );
    }

    const isIssuer = user?.role === 'ISSUER' || user?.role === 'ADMIN';
    const isAdmin = user?.role === 'ADMIN';

    return (
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 w-full">
            {/* Page title row */}
            <div className="flex items-center justify-between mb-10">
                <div>
                    <h1 className="text-4xl font-black tracking-tightest text-ink">Dashboard</h1>
                    <div className="flex items-center gap-2 mt-1">
                        <p className="text-muted text-sm font-mono flex items-center gap-2">
                            {publicKey?.toBase58().slice(0, 8)}...{publicKey?.toBase58().slice(-6)}
                            <button
                                onClick={() => {
                                    if (publicKey) {
                                        navigator.clipboard.writeText(publicKey.toBase58());
                                        setCopied(true);
                                        setTimeout(() => setCopied(false), 2000);
                                    }
                                }}
                                className="p-1 hover:bg-border rounded text-muted hover:text-ink transition-colors"
                                title="Copy full wallet address"
                            >
                                {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </p>
                        {user && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${user.role === 'ADMIN' ? 'bg-red-100 text-red-600' :
                                    user.role === 'ISSUER' ? 'bg-amber/30 text-ink' :
                                        'bg-border text-muted'
                                }`}>
                                {user.role}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Tab bar */}
            <div className="flex gap-2 mb-8 p-1 bg-border/40 rounded-full w-fit">
                <TabPill
                    label="My Credentials"
                    icon={<ShieldCheck className="w-3.5 h-3.5" />}
                    active={activeTab === 'credentials'}
                    onClick={() => setActiveTab('credentials')}
                />
                {isIssuer && (
                    <TabPill
                        label="Issue Credential"
                        icon={<FileSignature className="w-3.5 h-3.5" />}
                        active={activeTab === 'issue'}
                        onClick={() => setActiveTab('issue')}
                    />
                )}
                {isAdmin && (
                    <TabPill
                        label="Admin"
                        icon={<Crown className="w-3.5 h-3.5" />}
                        active={activeTab === 'admin'}
                        onClick={() => setActiveTab('admin')}
                    />
                )}
            </div>

            {/* Content */}
            {activeTab === 'credentials' && (
                <CredentialList
                    credentials={credentials.filter(c => filterTag === 'All' || c.tag === filterTag)}
                    loading={loadingCredentials}
                    onRefresh={fetchCredentials}
                    setSelectedCredential={setSelectedCredential}
                    isSharingMode={isSharingMode}
                    setIsSharingMode={setIsSharingMode}
                    selectedSkills={selectedSkills}
                    setSelectedSkills={setSelectedSkills}
                    onOpenPortfolioModal={() => setShowPortfolioModal(true)}
                    activeFilter={filterTag}
                    onFilterChange={setFilterTag}
                />
            )}
            {activeTab === 'issue' && (
                <IssueCredentialForm onSuccess={fetchCredentials} />
            )}
            {activeTab === 'admin' && user && (
                <AdminPanel />
            )}

            {/* Shared Components */}
            <CredentialModal
                credential={selectedCredential}
                onClose={() => setSelectedCredential(null)}
            />

            {showPortfolioModal && (
                <PortfolioModal 
                    skills={credentials.filter(c => selectedSkills.includes(c._id))}
                    onClose={() => setShowPortfolioModal(false)}
                    onSuccess={() => {
                        setShowPortfolioModal(false);
                        setIsSharingMode(false);
                        setSelectedSkills([]);
                        fetchCredentials();
                    }}
                />
            )}
        </div>
    );
};

// ─── Tab Pill ────────────────────────────────────────────────────────────────

const TabPill = ({ label, icon, active, onClick }: { label: string; icon?: React.ReactNode; active: boolean; onClick: () => void }) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${active ? 'bg-ink text-card shadow-sm' : 'text-muted hover:text-ink'
            }`}
    >
        {icon}
        {label}
    </button>
);


// ─── My Credentials ──────────────────────────────────────────────────────────

const CredentialList = ({ 
    credentials, 
    loading, 
    onRefresh, 
    setSelectedCredential,
    isSharingMode,
    setIsSharingMode,
    selectedSkills,
    setSelectedSkills,
    onOpenPortfolioModal,
    activeFilter,
    onFilterChange,
}: {
    credentials: Credential[];
    loading: boolean;
    onRefresh: () => void;
    setSelectedCredential: (credential: Credential | null) => void;
    isSharingMode: boolean;
    setIsSharingMode: (val: boolean) => void;
    selectedSkills: string[];
    setSelectedSkills: React.Dispatch<React.SetStateAction<string[]>>;
    onOpenPortfolioModal: () => void;
    activeFilter: string;
    onFilterChange: (tag: string) => void;
}) => (
    <div>
        <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-bold text-ink">
                    {credentials.length > 0 ? `${credentials.length} Credential${credentials.length > 1 ? 's' : ''}` : 'Credentials'}
                </h2>
                {credentials.length > 0 && (
                    <button 
                        onClick={() => {
                            if (isSharingMode) setSelectedSkills([]);
                            setIsSharingMode(!isSharingMode);
                        }}
                        className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all ${
                            isSharingMode ? 'bg-ink text-white' : 'bg-amber/20 text-ink hover:bg-amber/30'
                        }`}
                    >
                        <Share2 className="w-3.5 h-3.5" />
                        {isSharingMode ? 'Cancel Sharing' : 'Share Portfolio'}
                    </button>
                )}
            </div>
            <div className="flex items-center gap-4">
                <TagFilter activeFilter={activeFilter} onFilterChange={onFilterChange} />
                {isSharingMode && (
                    <button 
                        onClick={onOpenPortfolioModal}
                        disabled={selectedSkills.length === 0}
                        className="btn-primary py-1.5 px-4 text-xs disabled:opacity-50"
                    >
                        Create Portfolio ({selectedSkills.length})
                    </button>
                )}
                <button
                    onClick={onRefresh}
                    disabled={loading}
                    className="flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors font-medium"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>
        </div>

        {isSharingMode && (
            <div className="mb-6 p-4 rounded-2xl bg-amber/10 border border-amber/30 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-ink shrink-0" />
                <p className="text-sm text-ink font-medium">
                    Select up to 10 credentials to share with an employer. Shared links are time-limited.
                </p>
            </div>
        )}

        {loading ? (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-muted" />
            </div>
        ) : credentials.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-4xl bg-border/50 flex items-center justify-center mb-5">
                    <ShieldCheck className="w-7 h-7 text-muted" />
                </div>
                <p className="font-bold text-ink mb-1">No credentials yet</p>
                <p className="text-muted text-sm">Ask an authorised issuer to mint a credential for your wallet.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {credentials.map((c, i) => (
                    <CredentialCard
                        key={c._id}
                        credential={c}
                        amber={i % 3 === 1}
                        onClick={() => {
                            if (isSharingMode) {
                                if (selectedSkills.includes(c._id)) {
                                    setSelectedSkills(prev => prev.filter(id => id !== c._id));
                                } else if (selectedSkills.length < 10) {
                                    setSelectedSkills(prev => [...prev, c._id]);
                                }
                            } else {
                                setSelectedCredential(c);
                            }
                        }}
                        isSelected={selectedSkills.includes(c._id)}
                        isSharingMode={isSharingMode}
                    />
                ))}
            </div>
        )}
    </div>
);

const CredentialCard = ({ 
    credential, 
    amber, 
    onClick, 
    isSelected, 
    isSharingMode 
}: { 
    credential: Credential; 
    amber: boolean; 
    onClick: () => void; 
    isSelected?: boolean;
    isSharingMode?: boolean;
}) => {
    const { metadata, loading } = useIpfsMetadata(credential.metadataUri);

    return (
        <div
            onClick={onClick}
            className={`cursor-pointer rounded-4xl p-6 flex flex-col justify-between min-h-[16rem] transition-all hover:-translate-y-1 duration-200 border-2 ${
                isSelected ? 'border-ink shadow-lg ring-4 ring-ink/10' : 'border-transparent'
            } ${amber ? 'bg-amber' : 'surface-card'} shadow-sm hover:shadow-md relative`}
        >
            {isSharingMode && (
                <div className={`absolute top-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected ? 'bg-ink border-ink' : 'bg-white/50 border-ink/20'
                }`}>
                    {isSelected && <Check className="w-4 h-4 text-white" />}
                </div>
            )}
            <div>
                {/* Header: Image or Initial */}
                <div className="flex items-start justify-between mb-4">
                    {loading ? (
                        <div className={`w-12 h-12 rounded-2xl animate-pulse ${amber ? 'bg-ink/10' : 'bg-border'}`} />
                    ) : metadata?.image ? (
                        <img 
                            src={metadata.image.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                            alt={metadata.name}
                            className="w-12 h-12 rounded-2xl object-cover bg-white"
                        />
                    ) : (
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${amber ? 'bg-ink text-amber' : 'bg-ink text-card'}`}>
                            {(metadata?.name || credential.skillId).charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                {/* Body: Title & Description */}
                {loading ? (
                    <div className="space-y-2 mt-2">
                        <div className={`h-6 rounded animate-pulse w-3/4 ${amber ? 'bg-ink/10' : 'bg-border'}`} />
                        <div className={`h-4 rounded animate-pulse w-1/2 ${amber ? 'bg-ink/10' : 'bg-border'}`} />
                    </div>
                ) : (
                    <>
                        <h3 className="font-black text-xl tracking-tightest text-ink leading-tight mb-2 line-clamp-2">
                            {metadata?.name || credential.skillId}
                        </h3>
                        {credential.tag && (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-ink/10 text-[10px] font-black uppercase tracking-widest text-ink mb-3">
                                {credential.tag}
                            </span>
                        )}
                        {metadata?.description && (
                            <p className={`text-sm line-clamp-2 mb-3 leading-relaxed ${amber ? 'text-ink/70' : 'text-muted'}`}>
                                {metadata.description}
                            </p>
                        )}
                    </>
                )}
            </div>

            {/* Footer */}
            <div className={`flex justify-between items-center pt-4 mt-4 border-t ${amber ? 'border-ink/10' : 'border-border'}`}>
                <span className={`text-xs font-medium ${amber ? 'text-ink/60' : 'text-muted'}`}>
                    {new Date(credential.issuedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </span>
                {!isSharingMode && (
                    <a
                        href={`https://explorer.solana.com/tx/${credential.txHash}?cluster=devnet`}
                        target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-xs font-bold hover:opacity-70 transition-opacity text-ink bg-ink/5 px-2.5 py-1 rounded-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        View TX <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                )}
            </div>
        </div>
    );
};

// ─── Portfolio Modal ─────────────────────────────────────────────────────────

const PortfolioModal = ({ skills, onClose, onSuccess }: { 
    skills: Credential[]; 
    onClose: () => void;
    onSuccess: () => void;
}) => {
    const { createPortfolio, status, error } = usePortfolio();
    const [employer, setEmployer] = useState('');
    const [duration, setDuration] = useState(86400); // Default 1 day
    const [portfolioUrl, setPortfolioUrl] = useState<string | null>(null);

    const handleCreate = async () => {
        try {
            const { PublicKey } = await import('@solana/web3.js');
            const { PROGRAM_ID: PID } = await import('../lib/idl');
            const programId = new PublicKey(PID);

            const encoder = new TextEncoder();
            const credentialPDAs = skills.map(s => {
                const [pda] = PublicKey.findProgramAddressSync(
                    [
                        encoder.encode('credential'),
                        new PublicKey(s.userWallet).toBytes(),
                        encoder.encode(s.skillId).slice(0, 32)
                    ],
                    programId
                );
                return pda.toBase58();
            });

            const result = await createPortfolio({
                employerWallet: employer,
                skills: credentialPDAs,
                durationSeconds: duration
            });
            
            if (result) {
                setPortfolioUrl(`${window.location.origin}/portfolio/${result.portfolioPDA}`);
            }
        } catch (err) {
            console.error('Failed to derive PDAs:', err);
        }
    };

    if (portfolioUrl) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
                <div className="relative w-full max-w-md bg-white rounded-[2rem] p-8 shadow-2xl text-center">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Check className="w-10 h-10 text-green-600" />
                    </div>
                    <h2 className="text-3xl font-black text-ink mb-2">Portfolio Created!</h2>
                    <p className="text-muted mb-8 text-sm">Share this link with the employer. It will expire in {duration / 3600} hours.</p>
                    
                    <div className="bg-cream border border-border rounded-2xl p-4 flex items-center justify-between gap-3 mb-8">
                        <p className="text-xs font-mono text-ink truncate flex-1">{portfolioUrl}</p>
                        <button 
                            onClick={() => navigator.clipboard.writeText(portfolioUrl)}
                            className="bg-ink text-white p-2 rounded-xl"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                    </div>
                    
                    <button onClick={onSuccess} className="btn-primary w-full justify-center">Done</button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md bg-white rounded-[2rem] p-8 shadow-2xl">
                <button onClick={onClose} className="absolute top-6 right-6 text-muted hover:text-ink">
                    <XCircle className="w-6 h-6" />
                </button>
                
                <h2 className="text-2xl font-black text-ink mb-1">Create Portfolio</h2>
                <p className="text-muted text-sm mb-6">Sharing {skills.length} selected credentials.</p>

                <div className="space-y-4 mb-8">
                    <Field label="Employer Wallet Address" placeholder="Who can view this?" value={employer} onChange={setEmployer} />
                    
                    <div>
                        <label className="text-sm font-semibold text-ink block mb-2">Access Duration</label>
                        <select 
                            value={duration} 
                            onChange={(e) => setDuration(parseInt(e.target.value))}
                            className="w-full bg-card border border-border rounded-2xl px-4 py-3 text-ink text-sm focus:outline-none focus:border-ink transition-colors"
                        >
                            <option value={3600}>1 Hour</option>
                            <option value={86400}>24 Hours</option>
                            <option value={604800}>7 Days</option>
                            <option value={2592000}>30 Days</option>
                        </select>
                    </div>
                </div>

                {error && <p className="text-red-600 text-xs mb-4">{error}</p>}

                <button 
                    onClick={handleCreate} 
                    disabled={status === 'pending' || !employer}
                    className="btn-primary w-full justify-center py-4"
                >
                    {status === 'pending' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-4 h-4" />}
                    Lock & Share On-Chain
                </button>
            </div>
        </div>
    );
};

// ─── Issue Credential Form ───────────────────────────────────────────────────

const IssueCredentialForm = ({ onSuccess }: { onSuccess: () => void }) => {
    const { showToast } = useToast();
    const { mint, status, error, reset } = useMintCredential();
    const [form, setForm] = useState({ 
        recipientWallet: '', 
        credentialName: '', 
        description: '', 
        skillId: '',
        tag: 'General'
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        showToast('Minting started...', 'loading');
        await mint(form);
    };

    // Watch status changes to fire toasts
    useEffect(() => {
        if (status === 'success') {
            showToast('Credential minted securely on-chain! 🎉', 'success');
            onSuccess();
            reset();
            setForm({ recipientWallet: '', credentialName: '', description: '', skillId: '', tag: 'General' });
        } else if (status === 'error') {
            showToast(error || 'Failed to mint credential', 'error');
            reset();
        }
    }, [status, error, showToast, onSuccess, reset]);

    const isLoading = ['uploading', 'minting', 'logging'].includes(status);
    const statusLabel: Record<string, string> = {
        uploading: 'Uploading metadata to IPFS...',
        minting: 'Minting SBT on-chain...',
        logging: 'Recording in database...',
    };

    return (
        <div className="max-w-xl">
            <h2 className="text-2xl font-black tracking-tightest text-ink mb-1">Issue a Credential</h2>
            <p className="text-muted text-sm mb-8">Mint a Soulbound Token to the recipient's wallet.</p>

            {isLoading && (
                <div className="flex items-center gap-3 p-5 rounded-3xl bg-amber/20 border border-amber mb-6">
                    <Loader2 className="w-5 h-5 animate-spin shrink-0 text-ink" />
                    <p className="text-sm font-medium text-ink">{statusLabel[status]}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <Field label="Recipient Wallet Address" placeholder="Enter Solana address" value={form.recipientWallet}
                        onChange={(v) => setForm({ ...form, recipientWallet: v })} required />
                    <Field label="Credential Name" placeholder="e.g. Certified Rust Developer" value={form.credentialName}
                        onChange={(v) => setForm({ ...form, credentialName: v })} required />
                    <Field label="Skill ID" placeholder="e.g. rust-dev (on-chain seed)" value={form.skillId}
                        onChange={(v) => setForm({ ...form, skillId: v.toLowerCase().replace(/\s+/g, '-') })} required />
                    
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-semibold text-ink">Skill Tag</label>
                        <select
                            value={['Frontend', 'Backend', 'Fullstack', 'DevOps', 'Mobile', 'Web3', 'Design', 'Data Science'].includes(form.tag) ? form.tag : 'Other'}
                            onChange={(e) => {
                                if (e.target.value !== 'Other') {
                                    setForm({ ...form, tag: e.target.value });
                                } else {
                                    setForm({ ...form, tag: '' });
                                }
                            }}
                            className="w-full bg-card border border-border rounded-2xl px-4 py-3 text-ink text-sm focus:outline-none focus:border-ink transition-colors"
                        >
                            {['Frontend', 'Backend', 'Fullstack', 'DevOps', 'Mobile', 'Web3', 'Design', 'Data Science', 'Other'].map(tag => (
                                <option key={tag} value={tag}>{tag}</option>
                            ))}
                        </select>
                        {(!['Frontend', 'Backend', 'Fullstack', 'DevOps', 'Mobile', 'Web3', 'Design', 'Data Science'].includes(form.tag)) && (
                            <input
                                type="text"
                                placeholder="Enter custom tag"
                                value={form.tag}
                                onChange={(e) => setForm({ ...form, tag: e.target.value })}
                                required
                                className="w-full mt-2 bg-card border border-border rounded-2xl px-4 py-3 text-ink text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors"
                            />
                        )}
                    </div>

                    <Field label="Description" placeholder="Brief description" value={form.description}
                        onChange={(v) => setForm({ ...form, description: v })} />

                    <div className="flex items-start gap-2 text-xs text-muted mt-1">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber" />
                        Your wallet must be registered as an authorised issuer on-chain.
                    </div>

                    <button type="submit" className="btn-primary mt-2 w-full justify-center py-4" disabled={isLoading}>
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-4 h-4" />}
                        Mint Soulbound Token
                    </button>
            </form>
        </div>
    );
};

// ─── Admin Panel ─────────────────────────────────────────────────────────────

const AdminPanel = () => {
    const { showToast } = useToast();
    const { initializeAdmin, status: initStatus, error: initError, reset: initReset } = useInitializeAdmin();
    const { registerIssuer, status: regStatus, error: regError, reset: regReset } = useRegisterIssuer();
    const { revokeIssuer, status: revStatus, error: revError, reset: revReset } = useRevokeIssuer();
    const { addAdmin, status: addAdminStatus, error: addAdminError, reset: addAdminReset } = useAddAdmin();
    const [issuerInput, setIssuerInput] = useState('');
    const [adminInput, setAdminInput] = useState('');
    const [issuers, setIssuers] = useState<{ _id: string; wallet: string; createdAt: string }[]>([]);
    const [loadingIssuers, setLoadingIssuers] = useState(false);
    const [isAdminInitialized, setIsAdminInitialized] = useState<boolean | null>(null);
    const [revokingWallet, setRevokingWallet] = useState<string | null>(null);

    // Watch init status
    useEffect(() => {
        if (initStatus === 'success') {
            showToast('Admin initialized on-chain!', 'success');
            initReset();
        } else if (initStatus === 'error') {
            showToast(initError || 'Failed to initialize admin', 'error');
            initReset();
        }
    }, [initStatus, initError, initReset, showToast]);

    // Watch register status
    useEffect(() => {
        if (regStatus === 'success') {
            showToast('Issuer registered successfully!', 'success');
            regReset();
            setIssuerInput('');
            fetchIssuers();
        } else if (regStatus === 'error') {
            showToast(regError || 'Failed to register issuer', 'error');
            regReset();
        }
    }, [regStatus, regError, regReset, showToast]);

    // Watch revoke status
    useEffect(() => {
        if (regStatus === 'success') { // Fix for previous potential issue
             // Logic
        }
    }, [regStatus]);

    useEffect(() => {
        if (revStatus === 'success') {
            showToast('Issuer revoked successfully.', 'success');
            revReset();
            setRevokingWallet(null);
            fetchIssuers();
        } else if (revStatus === 'error') {
            showToast(revError || 'Failed to revoke issuer', 'error');
            revReset();
            setRevokingWallet(null);
        }
    }, [revStatus, revError, revReset, showToast]);

    // Watch add admin status
    useEffect(() => {
        if (addAdminStatus === 'success') {
            showToast('New admin authorized successfully! 👑', 'success');
            addAdminReset();
            setAdminInput('');
        } else if (addAdminStatus === 'error') {
            showToast(addAdminError || 'Failed to add admin', 'error');
            addAdminReset();
        }
    }, [addAdminStatus, addAdminError, addAdminReset, showToast]);

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const { Connection, PublicKey } = await import('@solana/web3.js');
                const { PROGRAM_ID: PID } = await import('../lib/idl');
                const connection = new Connection('https://api.devnet.solana.com');
                const programId = new PublicKey(PID);
                const [adminStatePDA] = PublicKey.findProgramAddressSync([new TextEncoder().encode('admin')], programId);
                const accountInfo = await connection.getAccountInfo(adminStatePDA);
                setIsAdminInitialized(accountInfo !== null);
            } catch (e) { 
                console.error(e); 
                setIsAdminInitialized(false); 
            }
        };
        checkAdmin();
    }, [initStatus]);

    const fetchIssuers = useCallback(async () => {
        setLoadingIssuers(true);
        try {
            const { getIssuers } = await import('../lib/api');
            setIssuers(await getIssuers() as any);
        } catch { /* ignore */ } finally {
            setLoadingIssuers(false);
        }
    }, []);

    useEffect(() => { fetchIssuers(); }, [fetchIssuers]);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        showToast('Registering issuer...', 'loading');
        await registerIssuer(issuerInput.trim());
    };

    const handleRevoke = async (wallet: string) => {
        setRevokingWallet(wallet);
        showToast('Revoking issuer...', 'loading');
        await revokeIssuer(wallet);
    };

    const handleAddAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!adminInput.trim()) return;
        showToast('Authorizing new admin...', 'loading');
        await addAdmin(adminInput.trim());
    };

    return (
        <div className="space-y-10 max-w-2xl">
            {/* Initialize Admin */}
            {isAdminInitialized === false && (
            <section className="surface-card rounded-4xl p-8">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-full bg-amber flex items-center justify-center">
                        <Crown className="w-4 h-4 text-ink" />
                    </div>
                    <div>
                        <h3 className="font-black text-lg text-ink">Initialize Admin</h3>
                        <p className="text-xs text-muted">One-time on-chain setup — registers your wallet as the program admin.</p>
                    </div>
                </div>

                <button
                    onClick={() => {
                        showToast('Initializing admin...', 'loading');
                        initializeAdmin();
                    }}
                    disabled={initStatus === 'pending'}
                    className="btn-primary w-full justify-center py-3"
                >
                    {initStatus === 'pending' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4" />}
                    Initialize Admin On-Chain
                </button>
                <p className="text-xs text-muted mt-3 text-center">
                    ⚠️ If admin is already initialized, this transaction will fail — that's expected.
                </p>
            </section>
            )}

            {/* Authorize Multi-Admin */}
            {isAdminInitialized === true && (
            <section className="surface-card rounded-4xl p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-full bg-amber flex items-center justify-center">
                        <Crown className="w-4 h-4 text-ink" />
                    </div>
                    <div>
                        <h3 className="font-black text-lg text-ink">Add Multi-Admin</h3>
                        <p className="text-xs text-muted">Grant another wallet full administrative access to this program.</p>
                    </div>
                </div>

                <form onSubmit={handleAddAdmin} className="flex gap-3">
                    <input
                        type="text"
                        placeholder="New admin wallet address"
                        value={adminInput}
                        onChange={(e) => setAdminInput(e.target.value)}
                        required
                        className="flex-1 bg-cream border border-border rounded-2xl px-4 py-3 text-ink text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors font-mono"
                    />
                    <button type="submit" disabled={addAdminStatus === 'pending'} className="btn-primary px-6 py-3 shrink-0">
                        {addAdminStatus === 'pending' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                        Add Admin
                    </button>
                </form>
            </section>
            )}

            {/* Register Issuer */}
            <section className="surface-card rounded-4xl p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-full bg-ink flex items-center justify-center">
                        <UserPlus className="w-4 h-4 text-card" />
                    </div>
                    <div>
                        <h3 className="font-black text-lg text-ink">Register Issuer</h3>
                        <p className="text-xs text-muted">Approve a wallet to mint credentials on-chain and in the database.</p>
                    </div>
                </div>

                <form onSubmit={handleRegister} className="flex gap-3 mt-6">
                    <input
                        type="text"
                        placeholder="Issuer wallet address"
                        value={issuerInput}
                        onChange={(e) => setIssuerInput(e.target.value)}
                        required
                        className="flex-1 bg-cream border border-border rounded-2xl px-4 py-3 text-ink text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors font-mono"
                    />
                    <button type="submit" disabled={regStatus === 'pending'} className="btn-primary px-6 py-3 shrink-0">
                        {regStatus === 'pending' ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                        Approve
                    </button>
                </form>

                {/* Issuers list */}
                <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-bold text-ink flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" /> Current Issuers
                        </span>
                        <button onClick={fetchIssuers} className="text-xs text-muted hover:text-ink transition-colors flex items-center gap-1">
                            <RefreshCw className={`w-3 h-3 ${loadingIssuers ? 'animate-spin' : ''}`} /> Refresh
                        </button>
                    </div>
                    {loadingIssuers ? (
                        <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted" /></div>
                    ) : issuers.length === 0 ? (
                        <p className="text-xs text-muted text-center py-4">No issuers registered yet.</p>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {issuers.map((iss) => (
                                <div key={iss._id} className="flex items-center justify-between p-3 rounded-2xl bg-cream border border-border">
                                    <span className="font-mono text-xs text-ink">
                                        {iss.wallet.slice(0, 10)}...{iss.wallet.slice(-8)}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted">
                                            {new Date(iss.createdAt).toLocaleDateString()}
                                        </span>
                                        <button
                                            onClick={() => handleRevoke(iss.wallet)}
                                            disabled={revokingWallet === iss.wallet}
                                            className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                                            title="Revoke issuer on-chain"
                                        >
                                            {revokingWallet === iss.wallet
                                                ? <Loader2 className="w-3 h-3 animate-spin" />
                                                : <XCircle className="w-3 h-3" />}
                                            Revoke
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

// ─── Shared Field ─────────────────────────────────────────────────────────────

const Field = ({ label, placeholder, value, onChange, required }: {
    label: string; placeholder: string; value: string; onChange: (v: string) => void; required?: boolean;
}) => (
    <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-ink">{label}</label>
        <input
            type="text" placeholder={placeholder} value={value} required={required}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-card border border-border rounded-2xl px-4 py-3 text-ink text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors"
        />
    </div>
);

export default Dashboard;
