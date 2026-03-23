import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const STATS = [
    { value: '0', label: 'Credentials issued on-chain' },
    { value: '100%', label: 'Tamper-proof & verifiable' },
    { value: '∞', label: 'Skills you can own forever' },
];

const FEATURES = [
    {
        tag: '01',
        title: 'Fraud-Proof',
        body: 'Soulbound tokens are cryptographically bound to their owner — they cannot be transferred, sold, or faked.',
        accent: false,
    },
    {
        tag: '02',
        title: 'Instant\nVerification',
        body: 'Anyone can verify your credentials in seconds without relying on a centralised institution.',
        accent: true,
    },
    {
        tag: '03',
        title: 'Global\nStandard',
        body: 'IPFS-hosted metadata and open standards make your credentials readable anywhere in the world.',
        accent: false,
    },
];

const Home = () => {
    return (
        <div className="flex flex-col">

            {/* ── HERO ─────────────────────────────── */}
            <section className="relative min-h-[88vh] flex flex-col justify-center overflow-hidden px-6 lg:px-10 max-w-7xl mx-auto w-full pt-10 pb-16">

                {/* Background marquee ticker */}
                <p className="marquee-text absolute top-6 left-0 right-0 pl-6 pointer-events-none">
                    SkillsOnChain · SBT · Credentials · Blockchain · SkillsOnChain · SBT ·
                </p>

                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-card text-xs font-semibold text-muted uppercase tracking-widest mb-8 w-fit">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" />
                    Decentralised Credential Verification
                </div>

                {/* Headline */}
                <h1 className="text-[clamp(3.5rem,9vw,8rem)] font-black tracking-tightest leading-[0.9] text-ink max-w-4xl mb-6">
                    Own&nbsp;Your<br />
                    Skills&nbsp;on&nbsp;the<br />
                    <span className="relative inline-block">
                        Blockchain
                        {/* Amber underline blob */}
                        <span className="absolute -bottom-2 left-0 w-full h-3 bg-amber rounded-full -z-10" />
                    </span>
                </h1>

                <p className="text-muted text-lg max-w-md leading-relaxed mb-10">
                    SkillsOnChain issues Soulbound Tokens to represent your hard-earned credentials.
                    Tamper-proof, globally verifiable, and forever yours.
                </p>

                {/* CTA row */}
                <div className="flex items-center gap-4 flex-wrap">
                    <Link to="/dashboard" className="btn-primary text-base px-8 py-4">
                        Get Started <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <a href="#features" className="btn-ghost text-base px-8 py-4">
                        Learn More
                    </a>
                </div>

                {/* Floating amber accent card */}
                <div className="hidden lg:flex absolute right-10 top-1/2 -translate-y-1/2 w-72 h-80 surface-amber flex-col justify-between p-8 shadow-xl">
                    <div className="w-10 h-10 rounded-full bg-ink flex items-center justify-center">
                        <ArrowUpRight className="w-5 h-5 text-amber" />
                    </div>
                    <div>
                        <p className="text-6xl font-black tracking-tightest text-ink leading-none mb-3">SBT</p>
                        <p className="text-ink/60 text-sm leading-relaxed">
                            Non-transferable tokens that permanently live in your wallet.
                        </p>
                    </div>
                </div>
            </section>

            {/* ── STATS ────────────────────────────── */}
            <section className="bg-ink py-16 px-6 lg:px-10">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">
                    {STATS.map(({ value, label }) => (
                        <div key={label} className="flex flex-col gap-2">
                            <p className="stat-number text-card">{value}</p>
                            <p className="text-card/40 text-sm leading-relaxed">{label}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── FEATURES ─────────────────────────── */}
            <section id="features" className="py-24 px-6 lg:px-10 max-w-7xl mx-auto w-full">
                {/* Section label */}
                <div className="flex items-center gap-4 mb-14">
                    <span className="w-8 h-px bg-ink" />
                    <span className="text-xs font-bold uppercase tracking-widest text-muted">Why SkillsOnChain</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {FEATURES.map(({ tag, title, body, accent }) => (
                        <div
                            key={tag}
                            className={`rounded-4xl p-8 flex flex-col justify-between min-h-72 transition-transform hover:-translate-y-1 duration-200 ${accent
                                    ? 'bg-ink text-card'
                                    : 'surface-card text-ink'
                                }`}
                        >
                            <div>
                                <span className={`text-xs font-bold uppercase tracking-widest mb-6 block ${accent ? 'text-amber' : 'text-muted'}`}>
                                    {tag}
                                </span>
                                <h3 className="text-3xl font-black tracking-tightest leading-tight whitespace-pre-line mb-4">
                                    {title}
                                </h3>
                            </div>
                            <p className={`text-sm leading-relaxed ${accent ? 'text-card/60' : 'text-muted'}`}>
                                {body}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── CTA BANNER ───────────────────────── */}
            <section className="px-6 lg:px-10 pb-24 max-w-7xl mx-auto w-full">
                <div className="surface-amber rounded-4xl px-10 py-14 flex flex-col md:flex-row items-center justify-between gap-8">
                    <h2 className="text-4xl md:text-5xl font-black tracking-tightest text-ink max-w-sm leading-tight">
                        Ready to own your skills?
                    </h2>
                    <div className="flex gap-4 flex-wrap">
                        <Link to="/dashboard" className="btn-primary">
                            Open Dashboard <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

        </div>
    );
};

export default Home;
