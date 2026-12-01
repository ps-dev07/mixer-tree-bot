'use strict';

const { getEventTimezone } = require('../config/event');

function isEveningWindow(date = new Date()) {
    const hour = Number(new Intl.DateTimeFormat('en', {
        timeZone: getEventTimezone(),
        hour: 'numeric',
        hourCycle: 'h23',
    }).format(date));
    return hour >= 19 || hour < 4;
}

function getEveningWindowLabel() {
    return `7 PM to 4 AM (${getEventTimezone()})`;
}

function formatEventTime(date = new Date()) {
    return new Intl.DateTimeFormat('en', {
        timeZone: getEventTimezone(),
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
    }).format(date);
}

module.exports = { isEveningWindow, getEveningWindowLabel, formatEventTime };
