export interface SyUser {
  id: number;
  username: string;
  password: string;
  email: string;
  email_verified: boolean;
  discriminator: string;
  avatar: string | null;
  created_at: string;
  is_bot: boolean;
  bio: string;
  profile_banner: string | null;
}

export interface SyMessage {
  id: number;
  channel_id: number;
  content: string;
  created_at: string;
  author_id: number;
  author: SyUser;
  is_pinned: boolean;
  is_edited: boolean;
  is_system: boolean;
  sys_type: string | null;
  webhook_id: string | null;
  proxy_id: string | null;
  created_at: string;
  reactions: [];
}

export interface SyChannel {
  id: number;
  type: ChannelType;
  guild_id: number;
  name: string;
  topic: string;
  position: number;
}

export interface SyServer {
  id: number;
  name: string;
  owner_id: number;
  description: string;
  avatar: string | null;
}
