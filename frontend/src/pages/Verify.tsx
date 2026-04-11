import { useState, useEffect } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { ShieldAlert, BadgeCheck, Loader2, Search, ExternalLink, AlertCircle, ShieldCheck } from 'lucide-react';
import { getCredentials, type Credential } from '../lib/api';
import { PROGRAM_ID } from '../lib/idl';
import { useIpfsMetadata } from '../hooks/useIpfsMetadata';
import { CredentialModal } from '../components/CredentialModal';
import { useConnection } from '@solana/wallet-adapter-react';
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

const Verify = () => {
    const [walletInput, setWalletInput] = useState('');
    const [searchedWallet, setSearchedWallet] = useState('');
    const [credentials, setCredentials] = useState<Credential[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searched, setSearched] = useState(false);
    const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null);
    const [filterTag, setFilterTag] = useState('All');

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        const wallet = walletInput.trim();
        if (!wallet) return;
        setLoading(true);
        setError(null);
        setSearched(false);
        try {
            const results = await getCredentials(wallet);
            setCredentials(results);
            setSearchedWallet(wallet);
            setSearched(true);
        } catch (err: any) {
            setError(err?.message || 'Failed to fetch credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 w-full">
            {/* Hero */}
            <div className="text-center mb-12">
                <div className="w-16 h-16 rounded-4xl bg-amber flex items-center justify-center mx-auto mb-6">
                    <ShieldCheck className="w-7 h-7 text-ink" />
                </div>
                <h1 className="text-5xl font-black tracking-tightest text-ink mb-3">Verify Credentials</h1>
                <p className="text-muted max-w-md mx-auto text-base leading-relaxed">
                    Enter any Solana wallet address to view its on-chain credentials issued through SkillsOnChain.
                </p>
            </div>

            {/* Search form */}
            <form onSubmit={handleSearch} className="flex gap-3 mb-12">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                    <input
                        id="verify-wallet-input"
                        type="text"
                        placeholder="Enter Solana wallet address..."
                        value={walletInput}
                        onChange={(e) => setWalletInput(e.target.value)}
                        className="w-full bg-card border border-border rounded-2xl pl-11 pr-4 py-3.5 text-ink text-sm placeholder:text-muted focus:outline-none focus:border-ink transition-colors font-mono"
                        required
                    />
                </div>
                <button
                    id="verify-search-btn"
                    type="submit"
                    disabled={loading}
                    className="btn-primary px-6 py-3.5 shrink-0"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Verify
                </button>
            </form>

            {/* Error */}
            {error && (
                <div className="flex items-center gap-3 p-5 rounded-3xl bg-red-50 border border-red-200 text-red-700 mb-8">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="flex justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-muted" />
                </div>
            )}

            {/* Results */}
            {searched && !loading && (
                <>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-ink">
                                {credentials.length > 0
                                    ? `${credentials.length} Credential${credentials.length > 1 ? 's' : ''} Found`
                                    : 'No Credentials Found'}
                            </h2>
                            <p className="text-xs font-mono text-muted mt-0.5">
                                {searchedWallet.slice(0, 12)}...{searchedWallet.slice(-8)}
                            </p>
                        </div>
                        <TagFilter activeFilter={filterTag} onFilterChange={setFilterTag} />
                    </div>

                    {credentials.filter(c => filterTag === 'All' || c.tag === filterTag).length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <div className="w-16 h-16 rounded-4xl bg-border/50 flex items-center justify-center mb-5">
                                <ShieldCheck className="w-7 h-7 text-muted" />
                            </div>
                            <p className="font-bold text-ink mb-1">No credentials issued</p>
                            <p className="text-muted text-sm max-w-xs">
                                This wallet hasn't received any credentials yet. Credentials are issued by authorised issuers on-chain.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {credentials
                                .filter(c => filterTag === 'All' || c.tag === filterTag)
                                .map((c) => (
                                <VerifyCard
                                    key={c._id}
                                    credential={c}
                                    onClick={() => setSelectedCredential(c)}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Modal */}
            <CredentialModal 
                credential={selectedCredential} 
                onClose={() => setSelectedCredential(null)} 
            />
        </div>
    );
};

// ─── Verify Card ─────────────────────────────────────────────────────────────

const VerifyCard = ({ credential, onClick }: { credential: Credential; onClick: () => void }) => {
    const { metadata, loading: ipfsLoading } = useIpfsMetadata(credential.metadataUri);
    const { connection } = useConnection();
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
                {/* Header: OnChainBadge + Image/Initial */}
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

                {/* Body: Title & Description */}
                {ipfsLoading ? (
                    <div className="space-y-3 mt-4">
                        <div className="h-7 bg-border rounded animate-pulse w-3/4" />
                        <div className="h-4 bg-border rounded animate-pulse w-full" />
                        <div className="h-4 bg-border rounded animate-pulse w-2/3" />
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
                        <div className="space-y-1.5 mt-auto">
                            <p className="text-xs font-medium text-muted flex items-center gap-2">
                                <span className="w-12 inline-block">Issuer:</span>
                                <span className="font-mono text-ink/80">{credential.issuerWallet.slice(0, 6)}...{credential.issuerWallet.slice(-4)}</span>
                            </p>
                            <p className="text-xs font-medium text-muted flex items-center gap-2">
                                <span className="w-12 inline-block">Holder:</span>
                                <span className="font-mono text-ink/80">{credential.userWallet.slice(0, 6)}...{credential.userWallet.slice(-4)}</span>
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-5 mt-5 border-t border-border">
                <span className="text-xs font-semibold text-muted bg-border/50 px-3 py-1.5 rounded-lg">
                    {new Date(credential.issuedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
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

// ─── On-Chain Badge ───────────────────────────────────────────────────────────

const OnChainBadge = ({ status }: { status: 'checking' | 'verified' | 'failed' }) => {
    if (status === 'checking') {
        return (
            <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-border text-muted">
                <Loader2 className="w-3 h-3 animate-spin" />
                Checking
            </span>
        );
    }
    if (status === 'verified') {
        return (
            <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200">
                <BadgeCheck className="w-3 h-3" />
                On-chain ✓
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
            <ShieldAlert className="w-3 h-3" />
            Not found
        </span>
    );
};

export default Verify;
