"use strict";
const discord = require("discord.js");
const random = require("../utils/random");
const eveningWindow = require("../utils/eveningWindow");
const EMBED_COLOR = 0x5f3dc4;
const responsePool = [
    'You listen long enough to hear the quiet underneath the quiet.\nThe tree doesn’t interrupt.',
    'The night offers very little — and somehow that’s the point.',
    'You listen.\nThe tree doesn’t explain itself.',
    'Some nights are meant to be absorbed, not answered.\nThis is one of them.',
];
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('listen')
        .setDescription('A night ritual of stillness: listen (time-gated).'),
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
            .setTitle('You Listen')
            .setColor(EMBED_COLOR)
            .setDescription(random.pickRandom(responsePool))
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
