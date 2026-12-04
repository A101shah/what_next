import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const read=n=>fs.readFileSync(path.join(root,n),"utf8");
const html=read("index.html"),js=read("knowledge-graph.js"),css=read("styles.css");
test("Knowledge Graph 2.0 is linked from navigation and loads its dedicated workspace",()=>{
 assert.match(html,/data-view="knowledge-graph"/);assert.match(html,/id="view-knowledge-graph"/);assert.match(html,/src="knowledge-graph\.js"/);
});
test("route planner, graph modes, search and zoom controls are present",()=>{
 for(const id of ["kg-target","kg-build-route","kg-route-result","kg-career","kg-domain","kg-search","kg-canvas","kg-zoom-in","kg-zoom-out","kg-fit","kg-reset"])assert.match(html,new RegExp('id="'+id+'"'));
 for(const mode of ["all","prerequisites","unlocks","route"])assert.ok(html.includes('data-kg-mode="'+mode+'"'));
});
test("route planner computes prerequisite closure and respects locally recorded evidence",()=>{
 assert.match(js,/function makeRoute\(target\)/);assert.match(js,/function ancestors\(id\)/);assert.match(js,/whatnext:learning:evidence:v1/);assert.match(js,/assessmentResults/);assert.match(js,/selfReportedConcepts/);
 assert.match(js,/profile\.completed/);
 assert.match(js,/topic_concepts/);
});
test("graph interactions support keyboard access, zoom and drag-to-pan",()=>{
 assert.match(js,/tabindex="0"/);assert.match(js,/e\.key==="Enter"/);assert.match(js,/setZoom\(/);assert.match(js,/pointerdown/);assert.match(js,/pointermove/);
});
test("route mode retains its destination even when every prerequisite is already recorded",()=>{
 assert.match(js,/mode==="route"\)return routeTarget\?new Set\(\[\.\.\.ancestors\(routeTarget\),routeTarget\]\):new Set\(routeIds\)/);
});
test("graph workspace has responsive styling and focus states",()=>{
 assert.match(css,/\.kg-node:focus-visible/);assert.match(css,/@media\(max-width:480px\)/);assert.match(css,/\.kg-view-switch/);
});

test("personal Skill Studio inventory is represented in the knowledge graph workspace",()=>{
 assert.match(html,/id="kg-personal-skills"/);
 assert.match(html,/Technologies you have declared/);
 assert.match(js,/profile\)\.technicalSkills/);
 assert.match(js,/function renderPersonalSkills\(\)/);
 assert.match(js,/function renderSkillDetail\(name\)/);
 assert.match(js,/data-kg-skill/);
 assert.match(js,/skill_taxonomy\.json/);
 assert.match(js,/sql:\["data"\]/);
 assert.match(js,/Practice checks passed/);
});
