import { useEffect } from 'react';
import { useAuth } from './_app';

export default function Login() {
    const { login } = useAuth();

    useEffect(() => {
        // Check if we back with a token from the API
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');

        if (token) {
            login(token);
        } else {
            // Redirect to Discord OAuth on the backend
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
            window.location.href = `${apiUrl}/auth/discord`;
        }
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a14] text-white">
            <div className="flex flex-col items-center gap-6 glass-card p-12 scale-110">
                <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
                    </div>
                </div>
                <div className="text-center">
                    <h2 className="text-xl font-bold mb-1 italic tracking-widest">AUTHORIZING</h2>
                    <p className="text-gray-500 text-sm mb-4">Waiting for Discord response...</p>
                    <div className="pt-4 border-t border-white/5">
                        <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Powered By</p>
                        <p className="text-[12px] text-indigo-400 font-black tracking-tight">BlockCode Development</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
