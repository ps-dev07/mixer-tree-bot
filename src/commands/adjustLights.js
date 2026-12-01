"use strict";
const discord = require("discord.js");
const random = require("../utils/random");
const eveningWindow = require("../utils/eveningWindow");
const EMBED_COLOR = 0xf59f00;
const responsePool = [
    'The lights dim just enough to change the feeling.\nThe tree responds without protest.',
    'You adjust the glow — not brighter, not darker.\nJust intentional.',
    'The light shifts, and the branches settle into it.\nThis was measured.',
    'A small change.\nThe lights are a little brighter.',
];
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('adjust_lights')
        .setDescription('A subtle night ritual: adjust the tree lights (time-gated).'),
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
            .setTitle('You Adjust The Lights')
            .setColor(EMBED_COLOR)
            .setDescription(random.pickRandom(responsePool))
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
