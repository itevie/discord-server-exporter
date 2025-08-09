export interface ReprGuild {
  id: string;
  name: string;
  icon: string | null;
  owner_id: string;
  other_data: string;
}

export interface ReprChannel {
  id: string;
  type: number;
  guild_id: string;
  position: number;
  name: string;
  topic: string | null;
  nsfw: boolean;
  parent_id: string | null;
  other_data: string;
}

export interface ReprUser {
  id: string;
  username: string;
  discriminator: string;
  global_name: string | null;
  avatar: string | null;
  bot: boolean;
  flags: number | null;
  other_data: string;
}

export interface ReprMessage {
  id: string;
  channel_id: string;
  author_id: string;
  content: string;
  timestamp: number;
  edited_timestamp: number | null;
  pinned: boolean;
  type: number;
  message_reference_id: string | null;
  other_data: string;
}

export interface ReprRole {
  id: string;
  name: string;
  color: number;
  hoist: boolean;
  position: numberr;
  permissions: string;
  managed: boolean;
  mentionable: boolean;
  other_data: string;
}

export interface ReprMember {
  id: string;
  guild_id: string;
  nick: string | null;
  avatar: string | null;
  banner: string | null;
  /** JSON array of strings */
  roles: string;
  joined_at: number | null;
  other_data: string;
}
