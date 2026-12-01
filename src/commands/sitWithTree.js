"use strict";
const discord = require("discord.js");
const eveningWindow = require("../utils/eveningWindow");
const random = require("../utils/random");
const EMBED_COLOR = 0x3b5bdb;
const responsePool = [
    'You sit with the tree as the night settles in.\nIt doesn’t move toward you — but it doesn’t pull away either.',
    'The branches quiet softly as you take your place.\nThis feels like a moment meant to be held, not filled.',
    'You stay.\nThe tree seems to notice the difference between passing by and choosing to remain.',
    'The night wraps around both of you.\nNothing is asked of you here.',
    'You sit long enough for the silence to shift.\nThe tree accepts that.',
];
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('sit_with_tree')
        .setDescription('A quiet night ritual with the tree (time-gated).'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This ritual only happens inside a server, under shared branches.',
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
            .setTitle('You Sit With The Tree')
            .setColor(EMBED_COLOR)
            .setDescription(random.pickRandom(responsePool))
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
