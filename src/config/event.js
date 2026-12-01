'use strict';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function getEventTimezone() {
    const timezone = process.env.TREE_EVENT_TIMEZONE?.trim() || 'UTC';
    new Intl.DateTimeFormat('en', { timeZone: timezone });
    return timezone;
}

function getDateKeyInTimezone(date = new Date(), timezone = getEventTimezone()) {
    const parts = new Intl.DateTimeFormat('en', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);
    const getPart = (type) => parts.find((part) => part.type === type).value;
    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}

function getTodayEventDate(date = new Date()) {
    return getDateKeyInTimezone(date);
}

function isDateKey(value) {
    if (!DATE_KEY_PATTERN.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getEventWindow(now = new Date()) {
    const timezone = getEventTimezone();
    const today = getDateKeyInTimezone(now, timezone);
    const nextDay = new Date(`${today}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const startDate = process.env.TREE_EVENT_START_DATE?.trim() || today;
    const endDate = process.env.TREE_EVENT_END_DATE?.trim() || nextDay.toISOString().slice(0, 10);

    if (!isDateKey(startDate) || !isDateKey(endDate) || startDate > endDate) {
        throw new Error('Set an ordered TREE_EVENT_START_DATE and TREE_EVENT_END_DATE in YYYY-MM-DD format.');
    }
    return { startDate, endDate, timezone };
}

function isDateInEventWindow(dateKey, window = getEventWindow()) {
    return isDateKey(dateKey) && dateKey >= window.startDate && dateKey <= window.endDate;
}

function isEventClosingDate(now = new Date(), window = getEventWindow(now)) {
    return getDateKeyInTimezone(now, window.timezone) === window.endDate;
}

module.exports = {
    getEventTimezone,
    getDateKeyInTimezone,
    getTodayEventDate,
    getEventWindow,
    isDateInEventWindow,
    isEventClosingDate,
};
