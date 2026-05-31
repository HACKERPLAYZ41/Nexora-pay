import Head from 'next/head';
import Link from 'next/link';

export default function Home() {
    return (
        <div className="min-h-screen bg-[#0a0a14] text-white flex flex-col items-center justify-center px-4 overflow-hidden relative">
            {/* Abstract Background Blur */}
            <div className="absolute top-[-10%] -left-1/4 w-full h-[120%] bg-indigo-600/10 blur-[120px] rounded-full -z-10 animate-pulse" />
            <div className="absolute bottom-[-10%] -right-1/4 w-full h-[120%] bg-purple-600/10 blur-[120px] rounded-full -z-10" />

            <Head>
                <title>Discord Payment Bot Dashboard</title>
                <meta name="description" content="Manage your Discord server payments and utilities with ease." />
            </Head>

            <main className="text-center max-w-4xl z-10">
                <div className="mb-8 inline-flex items-center gap-3 bg-white/5 backdrop-blur-sm px-5 py-2 rounded-full border border-white/10 text-indigo-400 font-medium animate-bounce-slow">
                    <span className="flex h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></span>
                    Now supporting UPI & LTC Payments
                </div>

                <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tight leading-tight">
                    Elite <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">Dashboard</span>
                </h1>

                <p className="text-gray-400 text-xl md:text-2xl mb-12 max-w-2xl mx-auto leading-relaxed">
                    The ultimate control panel for your Discord shop. Automated verification, instant QR codes, and full transparency.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                    <Link href="/login">
                        <button className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-xl font-bold transition-all duration-300 shadow-2xl shadow-indigo-600/30 hover:scale-105 active:scale-95 group flex items-center gap-3">
                            Get Started
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        </button>
                    </Link>
                    <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="px-10 py-5 bg-white/5 hover:bg-white/10 rounded-2xl text-xl font-bold transition-all border border-white/10 hover:border-white/20">
                        Invite Bot
                    </a>
                </div>

                <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 text-left opacity-80 decoration-transparent">
                    <Feature icon="⚡" title="Instant" desc="UPI QR generated on demand." />
                    <Feature icon="🛡️" title="Secure" desc="LTC verification via TXID." />
                    <Feature icon="📊" title="Clean" desc="Next.js powered analytics." />
                </div>
            </main>

            <style jsx global>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .animate-gradient {
          animation: gradient 3s linear infinite;
        }
        .animate-bounce-slow {
          animation: bounce 3s infinite;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(-5%); animation-timing-function: cubic-bezier(0.8, 0, 1, 1); }
          50% { transform: translateY(0); animation-timing-function: cubic-bezier(0, 0, 0.2, 1); }
        }
      `}</style>
        </div>
    );
}

function Feature({ icon, title, desc }) {
    return (
        <div className="glass-card p-6 border border-white/5">
            <div className="text-3xl mb-3">{icon}</div>
            <h3 className="font-bold text-lg mb-1">{title}</h3>
            <p className="text-gray-500 text-sm">{desc}</p>
        </div>
    )
}
