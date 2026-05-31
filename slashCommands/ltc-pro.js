const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { User, Wallet, Transaction } = require('../models');
const { getLtcAddressBalance, getLtcAddressTransactions } = require('../services/blockchainService');
const QRCode = require('qrcode');
const { generateQRCodeWithLogo } = require('../globalUtils/qrGenerator');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ltc-pro')
        .setDescription('Advanced Litecoin Payment Tracking')
        .addSubcommand(sub =>
            sub.setName('track')
                .setDescription('Start tracking an LTC wallet address')
                .addStringOption(opt => opt.setName('address').setDescription('LTC Address').setRequired(true))
                .addStringOption(opt => opt.setName('label').setDescription('Label for this wallet')))
        .addSubcommand(sub =>
            sub.setName('untrack')
                .setDescription('Stop tracking an LTC wallet address')
                .addStringOption(opt => opt.setName('address').setDescription('LTC Address to stop tracking').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('wallets')
                .setDescription('List all currently tracked LTC wallets'))
        .addSubcommand(sub =>
            sub.setName('balance')
                .setDescription('Check balance of an LTC address')
                .addStringOption(opt => opt.setName('address').setDescription('LTC Address')))
        .addSubcommand(sub =>
            sub.setName('invoice')
                .setDescription('Generate a professional LTC invoice')
                .addNumberOption(opt => opt.setName('amount').setDescription('Amount in LTC').setRequired(true))
                .addStringOption(opt => opt.setName('note').setDescription('Payment note')))
        .addSubcommand(sub =>
            sub.setName('transactions')
                .setDescription('Show recent LTC transactions for your wallets'))
        .addSubcommand(sub =>
            sub.setName('help')
                .setDescription('LTC Tracker guide')),

    async execute(interaction, client) {
        const sub = interaction.options.getSubcommand();
        const discordId = interaction.user.id;

        if (sub === 'track') {
            const address = interaction.options.getString('address');
            const label = interaction.options.getString('label') || 'Work';

            // Basic LTC address validation (rough)
            if (!address.match(/^[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}$|^ltc[a-zA-Z0-9]{39,59}$/)) {
                return interaction.editReply({ content: '❌ Invalid LTC address format.' });
            }

            await User.findOrCreate({ where: { discordId }, defaults: { username: interaction.user.username } });

            const [wallet, created] = await Wallet.findOrCreate({
                where: { identifier: address, type: 'ltc' },
                defaults: { userId: discordId, label }
            });

            if (!created) {
                return interaction.editReply({ content: '⚠️ This address is already being tracked.' });
            }

            return interaction.editReply({ content: `✅ Now tracking: \`${address}\` (${label})\nPolling every 20 seconds.` });
        }

        if (sub === 'untrack') {
            const address = interaction.options.getString('address');
            const deleted = await Wallet.destroy({ where: { identifier: address, type: 'ltc', userId: discordId } });

            if (deleted) {
                return interaction.editReply({ content: `✅ Stopped tracking: \`${address}\`` });
            } else {
                return interaction.editReply({ content: '❌ Address not found in your tracked list.' });
            }
        }

        if (sub === 'wallets') {
            const wallets = await Wallet.findAll({ where: { userId: discordId, type: 'ltc' } });
            if (wallets.length === 0) return interaction.editReply({ content: 'You are not tracking any wallets.' });

            const embed = new EmbedBuilder()
                .setTitle('Tracked LTC Wallets')
                .setDescription(wallets.map(w => `• \`${w.identifier}\` **(${w.label})**`).join('\n'))
                .setColor('Gold');

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'balance') {
            let address = interaction.options.getString('address');

            if (!address) {
                const primary = await Wallet.findOne({ where: { userId: discordId, type: 'ltc', isPrimary: true } });
                if (!primary) return interaction.editReply('❌ No address provided and no primary wallet set.');
                address = primary.identifier;
            }

            const result = await getLtcAddressBalance(address);
            if (!result.found) return interaction.editReply('❌ Could not fetch data for this address.');

            const embed = new EmbedBuilder()
                .setTitle('Litecoin Balance')
                .addFields(
                    { name: 'Address', value: `\`${address}\`` },
                    { name: 'Confirmed', value: `${result.balance} LTC`, inline: true },
                    { name: 'Unconfirmed', value: `${result.unconfirmed} LTC`, inline: true }
                )
                .setColor('Orange')
                .setThumbnail('https://cryptologos.cc/logos/litecoin-ltc-logo.png')
                .setFooter({ text: 'Exodus Wallet Compatible' });

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'invoice') {
            const amount = interaction.options.getNumber('amount');
            const note = interaction.options.getString('note') || 'Service Payment';

            const wallet = await Wallet.findOne({ where: { userId: discordId, type: 'ltc' } });
            if (!wallet) return interaction.editReply({ content: '❌ You must `/ltc-pro track` a wallet first to receive payments.' });

            const invoiceId = `INV-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

            const [tx] = await Transaction.findOrCreate({
                where: { transactionId: invoiceId },
                defaults: {
                    type: 'ltc',
                    amount,
                    currency: 'LTC',
                    senderId: 'pending_payment',
                    receiverId: discordId,
                    receiverAddress: wallet.identifier,
                    status: 'pending',
                    note: `${invoiceId}: ${note}`
                }
            });

            const ltcUri = `litecoin:${wallet.identifier}?amount=${amount}`;
            const logoUrl = client.config.Dashboard?.QR_Logo || process.env.QR_LOGO_URL;
            const qrBuffer = await generateQRCodeWithLogo(ltcUri, logoUrl);
            const attachment = new AttachmentBuilder(qrBuffer, { name: 'invoice-qr.png' });

            const embed = new EmbedBuilder()
                .setTitle(`LTC INVOICE: ${invoiceId}`)
                .setDescription(`Please send exactly **${amount} LTC** to the address below.`)
                .addFields(
                    { name: 'Pay To', value: `\`${wallet.identifier}\`` },
                    { name: 'Amount', value: `**${amount} LTC**`, inline: true },
                    { name: 'Status', value: '⏳ **WAITING FOR PAYMENT**', inline: true },
                    { name: 'Note', value: note }
                )
                .setImage('attachment://invoice-qr.png')
                .setColor('Blue')
                .setFooter({ text: 'Tracking is automatic. Detects unconfirmed & confirmed payments. | Powered by BlockCode' });

            return interaction.editReply({ embeds: [embed], files: [attachment] });
        }

        if (sub === 'transactions') {
            const wallets = await Wallet.findAll({ where: { userId: discordId, type: 'ltc' } });
            if (wallets.length === 0) return interaction.editReply({ content: '❌ No tracked wallets found.' });

            const transactions = await Transaction.findAll({
                where: { receiverId: discordId, type: 'ltc' },
                order: [['createdAt', 'DESC']],
                limit: 10
            });

            const embed = new EmbedBuilder()
                .setTitle('Recent LTC Transactions')
                .setColor('Blue');

            if (transactions.length === 0) {
                embed.setDescription('No transactions recorded yet.');
            } else {
                embed.setDescription(transactions.map(tx =>
                    `**${tx.status.toUpperCase()}** | ${tx.amount} LTC\nID: \`${tx.transactionId}\`\n[View on Explorer](https://blockchair.com/litecoin/transaction/${tx.hash})`
                ).join('\n\n'));
            }

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'help') {
            const embed = new EmbedBuilder()
                .setTitle('LTC Professional Tracker - Help')
                .setDescription('Professional blockchain tracking for litecoin payments.')
                .addFields(
                    { name: 'Commands', value: '`/ltc-pro track <address>` - Monitor a wallet\n`/ltc-pro list` - See your wallets\n`/ltc-pro invoice <amount>` - Generate payment QR\n`/ltc-pro balance` - Check funds' },
                    { name: 'Logic', value: '• **0 Confirmations**: Marked as Pending\n• **1+ Confirmations**: Marked as PAID' },
                    { name: 'Integration', value: 'Compatible with Exodus, SoChain (Free), and Blockchair public data.' }
                )
                .setColor('White');
            return interaction.editReply({ embeds: [embed] });
        }
    }
};
