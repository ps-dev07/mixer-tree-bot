"use strict";
const USER_MILESTONES = [
    { name: 'first1', threshold: 1 },
    { name: 'first3', threshold: 3 },
    { name: 'first6', threshold: 6 },
    { name: 'first12', threshold: 12 },
];
function getMilestoneMessage(milestoneName) {
    switch (milestoneName) {
        case 'first1':
            return 'You hung your first decoration.';
        case 'first3':
            return 'You’ve hung three decorations.';
        case 'first6':
            return 'You’ve hung six decorations.';
        case 'first12':
            return 'You’ve hung twelve decorations. Thanks for helping the tree grow!';
        default:
            return 'Thanks for decorating the community tree.';
    }
}
function getPresenceSummary(milestoneCount) {
    if (milestoneCount === 0) {
        return 'You’re still new to this tree. There’s plenty of space for you.';
    }
    if (milestoneCount <= 2) {
        return 'Your contributions are helping the tree grow.';
    }
    return 'You’re a regular contributor to the community tree.';
}

module.exports = {
    getMilestoneMessage,
    getPresenceSummary,
    USER_MILESTONES,
};
