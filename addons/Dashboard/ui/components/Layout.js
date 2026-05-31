import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../pages/_app';

export default function Layout({ children, title = "Dashboard" }) {
    const { user, logout } = useAuth();
    const router = useRouter();

    const navItems = [
        { name: 'Dashboard', href: '/dashboard', roles: ['owner', 'admin', 'client'] },
        { name: 'Analytics', href: '/owner', roles: ['owner'] },
        { name: 'Configurations', href: '/admin', roles: ['owner', 'admin'] },
        { name: 'My History', href: '/client', roles: ['client', 'admin', 'owner'] },
    ];

    const filteredNav = navItems.filter(item =>
        item.roles.some(role => user?.roles?.includes(role))
    );

    return (
        <div className="min-h-screen bg-[#0a101f] text-white flex">
            {/* Sidebar */}
            <aside className="w-64 bg-[#0d1428] border-r border-white/5 flex flex-col pt-8">
                <div className="px-8 mb-2 flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold">P</div>
                    <span className="text-xl font-black tracking-tighter italic">PLEX <span className="text-indigo-500">PAY</span></span>
                </div>
                <div className="px-8 mb-10">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest pl-1">by BlockCode Dev</p>
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    {filteredNav.map((item) => (
                        <Link key={item.name} href={item.href} className="block">
                            <div className={`px-4 py-3 rounded-xl transition-all cursor-pointer flex items-center gap-3 ${router.pathname === item.href ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:bg-white/5'
                                }`}>
                                <div className={`w-1.5 h-1.5 rounded-full ${router.pathname === item.href ? 'bg-white shadow-[0_0_8px_white]' : 'bg-transparent'}`} />
                                {item.name}
                            </div>
                        </Link>
                    ))}
                </nav>

                <div className="p-4 border-t border-white/10 bg-indigo-950/20">
                    <div className="mb-4 text-center">
                        <p className="text-[8px] text-gray-500 font-bold uppercase tracking-[0.3em] mb-1">Professional Edition</p>
                        <p className="text-[12px] text-indigo-400 font-extrabold tracking-tight uppercase">BlockCode Development</p>
                    </div>
                    <div className="glass-card p-4 flex items-center gap-3 mb-4 rounded-xl bg-white/5 border border-white/5">
                        <img src={user?.avatar || '/placeholder-avatar.png'} className="w-10 h-10 rounded-full bg-white/10" alt="" />
                        <div className="flex-1 overflow-hidden">
                            <p className="font-bold text-sm truncate">{user?.username || 'User'}</p>
                            <p className="text-[10px] uppercase text-indigo-400 font-bold tracking-widest">{user?.roles?.[0] || 'Member'}</p>
                        </div>
                    </div>
                    <button onClick={logout} className="w-full py-3 rounded-xl text-red-400 font-bold hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Logout
                    </button>
                </div>
            </aside>

            {/* Content */}
            <main className="flex-1 flex flex-col">
                <header className="h-20 border-b border-white/5 flex items-center justify-between px-10">
                    <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
                    <div className="flex items-center gap-6">
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map(i => <div key={i} className="w-8 h-8 rounded-full border-2 border-[#0a101f] bg-white/5" />)}
                            <div className="w-8 h-8 rounded-full border-2 border-[#0a101f] bg-indigo-600 flex items-center justify-center text-[10px] font-bold">+12</div>
                        </div>
                        <button className="relative w-10 h-10 flex items-center justify-center bg-white/5 rounded-full hover:bg-white/10 transition-colors">
                            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-indigo-500 rounded-full shadow-[0_0_5px_rgba(99,102,241,1)]" />
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 2.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                        </button>
                    </div>
                </header>
                <section className="p-10 flex-1 relative overflow-y-auto">
                    <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
                        <svg className="h-64 w-64" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10" strokeWidth="0.1" /></svg>
                    </div>
                    {children}
                </section>
            </main>
        </div>
    );
}
