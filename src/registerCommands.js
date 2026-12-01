"use strict";
const dotenv = require("dotenv");
const discord = require("discord.js");
const commandRegistry = require("./commands");
dotenv.config();
const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;
if (!token || !clientId || !guildId) {
    console.error('Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID in environment.');
    process.exit(1);
}
async function register() {
    const authToken = token;
    const appId = clientId;
    const targetGuild = guildId;
    const rest = new discord.REST({ version: '10' }).setToken(authToken);
    const payload = commandRegistry.commands.map((command) => command.data.toJSON());
    try {
        console.log('Registering slash commands...');
        console.log(`Commands (${payload.length}): ${payload.map((c) => c.name).join(', ')}`);
        await rest.put(discord.Routes.applicationGuildCommands(appId, targetGuild), { body: payload });
        console.log('Slash commands registered.');
    }
    catch (error) {
        console.error('Failed to register commands:', error.message);
        process.exitCode = 1;
    }
}
register();
