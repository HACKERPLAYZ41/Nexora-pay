import Layout from '../components/Layout';
import { useAuth } from './_app';
import { useState } from 'react';

export default function ClientDashboard() {
    const { user } = useAuth();
    const [history] = useState([]);

    return (
        <Layout title="Payment Portal">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-4 space-y-8">
                    <div className="glass-card p-8">
                        <h3 className="font-bold text-lg mb-4">New Payment</h3>
                        <p className="text-sm text-gray-500 mb-8">Generate a one-time QR code for your transaction.</p>

                        <div className="space-y-4">
                            <button className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-95">
                                <span className="text-xl">📤</span> Pay with UPI
                            </button>
                            <button className="w-full py-4 bg-orange-600 hover:bg-orange-500 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-95">
                                <span className="text-xl">🪙</span> Pay with LTC
                            </button>
                        </div>
                    </div>

                    <div className="glass-card p-8 border-dashed border-indigo-500/30">
                        <h3 className="text-indigo-400 font-bold mb-2">Need Support?</h3>
                        <p className="text-sm text-gray-500 mb-6">Our staff is available 24/7 via Discord tickets if you encounter any payment issues.</p>
                        <button className="text-sm font-bold underline hover:text-indigo-400 transition-colors italic">Contact Staff →</button>
                    </div>
                </div>

                <div className="lg:col-span-8">
                    <div className="glass-card p-8 h-full min-h-[400px]">
                        <h3 className="font-bold text-xl mb-8">Transaction History</h3>
                        {history.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-64 opacity-30">
                                <div className="w-20 h-20 rounded-full border-2 border-white/20 mb-6 flex items-center justify-center text-4xl">🧾</div>
                                <p className="font-bold tracking-tight">NO PAYMENTS LOGGED</p>
                                <p className="text-xs">Your purchase history will appear here.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Table would go here */}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
}
