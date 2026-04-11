import { useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';

import Navbar from './components/Navbar';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Verify from './pages/Verify';
import ProfilePage from './pages/ProfilePage';
import PortfolioView from './pages/PortfolioView';

function App() {
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);

  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <Router>
            <div className="min-h-screen flex flex-col bg-cream">
              <Navbar />
              <main className="flex-grow w-full">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/verify" element={<Verify />} />
                  <Route path="/u/:wallet" element={<ProfilePage />} />
                  <Route path="/portfolio/:pda" element={<PortfolioView />} />
                </Routes>
              </main>

              {/* Footer */}
              <footer className="border-t border-border py-6 px-6 lg:px-10">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-muted">
                  <span className="font-black tracking-tightest text-ink">
                    Skills<span className="text-amber">On</span>Chain
                  </span>
                  <span>© 2026 · Built on Solana</span>
                </div>
              </footer>
            </div>
          </Router>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;
