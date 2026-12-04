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
 for(const mode of ["personal","all","prerequisites","unlocks","route"])assert.ok(html.includes('data-kg-mode="'+mode+'"'));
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

test("My achieved skills is the default graph, not a career destination graph",()=>{
 assert.match(html,/data-kg-mode="personal"[^>]*>My achieved skills/);
 assert.match(html,/data-kg-mode="all"[^>]*>Career destination/);
 assert.match(html,/id="kg-planner"/);
 assert.match(js,/mode="personal"/);
 assert.match(js,/if\(mode==="personal"\)\{renderPersonalGraph\(\);return;\}/);
 assert.match(js,/graph\.concepts\.filter\(c=>ev\.known\.has\(c\.concept_id\)\)/);
 assert.match(js,/data-kg-personal-skill/);
 assert.match(js,/data-kg-personal-concept/);
 assert.match(js,/function personalEvidence\(\)/);
 assert.match(js,/function renderPersonalGraph\(\)/);
 assert.match(js,/function selectPersonalConcept\(id\)/);
 assert.match(js,/function renderPersonalConceptDetail\(id\)/);
 assert.match(js,/skillConceptMap/);
 assert.match(js,/function conceptsForSkill\(name\)/);
 assert.ok(js.includes('$("#kg-planner").classList.toggle("kg-mode-hidden",personal)'));
 assert.doesNotMatch(html,/id="kg-personal-skills"/);
});
