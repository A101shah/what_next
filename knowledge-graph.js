/* WhatNext AI — interactive curriculum knowledge graph.
   Renders the existing, validated graph locally. No third-party visualization library,
   tracking, remote calls, or new mastery claims are introduced. */
(function (root) {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const STORAGE = "whatnext:learning:evidence:v1";
  const PROFILE = "whatnext:profile:v1";
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, ch =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  let graph = null, paths = [], selectedId = "", layout = [], visible = [], scale = 1;

  function readJson(key) {
    try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value && typeof value === "object" ? value : {}; }
    catch (_) { return {}; }
  }
  function profile() { return readJson(PROFILE); }
  function evidence() {
    const saved = readJson(STORAGE);
    const passed = new Set(Object.entries(saved.assessmentResults || {}).filter(([,v]) => v && v.passed === true).map(([id]) => id));
    const declared = new Set((Array.isArray(saved.selfReportedConcepts) ? saved.selfReportedConcepts : []).filter(id => !passed.has(id)));
    return { passed, declared };
  }
  function careerId() { return String(profile().career || paths[0]?.id || "ai"); }
  function careerLabel(id) { return paths.find(p => p.id === id)?.label || id; }
  function conceptMap() { return new Map(graph.concepts.map(c => [c.concept_id, c])); }
  function scopedIds(career) {
    if (career === "all") return new Set(graph.concepts.map(c => c.concept_id));
    const concepts = conceptMap(), focus = graph.career_concepts.filter(x => x.career_id === career).map(x => x.concept_id);
    const result = new Set();
    function add(id) {
      if (result.has(id)) return;
      result.add(id);
      (concepts.get(id)?.prerequisite_ids || []).forEach(add);
    }
    focus.forEach(add);
    return result;
  }
  function nodeDepth(concept, map, memo = new Map()) {
    if (memo.has(concept.concept_id)) return memo.get(concept.concept_id);
    const depth = concept.prerequisite_ids.length
      ? 1 + Math.max(...concept.prerequisite_ids.map(id => nodeDepth(map.get(id), map, memo)))
      : 0;
    memo.set(concept.concept_id, depth);
    return depth;
  }
  function statusOf(id, ev) { return ev.passed.has(id) ? "checked" : ev.declared.has(id) ? "declared" : "untracked"; }
  function buildLayout(ids) {
    const map = conceptMap(), memo = new Map(), groups = new Map();
    ids.forEach(id => {
      const c = map.get(id), depth = nodeDepth(c, map, memo);
      if (!groups.has(depth)) groups.set(depth, []);
      groups.get(depth).push(c);
    });
    const maxCount = Math.max(1, ...[...groups.values()].map(items => items.length));
    const height = Math.max(650, maxCount * 72 + 100), width = Math.max(1100, (Math.max(...groups.keys(), 0) + 1) * 225 + 100);
    const nodes = [];
    for (const [depth, items] of groups) {
      items.sort((a,b) => a.name.localeCompare(b.name));
      items.forEach((c,i) => nodes.push({...c, x:70 + depth*225, y:50 + (height-100)*(i+1)/(items.length+1)}));
    }
    const byId = new Map(nodes.map(n => [n.concept_id,n]));
    const edges = [];
    nodes.forEach(n => (n.prerequisite_ids || []).forEach(id => {
      if (byId.has(id)) edges.push({from:byId.get(id),to:n});
    }));
    return {nodes,edges,width,height};
  }
  function renderGraph() {
    if (!graph) return;
    const career = $("#kg-career").value;
    const domain = $("#kg-domain").value;
    const query = $("#kg-search").value.trim().toLowerCase();
    const ids = scopedIds(career);
    const allNodes = buildLayout(ids);
    const ev = evidence();
    const matches = new Set(allNodes.nodes.filter(n =>
      (domain === "all" || n.domain === domain) &&
      (!query || (n.name + " " + n.description + " " + n.domain).toLowerCase().includes(query))
    ).map(n => n.concept_id));
    visible = allNodes.nodes.filter(n => matches.has(n.concept_id));
    const visibleIds = new Set(visible.map(n => n.concept_id));
    const edges = allNodes.edges.filter(e => visibleIds.has(e.from.concept_id) && visibleIds.has(e.to.concept_id));
    layout = allNodes.nodes;
    const width = allNodes.width, height = allNodes.height;
    const edgeMarkup = edges.map(e => '<path class="kg-edge" d="M '+(e.from.x+9)+' '+e.from.y+' C '+(e.from.x+95)+' '+e.from.y+', '+(e.to.x-95)+' '+e.to.y+', '+(e.to.x-10)+' '+e.to.y+'" />').join("");
    const nodesMarkup = visible.map(n => {
      const status = statusOf(n.concept_id,ev), selected = selectedId === n.concept_id;
      const faded = selectedId && selectedId !== n.concept_id &&
        !(n.prerequisite_ids || []).includes(selectedId) &&
        !((graph.concepts.find(c=>c.concept_id===selectedId)?.prerequisite_ids || []).includes(n.concept_id));
      return '<g class="kg-node '+esc(n.level)+' '+status+(selected?' selected':'')+(faded?' faded':'')+'" data-kg-node="'+esc(n.concept_id)+'" tabindex="0" role="button" aria-label="'+esc(n.name+', '+n.level+', '+status)+'">'+
        '<circle class="kg-node-halo" cx="'+n.x+'" cy="'+n.y+'" r="'+(selected?17:13)+'"/>'+
        '<circle class="kg-node-core" cx="'+n.x+'" cy="'+n.y+'" r="'+(selected?9:7)+'"/>'+
        '<text x="'+(n.x+19)+'" y="'+(n.y+4)+'">'+esc(n.name.length>25?n.name.slice(0,23)+"…":n.name)+'</text>'+
        '<title>'+esc(n.name)+' · '+esc(n.domain)+' · '+esc(n.level)+'</title></g>';
    }).join("");
    const columnLabels = [...new Set(visible.map(n => n.x))].map((x,i) =>
      '<text class="kg-column-label" x="'+x+'" y="24">LEVEL '+(i+1)+'</text>'
    ).join("");
    $("#kg-canvas").innerHTML = '<svg class="kg-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" role="img" aria-label="Knowledge graph with prerequisite arrows">'+
      '<defs><marker id="kg-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#548d91"/></marker></defs>'+
      '<g class="kg-columns">'+columnLabels+'</g><g class="kg-edges">'+edgeMarkup+'</g><g class="kg-nodes">'+nodesMarkup+'</g></svg>';
    const passed = visible.filter(n=>ev.passed.has(n.concept_id)).length;
    $("#kg-metrics").innerHTML = '<div><strong>'+visible.length+'</strong><span>Concepts in view</span></div><div><strong>'+edges.length+'</strong><span>Visible prerequisite links</span></div><div><strong>'+passed+'</strong><span>Practice checks passed</span></div>';
    if (selectedId && visibleIds.has(selectedId)) renderDetail(selectedId);
    else if (selectedId && !visibleIds.has(selectedId)) { selectedId=""; renderDetail(""); }
  }
  function renderDetail(id) {
    const mount = $("#kg-detail");
    if (!id) {
      mount.innerHTML = '<div class="kg-detail-empty"><span class="kg-detail-symbol">◎</span><h3>Select a concept</h3><p>Choose a node in the graph to reveal its connections and learning context.</p></div>';
      return;
    }
    const map = conceptMap(), c = map.get(id), ev = evidence();
    if (!c) return;
    const prerequisites = (c.prerequisite_ids || []).map(x=>map.get(x)).filter(Boolean);
    const unlocks = graph.concepts.filter(x=>(x.prerequisite_ids || []).includes(id));
    const careerIds = [...new Set(graph.career_concepts.filter(x=>x.concept_id===id).map(x=>x.career_id))];
    const topicIds = new Set(graph.topic_concepts.filter(x=>x.concept_id===id).map(x=>x.topic_id));
    const resources = [];
    paths.forEach(p=>p.topics.forEach(t=>{if(topicIds.has(t.id) && t.resource && /^https:\/\//i.test(t.resource))resources.push(t);}));
    const status = statusOf(id,ev);
    const statusText = status==="checked" ? "Practice check passed" : status==="declared" ? "Self-reported · not assessed" : "Not yet recorded";
    mount.innerHTML = '<div class="kg-detail-top"><div><span class="card-kicker">CONCEPT EXPLORER</span><h3>'+esc(c.name)+'</h3><p>'+esc(c.description || "A concept in the WhatNext curriculum.")+'</p></div><span class="kg-status '+status+'">'+esc(statusText)+'</span></div>'+
      '<div class="kg-detail-tags"><span>'+esc(c.domain)+'</span><span>'+esc(c.level)+'</span><span>'+careerIds.length+' career path'+(careerIds.length===1?'':'s')+'</span></div>'+
      '<div class="kg-detail-section"><h4>Recommended prerequisites <small>'+prerequisites.length+'</small></h4>'+
      (prerequisites.length?'<div class="kg-chip-list">'+prerequisites.map(x=>'<button type="button" data-kg-open="'+esc(x.concept_id)+'">'+esc(x.name)+' ↗</button>').join("")+'</div>':'<p class="kg-muted">No prerequisite is proposed for this foundation concept.</p>')+'</div>'+
      '<div class="kg-detail-section"><h4>Concepts this can unlock <small>'+unlocks.length+'</small></h4>'+
      (unlocks.length?'<div class="kg-chip-list">'+unlocks.map(x=>'<button type="button" data-kg-open="'+esc(x.concept_id)+'">'+esc(x.name)+' ↗</button>').join("")+'</div>':'<p class="kg-muted">No downstream concepts are currently linked.</p>')+'</div>'+
      '<div class="kg-detail-section"><h4>Associated career paths</h4><div class="kg-chip-list">'+(careerIds.length?careerIds.map(x=>'<span>'+esc(careerLabel(x))+'</span>').join(""):'<span>Shared prerequisite foundation</span>')+'</div></div>'+
      '<div class="kg-detail-section"><h4>Suggested demonstration</h4><p>'+esc(c.demonstration_task || "Explore this concept with a practical exercise.")+'</p></div>'+
      '<div class="kg-detail-section"><h4>Learning resources</h4>'+(resources.length?resources.slice(0,4).map(t=>'<a href="'+esc(t.resource)+'" target="_blank" rel="noopener noreferrer">'+esc(t.title)+' ↗</a>').join(""):'<p class="kg-muted">No mapped resource is currently attached to this concept.</p>')+'</div>'+
      '<p class="kg-detail-note">Curriculum provenance: human-curated. Progress signals are stored locally in this browser. A practice check is a small knowledge signal, not verified mastery.</p>';
  }
  function selectNode(id) {
    if (!conceptMap().has(id)) return;
    if (!visible.some(n => n.concept_id === id)) {
      $("#kg-career").value = "all";
      $("#kg-domain").value = "all";
      $("#kg-search").value = "";
    }
    selectedId=id; renderGraph(); renderDetail(id);
    const detail=$("#kg-detail"); detail.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function initControls() {
    const career=$("#kg-career"), domain=$("#kg-domain");
    career.innerHTML='<option value="current">My current destination</option><option value="all">All career paths</option>'+
      paths.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+'</option>').join("");
    domain.innerHTML='<option value="all">All domains</option>'+
      [...new Set(graph.concepts.map(c=>c.domain))].sort().map(d=>'<option value="'+esc(d)+'">'+esc(d.replace(/-/g," "))+'</option>').join("");
    career.value="current";
    career.addEventListener("change",()=>{selectedId="";renderGraph();});
    domain.addEventListener("change",renderGraph);
    $("#kg-search").addEventListener("input",renderGraph);
    $("#kg-fit").addEventListener("click",()=>{$("#kg-canvas-wrap").scrollTo({left:0,top:0,behavior:"smooth"});});
    $("#kg-reset").addEventListener("click",()=>{selectedId="";domain.value="all";$("#kg-search").value="";renderGraph();renderDetail("");});
    $("#kg-canvas").addEventListener("click",e=>{const node=e.target.closest("[data-kg-node]");if(node)selectNode(node.dataset.kgNode);});
    $("#kg-canvas").addEventListener("keydown",e=>{const node=e.target.closest("[data-kg-node]");if(node&&(e.key==="Enter"||e.key===" ")){e.preventDefault();selectNode(node.dataset.kgNode);}});
    $("#kg-detail").addEventListener("click",e=>{const node=e.target.closest("[data-kg-open]");if(node)selectNode(node.dataset.kgOpen);});
    const view=$("#view-knowledge-graph");
    if (view && typeof MutationObserver!=="undefined") new MutationObserver(()=>{if(view.classList.contains("active")){career.value="current";renderGraph();}}).observe(view,{attributes:true,attributeFilter:["class"]});
  }
  async function init() {
    try {
      const [g,p]=await Promise.all([
        fetch("data/learning_v2/graph.json").then(r=>{if(!r.ok)throw Error("Graph data unavailable");return r.json();}),
        fetch("data/paths.json").then(r=>{if(!r.ok)throw Error("Career paths unavailable");return r.json();})
      ]);
      if(!Array.isArray(g.concepts)||!Array.isArray(g.prerequisites)||!Array.isArray(g.career_concepts)||!Array.isArray(p))throw Error("The graph data has an unexpected structure.");
      graph=g;paths=p;initControls();renderGraph();
    } catch(e) {
      $("#kg-canvas").innerHTML='<p class="quiet-state">The knowledge graph could not be loaded: '+esc(e.message)+'</p>';
    }
  }
  root.WhatNextKnowledgeGraph={refresh:renderGraph,select:selectNode};
  document.addEventListener("DOMContentLoaded",init);
})(window);
