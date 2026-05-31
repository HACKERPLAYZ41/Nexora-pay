const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const color = require('ansi-colors');

module.exports = {
    ephemeral: true,
    data: new SlashCommandBuilder()
        .setName('calc')
        .setDescription('Open a private interactive calculator'),

    async execute(interaction, client) {
        let expression = '';

        const buildEmbed = () => {
            return new EmbedBuilder()
                .setTitle('🔢 Interactive Calculator')
                .setDescription(`\`\`\`\n${expression || '0'}\n\`\`\``)
                .setColor('#8b5cf6')
                .setFooter({ text: 'Powered by BlockCode Development' });
        };

        const createRows = () => {
            const rows = [];
            // Row 1
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('calc_(').setLabel('(').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('calc_)').setLabel(')').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('calc_%').setLabel('%').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('calc_clear').setLabel('C').setStyle(ButtonStyle.Danger)
            ));
            // Row 2
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('calc_7').setLabel('7').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_8').setLabel('8').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_9').setLabel('9').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_/').setLabel('÷').setStyle(ButtonStyle.Success)
            ));
            // Row 3
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('calc_4').setLabel('4').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_5').setLabel('5').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_6').setLabel('6').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_*').setLabel('×').setStyle(ButtonStyle.Success)
            ));
            // Row 4
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('calc_1').setLabel('1').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_2').setLabel('2').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_3').setLabel('3').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_-').setLabel('−').setStyle(ButtonStyle.Success)
            ));
            // Row 5
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('calc_0').setLabel('0').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_.').setLabel('.').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_=').setLabel('=').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('calc_+').setLabel('+').setStyle(ButtonStyle.Success)
            ));
            return rows;
        };

        const response = await interaction.editReply({
            embeds: [buildEmbed()],
            components: createRows(),
        });

        const collector = response.createMessageComponentCollector({ time: 300000 }); // 5 minutes

        collector.on('collect', async i => {
            if (!i.customId.startsWith('calc_')) return;
            const action = i.customId.replace('calc_', '');

            if (action === 'clear') {
                expression = '';
            } else if (action === '=') {
                try {
                    // Safe evaluation, strictly stripping illegal chars just in case
                    const safeExp = expression.replace(/[^0-9+\-*/().% ]/g, '');
                    if (safeExp) {
                        try {
                            const result = new Function('return ' + safeExp)();
                            expression = String(Math.round(result * 10000) / 10000); // round to 4 decimals to avoid float weirdness
                        } catch (mathErr) {
                            expression = 'Error';
                        }
                    }
                } catch (e) {
                    expression = 'Error';
                }
            } else {
                if (expression === 'Error') expression = '';
                expression += action;
            }

            await i.update({
                embeds: [buildEmbed()],
                components: createRows()
            }).catch(() => { });
        });

        collector.on('end', () => {
            interaction.editReply({ components: [] }).catch(() => { });
        });
    }
};
