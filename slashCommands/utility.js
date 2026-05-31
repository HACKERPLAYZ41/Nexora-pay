const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('utility')
        .setDescription('General utility commands')
        .addSubcommand(sub => sub.setName('ping').setDescription('Check bot latency'))
        .addSubcommand(sub => sub.setName('userinfo').setDescription('Shows info about a user').addUserOption(opt => opt.setName('target').setDescription('The user')))
        .addSubcommand(sub => sub.setName('serverinfo').setDescription('Shows info about the server')),

    async execute(interaction, client) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'ping') {
            return interaction.editReply({ content: `🏓 Pong! Latency: ${client.ws.ping}ms` });
        }

        if (sub === 'userinfo') {
            const user = interaction.options.getUser('target') || interaction.user;
            const member = await interaction.guild?.members.fetch(user.id).catch(() => null);

            const embed = new EmbedBuilder()
                .setTitle(`User Info - ${user.username}`)
                .setThumbnail(user.displayAvatarURL())
                .addFields(
                    { name: 'ID', value: user.id, inline: true },
                    { name: 'Joined', value: member ? member.joinedAt.toDateString() : 'Unknown (Not in server)', inline: true }
                )
                .setColor('Blurple')
                .setFooter({ text: 'Powered by BlockCode Development' });

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'serverinfo') {
            const { guild } = interaction;
            if (!guild) return interaction.editReply({ content: 'This command can only be used in a server.' });

            const embed = new EmbedBuilder()
                .setTitle(`${guild.name} Info`)
                .addFields(
                    { name: 'Members', value: guild.memberCount.toString(), inline: true },
                    { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true }
                )
                .setColor('Grey')
                .setFooter({ text: 'Powered by BlockCode Development' });

            return interaction.editReply({ embeds: [embed] });
        }
    }
};
