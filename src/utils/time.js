"use strict";
function formatDurationCompact(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const totalMinutes = Math.floor(totalSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours <= 0)
        return `${minutes}m`;
    if (minutes <= 0)
        return `${hours}h`;
    return `${hours}h ${minutes}m`;
}

module.exports = {
    formatDurationCompact,
};
