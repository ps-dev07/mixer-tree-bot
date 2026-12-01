'use strict';

const STORAGE_SCHEMA_VERSION = 1;
const typeLabels = {
    ORNAMENT: 'Ornament',
    RIBBON: 'Ribbon',
    LIGHT: 'Light',
    STAR: 'Star',
    GIFT: 'Gift',
};
const themeLabels = {
    COMMUNITY: 'Community',
    FRIENDSHIP: 'Friendship',
    GRATITUDE: 'Gratitude',
    CURIOSITY: 'Curiosity',
    CARE: 'Care',
    CELEBRATION: 'Celebration',
    CREATIVITY: 'Creativity',
    REFLECTION: 'Reflection',
};
const DECORATION_TYPES = Object.keys(typeLabels);
const DECORATION_THEMES = Object.keys(themeLabels);

function normalizeDecorationType(type) {
    return Object.hasOwn(typeLabels, type) ? type : 'ORNAMENT';
}

function normalizeDecorationTheme(theme) {
    return Object.hasOwn(themeLabels, theme) ? theme : 'COMMUNITY';
}

function formatDecorationTypeLabel(type) {
    return typeLabels[normalizeDecorationType(type)];
}

function formatDecorationThemeLabel(theme) {
    return themeLabels[normalizeDecorationTheme(theme)];
}

module.exports = {
    STORAGE_SCHEMA_VERSION,
    DECORATION_TYPES,
    DECORATION_THEMES,
    normalizeDecorationType,
    normalizeDecorationTheme,
    formatDecorationTypeLabel,
    formatDecorationThemeLabel,
};
