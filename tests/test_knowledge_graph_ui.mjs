import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const html = read("index.html");
const script = read("knowledge-graph.js");
const css = read("styles.css");

test("knowledge graph is reachable from navigation and has a dedicated view", () => {
  assert.match(html, /data-view="knowledge-graph"/);
  assert.match(html, /id="view-knowledge-graph"/);
  assert.match(html, /src="knowledge-graph\.js"/);
});
test("graph explorer exposes filters, canvas and detail controls", () => {
  for (const id of ["kg-career", "kg-domain", "kg-search", "kg-canvas", "kg-detail", "kg-fit", "kg-reset"])
    assert.match(html, new RegExp('id="' + id + '"'));
  for (const token of ["prerequisite_ids", "career_concepts", "topic_concepts", "demonstration_task"])
    assert.ok(script.includes(token), "missing graph relationship: " + token);
});
test("graph progress uses the existing local evidence store and separates evidence states", () => {
  assert.ok(script.includes('"whatnext:learning:evidence:v1"'));
  assert.ok(script.includes("passed"));
  assert.ok(script.includes("declared"));
  assert.ok(script.includes("fetch("));
  assert.ok(!script.includes("method: \"POST\""));
});
test("graph workspace includes responsive styling and keyboard-operable nodes", () => {
  assert.match(css, /\.kg-node:focus-visible/);
  assert.match(css, /@media\(max-width:560px\)/);
  assert.match(script, /tabindex="0"/);
  assert.match(script, /e\.key==="Enter"/);
});
