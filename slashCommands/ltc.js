const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { User, Wallet, Transaction } = require('../models');
const QRCode = require('qrcode');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ltc')
        .setDescription('LTC payment management')
        .addSubcommand(sub =>
            sub.setName('add')
                .setDescription('Add an LTC wallet')
                .addStringOption(opt => opt.setName('address').setDescription('LTC Address').setRequired(true))
                .addStringOption(opt => opt.setName('label').setDescription('Label for this wallet')))
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('List your LTC wallets'))
        .addSubcommand(sub =>
            sub.setName('verify')
                .setDescription('Verify an LTC transaction')
                .addStringOption(opt => opt.setName('hash').setDescription('Transaction ID/Hash').setRequired(true))
                .addNumberOption(opt => opt.setName('amount').setDescription('Expected amount in LTC').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('use')
                .setDescription('Use one of your saved LTC wallets')
                .addStringOption(opt => opt.setName('address').setDescription('Choose a saved wallet').setAutocomplete(true).setRequired(true))
                .addNumberOption(opt => opt.setName('amount').setDescription('Amount in LTC').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('status')
                .setDescription('Check on-chain status of a transaction')
                .addStringOption(opt => opt.setName('hash').setDescription('Transaction ID/Hash').setRequired(true))),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused();
        const wallets = await Wallet.findAll({
            where: { userId: interaction.user.id, type: 'ltc' }
        });

        const filtered = wallets.filter(w =>
            w.identifier.toLowerCase().includes(focusedValue.toLowerCase()) ||
            w.label.toLowerCase().includes(focusedValue.toLowerCase())
        );

        await interaction.respond(
            filtered.map(w => ({ name: `${w.label} (${w.identifier})`, value: w.identifier })).slice(0, 25)
        );
    },

    async execute(interaction, client) {
        const sub = interaction.options.getSubcommand();
        const discordId = interaction.user.id;

        if (sub === 'add') {
            const address = interaction.options.getString('address');
            const label = interaction.options.getString('label') || 'Work';

            await User.findOrCreate({ where: { discordId }, defaults: { username: interaction.user.username } });
            const wallets = await Wallet.findAll({ where: { discordId, type: 'ltc' } });

            if (wallets.length >= 3) return interaction.editReply({ content: 'Limit 3 wallets.' });

            await Wallet.create({ userId: discordId, type: 'ltc', identifier: address, label });
            return interaction.editReply({ content: `Added LTC wallet: \`${address}\`` });
        }

        if (sub === 'list') {
            const wallets = await Wallet.findAll({ where: { userId: discordId, type: 'ltc' } });
            if (wallets.length === 0) return interaction.editReply({ content: 'No wallets found.' });

            const embed = new EmbedBuilder()
                .setTitle('Your LTC Wallets')
                .setDescription(wallets.map(w => `• \`${w.identifier}\` (${w.label})`).join('\n'))
                .setColor('Orange');

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'verify') {
            const hash = interaction.options.getString('hash');
            const amount = interaction.options.getNumber('amount');

            // Create a pending transaction record
            const [tx] = await Transaction.findOrCreate({
                where: { hash, type: 'ltc' },
                defaults: {
                    transactionId: `LTC_${Date.now()}`,
                    amount,
                    senderId: discordId,
                    receiverId: client.user.id, // Bot's ID or config owner ID
                    status: 'pending'
                }
            });

            const embed = new EmbedBuilder()
                .setTitle('Transaction Found')
                .setDescription(`Hash: \`${hash}\`\nAmount: ${amount} LTC\nStatus: **${tx.status.toUpperCase()}**`)
                .setColor('Yellow')
                .setFooter({ text: 'Verifying on-chain... please wait. | Powered by BlockCode Development' });

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'use') {
            const address = interaction.options.getString('address');
            const amount = interaction.options.getNumber('amount');

            // LTC URI format: litecoin:ADDRESS?amount=AMOUNT
            const ltcUri = `litecoin:${address}?amount=${amount}`;

            try {
                const qrBuffer = await QRCode.toBuffer(ltcUri);
                const attachment = new AttachmentBuilder(qrBuffer, { name: 'ltc-qr.png' });

                const embed = new EmbedBuilder()
                    .setTitle('Scan to Pay via LTC')
                    .setDescription(`**Amount:** ${amount} LTC\n**To:** \`${address}\``)
                    .setColor('Orange')
                    .setImage('attachment://ltc-qr.png')
                    .setFooter({ text: 'Verifications take ~10-30 minutes. | Powered by BlockCode Development' });

                return interaction.editReply({ embeds: [embed], files: [attachment] });
            } catch (err) {
                return interaction.editReply({ content: 'Failed to generate QR code.' });
            }
        }

        if (sub === 'status') {
            const hash = interaction.options.getString('hash');

            const { verifyLtcTransaction } = require('../services/blockchainService');
            const result = await verifyLtcTransaction(hash);

            if (!result.found) {
                return interaction.editReply({ content: '❌ Transaction not found on blockchain yet. It might still be propagating.' });
            }

            const embed = new EmbedBuilder()
                .setTitle('LTC Transaction Status')
                .addFields(
                    { name: 'Amount', value: `${result.amount} LTC`, inline: true },
                    { name: 'Confirmations', value: `${result.confirmations}`, inline: true },
                    { name: 'Status', value: `**${result.status.toUpperCase()}**`, inline: true },
                    { name: 'From', value: `\`${result.from}\`` },
                    { name: 'To', value: `\`${result.to}\`` }
                )
                .setColor(result.status === 'confirmed' ? 'Green' : 'Yellow')
                .setTimestamp(result.timestamp * 1000)
                .setFooter({ text: 'Data from Blockchair API | Powered by BlockCode Development' });

            return interaction.editReply({ embeds: [embed] });
        }
    }
};
