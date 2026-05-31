const fs = require('fs');
const path = require('path');
const { glob } = require('glob');
const color = require('ansi-colors');

module.exports = async (client) => {
    // Load Slash Commands
    const slashCommands = [];
    const commandFiles = await glob('./slashCommands/**/*.js');

    for (const file of commandFiles) {
        const command = require(path.resolve(file));
        if (command.data && command.execute) {
            client.slashCommands.set(command.data.name, command);
            const cmdJSON = command.data.toJSON();

            // Allow command to work in both Guilds and User-Install (DMs)
            cmdJSON.integration_types = [0, 1];
            cmdJSON.contexts = [0, 1, 2];

            slashCommands.push(cmdJSON);
            console.log(`${color.green('[SLASH COMMAND]')} ${command.data.name} loaded!`);
        }
    }
    client.commandData = slashCommands;

    // Load Events
    const eventFiles = await fs.promises.readdir('./events/');
    for (const file of eventFiles) {
        if (!file.endsWith('.js')) continue;
        const event = require(`./events/${file}`);
        const eventName = file.split('.')[0];
        client.on(eventName, event.bind(null, client));
        console.log(`${color.cyan('[EVENT]')} ${file} loaded!`);
    }

    // Load Addons
    const addonFolders = await fs.promises.readdir('./addons/');
    for (const folder of addonFolders) {
        const addonPath = path.join('./addons', folder);
        const stat = await fs.promises.stat(addonPath);

        if (stat.isDirectory()) {
            const addonFiles = await fs.promises.readdir(addonPath);
            for (const file of addonFiles) {
                if (file.endsWith('.js')) {
                    const addon = require(path.resolve(path.join(addonPath, file)));
                    if (addon && typeof addon.register === 'function') {
                        await addon.register({ client });
                        console.log(`${color.yellow('[ADDON]')} ${folder}/${file} registered!`);
                    }
                }
            }
        }
    }
};
