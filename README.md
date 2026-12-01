# Mixer Tree Bot

Mixer Tree Bot gives a Discord server a community tree for a seasonal event. Members hang decorations, water the tree, and track their contributions. An event can end with a summary, personal recaps, and an optional participant role.

## Run the bot

1. Install Node.js 24 or newer.
2. Create an app in the [Discord Developer Portal](https://discord.com/developers/applications). Install it in your test server with the `bot` and `applications.commands` scopes. Give the bot **View Channels**, **Send Messages**, and **Embed Links** where it will post. If you use a participant role, give the bot **Manage Roles** and place its highest role above that role.
3. Run `npm ci` and `cp .env.example .env`. Set `DISCORD_TOKEN`, `CLIENT_ID` (your application ID), and `GUILD_ID` (the server ID, available through Discord's Developer Mode).
4. Run `npm run register` and then `npm start`. Registration replaces the application's commands in that server. Use a dedicated Discord application. Try `/tree` and `/hang_ornament`.

## Configure an event

- To schedule a fixed event, set `TREE_EVENT_START_DATE` and `TREE_EVENT_END_DATE` in `YYYY-MM-DD` format. The dates are inclusive. Without fixed dates, decorating is open and there is no scheduled closing.
- `TREE_EVENT_TIMEZONE` defaults to UTC. The optional evening commands are available from 7 PM to 4 AM in that zone.
- Use `/set_tree_whisper_channel` for scheduled tree updates and `/set_tree_closing_channel` for the closing summary. Use `/set_tree_participant_role` if you want decorators to receive a role. These commands require **Manage Server**.
- `TREE_WHISPER_CRON` defaults to 9 PM daily. `TREE_CLOSING_CRON` defaults to noon on the closing date. Set a time after the final activities if you want them included in the summary.
- `/my_tree`, `/tree_stats`, and `/water_tree` show personal progress, server participation, and tree watering.

The bot stores settings and contributions in `data/decorations.json` by default, including the Discord user IDs and optional text submitted with decorations. Keep that file and its backups private. Run a single bot process per data directory.

## Docker

Set up `.env` first.

```sh
docker build -t mixer-tree-bot .
docker run --rm --env-file .env mixer-tree-bot npm run register
docker run --rm --env-file .env --mount source=mixer-tree-data,target=/app/data mixer-tree-bot
```

## License

[MIT](LICENSE)
