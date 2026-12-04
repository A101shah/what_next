import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const read=n=>fs.readFileSync(path.join(root,n),"utf8");
const html=read("index.html"),app=read("app.js"),js=read("skills-graph.js"),css=read("styles.css");
test("Skills Hub includes a dedicated interactive graph workspace",()=>{
  assert.match(html,/id="view-skills"/);
  assert.match(html,/id="skills-graph-canvas"/);
  assert.match(html,/src="skills-graph\.js"/);
  for(const id of ["skills-graph-search","skills-graph-view","skills-graph-zoom-in","skills-graph-zoom-out","skills-graph-fit","skills-graph-reset","skills-graph-detail","skills-graph-accessible"])assert.ok(html.includes('id="'+id+'"'),id);
});
test("personal graph is based on saved technologies and recorded learning evidence",()=>{
  assert.match(js,/whatnext:profile:v1/);
  assert.match(js,/whatnext:learning:evidence:v1/);
  assert.match(js,/technicalSkills/);
  assert.match(js,/profile\.completed/);
  assert.match(js,/assessmentResults/);
  assert.match(js,/selfReportedConcepts/);
  assert.match(js,/function makeModel\(\)/);
  assert.match(js,/function getEvidence\(profile\)/);
});
test("graph has interactive force layout, pan, drag, zoom and node inspection",()=>{
  assert.match(js,/function simulate\(\)/);
  assert.match(js,/pointerdown/);
  assert.match(js,/function onPointerMove/);
  assert.match(js,/function zoomAt/);
  assert.match(js,/function describe\(node\)/);
  assert.match(js,/data-skill-graph-node/);
});
test("skill profile changes refresh the graph in the active page",()=>{
  assert.match(app,/window\.WhatNextSkillGraph\?\.refresh\?\.\(\)/);
  assert.match(js,/function refresh\(force=false\)/);
  assert.match(js,/MutationObserver/);
  assert.match(js,/addEventListener\("storage"/);
});
test("graph presentation is responsive and visually separated from the skill catalogue",()=>{
  assert.match(css,/\.skills-graph-panel/);
  assert.match(css,/\.skills-graph-stage/);
  assert.match(css,/@media\(max-width:760px\)/);
  assert.match(css,/\.skills-graph-legend/);
});
