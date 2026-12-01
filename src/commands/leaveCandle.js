"use strict";
const discord = require("discord.js");
const random = require("../utils/random");
const eveningWindow = require("../utils/eveningWindow");
const EMBED_COLOR = 0xe8590c;
const responsePool = [
    'You leave a candle burning nearby.\nThe tree doesn’t lean toward it — but it keeps it.',
    'The flame stays low and steady.\nEnough to be felt.',
    'You don’t wait to see what happens.\nThe tree remembers the warmth anyway.',
    'The candle flickers once, then steadies.\nThat feels intentional.',
];
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('leave_candle')
        .setDescription('A quiet night offering: leave a candle (time-gated).'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This ritual only happens inside a server, under shared branches.',
                ephemeral: true,
            });
            return;
        }
        if (!eveningWindow.isEveningWindow(new Date())) {
            await interaction.reply({ content: `This activity is open from ${eveningWindow.getEveningWindowLabel()}.`, ephemeral: true });
            return;
        }
        const embed = new discord.EmbedBuilder()
            .setTitle('You Leave A Candle')
            .setColor(EMBED_COLOR)
            .setDescription(random.pickRandom(responsePool))
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
