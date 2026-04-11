import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Connection, PublicKey } from '@solana/web3.js';
import { ShieldAlert, BadgeCheck, Loader2, ExternalLink, ArrowLeft } from 'lucide-react';
import { getCredentials, type Credential } from '../lib/api';
import { PROGRAM_ID } from '../lib/idl';
import { useIpfsMetadata } from '../hooks/useIpfsMetadata';
import { CredentialModal } from '../components/CredentialModal';
import { TagFilter } from '../components/TagFilter';

// ─── On-chain PDA lookup ─────────────────────────────────────────────────────

async function checkOnChain(userWallet: string, skillId: string, connection: Connection): Promise<boolean> {
    try {
        const programId = new PublicKey(PROGRAM_ID);
        const encoder = new TextEncoder();
        const [credentialPDA] = PublicKey.findProgramAddressSync(
            [encoder.encode('credential'), new PublicKey(userWallet).toBytes(), encoder.encode(skillId).slice(0, 32)],
            programId
        );
        const info = await connection.getAccountInfo(credentialPDA);
        return info !== null;
    } catch {
        return false;
    }
}

// ─── Page ────────────────────────────────────────────────────────────────────

const ProfilePage = () => {
    const { wallet } = useParams<{ wallet: string }>();
    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null);
    const [filterTag, setFilterTag] = useState<string>('All');

    useEffect(() => {
        if (!wallet) return;
        let isMounted = true;
        
        const fetchProfile = async () => {
            try {
                const results = await getCredentials(wallet);
                if (isMounted) {
                    setCredentials(results);
                    setError(null);
                }
            } catch (err: any) {
                if (isMounted) setError(err?.message || 'Failed to fetch credentials');
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchProfile();
        return () => { isMounted = false; };
    }, [wallet]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <Loader2 className="w-10 h-10 animate-spin text-muted" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 w-full text-center">
                <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-ink mb-2">Error Loading Profile</h1>
                <p className="text-muted">{error}</p>
                <Link to="/" className="inline-block mt-6 text-sm font-semibold text-ink hover:underline">
                    &larr; Return Home
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 w-full">
            {/* Nav */}
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink transition-colors mb-10">
                <ArrowLeft className="w-4 h-4" />
                Home
            </Link>

            {/* Profile Header */}
            <div className="mb-12">
                <div className="w-20 h-20 rounded-4xl bg-ink flex items-center justify-center mb-6">
                    <span className="text-3xl font-black text-amber">
                        {wallet?.slice(0, 2).toUpperCase()}
                    </span>
                </div>
                <h1 className="text-4xl font-black tracking-tightest text-ink mb-2">Public Profile</h1>
                <p className="font-mono text-muted break-all">
                    {wallet}
                </p>
                <div className="flex items-center gap-2 mt-4">
                    <span className="px-3 py-1 rounded-full bg-amber/20 text-ink/80 text-xs font-bold">
                        {credentials.length} Credential{credentials.length !== 1 ? 's' : ''} Earned
                    </span>
                </div>
            </div>

            {/* Filter */}
            {credentials.length > 0 && (
                <TagFilter activeFilter={filterTag} onFilterChange={setFilterTag} />
            )}

            {/* Credentials Grid */}
            {credentials.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 rounded-4xl border-2 border-dashed border-border text-center">
                    <p className="text-lg font-bold text-ink mb-2">No credentials yet.</p>
                    <p className="text-muted text-sm">This wallet hasn't earned any verified skills.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {credentials
                        .filter(c => filterTag === 'All' || c.tag === filterTag)
                        .map((c) => (
                        <ProfileCard 
                            key={c._id} 
                            credential={c} 
                            onClick={() => setSelectedCredential(c)}
                        />
                    ))}
                </div>
            )}

            {/* Modal */}
            <CredentialModal 
                credential={selectedCredential} 
                onClose={() => setSelectedCredential(null)} 
            />
        </div>
    );
};

// ─── Profile Card (reused logic from Verify) ──────────────────────────────────

const ProfileCard = ({ credential, onClick }: { credential: Credential; onClick: () => void }) => {
    const { metadata, loading: ipfsLoading } = useIpfsMetadata(credential.metadataUri);
    // Profile page doesn't require wallet connect, so we use a generic public RPC for onChain check
    const [connection] = useState(() => new Connection('https://api.devnet.solana.com', 'confirmed'));
    const [onChainStatus, setOnChainStatus] = useState<'checking' | 'verified' | 'failed'>('checking');

    useEffect(() => {
        let isMounted = true;
        checkOnChain(credential.userWallet, credential.skillId, connection).then((verified) => {
            if (isMounted) setOnChainStatus(verified ? 'verified' : 'failed');
        });
        return () => { isMounted = false; };
    }, [credential, connection]);

    return (
        <div 
            onClick={onClick}
            className="cursor-pointer surface-card rounded-4xl p-6 flex flex-col justify-between min-h-[18rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg border border-transparent hover:border-ink/10"
        >
            <div>
                <div className="flex items-start justify-between mb-5">
                    <OnChainBadge status={onChainStatus} />
                    {ipfsLoading ? (
                        <div className="w-14 h-14 rounded-2.5xl bg-border animate-pulse" />
                    ) : metadata?.image ? (
                        <img 
                            src={metadata.image.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                            alt={metadata.name}
                            className="w-14 h-14 rounded-2.5xl object-cover bg-white shadow-sm"
                        />
                    ) : (
                        <div className="w-14 h-14 rounded-2.5xl bg-ink text-card flex items-center justify-center text-xl font-black shadow-sm">
                            {(metadata?.name || credential.skillId).charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                {ipfsLoading ? (
                    <div className="space-y-3 mt-4">
                        <div className="h-7 bg-border rounded animate-pulse w-3/4" />
                        <div className="h-4 bg-border rounded animate-pulse w-full" />
                    </div>
                ) : (
                    <div className="mt-2">
                        <h3 className="font-black text-2xl tracking-tightest text-ink leading-tight mb-2 line-clamp-2">
                            {metadata?.name || credential.skillId}
                        </h3>
                        {metadata?.description && (
                            <p className="text-sm text-muted line-clamp-2 mb-4 leading-relaxed">
                                {metadata.description}
                            </p>
                        )}
                        <p className="text-xs font-medium text-muted flex items-center gap-2 mt-auto">
                            <span className="w-12 inline-block">Issuer:</span>
                            <span className="font-mono text-ink/80">{credential.issuerWallet.slice(0, 6)}...{credential.issuerWallet.slice(-4)}</span>
                        </p>
                    </div>
                )}
            </div>

            <div className="flex justify-between items-center pt-5 mt-5 border-t border-border">
                <span className="text-xs font-semibold text-muted bg-border/50 px-3 py-1.5 rounded-lg">
                    {new Date(credential.issuedAt).toLocaleDateString()}
                </span>
                <a
                    href={`https://explorer.solana.com/tx/${credential.txHash}?cluster=devnet`}
                    target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs font-bold hover:opacity-70 transition-opacity text-ink bg-ink/5 px-3 py-1.5 rounded-lg"
                >
                    View TX <ExternalLink className="w-3.5 h-3.5" />
                </a>
            </div>
        </div>
    );
};

const OnChainBadge = ({ status }: { status: 'checking' | 'verified' | 'failed' }) => {
    if (status === 'checking') {
        return (
            <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-border text-muted">
                <Loader2 className="w-3 h-3 animate-spin" /> Check
            </span>
        );
    }
    if (status === 'verified') {
        return (
            <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200">
                <BadgeCheck className="w-3 h-3" /> Valid
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
            <ShieldAlert className="w-3 h-3" /> Invalid
        </span>
    );
};


export default ProfilePage;
