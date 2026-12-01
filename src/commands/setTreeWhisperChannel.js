"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('set_tree_whisper_channel')
        .setDescription('Choose which channel receives the daily tree whisper.')
        .addChannelOption((option) => option
        .setName('channel')
        .setDescription('Text channel for whispers')
        .addChannelTypes(discord.ChannelType.GuildText, discord.ChannelType.GuildAnnouncement)
        .setRequired(true)),
    async execute(interaction) {
        if (!interaction.guildId) {
            await interaction.reply({
                content: 'This only works inside a server.',
                ephemeral: true,
            });
            return;
        }
        const memberPerms = interaction.memberPermissions;
        const hasPermission = memberPerms?.has(discord.PermissionsBitField.Flags.ManageGuild);
        if (!hasPermission) {
            await interaction.reply({
                content: 'You need Manage Server permissions to set the whisper channel.',
                ephemeral: true,
            });
            return;
        }
        const channel = interaction.options.getChannel('channel', true);
        if (channel.type !== discord.ChannelType.GuildText && channel.type !== discord.ChannelType.GuildAnnouncement) {
            await interaction.reply({ content: 'Please choose a text-based channel.', ephemeral: true });
            return;
        }
        await storage.setGuildWhisperChannel(interaction.guildId, channel.id);
        await interaction.reply({
            content: `Daily tree whispers will now be sent to ${channel}.`,
            ephemeral: true,
        });
    },
};
module.exports = command;
