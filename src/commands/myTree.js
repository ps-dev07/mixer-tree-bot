"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const decorationTypes = require("../decorations");
const milestoneRules = require("../progression/milestones");
const EMBED_COLOR = 0x2b8a3e;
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
function formatCounts(counts, formatter) {
    const entries = Object.entries(counts).filter(([, value]) => value > 0);
    if (entries.length === 0)
        return 'No patterns yet.';
    return entries
        .sort((a, b) => b[1] - a[1])
        .map(([key, value]) => `${formatter(key)}: ${value}`)
        .join(' | ');
}
function buildProfileSentence(themeCounts, typeCounts) {
    const topTheme = Object.entries(themeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const topType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!topTheme && !topType) {
        return 'No decorations hung yet. The branches are waiting for your tone.';
    }
    if (topTheme && topType) {
        return `You gravitate toward ${decorationTypes.formatDecorationThemeLabel(topTheme).toLowerCase()} and ${decorationTypes.formatDecorationTypeLabel(topType).toLowerCase()}, weaving quiet consistency into the branches.`;
    }
    if (topTheme) {
        return `You keep circling ${decorationTypes.formatDecorationThemeLabel(topTheme).toLowerCase()}, letting that thread guide your hands.`;
    }
    return `Your favorite decoration is ${decorationTypes.formatDecorationTypeLabel(topType).toLowerCase()}, and the tree shows your contributions.`;
}
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('my_tree')
        .setDescription('See your personal mixer tree contributions.'),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This tree only grows inside a server. Try again from within the guild.',
                ephemeral: true,
            });
            return;
        }
        const userId = interaction.user.id;
        const decorations = await storage.getDecorationsForUser(guildId, userId);
        if (decorations.length === 0) {
            await interaction.reply({
                content: 'You have not added a decoration yet. Try /hang_ornament to get started.',
                ephemeral: true,
            });
            return;
        }
        const themeCounts = countOccurrences(decorationTypes.DECORATION_THEMES, decorations.map((d) => d.theme), (theme) => decorationTypes.normalizeDecorationTheme(theme));
        const typeCounts = countOccurrences(decorationTypes.DECORATION_TYPES, decorations.map((d) => d.type), (type) => decorationTypes.normalizeDecorationType(type));
        const profile = buildProfileSentence(themeCounts, typeCounts);
        const milestones = await storage.getUserMilestones(guildId, userId);
        const milestoneCount = Object.values(milestones).filter(Boolean).length;
        const embed = new discord.EmbedBuilder()
            .setTitle('Your Tree Thread')
            .setColor(EMBED_COLOR)
            .setDescription(profile)
            .addFields({ name: 'Total decorations', value: `${decorations.length}`, inline: true }, {
            name: 'Favorite themes',
            value: formatCounts(themeCounts, (theme) => decorationTypes.formatDecorationThemeLabel(theme)),
        }, {
            name: 'Favorite decorations',
            value: formatCounts(typeCounts, (type) => decorationTypes.formatDecorationTypeLabel(type)),
        }, { name: 'Presence', value: milestoneRules.getPresenceSummary(milestoneCount) })
            .setTimestamp();
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },
};
module.exports = command;
