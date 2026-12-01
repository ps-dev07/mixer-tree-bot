"use strict";
const decorationTypes = require("../decorations");
const typeIcons = {
    ORNAMENT: '🔴',
    RIBBON: '🪢',
    LIGHT: '✨',
    STAR: '⭐',
    GIFT: '◆',
};
const CELL_WIDTH = 2; // emojis render at double width inside Discord code blocks
const DOUBLE_WIDTH_SYMBOLS = new Set([...Object.values(typeIcons), '❄️']);
function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}
function displayWidth(symbol) {
    return DOUBLE_WIDTH_SYMBOLS.has(symbol) ? 2 : 1;
}
function renderCell(symbol) {
    const padding = Math.max(0, CELL_WIDTH - displayWidth(symbol));
    return `${symbol}${' '.repeat(padding)}`;
}
function displayWidthString(text) {
    return Array.from(text).reduce((sum, char) => sum + displayWidth(char), 0);
}
function buildTreeArt(decorations, growthBonus = 0) {
    const total = decorations.length + Math.max(0, Math.floor(growthBonus));
    const minHeight = 3;
    const maxHeight = 8;
    const height = clamp(Math.floor(total / 5) + minHeight, minHeight, maxHeight);
    const rowWidths = Array.from({ length: height }, (_, idx) => idx * 2 + 1);
    const maxWidth = rowWidths[rowWidths.length - 1];
    const maxVisualWidth = maxWidth * CELL_WIDTH;
    const rows = rowWidths.map((width) => Array.from({ length: width }, () => '·'));
    const tipColumn = Math.floor(rowWidths[0] / 2);
    const starIndex = decorations.findIndex((d) => decorationTypes.normalizeDecorationType(d.type) === 'STAR');
    rows[0][tipColumn] = starIndex >= 0 ? typeIcons.STAR : '^';
    const usableRows = Math.max(height - 1, 1);
    let placedCount = 0;
    decorations.forEach((decoration, idx) => {
        if (idx === starIndex)
            return;
        const rowIndex = Math.min((placedCount % usableRows) + 1, height - 1);
        const width = rowWidths[rowIndex];
        const cycle = Math.floor(placedCount / usableRows);
        const column = (cycle * 2 + rowIndex) % width;
        rows[rowIndex][column] = typeIcons[decorationTypes.normalizeDecorationType(decoration.type)] ?? '❄️';
        placedCount += 1;
    });
    const treeLines = rows.map((row) => {
        const line = row.map((cell) => renderCell(cell)).join('');
        const rowVisualWidth = row.length * CELL_WIDTH;
        const leftPad = Math.floor((maxVisualWidth - rowVisualWidth) / 2);
        const rightPad = maxVisualWidth - rowVisualWidth - leftPad;
        return `${' '.repeat(leftPad)}${line}${' '.repeat(rightPad)}`;
    });
    const trunkWidth = 2;
    const trunkVisualWidth = trunkWidth * CELL_WIDTH;
    const trunkLeftPad = Math.floor((maxVisualWidth - trunkVisualWidth) / 2);
    const trunkRightPad = maxVisualWidth - trunkVisualWidth - trunkLeftPad;
    const trunkBody = '||';
    const trunkPadding = Math.max(0, trunkVisualWidth - displayWidthString(trunkBody));
    const trunkRendered = `${trunkBody}${' '.repeat(trunkPadding)}`;
    treeLines.push(`${' '.repeat(trunkLeftPad)}${trunkRendered}${' '.repeat(trunkRightPad)}`);
    return treeLines.join('\n');
}

module.exports = {
    buildTreeArt,
};
