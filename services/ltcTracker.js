const { Transaction, Wallet, User } = require('../models');
const { getLtcAddressTransactions } = require('./blockchainService');
const color = require('ansi-colors');

// Store last processed TXIDs in memory to complement DB checks
const processedCache = new Set();

let isTracking = false;
let failCount = 0; // Tracks consecutive 429 failures

async function trackWallets(client) {
    if (isTracking) return;

    // Exponential skip logic: if we keep getting hit by 429, skip passes
    if (failCount > 0) {
        failCount--;
        return;
    }

    isTracking = true;

    try {
        const wallets = await Wallet.findAll({ where: { type: 'ltc' } });
        if (wallets.length === 0) {
            isTracking = false;
            return;
        }

        for (const wallet of wallets) {
            // Small 2-second delay between wallets to stay within free tier limits
            await new Promise(resolve => setTimeout(resolve, 2000));

            const result = await getLtcAddressTransactions(wallet.identifier, 5);

            if (!result.found) {
                // If we hit a rate limit (429), stop this tracking pass early
                if (result.error && result.error.includes('429')) {
                    console.error(color.red(`[LTC TRACKER] Rate Limit Hit (429). Cooling down for 3 cycles...`));
                    failCount = 3; // Skip next 3 passes
                    break;
                }
                continue;
            }

            if (!result.transactions) continue;

            for (const tx of result.transactions) {
                // ... existing TX processing ...
                // Ignore outgoing transactions
                if (tx.type !== 'received') continue;

                if (processedCache.has(tx.txid)) continue;

                // Check DB for duplicate
                const existing = await Transaction.findOne({ where: { hash: tx.txid } });
                if (existing) {
                    processedCache.add(tx.txid);

                    // Update confirmation count if not fully confirmed yet
                    if (existing.status !== 'confirmed' && tx.confirmations >= 1) {
                        await existing.update({
                            status: 'confirmed',
                            confirmations: tx.confirmations
                        });
                        await notifyStatusChange(client, existing, 'confirmed');
                    }
                    continue;
                }

                // New Transaction detected!
                console.log(color.green(`[LTC TRACKER] New Payment Detected: ${tx.txid} (${tx.value} LTC)`));

                const status = tx.confirmations >= 1 ? 'confirmed' : 'pending';

                const newTx = await Transaction.create({
                    transactionId: `LTC_${Date.now()}_${tx.txid.substr(0, 8)}`,
                    type: 'ltc',
                    amount: tx.value,
                    currency: 'LTC',
                    senderId: 'blockchain', // We don't know the user yet unless matched to an invoice
                    receiverId: wallet.userId,
                    status: status,
                    hash: tx.txid,
                    confirmations: tx.confirmations,
                    note: `Payment to wallet ${wallet.label}`
                });

                processedCache.add(tx.txid);
                await notifyStatusChange(client, newTx, status);
            }
        }
    } catch (error) {
        console.error(color.red('[LTC TRACKER ERROR]'), error.message);
    } finally {
        isTracking = false;
    }
}

async function notifyStatusChange(client, tx, status) {
    // Notify via WebSocket
    if (client.dashboard && client.dashboard.io) {
        const [walletsCount, txsCount] = await Promise.all([
            Wallet.count(),
            Transaction.count()
        ]);

        client.dashboard.io.emit('payment_update', {
            transactionId: tx.transactionId,
            status,
            confirmations: tx.confirmations,
            type: tx.type,
            amount: tx.amount,
            currency: tx.currency,
            hash: tx.hash,
            statsUpdated: true,
            walletsCount,
            txsCount
        });
    }

    // Logging to a specific channel if configured
    const logChannelId = client.config.LTC_Settings?.LogChannel;
    if (logChannelId) {
        try {
            const channel = await client.channels.fetch(logChannelId);
            if (channel) {
                const { EmbedBuilder } = require('discord.js');
                const embed = new EmbedBuilder()
                    .setTitle(status === 'confirmed' ? '✅ Payment Received (PAID)' : '⏳ Payment Detected (Pending)')
                    .setDescription(`**Amount:** ${tx.amount} LTC\n**Status:** ${status.toUpperCase()}\n**Wallet:** ${tx.receiverAddress || 'Tracked Wallet'}\n**Hash:** [\`${tx.hash}\`](https://blockchair.com/litecoin/transaction/${tx.hash})`)
                    .setColor(status === 'confirmed' ? 'Green' : 'Yellow')
                    .setTimestamp();
                await channel.send({ embeds: [embed] });
            }
        } catch (err) { }
    }
}

function startLtcTracker(client) {
    const interval = 90 * 1000; // 90 seconds (Safer for 100 req/hr limit)
    console.log(color.yellow(`[LTC TRACKER] Polling started (Interval: 90s)`));

    if (!process.env.BLOCKCYPHER_TOKEN) {
        console.warn(color.bold.yellow(`[LTC TRACKER] WARNING: No BLOCKCYPHER_TOKEN found in .env. You will hit rate limits VERY fast!`));
    }

    // Initial Run
    trackWallets(client);

    // Set Interval
    setInterval(() => trackWallets(client), interval);
}

module.exports = { startLtcTracker };
