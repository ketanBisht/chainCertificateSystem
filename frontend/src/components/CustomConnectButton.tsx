import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { ChevronDown, LogOut, Wallet } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const CustomConnectButton = () => {
    const { setVisible } = useWalletModal();
    const { connected, publicKey, disconnect, wallet, select, connect } = useWallet();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // 1. Fully connected
    if (connected && publicKey) {
        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-2 bg-ink text-card border border-ink hover:bg-ink/90 px-4 py-2 rounded-full transition-all font-medium text-sm"
                >
                    <div className="w-5 h-5 rounded-full bg-card flex items-center justify-center overflow-hidden p-[2px]">
                        {wallet?.adapter.icon && (
                            <img src={wallet.adapter.icon} alt="wallet icon" className="w-full h-full object-cover rounded-full" />
                        )}
                    </div>
                    <span>
                        {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50">
                        <div className="px-4 py-3 border-b border-border flex items-center gap-3">
                            <span className="font-medium text-sm text-muted">Connected to <span className="text-ink">{wallet?.adapter.name}</span></span>
                        </div>
                        <button
                            onClick={() => {
                                disconnect();
                                setIsOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-3 text-red-500 hover:bg-red-50 text-sm font-medium transition-colors"
                        >
                            <LogOut className="w-4 h-4" /> Disconnect
                        </button>
                    </div>
                )}
            </div>
        );
    }

    // 2. Selected a wallet but not connected (or failed to connect/missing extension)
    if (wallet && !connected) {
        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-2 bg-amber text-ink border border-ink hover:bg-amber/90 px-4 py-2 rounded-full transition-all font-medium text-sm"
                >
                    <div className="w-5 h-5 rounded-full overflow-hidden bg-white flex items-center justify-center p-[2px] border border-ink/20">
                         {wallet.adapter.icon && (
                            <img src={wallet.adapter.icon} alt="wallet icon" className="w-full h-full object-contain rounded-full" />
                        )}
                    </div>
                    <span>Connect {wallet.adapter.name}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50">
                        <div className="px-4 py-3 border-b border-border">
                             <p className="text-xs text-muted mb-1">Having trouble?</p>
                             <p className="text-sm font-medium text-ink">Make sure the extension is installed and unlocked. You might need to refresh the page.</p>
                        </div>
                        <button
                            onClick={() => connect().catch(() => setIsOpen(false))}
                            className="w-full flex items-center gap-2 px-4 py-3 text-ink hover:bg-border text-sm font-medium transition-colors border-b border-border"
                        >
                            <Wallet className="w-4 h-4" /> Try Again
                        </button>
                        <button
                            onClick={() => {
                                // @ts-ignore - passing null clears the selection in wallet-adapter
                                select(null); 
                                setIsOpen(false);
                                setVisible(true);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-3 text-red-500 hover:bg-red-50 text-sm font-medium transition-colors"
                        >
                            <LogOut className="w-4 h-4" /> Change Wallet
                        </button>
                    </div>
                )}
            </div>
        )
    }

    // 3. Completely disconnected (No wallet selected)
    return (
        <button
            onClick={() => setVisible(true)}
            className="flex items-center gap-2 bg-ink text-card hover:bg-ink/90 px-5 py-2.5 rounded-full transition-all font-medium text-sm"
        >
            <Wallet className="w-4 h-4" />
            Connect Wallet
        </button>
    );
};

export default CustomConnectButton;
