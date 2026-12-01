"use strict";
require("dotenv").config();

const discord = require("discord.js");
const commandRegistry = require("./commands");
const { getEventWindow } = require("./config/event");
const treeWhisperScheduler = require("./scheduler/treeWhisperScheduler");
const closingScheduler = require("./scheduler/closingScheduler");
const token = process.env.DISCORD_TOKEN;
if (!token?.trim()) {
    console.error('DISCORD_TOKEN is missing. Set it in your environment.');
    process.exit(1);
}
try {
    getEventWindow();
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
const client = new discord.Client({
    intents: [discord.GatewayIntentBits.Guilds],
});
client.once(discord.Events.ClientReady, () => {
    console.log('Mixer Tree Bot is ready.');
    treeWhisperScheduler.startTreeWhisperScheduler(client);
    closingScheduler.startClosingReflectionScheduler(client);
});
client.on(discord.Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand())
        return;
    const command = commandRegistry.commandMap.get(interaction.commandName);
    if (!command) {
        await interaction.reply({ content: 'That command is not on this tree.', ephemeral: true });
        return;
    }
    try {
        await command.execute(interaction);
    }
    catch (error) {
        console.error(`Error executing /${interaction.commandName}:`, error);
        const errorMessage = 'The tree rustled uncomfortably. Try again in a moment.';
        if (interaction.deferred || interaction.replied) {
            await interaction.followUp({ content: errorMessage, ephemeral: true });
        }
        else {
            await interaction.reply({ content: errorMessage, ephemeral: true });
        }
    }
});
client.login(token).catch((error) => {
    console.error('Discord login failed:', error.message);
    process.exitCode = 1;
});
