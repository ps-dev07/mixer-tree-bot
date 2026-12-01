"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('set_tree_participant_role')
        .setDescription('Set the role to grant participants during the tree closing reflection.')
        .addRoleOption((option) => option.setName('role').setDescription('Role to grant to participants').setRequired(true)),
    async execute(interaction) {
        if (!interaction.guildId) {
            await interaction.reply({ content: 'This only works inside a server.', ephemeral: true });
            return;
        }
        const memberPerms = interaction.memberPermissions;
        const hasPermission = memberPerms?.has(discord.PermissionsBitField.Flags.ManageGuild);
        if (!hasPermission) {
            await interaction.reply({
                content: 'You need Manage Server permissions to set the participant role.',
                ephemeral: true,
            });
            return;
        }
        const role = interaction.options.getRole('role', true);
        await storage.setGuildParticipantRole(interaction.guildId, role.id);
        await interaction.reply({
            content: `Tree participants will receive the role ${role} during the closing reflection.`,
            ephemeral: true,
        });
    },
};
module.exports = command;
