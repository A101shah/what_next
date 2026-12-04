import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const read=n=>fs.readFileSync(path.join(root,n),"utf8");
const html=read("index.html"),js=read("knowledge-intelligence.js"),css=read("styles.css"),app=read("app.js");
test("Knowledge Graph Intelligence Engine is loaded in the graph workspace",()=>{
 assert.match(html,/src="knowledge-intelligence\.js"/);assert.match(html,/id="kg-intelligence-engine"/);
});
test("recommendations explain their four transparent scoring dimensions",()=>{
 for(const term of ["career","unlock","interest","readiness","normalized editorial priority"])assert.ok(js.toLowerCase().includes(term.toLowerCase()));
 assert.match(html,/not an ML prediction/);
});
test("engine uses canonical graph and local learner evidence",()=>{
 assert.match(js,/data\/learning_v2\/graph\.json/);assert.match(js,/whatnext:learning:evidence:v1/);assert.match(js,/whatnext:profile:v1/);
 assert.match(js,/profile\.completed/);
 assert.match(js,/topic_concepts/);
 assert.match(app,/WhatNextKnowledgeGraph\?\.refresh\?\.\(\)/);
 assert.match(app,/WhatNextIntelligence\?\.refresh\?\.\(\)/);
 assert.match(js,/prerequisite_ids/);assert.match(js,/career_concepts/);
});
test("recommendations require all prerequisite concepts to be recorded",()=>{
 assert.match(js,/every\(p=>ev\.known\.has\(p\)\)/);
 assert.match(js,/new MutationObserver/);
});
test("intelligence panel has responsive, explainable UI",()=>{
 assert.match(html,/ki-overview/);assert.match(html,/ki-explain/);assert.match(css,/\.ki-content-grid/);assert.match(css,/@media\(max-width:520px\)/);
});
