import sqlite3, { Statement } from "sqlite3";
import { Database, open } from "sqlite";
import { logger } from ".";
import {
  Guild,
  GuildChannel,
  GuildMember,
  Message,
  NonThreadGuildBasedChannel,
  TextChannel,
  User,
} from "discord.js";
import {
  ReprChannel,
  ReprGuild,
  ReprMember,
  ReprMessage,
  ReprUser,
} from "./types/discord_repr";
import { readFileSync } from "node:fs";
import { ChannelMessageFetch } from "./types/other";

export let connection: Database;

export async function connect(): Promise<void> {
  connection = await open({
    filename: "./temp.db",
    driver: sqlite3.Database,
  });

  let sql = readFileSync(__dirname + "/setup.sql", "utf-8");
  for (const part of sql.split(";")) await connection.exec(part);
  logger.info(`Database connected`);
}

async function insertRow(
  table: string,
  data: object,
  conflict: string = "id",
): Promise<void> {
  await connection.run(
    `INSERT INTO ${table} (${Object.keys(data).join(", ")}) VALUES (${"?".repeat(Object.keys(data).length).split("").join(", ")})
     ON CONFLICT(${conflict}) DO UPDATE SET ${Object.entries(data)
       .map((x) => `${x[0]} = excluded.${x[0]}`)
       .join(",")}
    `,
    ...Object.values(data),
  );
}

export const get = {
  guild: async (id: string): Promise<ReprGuild | undefined> => {
    return await connection.get<ReprGuild>(
      "SELECT * FROM guilds WHERE id = ?",
      id,
    );
  },

  users: async (): Promise<ReprUser[]> => {
    return await connection.all<ReprUser[]>("SELECT * FROM users");
  },

  channelMessageFetch: async (
    channel_id: string,
  ): Promise<ChannelMessageFetch> => {
    return (
      (await connection.get<ChannelMessageFetch>(
        "SELECT * FROM channel_message_fetch WHERE channel_id = ?",
        channel_id,
      )) ||
      (await connection.get<ChannelMessageFetch>(
        "INSERT INTO channel_message_fetch(channel_id) VALUES (?) RETURNING *",
        channel_id,
      ))!
    );
  },

  newestMessage: async (channel_id: string): Promise<string | undefined> => {
    return (
      await connection.get<{ id: string }>(
        "SELECT id FROM messages WHERE channel_id = ? ORDER BY CAST(id AS INTEGER) DESC LIMIT 1;",
        channel_id,
      )
    )?.id;
  },
} as const;

export const update = {
  channelMessageFetch: {
    done: async (channel_id: string, done: boolean): Promise<void> => {
      await connection.run(
        "UPDATE channel_message_fetch SET done = ? WHERE channel_id = ?",
        done,
        channel_id,
      );
    },
    message: async (channel_id: string, message_id: string): Promise<void> => {
      await connection.run(
        "UPDATE channel_message_fetch SET message_id = ? WHERE channel_id = ?",
        message_id,
        channel_id,
      );
    },
  } as const,
} as const;

export const insert = {
  guild: async (guild: Guild): Promise<ReprGuild> => {
    let repr: ReprGuild = {
      id: guild.id,
      name: guild.name,
      icon: guild.icon,
      owner_id: guild.ownerId,
      other_data: JSON.stringify(guild),
    };

    await insertRow("guilds", repr);
    return repr;
  },

  user: async (user: User): Promise<ReprUser> => {
    let repr: ReprUser = {
      id: user.id,
      username: user.username,
      discriminator: user.discriminator,
      global_name: user.globalName,
      avatar: user.avatar,
      bot: user.bot,
      flags: user.flags?.bitfield || null,
      other_data: JSON.stringify(user),
    };

    await insertRow("users", repr);
    return repr;
  },

  member: async (member: GuildMember): Promise<ReprMember> => {
    let repr: ReprMember = {
      id: member.user.id,
      guild_id: member.guild.id,
      nick: member.nickname,
      avatar: member.avatar,
      banner: member.banner,
      roles: JSON.stringify(member.roles.cache.map((x) => x.id)),
      joined_at: member.joinedTimestamp,
      other_data: JSON.stringify(member),
    };

    await insertRow("members", repr, "id, guild_id");
    return repr;
  },

  message: async (message: Message<true>): Promise<ReprMessage> => {
    let repr: ReprMessage = {
      id: message.id,
      channel_id: message.channel.id,
      author_id: message.author.id,
      content: message.content,
      edited_timestamp: message.editedTimestamp,
      pinned: message.pinned,
      type: message.type,
      timestamp: message.createdTimestamp,
      message_reference_id: message.reference?.messageId || null,
      other_data: JSON.stringify(message),
    };

    await insertRow("messages", repr);
    return repr;
  },

  channel: async (
    channel: NonThreadGuildBasedChannel,
  ): Promise<ReprChannel> => {
    let repr: ReprChannel = {
      id: channel.id,
      type: channel.type,
      guild_id: channel.guildId,
      position: channel.position,
      name: channel.name,
      topic: (channel as TextChannel).topic || null,
      nsfw: (channel as TextChannel).nsfw || false,
      parent_id: channel.parent?.id || null,
      other_data: JSON.stringify(channel),
    };

    await insertRow("channels", repr);
    return repr;
  },
} as const;

export async function stat() {
  const result = await connection.get(`
    SELECT
      (SELECT COUNT(*) FROM users) AS user_count,
      (SELECT COUNT(*) FROM messages) AS message_count,
      (SELECT COUNT(*) FROM channels) AS channel_count,
      (SELECT COUNT(*) FROM guilds) AS guild_count
    ;`);

  //(SELECT COUNT(*) FROM emojis) AS emoji_count,
  // //
  //(SELECT COUNT(*) FROM roles) as role_count

  logger.info(
    `Users: ${result.user_count}, Messages: ${result.message_count}, Channels: ${result.channel_count}, Guilds: ${result.guild_count}, Emojis: ${result.emoji_count}, Roles: ${result.role_count}`,
  );
}
