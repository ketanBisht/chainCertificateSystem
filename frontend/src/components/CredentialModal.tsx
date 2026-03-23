import { X, ExternalLink, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { Credential } from '../lib/api';
import { useIpfsMetadata } from '../hooks/useIpfsMetadata';

interface CredentialModalProps {
    credential: Credential | null;
    onClose: () => void;
    amber?: boolean;
}

export const CredentialModal = ({ credential, onClose, amber = false }: CredentialModalProps) => {
    // Only fetch if modal is open
    const { metadata, loading } = useIpfsMetadata(credential?.metadataUri || '');

    if (!credential) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-ink/20 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />
            
            <div className="relative w-full max-w-lg bg-white rounded-[2rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header Pattern / Color */}
                <div className={`h-32 ${amber ? 'bg-amber' : 'bg-surface-card'} p-6 flex items-start justify-between relative`}>
                    <button 
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 rounded-full bg-white/50 hover:bg-white text-ink transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    
                    {/* Badge Icon overlay */}
                    <div className="absolute -bottom-10 left-8">
                        {loading ? (
                            <div className={`w-24 h-24 rounded-3xl border-4 border-white animate-pulse ${amber ? 'bg-amber-600/20' : 'bg-border'}`} />
                        ) : metadata?.image ? (
                            <img 
                                src={metadata.image.replace('ipfs://', 'https://ipfs.io/ipfs/')} 
                                alt={metadata.name || 'Credential image'}
                                className="w-24 h-24 rounded-3xl border-4 border-white object-cover bg-white shadow-lg"
                            />
                        ) : (
                            <div className="w-24 h-24 rounded-3xl border-4 border-white bg-ink text-white flex items-center justify-center text-4xl font-black shadow-lg">
                                {(metadata?.name || credential.skillId).charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className="pt-14 px-8 pb-8">
                    {loading ? (
                        <div className="space-y-4 mb-8">
                            <div className="h-8 bg-border rounded animate-pulse w-3/4" />
                            <div className="h-4 bg-border rounded animate-pulse w-full" />
                            <div className="h-4 bg-border rounded animate-pulse w-5/6" />
                        </div>
                    ) : (
                        <div className="mb-8">
                            <h2 className="text-3xl font-black tracking-tightest text-ink mb-3 leading-tight">
                                {metadata?.name || credential.skillId}
                            </h2>
                            {metadata?.description && (
                                <p className="text-muted leading-relaxed">
                                    {metadata.description}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Metadata attributes grid */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="p-4 rounded-2xl bg-surface-card border border-border">
                            <div className="flex items-center gap-2 text-xs font-bold text-muted mb-1 uppercase tracking-wider">
                                <ShieldCheck className="w-4 h-4" /> Issuer
                            </div>
                            <a 
                                href={`https://explorer.solana.com/address/${credential.issuerWallet}?cluster=devnet`}
                                target="_blank" rel="noreferrer"
                                className="font-mono text-sm text-ink hover:text-blue-600 transition-colors break-all"
                            >
                                {credential.issuerWallet.slice(0, 8)}...{credential.issuerWallet.slice(-6)}
                            </a>
                        </div>
                        <div className="p-4 rounded-2xl bg-surface-card border border-border">
                            <div className="flex items-center gap-2 text-xs font-bold text-muted mb-1 uppercase tracking-wider">
                                <UserIcon className="w-4 h-4" /> Recipient
                            </div>
                            <a 
                                href={`https://explorer.solana.com/address/${credential.userWallet}?cluster=devnet`}
                                target="_blank" rel="noreferrer"
                                className="font-mono text-sm text-ink hover:text-blue-600 transition-colors break-all"
                            >
                                {credential.userWallet.slice(0, 8)}...{credential.userWallet.slice(-6)}
                            </a>
                        </div>
                    </div>

                    {/* Footer Info & Actions */}
                    <div className="flex flex-col gap-3 pt-6 border-t border-border">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted">Issue Date</span>
                            <span className="font-semibold text-ink">
                                {new Date(credential.issuedAt).toLocaleDateString('en-US', { 
                                    year: 'numeric', month: 'long', day: 'numeric' 
                                })}
                            </span>
                        </div>
                        
                        <a 
                            href={`https://explorer.solana.com/tx/${credential.txHash}?cluster=devnet`}
                            target="_blank" rel="noreferrer" 
                            className="w-full btn-secondary py-3.5 mt-2 justify-center"
                        >
                            View Transaction on Explorer
                            <ExternalLink className="w-4 h-4 ml-2" />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};
