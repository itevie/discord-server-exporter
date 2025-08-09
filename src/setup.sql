

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    discriminator TEXT NOT NULL,
    global_name TEXT,
    avatar TEXT,
    bot BOOLEAN NOT NULL,
    flags INT,
    other_data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS guilds (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT,
    owner_id TEXT REFERENCES users(id) NOT NULL,
    other_data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,
    type INT NOT NULL,
    guild_id TEXT REFERENCES guilds(id),
    position INT NOT NULL,
    name TEXT NOT NULL,
    topic TEXT,
    nsfw BOOLEAN NOT NULL,
    parent_id INT,
    other_data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    channel_id TEXT REFERENCES channels(id) NOT NULL,
    author_id TEXT REFERENCES users(id) NOT NULL,
    content TEXT NOT NULL,
    timestamp INT NOT NULL,
    edited_timestamp INT,
    pinned BOOLEAN NOT NULL,
    type INT NOT NULL,
    message_reference_id TEXT,
    other_data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
    id TEXT NOT NULL REFERENCES users(id),
    guild_id TEXT NOT NULL,
    nick TEXT,
    avatar TEXT,
    banner TEXT,
    roles TEXT NOT NULL,
    joined_at INT,
    other_data TEXT NOT NULL,
    UNIQUE(id, guild_id)
);

CREATE TABLE IF NOT EXISTS channel_message_fetch (
    channel_id TEXT PRIMARY KEY,
    message_id TEXT DEFAULT NULL,
    done BOOLEAN DEFAULT FALSE NOT NULL
);
