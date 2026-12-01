"use strict";
function pickRandom(items) {
    return items[Math.floor(Math.random() * items.length)];
}

module.exports = {
    pickRandom,
};
