const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Get a user\'s avatar image.')
        .addUserOption(option =>
            option.setName('target')
                .setDescription('The user to get the avatar of')
                .setRequired(false)),
    async execute(interaction, client) {
        const user = interaction.options.getUser('target') || interaction.user;
        const avatarUrl = user.displayAvatarURL({ dynamic: true, size: 1024 });

        const embed = new EmbedBuilder()
            .setTitle(`${user.username}'s Avatar`)
            .setImage(avatarUrl)
            .setColor('#8b5cf6')
            .setFooter({ text: 'Powered by BlockCode Development' });

        await interaction.editReply({ embeds: [embed] });
    }
};
