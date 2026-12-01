"use strict";
const discord = require("discord.js");
const treeMood = require("../mood/treeMood");
const decorationTypes = require("../decorations");
const storage = require("../storage");
const eventCalendar = require("../config/event");
const SUMMARY_COLOR = 0xc2255c;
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
function topEntries(counts, limit, formatter) {
    const entries = Object.entries(counts)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit);
    if (entries.length === 0)
        return 'None';
    return entries.map(([key, value]) => `${formatter(key)}: ${value}`).join(' | ');
}
function getUserEventSummary(total, days, topTheme) {
    if (total <= 2) {
        return 'You added a few decorations to the community tree.';
    }
    if (total <= 7) {
        return 'You helped the community tree grow.';
    }
    const themePart = topTheme ? `, leaning toward ${decorationTypes.formatDecorationThemeLabel(topTheme).toLowerCase()}` : '';
    return `You were one of the most active decorators${themePart}.`;
}
async function sendParticipantRole(client, guildId, participantRoleId, participantIds) {
    try {
        const guild = await client.guilds.fetch(guildId);
        const role = await guild.roles.fetch(participantRoleId);
        if (!role) {
            console.warn(`Participant role ${participantRoleId} missing in guild ${guildId}`);
            return;
        }
        for (const userId of participantIds) {
            try {
                const member = await guild.members.fetch(userId);
                if (!member.roles.cache.has(role.id)) {
                    await member.roles.add(role);
                }
            }
            catch (err) {
                console.warn(`Could not assign participant role to ${userId} in guild ${guildId}:`, err);
            }
        }
    }
    catch (error) {
        console.warn(`Could not process participant role in guild ${guildId}:`, error);
    }
}
async function sendUserRecaps(client, decorations, participantIds) {
    for (const userId of participantIds) {
        const userDecorations = decorations.filter((d) => d.userId === userId);
        const total = userDecorations.length;
        const days = new Set(userDecorations.map((d) => d.date)).size;
        const themeCounts = countOccurrences(decorationTypes.DECORATION_THEMES, userDecorations.map((d) => d.theme), (theme) => decorationTypes.normalizeDecorationTheme(theme));
        const typeCounts = countOccurrences(decorationTypes.DECORATION_TYPES, userDecorations.map((d) => d.type), (type) => decorationTypes.normalizeDecorationType(type));
        const topTheme = Object.entries(themeCounts)
            .filter(([, c]) => c > 0)
            .sort((a, b) => b[1] - a[1])[0]?.[0];
        const topType = Object.entries(typeCounts)
            .filter(([, c]) => c > 0)
            .sort((a, b) => b[1] - a[1])[0]?.[0];
        const summaryLine = getUserEventSummary(total, days, topTheme);
        const typeLine = topType
            ? `You favored ${decorationTypes.formatDecorationTypeLabel(topType).toLowerCase()} decorations.`
            : '';
        const themeLine = topTheme
            ? `You leaned toward ${decorationTypes.formatDecorationThemeLabel(topTheme).toLowerCase()} themes.`
            : '';
        const message = [
            `This event, you hung ${total} decoration(s) on the mixer tree across ${days} day(s).`,
            themeLine,
            typeLine,
            summaryLine,
        ]
            .filter(Boolean)
            .join(' ');
        try {
            const user = await client.users.fetch(userId);
            await user.send(message);
        }
        catch (error) {
            // DM closed or failed; ignore quietly.
            console.warn(`Could not DM recap to user ${userId}:`, error);
        }
    }
}
async function runClosingReflectionForGuild(client, guildId, now, eventWindow = eventCalendar.getEventWindow(now)) {
    const settings = await storage.getGuildSettings(guildId);
    if (!settings.payoffChannelId) {
        console.warn(`No closing channel configured for guild ${guildId}, skipping reflection.`);
        return;
    }
    const decorationsAll = await storage.getDecorationsByGuild(guildId);
    const eventDecorations = decorationsAll.filter((d) => eventCalendar.isDateInEventWindow(d.date, eventWindow));
    const total = eventDecorations.length;
    const participants = Array.from(new Set(eventDecorations.map((d) => d.userId)));
    const themeCounts = countOccurrences(decorationTypes.DECORATION_THEMES, eventDecorations.map((d) => d.theme), (theme) => decorationTypes.normalizeDecorationTheme(theme));
    const typeCounts = countOccurrences(decorationTypes.DECORATION_TYPES, eventDecorations.map((d) => d.type), (type) => decorationTypes.normalizeDecorationType(type));
    const mood = treeMood.calculateTreeMood({
        totalDecorations: total,
        themeCounts,
        typeCounts,
    });
    try {
        const guild = await client.guilds.fetch(guildId);
        const channel = await guild.channels.fetch(settings.payoffChannelId);
        if (!channel || !channel.isTextBased() || !('send' in channel)) {
            console.warn(`Closing channel missing or not text-based for guild ${guildId}`);
        }
        else {
            const embed = new discord.EmbedBuilder()
                .setTitle('Mixer Tree Closing Reflection')
                .setColor(SUMMARY_COLOR)
                .setDescription(`The tree has settled. Here is what it remembers from ${eventWindow.startDate} through ${eventWindow.endDate}.`)
                .addFields({ name: 'Total decorations', value: `${total}`, inline: true }, { name: 'Unique participants', value: `${participants.length}`, inline: true }, {
                name: 'Top themes',
                value: topEntries(themeCounts, 3, (theme) => decorationTypes.formatDecorationThemeLabel(theme)),
            }, {
                name: 'Top decorations',
                value: topEntries(typeCounts, 3, (type) => decorationTypes.formatDecorationTypeLabel(type)),
            }, { name: 'Tree Mood', value: `**${mood.label}**\n${mood.description}` })
                .setFooter({ text: 'Thanks to everyone who decorated the tree.' })
                .setTimestamp();
            if (settings.participantRoleId) {
                embed.addFields({
                    name: 'Participants',
                    value: 'Participants will receive the configured event role.',
                });
            }
            await channel.send({ embeds: [embed] });
        }
    }
    catch (error) {
        console.error(`Failed to post closing reflection in guild ${guildId}:`, error);
    }
    if (participants.length > 0) {
        await sendUserRecaps(client, eventDecorations, participants);
    }
    if (settings.participantRoleId) {
        await sendParticipantRole(client, guildId, settings.participantRoleId, participants);
    }
    await storage.setGuildLastClosingDate(guildId, eventWindow.endDate);
}

module.exports = {
    runClosingReflectionForGuild,
};
