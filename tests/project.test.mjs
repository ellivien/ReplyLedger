import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(projectDir, "config.json"), "utf8"));
const source = fs.readFileSync(path.join(projectDir, "ReplyLedger.js"), "utf8");

test("sample configuration has unique replies with local resources", () => {
  assert.ok(config.replies.length >= 2);
  assert.equal(new Set(config.replies.map(reply => reply.title)).size, config.replies.length);
  assert.equal(new Set(config.replies.map(reply => reply.slug)).size, config.replies.length);
  for (const reply of config.replies) {
    assert.ok(fs.existsSync(path.join(projectDir, "replies", `${reply.slug}.txt`)));
  }
});

test("recording remains an explicit post-send action", () => {
  assert.match(source, /Record as sent/);
  assert.match(source, /Do not record/);
  assert.match(source, /Copy reply only/);
  assert.match(source, /if \(next === "Choose a different tracker"\)[\s\S]*chooseTracker\(\)/);
});

test("public source contains no private Ellivien pack configuration", () => {
  const publicFiles = [
    "ReplyLedger.js",
    "config.json",
    "README.md",
    ...fs.readdirSync(path.join(projectDir, "replies")).map(name => `replies/${name}`)
  ].filter(relativePath => fs.existsSync(path.join(projectDir, relativePath)));
  const combined = publicFiles.map(relativePath => fs.readFileSync(path.join(projectDir, relativePath), "utf8")).join("\n");
  for (const privateMarker of ["Ellivien", "CodeSlingers", "buymeacoffee.com", "docs.google.com/forms", "AZURE_OPENAI_API_KEY"]) {
    assert.doesNotMatch(combined, new RegExp(privateMarker.replaceAll(".", "\\."), "i"));
  }
});
