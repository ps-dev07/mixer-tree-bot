"use strict";
const fs = require("node:fs");
const path = require("node:path");
const decorationTypes = require("../decorations");
const dataDir = path.resolve(process.env.TREE_DATA_DIR || path.join(__dirname, '../../data'));
const dataFile = path.join(dataDir, 'decorations.json');
function createEmptyData() {
    return {
        schemaVersion: decorationTypes.STORAGE_SCHEMA_VERSION,
        decorations: [],
        guildSettings: {},
        userMilestones: {},
    };
}
function normalizeData(parsed) {
    return {
        schemaVersion: parsed?.schemaVersion ?? decorationTypes.STORAGE_SCHEMA_VERSION,
        decorations: parsed?.decorations ?? [],
        guildSettings: parsed?.guildSettings ?? {},
        userMilestones: parsed?.userMilestones ?? {},
    };
}
function storageTimestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-');
}
async function writeJsonFileAtomic(filePath, data) {
    const tmpFile = `${filePath}.tmp-${process.pid}-${Date.now()}`;
    await fs.promises.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.promises.rename(tmpFile, filePath);
}
async function backupCurrentDataFile(reason) {
    try {
        await fs.promises.access(dataFile);
        const backupFile = `${dataFile}.${reason}-${storageTimestamp()}`;
        await fs.promises.copyFile(dataFile, backupFile);
    }
    catch {
        // Nothing to back up yet.
    }
}
async function ensureStorageFile() {
    await fs.promises.mkdir(dataDir, { recursive: true });
    try {
        await fs.promises.access(dataFile);
    }
    catch {
        await writeJsonFileAtomic(dataFile, createEmptyData());
    }
}
async function loadData() {
    await ensureStorageFile();
    try {
        const raw = await fs.promises.readFile(dataFile, 'utf8');
        const parsed = JSON.parse(raw);
        return normalizeData(parsed);
    }
    catch (error) {
        console.error('Failed to read storage; backing up current file before reset:', error);
        await backupCurrentDataFile('corrupt');
        const fallback = createEmptyData();
        await writeJsonFileAtomic(dataFile, fallback);
        return fallback;
    }
}
async function saveData(data) {
    await ensureStorageFile();
    await backupCurrentDataFile('bak');
    await writeJsonFileAtomic(dataFile, normalizeData(data));
}
async function addDecoration(guildId, userId, data) {
    const decorationsData = await loadData();
    const decoration = {
        guildId,
        userId,
        ...data,
        createdAt: new Date().toISOString(),
    };
    decorationsData.decorations.push(decoration);
    await saveData(decorationsData);
    return decoration;
}
async function hasDecoratedOnDate(guildId, userId, date) {
    const data = await loadData();
    return data.decorations.some((entry) => entry.guildId === guildId && entry.userId === userId && entry.date === date);
}
async function getDecorationsByGuild(guildId) {
    const data = await loadData();
    return data.decorations.filter((entry) => entry.guildId === guildId);
}
async function getDecorationsForUser(guildId, userId) {
    const data = await loadData();
    return data.decorations.filter((entry) => entry.guildId === guildId && entry.userId === userId);
}
async function getLatestDecorationForUser(guildId, userId) {
    const decorations = await getDecorationsForUser(guildId, userId);
    const sorted = decorations
        .filter((entry) => Number.isFinite(new Date(entry.createdAt).getTime()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return sorted[0] ?? null;
}
async function getDecorationsByGuildAndDate(guildId, date) {
    const data = await loadData();
    return data.decorations.filter((entry) => entry.guildId === guildId && entry.date === date);
}
async function getGuildSettings(guildId) {
    const data = await loadData();
    return data.guildSettings[guildId] ?? {};
}
async function setGuildWhisperChannel(guildId, channelId) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = { ...current, whisperChannelId: channelId };
    await saveData(data);
}
async function setGuildPayoffChannel(guildId, channelId) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = { ...current, payoffChannelId: channelId };
    await saveData(data);
}
async function setGuildParticipantRole(guildId, roleId) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = { ...current, participantRoleId: roleId };
    await saveData(data);
}
async function setGuildLastPayoffYear(guildId, year) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = { ...current, lastPayoffYear: year };
    await saveData(data);
}
async function setGuildLastClosingDate(guildId, date) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = {
        ...current,
        lastClosingDate: date,
        lastPayoffYear: Number(date.slice(0, 4)),
    };
    await saveData(data);
}
async function recordTreeWatering(guildId, userId, wateredAt) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    const nextTotal = (current.wateringsTotal ?? 0) + 1;
    data.guildSettings[guildId] = {
        ...current,
        lastWateredAt: wateredAt,
        lastWateredBy: userId,
        wateringsTotal: nextTotal,
    };
    await saveData(data);
}
async function updateLastWhisperDate(guildId, date) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = { ...current, lastWhisperDate: date };
    await saveData(data);
}
async function updateLastWhisperSlot(guildId, slot) {
    const data = await loadData();
    const current = data.guildSettings[guildId] ?? {};
    data.guildSettings[guildId] = {
        ...current,
        lastWhisperSlot: slot,
        lastWhisperDate: slot.split('T')[0],
    };
    await saveData(data);
}
async function getLastWhisperDate(guildId) {
    const data = await loadData();
    const settings = data.guildSettings[guildId];
    return settings?.lastWhisperDate ?? null;
}
async function getLastWhisperSlot(guildId) {
    const data = await loadData();
    const settings = data.guildSettings[guildId];
    return settings?.lastWhisperSlot ?? null;
}
async function getUserDecorationCount(guildId, userId) {
    const data = await loadData();
    return data.decorations.filter((entry) => entry.guildId === guildId && entry.userId === userId).length;
}
async function getUserMilestones(guildId, userId) {
    const data = await loadData();
    return data.userMilestones[guildId]?.[userId] ?? {};
}
async function setUserMilestone(guildId, userId, milestoneName) {
    const data = await loadData();
    if (!data.userMilestones[guildId]) {
        data.userMilestones[guildId] = {};
    }
    if (!data.userMilestones[guildId][userId]) {
        data.userMilestones[guildId][userId] = {};
    }
    data.userMilestones[guildId][userId][milestoneName] = true;
    await saveData(data);
}

module.exports = {
    addDecoration,
    hasDecoratedOnDate,
    getDecorationsByGuild,
    getDecorationsForUser,
    getLatestDecorationForUser,
    getDecorationsByGuildAndDate,
    getGuildSettings,
    setGuildWhisperChannel,
    setGuildPayoffChannel,
    setGuildParticipantRole,
    setGuildLastPayoffYear,
    setGuildLastClosingDate,
    recordTreeWatering,
    updateLastWhisperDate,
    updateLastWhisperSlot,
    getLastWhisperDate,
    getLastWhisperSlot,
    getUserDecorationCount,
    getUserMilestones,
    setUserMilestone,
};
