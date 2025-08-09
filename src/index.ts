import * as Discord from "discord.js";
import * as winston from "winston";
import { connect, get, insert, stat, update } from "./database";
import { downloadToFile, wait } from "./util";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

export const logger = winston.createLogger({
  level: "info",
  format: winston.format.simple(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

const TOKEN = "";
const GUILD_ID = "1317161057868972124";
export const EXPORTS = __dirname + "/../exports";

export const client = new Discord.Client({
  intents: [
    Discord.GatewayIntentBits.Guilds,
    Discord.GatewayIntentBits.GuildMembers,
    Discord.GatewayIntentBits.MessageContent,
    Discord.GatewayIntentBits.DirectMessages,
  ],
});

client.on("debug", (msg) => {
  logger.debug(msg);
});

client.on("ready", async (data) => {
  await connect();
  logger.info(`Logged in as ${data.user.username}`);
  await insert.user(data.user);

  logger.info("Loading the server");
  const guild = await client.guilds.fetch(GUILD_ID);
  await insert.guild(guild);

  logger.info("Loading server members");
  const members = await guild.members.fetch();
  for await (const member of members.values()) {
    await insert.user(member.user);
    await insert.member(member);
  }

  logger.info("Loading server channels");
  const channels = await guild.channels.fetch();
  for await (const channel of channels.values()) {
    if (!channel) continue;
    await insert.channel(channel);
  }

  logger.info("Loading messages");
  for await (const channel of channels.values()) {
    if (!channel) continue;
    if (!channel.isTextBased()) continue;

    logger.info(
      `Starting to fetch messages in channel: ${channel.id} (${channel.name})`,
    );
    let current = await get.channelMessageFetch(channel.id);
    let newest = await get.newestMessage(channel.id);

    if (current.done) {
      current.message_id = null;
      logger.info("Checking for NEW messages");
    }

    while (true) {
      logger.info(`Loading messages starting at ${current.message_id}`);
      let new_messages = Array.from(
        (
          await channel.messages.fetch({
            limit: 100,
            before: current.message_id ?? undefined,
          })
        ).values(),
      );

      if (new_messages.length === 0) {
        logger.info(`Finished fetching messages`);
        await update.channelMessageFetch.done(channel.id, true);
        break;
      }

      for await (const message of new_messages) {
        await insert.message(message);
      }

      logger.info(`Loaded ${new_messages.length} messages!`);
      let last = new_messages[new_messages.length - 1].id;
      await update.channelMessageFetch.message(
        channel.id,
        new_messages[new_messages.length - 1].id,
      );
      current.message_id = last;

      if (current.done) {
        if (newest && BigInt(current.message_id) <= BigInt(newest)) {
          logger.info(`Finished loading messages`);
          break;
        }
      }

      await wait(1000);
    }
  }

  logger.info("Downloading avatars...");
  if (!existsSync(EXPORTS + "/avatars")) mkdirSync(EXPORTS + "/avatars");

  let users = await get.users();
  for await (const user of users) {
    if (!user.avatar) continue;
    const url = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=2048`;
    let path = `${EXPORTS}/avatars/${user.avatar}.png`;
    if (existsSync(path)) continue;
    else writeFileSync(path, "");
    await downloadToFile(url, path);
  }

  logger.info("Finished, logging out...");
  await stat();
  client.destroy();
});

// client.login(TOKEN);
