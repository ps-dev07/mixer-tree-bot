'use strict';

const { DECORATION_THEMES, formatDecorationTypeLabel } = require('../decorations');

const themeLines = {
    COMMUNITY: ['Every contribution adds something to the tree.', 'The branches are brighter when everyone joins in.'],
    FRIENDSHIP: ['Find a friend and add a decoration together.', 'The tree is a good place to share a small moment with a friend.'],
    GRATITUDE: ['Think of something you are grateful for and leave it on a branch.', 'A small thank-you can brighten the whole tree.'],
    CURIOSITY: ['See if you can spot a decoration you missed yesterday.', 'A new branch is always worth exploring.'],
    CARE: ['The tree looks a little greener after another day of care.', 'Thanks to everyone who helped the tree grow today.'],
    CELEBRATION: ['Add a star for something worth celebrating today.', 'There is room on the branches for the day’s small wins.'],
    CREATIVITY: ['The best decorations often come from an unexpected idea.', 'Try a new shape or color when you next visit the tree.'],
    REFLECTION: ['Take a moment to think about what made today memorable.', 'The tree is here whenever you need a quiet moment.'],
};

function generateTreeWhisper({ totalDecorations, themeCounts, typeCounts }) {
    if (totalDecorations === 0) {
        return 'The tree is ready for its first decoration.';
    }
    const theme = DECORATION_THEMES
        .filter((key) => themeCounts[key] > 0)
        .sort((a, b) => themeCounts[b] - themeCounts[a])[0];
    if (theme) {
        const options = themeLines[theme];
        return options[themeCounts[theme] % options.length];
    }
    const type = Object.entries(typeCounts)
        .filter(([, count]) => count > 0)
        .sort(([, a], [, b]) => b - a)[0]?.[0];
    return type
        ? `Look for the latest ${formatDecorationTypeLabel(type).toLowerCase()} among the branches.`
        : 'Take a moment to see how the tree has grown.';
}

module.exports = { generateTreeWhisper };
