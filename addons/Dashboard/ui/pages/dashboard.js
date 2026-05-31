import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from './_app';

export default function Dashboard() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;
        if (!user) {
            router.push('/');
            return;
        }

        // Role-based routing
        const roles = user.roles || [];
        if (roles.includes('owner')) {
            router.push('/owner');
        } else if (roles.includes('admin')) {
            router.push('/admin');
        } else {
            router.push('/client');
        }
    }, [user, loading, router]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a14]">
            <div className="w-12 h-12 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin" />
        </div>
    );
}
