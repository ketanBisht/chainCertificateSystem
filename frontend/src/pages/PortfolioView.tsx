import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Connection, PublicKey } from '@solana/web3.js';
import { 
    ShieldCheck, Calendar, AlertCircle, 
    Loader2, ArrowLeft, Clock, Ghost
} from 'lucide-react';
import { IDL, PROGRAM_ID } from '../lib/idl';
import * as anchor from '@coral-xyz/anchor';
import { useIpfsMetadata } from '../hooks/useIpfsMetadata';

const PortfolioView = () => {
    const { pda } = useParams<{ pda: string }>();
    const [portfolioData, setPortfolioData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchPortfolio = async () => {
            if (!pda) return;
            try {
                const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
                const programId = new PublicKey(PROGRAM_ID);
                const provider = new anchor.AnchorProvider(connection, {} as any, {});
                
                // @ts-expect-error
                const program = new anchor.Program(IDL, programId, provider);
                
                const account = await program.account.portfolio.fetch(new PublicKey(pda));
                setPortfolioData(account);
            } catch (err: any) {
                console.error(err);
                setError('Portfolio not found or failed to load.');
            } finally {
                setLoading(false);
            }
        };
        fetchPortfolio();
    }, [pda]);

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-muted" />
            </div>
        );
    }

    if (error || !portfolioData) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
                <Ghost className="w-16 h-16 text-muted mb-4" />
                <h2 className="text-3xl font-black text-ink mb-2">Portfolio Not Found</h2>
                <p className="text-muted mb-8 italic">The shared link may be incorrect or the access hasn't been created yet.</p>
                <Link to="/" className="btn-secondary px-6">Return Home</Link>
            </div>
        );
    }

    const expiresAt = portfolioData.expiresAt.toNumber() * 1000;
    const isExpired = Date.now() > expiresAt;

    return (
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 w-full">
            <Link to="/" className="flex items-center gap-2 text-sm font-bold text-muted hover:text-ink transition-colors mb-10 group">
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Verify
            </Link>

            <div className="surface-card rounded-[2.5rem] p-8 md:p-12 mb-10 relative overflow-hidden">
                {/* Status Banner */}
                <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-3xl font-black uppercase text-[10px] tracking-widest ${
                    isExpired ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
                }`}>
                    {isExpired ? 'Access Expired' : 'Active Portfolio'}
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                    <div>
                        <h1 className="text-4xl font-black tracking-tightest text-ink mb-2">Skill Portfolio</h1>
                        <p className="text-muted text-sm font-mono flex items-center gap-2">
                            Owner: {portfolioData.user.toBase58().slice(0, 10)}...{portfolioData.user.toBase58().slice(-8)}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                    <div className="p-5 rounded-3xl bg-cream border border-border">
                        <div className="flex items-center gap-2 text-xs font-bold text-muted mb-2 uppercase tracking-wide">
                            <Clock className="w-4 h-4" /> Created On
                        </div>
                        <p className="font-bold text-ink">
                            {new Date(portfolioData.createdAt.toNumber() * 1000).toLocaleDateString(undefined, {
                                dateStyle: 'long'
                            })}
                        </p>
                    </div>
                    <div className={`p-5 rounded-3xl border ${
                        isExpired ? 'bg-red-50 border-red-200' : 'bg-amber/10 border-amber/30'
                    }`}>
                        <div className={`flex items-center gap-2 text-xs font-bold mb-2 uppercase tracking-wide ${
                            isExpired ? 'text-red-600' : 'text-ink/60'
                        }`}>
                            <Calendar className="w-4 h-4" /> Access Expires
                        </div>
                        <p className={`font-bold ${isExpired ? 'text-red-700' : 'text-ink'}`}>
                            {new Date(expiresAt).toLocaleString(undefined, {
                                dateStyle: 'long',
                                timeStyle: 'short'
                            })}
                        </p>
                    </div>
                </div>

                {isExpired && (
                    <div className="p-6 rounded-3xl bg-red-50 border border-red-200 flex items-start gap-4 mb-10">
                        <AlertCircle className="w-6 h-6 text-red-600 shrink-0" />
                        <div>
                            <h4 className="font-bold text-red-700 mb-1">Access Restricted</h4>
                            <p className="text-sm text-red-600 leading-relaxed">
                                This portfolio has reached its expiration date as set by the owner. 
                                The skill credentials below are currently frozen and cannot be verified through this link.
                            </p>
                        </div>
                    </div>
                )}

                <h3 className="text-xl font-black text-ink mb-6 flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-amber" /> Shared Skills ({portfolioData.skills.length})
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {portfolioData.skills.map((skillPDA: PublicKey) => (
                        <PortfolioSkillCard 
                            key={skillPDA.toBase58()} 
                            pda={skillPDA} 
                            isExpired={isExpired} 
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

const PortfolioSkillCard = ({ pda, isExpired }: { pda: PublicKey; isExpired: boolean }) => {
    const [skillData, setSkillData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSkill = async () => {
            try {
                const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
                const programId = new PublicKey(PROGRAM_ID);
                const provider = new anchor.AnchorProvider(connection, {} as any, {});
                
                // @ts-expect-error
                const program = new anchor.Program(IDL, programId, provider);
                const account = await program.account.credential.fetch(pda);
                setSkillData(account);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchSkill();
    }, [pda]);

    const { metadata, loading: ipfsLoading } = useIpfsMetadata(skillData?.metadataUri || '');

    if (loading) return <div className="h-32 bg-border/20 rounded-3xl animate-pulse" />;
    if (!skillData) return null;

    return (
        <div className={`p-5 rounded-3xl border transition-all ${
            isExpired ? 'bg-border/30 border-border opacity-60' : 'bg-white border-border/50 hover:shadow-md'
        }`}>
            <div className="flex items-center gap-4">
                {ipfsLoading ? (
                    <div className="w-12 h-12 bg-border rounded-2xl animate-pulse" />
                ) : metadata?.image ? (
                    <img src={metadata.image.replace('ipfs://', 'https://ipfs.io/ipfs/')} className="w-12 h-12 rounded-2xl object-cover" />
                ) : (
                    <div className="w-12 h-12 bg-ink text-white rounded-2xl flex items-center justify-center font-black">
                        {(metadata?.name || skillData.skillId).charAt(0).toUpperCase()}
                    </div>
                )}
                <div>
                    <h4 className="font-black text-ink">{metadata?.name || skillData.skillId}</h4>
                    <span className="text-[10px] font-black uppercase text-amber tracking-widest">{skillData.tag}</span>
                </div>
            </div>
        </div>
    );
};

export default PortfolioView;
