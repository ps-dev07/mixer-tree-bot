"use strict";
const discord = require("discord.js");
const storage = require("../storage");
const decorationTypes = require("../decorations");
const milestoneRules = require("../progression/milestones");
const eventCalendar = require("../config/event");
const timeUtils = require("../utils/time");
const typeChoices = decorationTypes.DECORATION_TYPES.map((value) => ({ name: decorationTypes.formatDecorationTypeLabel(value), value }));
const themeChoices = decorationTypes.DECORATION_THEMES.map((value) => ({ name: decorationTypes.formatDecorationThemeLabel(value), value }));
const EMBED_COLOR = 0xd6336c;
function parsePositiveNumber(value, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0)
        return fallback;
    return parsed;
}
function getPlacementCooldownMs() {
    const hours = parsePositiveNumber(process.env.TREE_DECORATION_COOLDOWN_HOURS?.trim(), 1);
    return hours * 60 * 60 * 1000;
}
const command = {
    data: new discord.SlashCommandBuilder()
        .setName('hang_ornament')
        .setDescription('Hang one decoration on the shared mixer tree with a per-person cooldown.')
        .addStringOption((option) => option
        .setName('type')
        .setDescription('Decoration type')
        .setRequired(true)
        .addChoices(...typeChoices))
        .addStringOption((option) => option
        .setName('theme')
        .setDescription('Choose a decoration theme.')
        .setRequired(true)
        .addChoices(...themeChoices))
        .addStringOption((option) => option
        .setName('mood')
        .setDescription('A short mood or vibe')
        .setRequired(false)
        .setMaxLength(50))
        .addStringOption((option) => option
        .setName('message')
        .setDescription('A short reflective message (max 200 characters)')
        .setRequired(false)
        .setMaxLength(200)),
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
        const type = interaction.options.getString('type', true);
        const theme = interaction.options.getString('theme', true);
        const mood = interaction.options.getString('mood')?.trim();
        const message = interaction.options.getString('message')?.trim();
        const today = eventCalendar.getTodayEventDate();
        const eventWindow = eventCalendar.getEventWindow();
        if (!eventCalendar.isDateInEventWindow(today, eventWindow)) {
            await interaction.reply({
                content: `The mixer tree is only open from ${eventWindow.startDate} through ${eventWindow.endDate}.`,
                ephemeral: true,
            });
            return;
        }
        const cooldownMs = getPlacementCooldownMs();
        const lastDecoration = await storage.getLatestDecorationForUser(guildId, userId);
        if (lastDecoration) {
            const lastDecoratedMs = new Date(lastDecoration.createdAt).getTime();
            const elapsedMs = Date.now() - lastDecoratedMs;
            if (Number.isFinite(lastDecoratedMs) && elapsedMs >= 0 && elapsedMs < cooldownMs) {
                await interaction.reply({
                    content: `You already placed your mark on the tree recently. Let it breathe for ${timeUtils.formatDurationCompact(cooldownMs - elapsedMs)}.`,
                    ephemeral: true,
                });
                return;
            }
        }
        await storage.addDecoration(guildId, userId, {
            type,
            theme,
            mood,
            message,
            date: today,
        });
        const totalCount = await storage.getUserDecorationCount(guildId, userId);
        const unlocked = await storage.getUserMilestones(guildId, userId);
        const triggeredMessages = [];
        for (const milestone of milestoneRules.USER_MILESTONES) {
            if (totalCount >= milestone.threshold && !unlocked[milestone.name]) {
                await storage.setUserMilestone(guildId, userId, milestone.name);
                triggeredMessages.push(milestoneRules.getMilestoneMessage(milestone.name));
            }
        }
        const embed = new discord.EmbedBuilder()
            .setTitle('Decoration Hung')
            .setColor(EMBED_COLOR)
            .setDescription(`A ${decorationTypes.formatDecorationTypeLabel(type).toLowerCase()} settles into the branches, representing ${decorationTypes.formatDecorationThemeLabel(theme).toLowerCase()}.`)
            .addFields({ name: 'Decoration', value: decorationTypes.formatDecorationTypeLabel(type), inline: true }, { name: 'Theme', value: decorationTypes.formatDecorationThemeLabel(theme), inline: true }, { name: 'Mood', value: mood || 'None provided.', inline: true })
            .setTimestamp();
        if (message) {
            embed.addFields({ name: 'Message', value: message });
        }
        await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
        if (triggeredMessages.length > 0) {
            const note = triggeredMessages.join('\n');
            await interaction.followUp({ content: note, ephemeral: true });
        }
    },
};
module.exports = command;
