import express from "express";
import expressWs from "express-ws";
import cors from "cors";
import { connect, connection } from "./database";
import {
  ReprChannel,
  ReprGuild,
  ReprMember,
  ReprMessage,
  ReprUser,
} from "./types/discord_repr";
import * as converters from "./converters";
import { EXPORTS, logger } from ".";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

(async () => {
  await connect();

  const cache: converters.WebCache = {
    users: [],
  };

  cache.users = (await connection.all<ReprUser[]>("SELECT * FROM users")).map(
    (x) => converters.user(x),
  );

  const app = expressWs(express()).app;
  app.use(cors());

  app.ws("/ws", (req, res) => {
    logger.info(`WS Connect`);
    req.send(
      JSON.stringify({
        type: "Authenticate",
        payload: {},
      }),
    );

    req.on("message", () => {
      req.send(
        JSON.stringify({
          type: "Hello",
          payload: {
            user: {
              id: 0,
              username: "DiscordServerViewer",
              password: "",
              email: "",
              email_verified: true,
              discriminator: "0000",
              avatar: null,
              created_at: new Date().toISOString(),
              is_bot: true,
              bio: "Discord Server Viewer Account",
              profile_banner: null,
            },
          },
        }),
      );
    });
  });

  app.get("/api", (req, res) => {
    return res.status(200).send({
      version: {
        git: {
          id: "DiscordServerViewer",
          abbrId: "DSV",
          message: "Discord Server Viewer Server",
        },
      },
    });
  });

  app.get("/api/users/:id/servers", async (req, res) => {
    const servers = await connection.all<ReprGuild[]>("SELECT * FROM guilds;");
    return res.status(200).send(servers.map((x) => converters.guild(x)));
  });

  app.get("/api/servers/:id", async (req, res) => {
    const server = await connection.get<ReprGuild>(
      "SELECT * FROM guilds WHERE id = ?",
      converters.idSyToRepr(parseInt(req.params.id)),
    );
    if (!server) return res.status(404).send({ message: "Not Found" });
    return res.status(200).send(converters.guild(server));
  });

  app.get("/api/users/:id", async (req, res) => {
    let result = cache.users.find((x: any) => x.id == req.params.id);
    if (!result) return res.status(404).send({ message: "Not Found" });
    return res.status(200).send(result);
  });

  app.get("/api/servers/:id/channels", async (req, res) => {
    const channels = await connection.all<ReprChannel[]>(
      "SELECT * FROM channels WHERE guild_id = ?",
      converters.idSyToRepr(parseInt(req.params.id)),
    );
    return res.status(200).send(channels.map((x) => converters.channel(x)));
  });

  app.get("/api/channels/:id", async (req, res) => {
    const channel = await connection.get<ReprChannel>(
      "SELECT * FROM channels WHERE id = ?",
      converters.idSyToRepr(parseInt(req.params.id)),
    );
    if (!channel) return res.status(404).send({ message: "Not Found" });
    return res.status(200).send(converters.channel(channel));
  });

  app.get("/api/channels/:id/messages", async (req, res) => {
    const q = `
            SELECT * FROM messages
                WHERE channel_id = ${converters.idSyToRepr(parseInt(req.params.id))}
                    ${req.query.start_at ? `AND id < ${converters.idSyToRepr(parseInt(req.query.start_at as string))}` : ""}
                    ${"pinned" in req.query ? `AND is_pinned = ${req.query.pinned ?? true}` : ""}
                    ${req.query.from_user ? `AND author_id = ${converters.idSyToRepr(parseInt(req.query.from_user as string))}` : ""}
                ORDER BY timestamp DESC
                LIMIT ${req.query.amount ?? 20}
        `;

    const messages = await connection.all<ReprMessage[]>(q);
    return res
      .status(200)
      .send(messages.map((x) => converters.message(x, cache)));
  });

  app.get("/api/proxy", (req, res) => {
    return res.status(200).send("No!");
  });

  app.get("/files/:id", (req, res) => {
    let id = converters.urlSyToRepr(req.params.id);
    let path = `${EXPORTS}/avatars/${id}.png`;

    if (existsSync(path)) {
      return res.status(200).sendFile(resolve(path));
    } else {
      return res.status(404).send({ message: "File not found" });
    }
  });

  app.listen(3000);
})();
