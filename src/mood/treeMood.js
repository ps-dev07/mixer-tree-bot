'use strict';

const { normalizeDecorationType, normalizeDecorationTheme } = require('../decorations');

const combinationMoods = {
    'COMMUNITY:LIGHT': ['Bright', 'Warm lights run from the trunk to the highest branches.'],
    'CARE:RIBBON': ['Cozy', 'Ribbons give the tree a soft splash of color.'],
    'CELEBRATION:STAR': ['Sparkling', 'Stars shine above the newest decorations.'],
    'GRATITUDE:GIFT': ['Welcoming', 'Gifts are starting to gather under the tree.'],
};

const themeMoods = {
    COMMUNITY: ['Lively', 'The branches are filling with contributions from the community.'],
    FRIENDSHIP: ['Cheerful', 'The decorations make this a friendly place to gather.'],
    GRATITUDE: ['Warm', 'The tree carries small reminders of what people appreciate.'],
    CURIOSITY: ['Curious', 'Each new decoration adds a detail to discover.'],
    CARE: ['Cozy', 'The tree looks well tended today.'],
    CELEBRATION: ['Festive', 'The branches are ready for a celebration.'],
    CREATIVITY: ['Colorful', 'The decorations make an unexpected mix of colors and shapes.'],
    REFLECTION: ['Peaceful', 'The tree is a quiet place to pause for a moment.'],
};

function getTopKey(counts) {
    return Object.entries(counts)
        .filter(([, count]) => count > 0)
        .sort(([, a], [, b]) => b - a)[0]?.[0];
}

function calculateTreeMood({ totalDecorations, themeCounts, typeCounts }) {
    if (totalDecorations === 0) {
        return { label: 'Quiet', description: 'The tree is waiting for its first decoration.' };
    }
    const theme = normalizeDecorationTheme(getTopKey(themeCounts));
    const type = normalizeDecorationType(getTopKey(typeCounts));
    const [label, description] = combinationMoods[`${theme}:${type}`] || themeMoods[theme];
    return { label, description };
}

module.exports = { calculateTreeMood };
