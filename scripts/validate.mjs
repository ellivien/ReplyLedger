import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(projectDir, "config.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const failures = [];

function requireValue(condition, message) {
  if (!condition) failures.push(message);
}

requireValue(typeof config.appName === "string" && config.appName.trim(), "appName must be a non-empty string.");
requireValue(/^[A-Za-z0-9.-]+$/.test(config.bundleIdentifier || ""), "bundleIdentifier must use reverse-domain characters only.");
requireValue(Array.isArray(config.replies) && config.replies.length > 0, "At least one reply must be configured.");

const titles = new Set();
const slugs = new Set();
for (const [index, reply] of (config.replies || []).entries()) {
  const label = `Reply ${index + 1}`;
  requireValue(typeof reply.title === "string" && reply.title.trim(), `${label} needs a title.`);
  requireValue(typeof reply.slug === "string" && /^[a-z0-9][a-z0-9-]*$/.test(reply.slug), `${label} has an invalid slug.`);
  requireValue(typeof reply.trackerLabel === "string" && reply.trackerLabel.trim(), `${label} needs a trackerLabel.`);
  requireValue(!titles.has(reply.title), `${label} duplicates the title “${reply.title}”.`);
  requireValue(!slugs.has(reply.slug), `${label} duplicates the slug “${reply.slug}”.`);
  titles.add(reply.title);
  slugs.add(reply.slug);

  const replyPath = path.join(projectDir, "replies", `${reply.slug}.txt`);
  requireValue(fs.existsSync(replyPath), `${label} is missing replies/${reply.slug}.txt.`);
  if (fs.existsSync(replyPath)) {
    requireValue(fs.readFileSync(replyPath, "utf8").trim().length > 0, `${label} has an empty reply file.`);
  }
}

const replyFiles = fs.readdirSync(path.join(projectDir, "replies")).filter(name => name.endsWith(".txt"));
requireValue(replyFiles.length === config.replies.length, `Expected ${config.replies.length} reply files but found ${replyFiles.length}.`);

if (config.tracker?.enabled) {
  requireValue(typeof config.tracker.sheetName === "string" && config.tracker.sheetName.trim(), "tracker.sheetName is required.");
  requireValue(Array.isArray(config.tracker.headers) && config.tracker.headers.length === 3, "tracker.headers must contain exactly three columns.");
}

if (failures.length) {
  failures.forEach(failure => console.error(`FAIL\t${failure}`));
  process.exit(1);
}

console.log(`PASS\t${config.replies.length} replies validated`);
