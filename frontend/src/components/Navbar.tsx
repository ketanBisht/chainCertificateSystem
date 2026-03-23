import { Link, useLocation } from 'react-router-dom';
import CustomConnectButton from './CustomConnectButton';
import '@solana/wallet-adapter-react-ui/styles.css';

const NAV_LINKS = [
    { label: 'Home', path: '/' },
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Verify', path: '/verify' },
];

const Navbar = () => {
    const location = useLocation();

    return (
        <header className="sticky top-0 z-50 bg-cream/80 backdrop-blur-md border-b border-border">
            <nav className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2.5 shrink-0">
                    <img src="/skillsOnChain.svg" alt="SkillsOnChain Logo" className="w-7 h-7" />
                    <span className="font-black text-lg tracking-tightest text-ink">
                        Skills<span className="text-amber">On</span>Chain
                    </span>
                </Link>

                {/* Nav links */}
                <div className="hidden md:flex items-center gap-1">
                    {NAV_LINKS.map(({ label, path }) => {
                        const active = location.pathname === path;
                        return (
                            <Link
                                key={path}
                                to={path}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${active
                                        ? 'bg-ink text-card'
                                        : 'text-muted hover:text-ink hover:bg-border'
                                    }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                </div>

                {/* Wallet connect */}
                <CustomConnectButton />
            </nav>
        </header>
    );
};

export default Navbar;
