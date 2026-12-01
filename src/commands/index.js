"use strict";
const hangOrnament = require("./hangOrnament");
const myTree = require("./myTree");
const setTreeParticipantRole = require("./setTreeParticipantRole");
const setTreeWhisperChannel = require("./setTreeWhisperChannel");
const setTreePayoffChannel = require("./setTreePayoffChannel");
const tree = require("./tree");
const treeStats = require("./treeStats");
const waterTree = require("./waterTree");
const sitWithTree = require("./sitWithTree");
const standWatch = require("./standWatch");
const adjustLights = require("./adjustLights");
const leaveCandle = require("./leaveCandle");
const listen = require("./listen");
const commands = [
    tree,
    hangOrnament,
    treeStats,
    myTree,
    waterTree,
    sitWithTree,
    standWatch,
    adjustLights,
    leaveCandle,
    listen,
    setTreeWhisperChannel,
    setTreePayoffChannel,
    setTreeParticipantRole,
];
const commandMap = new Map(commands.map((command) => [command.data.name, command]));

module.exports = {
    commands,
    commandMap,
};
