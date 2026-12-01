"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('set_tree_closing_channel')
        .setDescription('Choose which channel receives the tree closing reflection.')
        .addChannelOption((option) => option
        .setName('channel')
        .setDescription('Text channel for the tree closing reflection')
        .addChannelTypes(discord.ChannelType.GuildText, discord.ChannelType.GuildAnnouncement)
        .setRequired(true)),
    async execute(interaction) {
        if (!interaction.guildId) {
            await interaction.reply({ content: 'This only works inside a server.', ephemeral: true });
            return;
        }
        const memberPerms = interaction.memberPermissions;
        const hasPermission = memberPerms?.has(discord.PermissionsBitField.Flags.ManageGuild);
        if (!hasPermission) {
            await interaction.reply({
                content: 'You need Manage Server permissions to set the tree closing channel.',
                ephemeral: true,
            });
            return;
        }
        const channel = interaction.options.getChannel('channel', true);
        if (channel.type !== discord.ChannelType.GuildText && channel.type !== discord.ChannelType.GuildAnnouncement) {
            await interaction.reply({ content: 'Please choose a text-based channel.', ephemeral: true });
            return;
        }
        await storage.setGuildPayoffChannel(interaction.guildId, channel.id);
        await interaction.reply({
            content: `Tree closing reflection messages will be posted in ${channel}.`,
            ephemeral: true,
        });
    },
};
module.exports = command;
