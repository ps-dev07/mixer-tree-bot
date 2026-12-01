"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const timeUtils = require("../utils/time");
const EMBED_COLOR = 0x2f9e44;
function parsePositiveNumber(value, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0)
        return fallback;
    return parsed;
}
function getWaterCooldownMs() {
    const hours = parsePositiveNumber(process.env.TREE_WATER_COOLDOWN_HOURS?.trim(), 6);
    return hours * 60 * 60 * 1000;
}
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('water_tree')
        .setDescription('Water the shared mixer tree (communal cooldown).'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This tree only drinks inside a server. Try again from within the guild.',
                ephemeral: true,
            });
            return;
        }
        const settings = await storage.getGuildSettings(guildId);
        const cooldownMs = getWaterCooldownMs();
        const now = new Date();
        const nowMs = now.getTime();
        const lastWateredAtMs = settings.lastWateredAt ? new Date(settings.lastWateredAt).getTime() : null;
        if (lastWateredAtMs && Number.isFinite(lastWateredAtMs)) {
            const elapsedMs = nowMs - lastWateredAtMs;
            if (elapsedMs >= 0 && elapsedMs < cooldownMs) {
                const remainingMs = cooldownMs - elapsedMs;
                await interaction.reply({
                    content: `The soil is heavy. The tree needs patience, not more attention. Try again in ${timeUtils.formatDurationCompact(remainingMs)}.`,
                    ephemeral: true,
                });
                return;
            }
        }
        const previousTotal = settings.wateringsTotal ?? 0;
        await storage.recordTreeWatering(guildId, interaction.user.id, now.toISOString());
        const embed = new discord.EmbedBuilder()
            .setTitle('Tree Watered')
            .setColor(EMBED_COLOR)
            .setDescription('Water sinks into the roots. The branches seem to relax, just a little.')
            .addFields({ name: 'By', value: `<@${interaction.user.id}>`, inline: true }, { name: 'Next watering available', value: `in ${timeUtils.formatDurationCompact(cooldownMs)}`, inline: true }, { name: 'Waterings (all time)', value: `${previousTotal + 1}`, inline: true })
            .setTimestamp();
        await interaction.reply({ embeds: [embed] });
    },
};
module.exports = command;
