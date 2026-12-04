/** Executive design-system and workspace-shell regression tests. */
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const html=read("index.html"),css=read("styles.css"),experience=read("experience.js");
test("workspace navigation is grouped and every view remains reachable",()=>{
 const routes=[...html.matchAll(/class="nav-item(?: active)?" data-view="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(routes,["overview","roadmap","knowledge-graph","assessment","skills","search","evidence","research","pulse","profile"]);
 assert.match(html,/DISCOVER &amp; ANALYZE/);assert.match(html,/id="sidebar-nav"/);
 assert.match(html,/data-view="overview" aria-current="page"/);
 assert.equal((html.match(/class="overview-feature-grid"/g)||[]).length,2);
});
test("accessible shell provides skip navigation, main landmark and mobile scrim",()=>{
 assert.match(html,/class="skip-link" href="#main-content"/);assert.match(html,/<main class="main" id="main-content"/);
 assert.match(html,/id="sidebar-scrim"/);assert.match(html,/aria-label="Main navigation"/);
});
test("brand and metadata use the WhatNext design identity",()=>{
 assert.match(html,/<title>WhatNext — Your learning, with direction<\/title>/);
 assert.match(html,/name="theme-color" content="#080D18"/);assert.match(html,/styles\.css\?v=skills-graph-20261204/);
 assert.match(html,/LEARNING, WITH DIRECTION/);
});
test("blue glass design tokens and responsive/reduced-motion rules are present",()=>{
 for(const token of ["--bg:#080d18","--primary:#4a90e2","backdrop-filter:blur","prefers-reduced-motion","sidebar-scrim",".nav-item.active"])assert.ok(css.includes(token),token);
 assert.match(css,/@media\(max-width:560px\)/);
});
test("experience layer adds keyboard search and safe mobile navigation",()=>{
 assert.match(html,/experience\.js/);assert.match(experience,/metaKey\|\|event\.ctrlKey/);
 assert.match(experience,/quick-search-query/);assert.match(experience,/sidebar-scrim/);
 assert.match(experience,/focus\(\{preventScroll:true\}\)/);
 assert.match(experience,/event\.shiftKey/);
});
test("all application modules and existing product views are retained",()=>{
 for(const file of ["neural.js","search.js","skills.js","skills-graph.js","learning.js","assessment-ui.js","knowledge-graph.js","knowledge-intelligence.js","research-evidence.js","deployment-diagnostics.js","app.js"])assert.ok(html.includes(file),file);
 for(const id of ["view-overview","view-roadmap","view-knowledge-graph","view-assessment","view-skills","view-search","view-evidence","view-pulse","view-research","view-profile"])assert.ok(html.includes('id="'+id+'"'),id);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,"HTML IDs must be unique");
 assert.equal([...css].reduce((depth,c)=>depth+(c==="{")-(c==="}"),0),0,"CSS braces must balance");
});
