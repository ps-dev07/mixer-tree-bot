"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const decorationTypes = require("../decorations");
const treeRenderer = require("../utils/treeArt");
const timeUtils = require("../utils/time");
const treeMood = require("../mood/treeMood");
const EMBED_COLOR = 0x9c36b5;
function parseNonNegativeNumber(value, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0)
        return fallback;
    return parsed;
}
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
function formatCounts(counts, formatter, fallback) {
    const entries = Object.entries(counts).filter(([, value]) => value > 0);
    if (entries.length === 0)
        return fallback;
    return entries
        .sort((a, b) => b[1] - a[1])
        .map(([key, value]) => `${formatter(key)}: ${value}`)
        .join(' | ');
}
function countOccurrences(keys, items, normalize) {
    const counts = {};
    keys.forEach((key) => {
        counts[key] = 0;
    });
    items.forEach((item) => {
        const normalized = normalize(item);
        counts[normalized] = (counts[normalized] ?? 0) + 1;
    });
    return counts;
}
function countTypes(decorations) {
    return countOccurrences(decorationTypes.DECORATION_TYPES, decorations.map((d) => d.type), (type) => decorationTypes.normalizeDecorationType(type));
}
function countThemes(decorations) {
    return countOccurrences(decorationTypes.DECORATION_THEMES, decorations.map((d) => d.theme), (theme) => decorationTypes.normalizeDecorationTheme(theme));
}
const command = {
    data: new discord.SlashCommandBuilder().setName('tree').setDescription('View the current shared mixer tree state.'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This tree only grows inside a server. Try again from within the guild.',
                ephemeral: true,
            });
            return;
        }
        const settings = await storage.getGuildSettings(guildId);
        const decorations = await storage.getDecorationsByGuild(guildId);
        const total = decorations.length;
        const typeCounts = countTypes(decorations);
        const themeCounts = countThemes(decorations);
        const mood = treeMood.calculateTreeMood({
            totalDecorations: total,
            themeCounts,
            typeCounts,
        });
        const growthPerWatering = parseNonNegativeNumber(process.env.TREE_WATER_GROWTH_BONUS?.trim(), 1);
        const growthBonus = Math.floor((settings.wateringsTotal ?? 0) * growthPerWatering);
        const cooldownMs = getWaterCooldownMs();
        const nowMs = Date.now();
        const lastWateredMs = settings.lastWateredAt ? new Date(settings.lastWateredAt).getTime() : null;
        const hasValidLastWatered = lastWateredMs !== null && Number.isFinite(lastWateredMs);
        const elapsedMs = hasValidLastWatered ? nowMs - lastWateredMs : null;
        const remainingMs = elapsedMs !== null && elapsedMs >= 0 && elapsedMs < cooldownMs ? cooldownMs - elapsedMs : null;
        const lastWateredUnix = hasValidLastWatered ? Math.floor(lastWateredMs / 1000) : null;
        const hydrationText = hasValidLastWatered
            ? `Last watered: <t:${lastWateredUnix}:R>${settings.lastWateredBy ? ` by <@${settings.lastWateredBy}>` : ''}\nNext watering: ${remainingMs ? `in ${timeUtils.formatDurationCompact(remainingMs)}` : 'now'}`
            : 'No one has watered the tree yet.\nNext watering: now';
        if (total === 0) {
            const emptyEmbed = new discord.EmbedBuilder()
                .setTitle('The Mixer Tree')
                .setColor(EMBED_COLOR)
                .setDescription('The branches are bare, waiting for the first brave hands. Hang something gentle and let the tree begin to hum.')
                .addFields({ name: 'Tree Mood', value: `**${mood.label}**\n${mood.description}` }, { name: 'Hydration', value: hydrationText });
            await interaction.reply({ embeds: [emptyEmbed] });
            return;
        }
        const uniqueUsers = new Set(decorations.map((d) => d.userId)).size;
        const topThemes = Object.entries(themeCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3);
        const embed = new discord.EmbedBuilder()
            .setTitle('The Mixer Tree')
            .setColor(EMBED_COLOR)
            .setDescription('The tree hums with shared signals, quiet promises, and deliberate attention.')
            .addFields({ name: 'Total decorations', value: `${total}`, inline: true }, { name: 'Unique hands', value: `${uniqueUsers}`, inline: true }, { name: 'Growth bonus', value: `+${growthBonus} (watered over time)`, inline: true }, { name: 'Tree Mood', value: `**${mood.label}**\n${mood.description}` }, { name: 'Hydration', value: hydrationText }, {
            name: 'By decoration',
            value: formatCounts(typeCounts, (type) => decorationTypes.formatDecorationTypeLabel(type), 'No ornaments, ribbons, lights, stars, or gifts yet.'),
        }, {
            name: 'Themes in play',
            value: topThemes.length > 0
                ? topThemes
                    .map(([theme, count]) => `${decorationTypes.formatDecorationThemeLabel(theme)}: ${count}`)
                    .join(' | ')
                : 'Waiting for the first offering.',
        }, { name: 'Tree', value: `\`\`\`\n${treeRenderer.buildTreeArt(decorations, growthBonus)}\n\`\`\`` })
            .setTimestamp();
        await interaction.reply({ embeds: [embed] });
    },
};
module.exports = command;
