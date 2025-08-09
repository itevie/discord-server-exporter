import { InteractionCallbackResource } from "discord.js";
import {
  ReprChannel,
  ReprGuild,
  ReprMessage,
  ReprUser,
} from "./types/discord_repr";
import { SyChannel, SyMessage, SyServer, SyUser } from "./types/syrenity";
import uuid from "uuid";
import { randomUUID } from "node:crypto";

export interface WebCache {
  users: SyUser[];
}

let internalIdMap: Map<number, string> = new Map();

export function idReprToSy(u: string): number {
  let already = Array.from(internalIdMap.entries()).find((x) => x[1] == u)?.[0];
  if (!already) {
    let id = parseInt(u.toString().substring(5));
    internalIdMap.set(id, u);
    already = id;
  }

  return already;
}

export function idSyToRepr(what: number): string {
  return Array.from(internalIdMap.entries()).find((x) => x[0] == what)?.[1]!;
}

let internalUuidMap: Map<string, string> = new Map();

export function urlReprToSy(url: string): string {
  let value = Array.from(internalUuidMap.entries()).find(
    (x) => x[1] == url,
  )?.[0];
  if (!value) {
    let uuid = randomUUID();
    internalUuidMap.set(uuid, url);
    value = uuid;
  }

  return value;
}

export function urlSyToRepr(uuid: string): string {
  return Array.from(internalUuidMap.entries()).find((x) => x[0] == uuid)?.[1]!;
}

export function user(repr: ReprUser): SyUser {
  return {
    id: idReprToSy(repr.id),
    username: repr.username,
    password: "",
    email: "",
    email_verified: true,
    discriminator: "0000",
    avatar: repr.avatar ? urlReprToSy(repr.avatar) : null,
    created_at: new Date().toISOString(),
    is_bot: repr.bot,
    bio: "",
    profile_banner: null,
  };
}

export function guild(repr: ReprGuild): SyServer {
  return {
    id: idReprToSy(repr.id),
    name: repr.name,
    owner_id: idReprToSy(repr.owner_id),
    description: "",
    avatar: null,
  };
}

export function channel(repr: ReprChannel): SyChannel {
  return {
    id: idReprToSy(repr.id),
    name: repr.name,
    type: "text",
    position: repr.position,
    guild_id: idReprToSy(repr.guild_id),
    topic: "",
  };
}

export function message(repr: ReprMessage, cache: WebCache): SyMessage {
  let attachments = JSON.parse(repr.other_data)
    ?.attachments?.map((x: any) => x.url)
    .join(" , ");
  if (attachments) attachments = "\n\nAttachments: " + attachments;

  return {
    id: idReprToSy(repr.id),
    channel_id: idReprToSy(repr.channel_id),
    content: repr.content + attachments,
    created_at: new Date(repr.timestamp).toISOString(),
    author_id: idReprToSy(repr.author_id),
    author: cache.users.find((x) => idSyToRepr(x.id) === repr.author_id)!,
    reactions: [],
    is_pinned: repr.pinned,
    is_edited: !!repr.edited_timestamp,
    is_system: false,
    sys_type: null,
    webhook_id: null,
    proxy_id: null,
  };
}
