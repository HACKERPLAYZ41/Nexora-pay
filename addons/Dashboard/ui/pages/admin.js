import Layout from '../components/Layout';
import { useState } from 'react';
import { useAuth } from './_app';

export default function AdminDashboard() {
    const { token } = useAuth();
    const [pending, setPending] = useState([]);

    return (
        <Layout title="Admin Panel">
            <div className="glass-card p-8 mb-8">
                <header className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="font-bold text-xl">Verification Queue</h3>
                        <p className="text-gray-500 text-sm">Review manually submitted transaction IDs.</p>
                    </div>
                    <div className="px-4 py-2 bg-indigo-500/20 text-indigo-400 rounded-lg text-xs font-bold uppercase tracking-widest">{pending.length} Pending</div>
                </header>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-separate border-spacing-y-3">
                        <thead>
                            <tr className="text-gray-600 text-xs font-bold uppercase tracking-widest">
                                <th className="px-4 py-2">User</th>
                                <th className="px-4 py-2">Transaction ID</th>
                                <th className="px-4 py-2">Amount</th>
                                <th className="px-4 py-2 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan="4" className="text-center py-12 text-gray-500 italic bg-white/[0.02] rounded-2xl">
                                    Queue is currently empty. Great job!
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="glass-card p-8">
                    <h3 className="font-bold text-lg mb-6">UPI Config</h3>
                    <div className="space-y-4">
                        <input type="text" placeholder="UPI ID" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors" />
                        <button className="w-full btn-primary">Update UPI Settings</button>
                    </div>
                </div>
                <div className="glass-card p-8">
                    <h3 className="font-bold text-lg mb-6">LTC Config</h3>
                    <div className="space-y-4">
                        <input type="text" placeholder="Litecoin Address" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors" />
                        <button className="w-full btn-primary">Update LTC Settings</button>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
