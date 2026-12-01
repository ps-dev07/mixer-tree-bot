"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const decorationTypes = require("../decorations");
const eventCalendar = require("../config/event");
const treeMood = require("../mood/treeMood");
const EMBED_COLOR = 0x6741d9;
function formatCounts(counts, formatter) {
    const entries = Object.entries(counts).filter(([, value]) => value > 0);
    if (entries.length === 0)
        return 'Waiting for the first offering.';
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
function filterByScope(scope, decorations) {
    const today = eventCalendar.getTodayEventDate();
    if (scope === 'today') {
        return decorations.filter((entry) => entry.date === today);
    }
    if (scope === 'this_event') {
        const eventWindow = eventCalendar.getEventWindow();
        return decorations.filter((entry) => eventCalendar.isDateInEventWindow(entry.date, eventWindow));
    }
    return decorations;
}
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('tree_stats')
        .setDescription('Show mixer tree participation details.')
        .addStringOption((option) => option
        .setName('scope')
        .setDescription('Which window to peek through')
        .setRequired(false)
        .addChoices({ name: 'Today', value: 'today' }, { name: 'This Event', value: 'this_event' }, { name: 'All Time', value: 'all_time' })),
    async execute(interaction) {
        const guildId = interaction.guildId;
        if (!guildId) {
            await interaction.reply({
                content: 'This tree only grows inside a server. Try again from within the guild.',
                ephemeral: true,
            });
            return;
        }
        const scope = interaction.options.getString('scope') ?? 'all_time';
        const decorations = await storage.getDecorationsByGuild(guildId);
        const scoped = filterByScope(scope, decorations);
        const typeCounts = countTypes(scoped);
        const themeCounts = countThemes(scoped);
        const mood = treeMood.calculateTreeMood({
            totalDecorations: scoped.length,
            themeCounts,
            typeCounts,
        });
        const userCounts = {};
        scoped.forEach((entry) => {
            if (!userCounts[entry.userId]) {
                userCounts[entry.userId] = { count: 0 };
            }
            userCounts[entry.userId].count += 1;
        });
        const topUsers = Object.entries(userCounts)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 5);
        const topUserText = topUsers.length > 0
            ? topUsers.map(([userId, data]) => `<@${userId}>: ${data.count}`).join('\n')
            : 'No hands have moved in this window.';
        const scopeLabel = scope === 'today' ? 'today' : scope === 'this_event' ? 'this event' : 'all time';
        const embed = new discord.EmbedBuilder()
            .setTitle('Mixer Tree Stats')
            .setColor(EMBED_COLOR)
            .setDescription(`Peeking at the branches ${scopeLabel}.`)
            .addFields({ name: 'Total decorations', value: `${scoped.length}`, inline: true }, { name: 'Mood for this scope', value: `**${mood.label}**\n${mood.description}` }, {
            name: 'By decoration',
            value: formatCounts(typeCounts, (type) => decorationTypes.formatDecorationTypeLabel(type)),
        }, {
            name: 'By theme',
            value: formatCounts(themeCounts, (theme) => decorationTypes.formatDecorationThemeLabel(theme)),
        }, { name: 'Top 5 hands', value: topUserText })
            .setTimestamp();
        await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    },
};
module.exports = command;
