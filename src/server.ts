import { createServer } from "node:http";
import {
  localhostHostValidation,
  localhostOriginValidation,
  toNodeHandler,
} from "@modelcontextprotocol/node";
import { createKechHandler } from "./mcp-handler.js";

const DEFAULT_PORT = 3100;
const DEFAULT_HOST = "127.0.0.1";

async function main(): Promise<void> {
  const port = Number.parseInt(process.env.PORT ?? String(DEFAULT_PORT), 10);
  const host = process.env.HOST ?? DEFAULT_HOST;

  const { handler, store } = await createKechHandler();
  const nodeHandler = toNodeHandler(handler);
  const validateHost = localhostHostValidation();
  const validateOrigin = localhostOriginValidation();

  const server = createServer((req, res) => {
    if (req.url === "/healthz" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    if (!validateHost(req, res) || !validateOrigin(req, res)) {
      return;
    }

    // exactOptionalPropertyTypes: Node IncomingMessage.method is string|undefined;
    // SDK NodeIncomingMessageLike expects string. Runtime shape is compatible.
    void nodeHandler(
      req as unknown as Parameters<typeof nodeHandler>[0],
      res as unknown as Parameters<typeof nodeHandler>[1],
    );
  });

  server.listen(port, host, () => {
    // Operational log only — no request payloads.
    console.error(
      `kech-mcp listening on http://${host}:${port}/mcp (knowledgeVersion=${store.knowledgeVersion})`,
    );
  });

  const shutdown = async (): Promise<void> => {
    await handler.close();
    server.close();
  };

  process.on("SIGINT", () => {
    void shutdown().finally(() => process.exit(0));
  });
  process.on("SIGTERM", () => {
    void shutdown().finally(() => process.exit(0));
  });
}

main().catch((error: unknown) => {
  console.error("Failed to start kech-mcp:", error);
  process.exit(1);
});
