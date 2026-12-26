// Started by run-agent.ts. Usage: node mcp-server.ts <index.json>
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadIndex } from "./index-file.ts";
import { Tools } from "./tools.ts";

const { files, map } = loadIndex(readFileSync(process.argv[2], "utf8"));
const tools = new Tools(files, map);
const server = new McpServer({ name: "abap", version: "0.1.0" });
const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });
const annotations = { readOnlyHint: true };

server.registerTool("dynamic_calls", {
  description: "List every place that creates or calls something by a name held in data.", annotations,
}, () => reply(tools.dynamicCalls()));
server.registerTool("direct_users", {
  description: "Objects that name the given object directly in code.",
  inputSchema: { name: z.string() }, annotations,
}, ({ name }) => reply(tools.directUsers(name)));
server.registerTool("class_info", {
  description: "Parent, interfaces, abstract flag, direct subclasses and direct implementers of a class or interface.",
  inputSchema: { name: z.string() }, annotations,
}, ({ name }) => reply(tools.classInfo(name)));
server.registerTool("find_text", {
  description: "Case-insensitive plain text search over the code and the project settings file.",
  inputSchema: { text: z.string() }, annotations,
}, ({ text }) => reply(tools.findText(text)));
server.registerTool("read_code", {
  description: "Read numbered lines of one file, at most 160 at a time.",
  inputSchema: { path: z.string(), from: z.number().int(), to: z.number().int() }, annotations,
}, ({ path, from, to }) => reply(tools.readCode(path, from, to)));

await server.connect(new StdioServerTransport());
