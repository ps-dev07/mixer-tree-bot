"use strict";
const discord = require("discord.js");
const eveningWindow = require("../utils/eveningWindow");
const random = require("../utils/random");
const EMBED_COLOR = 0x0b7285;
const responsePool = [
    'You stand watch while the tree rests.\nThere’s something steady about not intervening.',
    'The tree remains still under your attention.\nIt doesn’t need more — just awareness.',
    'You keep your distance, and somehow that feels deliberate.\nThe night approves.',
    'The branches sway gently as you keep watch.\nThe tree seems calmer for it.',
    'You hold position.\nThe tree stays exactly as it is.',
];
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('stand_watch')
        .setDescription('Stand watch over the tree at night (time-gated).'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This watch only matters inside a server, where the tree can be witnessed.',
                ephemeral: true,
            });
            return;
        }
        const now = new Date();
        if (!eveningWindow.isEveningWindow(now)) {
            await interaction.reply({
                content: `This activity is open from ${eveningWindow.getEveningWindowLabel()}.`,
                ephemeral: true,
            });
            return;
        }
        const embed = new discord.EmbedBuilder()
            .setTitle('You Stand Watch')
            .setColor(EMBED_COLOR)
            .setDescription(random.pickRandom(responsePool))
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
