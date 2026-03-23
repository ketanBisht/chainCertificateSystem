import { useWallet } from '@solana/wallet-adapter-react';
import type { WalletName } from '@solana/wallet-adapter-base';
import { useState, useRef, useEffect } from 'react';
import { Wallet, LogOut, ChevronDown } from 'lucide-react';

const CustomConnect = () => {
    const { select, wallets, publicKey, disconnect, connect, connecting, wallet } = useWallet();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = async (walletName: WalletName) => {
        try {
            select(walletName);
            // The state update for wallet selection is async, so we give it a moment before connecting
            setTimeout(async () => {
                try {
                    await connect();
                } catch (err) {
                    console.error('Connection failed:', err);
                }
            }, 100);
            setIsOpen(false);
        } catch (error) {
            console.error('Failed to select wallet:', error);
        }
    };

    if (publicKey) {
        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-2 bg-dark-card border border-white/10 hover:border-primary-500/50 px-4 py-2.5 rounded-xl transition-all"
                >
                    {wallet?.adapter.icon && (
                        <div className="w-5 h-5 rounded-full overflow-hidden flex items-center justify-center bg-white/5">
                            <img src={wallet.adapter.icon} alt={wallet.adapter.name} className="w-full h-full object-cover" />
                        </div>
                    )}
                    <span className="font-mono text-sm text-gray-200">
                        {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-dark-card border border-white/10 rounded-xl shadow-xl overflow-hidden z-50">
                        <button
                            onClick={() => { disconnect(); setIsOpen(false); }}
                            className="w-full flex items-center gap-2 px-4 py-3 text-red-400 hover:bg-white/5 transition-colors text-sm font-medium"
                        >
                            <LogOut className="w-4 h-4" /> Disconnect
                        </button>
                    </div>
                )}
            </div>
        );
    }

    // Show all wallets the user might have
    const displayWallets = wallets;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="btn-primary flex items-center gap-2"
                disabled={connecting}
            >
                <Wallet className="w-5 h-5" />
                {connecting ? 'Connecting...' : 'Connect Wallet'}
                <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-dark-card border border-white/10 rounded-xl shadow-xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-white/5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        Select a Wallet
                    </div>
                    <div className="flex flex-col max-h-64 overflow-y-auto">
                        {displayWallets.map((w) => (
                            <button
                                key={w.adapter.name}
                                onClick={() => handleSelect(w.adapter.name)}
                                className="flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors group border-b border-white/5 last:border-0"
                            >
                                <div className="flex items-center gap-3">
                                    <img src={w.adapter.icon} alt={w.adapter.name} className="w-6 h-6 rounded" />
                                    <span className="font-medium text-gray-200 group-hover:text-white">{w.adapter.name}</span>
                                </div>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full ${w.readyState === 'Installed' || w.readyState === 'Loadable' ? 'bg-teal-500/20 text-teal-400' : 'bg-white/5 text-gray-500'}`}>
                                    {w.readyState === 'Installed' || w.readyState === 'Loadable' ? 'Detected' : 'Web'}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomConnect;
