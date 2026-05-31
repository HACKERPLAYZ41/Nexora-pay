import Layout from '../components/Layout';
import { useEffect, useState } from 'react';
import { useAuth } from './_app';
import axios from 'axios';

export default function OwnerDashboard() {
    const { token } = useAuth();
    const [stats, setStats] = useState({ users: 0, revenue: 0, transactions: 0 });

    useEffect(() => {
        if (!token) return;
        const fetchStats = async () => {
            try {
                const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/users/stats`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setStats(res.data);
            } catch (err) {
                console.error('Failed to fetch stats', err);
            }
        };
        fetchStats();
    }, [token]);

    return (
        <Layout title="Owner Analytics">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <StatCard title="Total Revenue" value={`₹${stats.revenue}`} trend="+12.5%" color="bg-green-500" />
                <StatCard title="Active Users" value={stats.users} trend="+3.2%" color="bg-blue-500" />
                <StatCard title="Total Sales" value={stats.transactions} trend="+8.4%" color="bg-purple-500" />
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-card p-8">
                    <h3 className="font-bold text-xl mb-6">Recent Broadcats</h3>
                    <div className="space-y-4">
                        <div className="p-4 bg-white/5 rounded-xl border border-white/5 text-sm text-gray-400 italic text-center">No broadcasts sent yet.</div>
                    </div>
                </div>
                <div className="glass-card p-8">
                    <h3 className="font-bold text-xl mb-6">System Logs</h3>
                    <div className="space-y-4">
                        <p className="text-sm text-gray-500">Wait for websocket sync...</p>
                    </div>
                </div>
            </div>
        </Layout>
    );
}

function StatCard({ title, value, trend, color }) {
    return (
        <div className="glass-card p-8 relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
            <div className={`absolute top-0 left-0 w-1 h-full ${color}`} />
            <p className="text-gray-500 text-sm font-bold uppercase tracking-widest mb-2">{title}</p>
            <div className="flex items-end gap-3">
                <h4 className="text-4xl font-black">{value}</h4>
                <span className="text-green-400 text-xs font-bold mb-1.5">{trend}</span>
            </div>
            <div className="absolute top-8 right-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <div className={`w-12 h-12 rounded-full ${color}`} />
            </div>
        </div>
    )
}
