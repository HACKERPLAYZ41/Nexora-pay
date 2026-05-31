const { REST, Routes, ActivityType } = require('discord.js');
const color = require('ansi-colors');

module.exports = async (client) => {
    console.log(color.cyan(`[EVENT] Bot is online as ${client.user.tag}`));
    console.log(color.blue('[INFO] Powered by BlockCode Development'));

    // Set dynamic activity
    const activity = client.config.BotActivitySettings;
    if (activity && activity.Enabled && Array.isArray(activity.Statuses)) {
        let currentIndex = 0;
        const types = {
            'PLAYING': ActivityType.Playing,
            'WATCHING': ActivityType.Watching,
            'COMPETING': ActivityType.Competing,
            'LISTENING': ActivityType.Listening
        };
        const type = types[(activity.ActivityType || '').toUpperCase()] || ActivityType.Watching;

        const updateStatus = () => {
            if (activity.Statuses.length === 0) return;
            let currentStr = activity.Statuses[currentIndex];

            const totalServers = client.guilds.cache.size;
            const totalUsers = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
            const totalChannels = client.channels.cache.size;

            currentStr = currentStr
                .replace('{total-servers}', totalServers)
                .replace('{total-users}', totalUsers)
                .replace('{total-channels}', totalChannels);

            // discord.js wants status in lowercase (e.g., 'online', 'idle', 'dnd', 'invisible')
            const clientStatus = (activity.Status || 'ONLINE').toLowerCase();

            client.user.setPresence({
                activities: [{ name: currentStr, type: type }],
                status: clientStatus
            });

            currentIndex = (currentIndex + 1) % activity.Statuses.length;
        };

        updateStatus(); // Initial call
        setInterval(updateStatus, (activity.Interval || 30) * 1000);
    } else {
        // Fallback
        client.user.setActivity('Payments | BlockCode Dev', { type: ActivityType.Watching });
    }

    // Register commands
    if (client.commandData && client.commandData.length > 0) {
        const rest = new REST({ version: '10' }).setToken(client.config.Token);
        try {
            console.log(color.yellow(`[SLASH] Registering ${client.commandData.length} commands globally...`));
            await rest.put(
                Routes.applicationCommands(client.user.id),
                { body: client.commandData }
            );
            console.log(color.green('[SLASH] Successfully registered commands.'));
        } catch (error) {
            console.error(color.red('[ERROR] Failed to register commands:'), error);
        }
    }
};
