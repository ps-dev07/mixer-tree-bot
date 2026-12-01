"use strict";
const cron = require("node-cron");
const storage = require("../storage");
const eventCalendar = require("../config/event");
const closingReflection = require("../payoff/closingReflection");
function startClosingReflectionScheduler(client) {
    const cronExpression = (process.env.TREE_CLOSING_CRON ||
        '0 12 * * *').trim();
    const timezone = process.env.TREE_CLOSING_TZ?.trim() ||
        eventCalendar.getEventTimezone();
    if (!cron.validate(cronExpression)) {
        console.error('Invalid TREE_CLOSING_CRON expression; skipping tree closing reflection scheduler.');
        return;
    }
    cron.schedule(cronExpression, async () => {
        const now = new Date();
        const eventWindow = eventCalendar.getEventWindow(now);
        if (!eventCalendar.isEventClosingDate(now, eventWindow)) {
            return;
        }
        try {
            const guilds = await client.guilds.fetch();
            for (const [guildId] of guilds) {
                try {
                    const settings = await storage.getGuildSettings(guildId);
                    const closingYear = Number(eventWindow.endDate.slice(0, 4));
                    const alreadyClosed = settings.lastClosingDate === eventWindow.endDate ||
                        (!settings.lastClosingDate &&
                            settings.lastPayoffYear === closingYear &&
                            eventWindow.endDate.endsWith('-12-25'));
                    if (alreadyClosed) {
                        continue;
                    }
                    await closingReflection.runClosingReflectionForGuild(client, guildId, now, eventWindow);
                }
                catch (guildError) {
                    console.error(`Tree closing reflection failed for guild ${guildId}:`, guildError);
                }
            }
        }
        catch (error) {
            console.error('Error during tree closing reflection scheduler run:', error);
        }
    }, { timezone, recoverMissedExecutions: true });
    console.log(`Tree closing reflection scheduler started with cron: "${cronExpression}" (timezone: ${timezone}).`);
}

module.exports = {
    startClosingReflectionScheduler,
};
