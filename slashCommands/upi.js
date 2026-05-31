const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { User, Wallet } = require('../models');
const QRCode = require('qrcode');
const { generateQRCodeWithLogo } = require('../globalUtils/qrGenerator');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('upi')
        .setDescription('UPI payment management')
        .addSubcommand(sub =>
            sub.setName('add')
                .setDescription('Add a UPI ID')
                .addStringOption(opt => opt.setName('identifier').setDescription('UPI ID (e.g. user@bank)').setRequired(true))
                .addStringOption(opt => opt.setName('label').setDescription('Label for this UPI ID')))
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('List your UPI IDs')
                .addUserOption(opt => opt.setName('user').setDescription('User to check (Admin only)')))
        .addSubcommand(sub =>
            sub.setName('remove')
                .setDescription('Remove a UPI ID')
                .addStringOption(opt => opt.setName('identifier').setDescription('UPI ID to remove').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('qr')
                .setDescription('Generate a payment QR')
                .addStringOption(opt => opt.setName('identifier').setDescription('UPI ID').setRequired(true))
                .addNumberOption(opt => opt.setName('amount').setDescription('Amount in INR').setRequired(true))
                .addStringOption(opt => opt.setName('note').setDescription('Payment note')))
        .addSubcommand(sub =>
            sub.setName('use')
                .setDescription('Use one of your saved UPI IDs')
                .addStringOption(opt => opt.setName('identifier').setDescription('Choose a saved UPI ID').setAutocomplete(true).setRequired(true))
                .addNumberOption(opt => opt.setName('amount').setDescription('Amount in INR').setRequired(true))
                .addStringOption(opt => opt.setName('note').setDescription('Payment note'))),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused();
        const wallets = await Wallet.findAll({
            where: { userId: interaction.user.id, type: 'upi' }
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
            const identifier = interaction.options.getString('identifier');
            const label = interaction.options.getString('label') || 'Default';

            const [user] = await User.findOrCreate({
                where: { discordId },
                defaults: { username: interaction.user.username }
            });

            const wallets = await Wallet.findAll({ where: { userId: discordId, type: 'upi' } });
            if (wallets.length >= 3) {
                return interaction.editReply({ content: 'You can only have up to 3 UPI IDs.' });
            }

            await Wallet.create({
                userId: discordId,
                type: 'upi',
                identifier,
                label,
                isPrimary: wallets.length === 0
            });

            return interaction.editReply({ content: `Successfully added UPI ID: \`${identifier}\` (${label})` });
        }

        if (sub === 'list') {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const wallets = await Wallet.findAll({ where: { userId: targetUser.id, type: 'upi' } });

            if (wallets.length === 0) {
                return interaction.editReply({ content: 'No UPI IDs found.' });
            }

            const embed = new EmbedBuilder()
                .setTitle(`UPI IDs for ${targetUser.username}`)
                .setColor('Blue')
                .setDescription(wallets.map(w => `• \`${w.identifier}\` (${w.label})${w.isPrimary ? ' ⭐' : ''}`).join('\n'));

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'qr') {
            const identifier = interaction.options.getString('identifier');
            const amount = interaction.options.getNumber('amount');
            const note = interaction.options.getString('note') || 'Payment';

            // UPI URL format: upi://pay?pa=ID&pn=NAME&am=AMOUNT&tn=NOTE
            const upiUrl = `upi://pay?pa=${identifier}&pn=${interaction.user.username}&am=${amount}&tn=${encodeURIComponent(note)}&cu=INR`;

            try {
                const logoUrl = client.config.Dashboard?.QR_Logo || process.env.QR_LOGO_URL;
                const qrBuffer = await generateQRCodeWithLogo(upiUrl, logoUrl);
                const attachment = new AttachmentBuilder(qrBuffer, { name: 'upi-qr.png' });

                const embed = new EmbedBuilder()
                    .setTitle('Scan to Pay via UPI')
                    .setDescription(`**Amount:** ₹${amount}\n**To:** \`${identifier}\`\n**Note:** ${note}`)
                    .setColor('Green')
                    .setImage('attachment://upi-qr.png')
                    .setFooter({ text: 'Ensure amount is correct before paying. | Powered by BlockCode Development' });

                return interaction.editReply({ embeds: [embed], files: [attachment] });
            } catch (err) {
                return interaction.editReply({ content: 'Failed to generate QR code.' });
            }
        }

        if (sub === 'use') {
            const identifier = interaction.options.getString('identifier');
            const amount = interaction.options.getNumber('amount');
            const note = interaction.options.getString('note') || 'Payment';

            // UPI URL format: upi://pay?pa=ID&pn=NAME&am=AMOUNT&tn=NOTE
            const upiUrl = `upi://pay?pa=${identifier}&pn=${interaction.user.username}&am=${amount}&tn=${encodeURIComponent(note)}&cu=INR`;

            try {
                const logoUrl = client.config.Dashboard?.QR_Logo || process.env.QR_LOGO_URL;
                const qrBuffer = await generateQRCodeWithLogo(upiUrl, logoUrl);
                const attachment = new AttachmentBuilder(qrBuffer, { name: 'upi-qr.png' });

                const embed = new EmbedBuilder()
                    .setTitle('Scan to Pay via UPI')
                    .setDescription(`**Amount:** ₹${amount}\n**To:** \`${identifier}\`\n**Note:** ${note}`)
                    .setColor('Green')
                    .setImage('attachment://upi-qr.png')
                    .setFooter({ text: 'Ensure amount is correct before paying. | Powered by BlockCode Development' });

                return interaction.editReply({ embeds: [embed], files: [attachment] });
            } catch (err) {
                console.error(err);
                return interaction.editReply({ content: 'Failed to generate QR code.' });
            }
        }

        if (sub === 'remove') {
            const identifier = interaction.options.getString('identifier');
            const deleted = await Wallet.destroy({ where: { userId: discordId, identifier, type: 'upi' } });

            if (deleted) {
                return interaction.editReply({ content: `Removed UPI ID: \`${identifier}\`` });
            } else {
                return interaction.editReply({ content: 'UPI ID not found in your list.' });
            }
        }
    }
};
