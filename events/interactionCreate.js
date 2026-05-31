const color = require('ansi-colors');

module.exports = async (client, interaction) => {
    const command = client.slashCommands.get(interaction.commandName);
    if (!command) return;

    if (interaction.isAutocomplete()) {
        try {
            if (command.autocomplete) {
                await command.autocomplete(interaction, client);
            }
        } catch (error) {
            console.error(color.red(`[ERROR] Autocomplete for /${interaction.commandName} failed:`), error);
        }
        return;
    }

    if (!interaction.isChatInputCommand()) return;

    const ac = client.config.Access_Control;
    const marketing = client.config.DM_Marketing;

    if (ac && ac.Enabled) {
        const fs = require('fs');
        const path = require('path');
        const isOwner = interaction.user.id === client.config.OwnerID;
        const whitelistedConfig = ac.Whitelisted_Users || [];

        // 1. Load Whitelist (Dashboard)
        let jsonWhitelisted = [];
        try {
            const wlFile = path.join(__dirname, '../whitelist.json');
            if (fs.existsSync(wlFile)) {
                const data = JSON.parse(fs.readFileSync(wlFile, 'utf8'));
                jsonWhitelisted = data.users.map(u => u.userId);
            }
        } catch { }

        // 2. Load Server Access (Dashboard)
        let authorizedServers = {};
        try {
            const accessFile = path.join(__dirname, '../server_access.json');
            if (fs.existsSync(accessFile)) {
                const data = JSON.parse(fs.readFileSync(accessFile, 'utf8'));
                data.guilds?.forEach(g => {
                    authorizedServers[g.guildId] = g.roles || [];
                });
            }
        } catch { }

        // Merge with config.yml (Legacy/Bootstrap Support)
        if (ac.Server_Config) {
            Object.assign(authorizedServers, ac.Server_Config);
        }

        const isWhitelisted = isOwner || whitelistedConfig.includes(interaction.user.id) || jsonWhitelisted.includes(interaction.user.id);

        let hasAuthorizedRole = false;
        let isServerAuthorized = false;

        if (interaction.guild) {
            const serverConfig = authorizedServers[interaction.guild.id];
            if (serverConfig) {
                isServerAuthorized = true;
                const roles = Array.isArray(serverConfig) ? serverConfig : (serverConfig.Authorized_Roles || []);
                const memberRoles = interaction.member?.roles;
                hasAuthorizedRole = Array.isArray(memberRoles)
                    ? roles.some(roleId => memberRoles.includes(roleId))
                    : roles.some(roleId => memberRoles?.cache?.has(roleId));
            }
        }

        const isAuthorized = isWhitelisted || hasAuthorizedRole;

        // 3. Determination: Should we deny access?
        let shouldDeny = false;
        let denyType = 'generic'; // 'generic' or 'premium'

        if (!interaction.guild) {
            // DMs: ALWAYS strict authorization
            if (!isAuthorized) shouldDeny = true;
        } else {
            // Servers: Check Public Mode or Authorization
            if (!ac.Public_Mode && !isAuthorized) {
                shouldDeny = true;
                if (!isServerAuthorized) denyType = 'premium';
            }
        }

        if (shouldDeny) {
            // Premium redirect for unauthorized servers
            if (denyType === 'premium' && marketing && marketing.Enabled) {
                const premiumEmbed = new (require('discord.js').EmbedBuilder)()
                    .setTitle('💳 Premium Bot Service Required')
                    .setDescription(`This server is not authorized to use the premium features of **${client.user.username}**.\n\nTo enable this bot for your community, please contact the developer or buy a subscription.`)
                    .addFields({ name: 'Support Server', value: marketing.Invite_Link || 'N/A' })
                    .setColor('#f43f5e')
                    .setThumbnail(client.user.displayAvatarURL());

                return interaction.reply({ embeds: [premiumEmbed], ephemeral: true });
            }

            // Marketing response for DMs
            if (!interaction.guild && marketing && marketing.Enabled) {
                const promoEmbed = new (require('discord.js').EmbedBuilder)()
                    .setTitle('🚀 Premium Access Required')
                    .setDescription(`${marketing.Promotional_Message || 'Premium role required.'}\n\n**Join our community:** ${marketing.Invite_Link || 'N/A'}`)
                    .setColor('#818cf8')
                    .setThumbnail(client.user.displayAvatarURL());

                return interaction.reply({ embeds: [promoEmbed], ephemeral: true });
            }

            return interaction.reply({
                content: ac.Deny_Message || '❌ You are not authorized to use this bot!',
                ephemeral: true
            });
        }
    }

    // ─────────────────────────────────────────────────────────────────────────

    // Call deferReply early for commands that support it to prevent 10062 Unknown Interaction
    if (!interaction.deferred && !interaction.replied) {
        try {
            await interaction.deferReply({ ephemeral: command.ephemeral || false });
        } catch (e) {
            console.error(color.red('[INTERACTION DEFER ERROR]'), e.message);
            return; // Abort execution if we can't defer, preventing InteractionNotReplied crashes
        }
    }

    try {
        await command.execute(interaction, client);
        console.log(`${color.yellow('[COMMAND]')} ${interaction.user.username} used /${interaction.commandName}`);
    } catch (error) {
        console.error(color.red(`[ERROR] Command /${interaction.commandName} failed:`), error);

        const errorMessage = '❌ There was an error executing this command!';

        if (interaction.replied || interaction.deferred) {
            await interaction.editReply({ content: errorMessage }).catch(() => {
                interaction.followUp({ content: errorMessage, ephemeral: true }).catch(() => { });
            });
        } else {
            await interaction.reply({ content: errorMessage, ephemeral: true }).catch(() => { });
        }
    }
};
