const color = require('ansi-colors');

module.exports.register = async ({ client }) => {
    console.log(color.yellow('[ADDON] Example Addon Initialized!'));

    // You can listen to client events
    client.on('ready', () => {
        console.log(color.cyan('[EXAMPLE] I am ready and watching!'));
    });

    // You can also add state or custom functions to the client
    client.exampleAddon = {
        version: '1.0.0',
        ping: () => 'pong'
    };
};
