"use strict";
const cron = require("node-cron");
const treeMood = require("../mood/treeMood");
const decorationTypes = require("../decorations");
const storage = require("../storage");
const eventCalendar = require("../config/event");
const dates = require("../utils/dates");
const whispers = require("../whispers/treeWhisper");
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
async function sendWhisperForGuild(client, guildId, slotKey) {
    const settings = await storage.getGuildSettings(guildId);
    if (!settings.whisperChannelId) {
        console.warn(`[Whisper Scheduler] No whisper channel configured for guild ${guildId}; skipping.`);
        return;
    }
    if (settings.lastWhisperSlot === slotKey) {
        console.log(`[Whisper Scheduler] Already sent whisper for ${guildId} in slot ${slotKey}; skipping.`);
        return;
    }
    try {
        const guild = await client.guilds.fetch(guildId);
        const channel = await guild.channels.fetch(settings.whisperChannelId);
        if (!channel || !channel.isTextBased()) {
            console.warn(`Whisper channel missing or not text-based for guild ${guildId}`);
            return;
        }
        const decorations = await storage.getDecorationsByGuild(guildId);
        const themeCounts = countOccurrences(decorationTypes.DECORATION_THEMES, decorations.map((d) => d.theme), (theme) => decorationTypes.normalizeDecorationTheme(theme));
        const typeCounts = countOccurrences(decorationTypes.DECORATION_TYPES, decorations.map((d) => d.type), (type) => decorationTypes.normalizeDecorationType(type));
        const mood = treeMood.calculateTreeMood({
            totalDecorations: decorations.length,
            themeCounts,
            typeCounts,
        });
        const whisper = whispers.generateTreeWhisper({
            totalDecorations: decorations.length,
            themeCounts,
            typeCounts,
            mood,
        });
        const waterEffectHours = parseNonNegativeNumber(process.env.TREE_WATER_EFFECT_HOURS?.trim(), parsePositiveNumber(process.env.TREE_WATER_COOLDOWN_HOURS?.trim(), 6));
        const waterEffectMs = waterEffectHours * 60 * 60 * 1000;
        const lastWateredMs = settings.lastWateredAt ? new Date(settings.lastWateredAt).getTime() : null;
        const waterAgeMs = lastWateredMs !== null && Number.isFinite(lastWateredMs) ? Date.now() - lastWateredMs : null;
        const shouldMentionWater = waterAgeMs !== null && waterAgeMs >= 0 && waterAgeMs < waterEffectMs;
        const finalWhisper = shouldMentionWater
            ? `${whisper}\n\nThe soil still holds a little moisture. The mood lifts—subtle, communal, real.`
            : whisper;
        await channel.send(finalWhisper);
        await storage.updateLastWhisperSlot(guildId, slotKey);
        console.log(`[Whisper Scheduler] Whisper sent for guild ${guildId} at ${new Date().toISOString()}.`);
    }
    catch (error) {
        console.error(`Failed to send whisper for guild ${guildId}:`, error);
    }
}
function startTreeWhisperScheduler(client) {
    const cronExpression = (process.env.TREE_WHISPER_CRON || '0 21 * * *').trim();
    const timezone = process.env.TREE_WHISPER_TZ?.trim() || eventCalendar.getEventTimezone();
    const valid = cron.validate(cronExpression);
    if (!valid) {
        console.error('Invalid TREE_WHISPER_CRON expression; skipping scheduler startup.');
        return;
    }
    cron.schedule(cronExpression, async () => {
        const slotKey = dates.getUTCMinuteKey();
        console.log(`[Whisper Scheduler] Tick at ${new Date().toISOString()} (slot ${slotKey}; cron ${cronExpression} ${timezone}).`);
        try {
            const guilds = await client.guilds.fetch();
            for (const [guildId] of guilds) {
                await sendWhisperForGuild(client, guildId, slotKey);
            }
        }
        catch (error) {
            console.error('Error during whisper scheduler run:', error);
        }
    }, { timezone, recoverMissedExecutions: true });
    console.log(`Tree whisper scheduler started with cron: "${cronExpression}" (timezone: ${timezone}).`);
}

module.exports = {
    startTreeWhisperScheduler,
};
