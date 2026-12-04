/* WhatNext AI — Knowledge Graph 2.0.
   Interactive curriculum exploration + prerequisite route planning.
   Uses the canonical human-curated graph and browser-local evidence only. */
(function (root) {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const STORAGE = "whatnext:learning:evidence:v1";
  const PROFILE = "whatnext:profile:v1";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let graph=null, paths=[], taxonomy=null, selectedId="", selectedSkill="", mode="personal", zoom=1, layout=[], visible=[], routeIds=[], routeTarget="", drag=null;

  function read(key){try{const v=JSON.parse(localStorage.getItem(key)||"null");return v&&typeof v==="object"?v:{};}catch(_){return {};}}
  function evidence(){
    const saved=read(STORAGE), profile=read(PROFILE);
    const valid=conceptMap();
    const passed=new Set(Object.entries(saved.assessmentResults||{}).filter(([id,v])=>valid.has(id)&&v&&v.passed===true).map(([id])=>id));
    const declared=new Set((Array.isArray(saved.selfReportedConcepts)?saved.selfReportedConcepts:[]).filter(id=>valid.has(id)&&!passed.has(id)));
    // Legacy profile checkboxes are self-reported learning evidence, never a passed assessment.
    const completedTopics=new Set(Array.isArray(profile.completed)?profile.completed:[]);
    (graph.topic_concepts||[]).forEach(link=>{if(completedTopics.has(link.topic_id)&&valid.has(link.concept_id)&&!passed.has(link.concept_id))declared.add(link.concept_id);});
    return {passed,declared,known:new Set([...passed,...declared])};
  }
  const conceptMap=()=>new Map(graph.concepts.map(c=>[c.concept_id,c]));
  const normSkill=value=>String(value||"").trim().toLowerCase().replace(/[^a-z0-9+#.]+/g," ").replace(/ +/g," ").trim();
  function skillCategory(name){const key=normSkill(name);for(const term of taxonomy?.terms||[])if([term.name,...(term.aliases||[])].some(x=>normSkill(x)===key))return term.category;return "other";}
  const skillDomains={languages:["programming","engineering"],backend:["engineering","cloud"],databases:["data","engineering"],data:["data","ml","ai","math"],devtools:["engineering","cloud"],frontend:["engineering","product"],creative:["product","communication"],business:["product","communication"],other:["engineering","product"]};
  function relatedConcepts(name){const key=normSkill(name);const exact={python:["programming"],sql:["data"],pandas:["data"],numpy:["data","math"],"scikit learn":["ml","data"],tensorflow:["ml","ai"],pytorch:["ml","ai"],docker:["cloud","engineering"],kubernetes:["cloud"],aws:["cloud"],azure:["cloud"],git:["engineering"],github:["engineering"],react:["engineering","product"],javascript:["engineering","programming"],html:["engineering"],css:["engineering","product"],figma:["product"],tableau:["data","product"],"power bi":["data"],postgresql:["data"],mysql:["data"],mongodb:["data"],fastapi:["engineering","cloud"],flask:["engineering"],"node.js":["engineering"],php:["engineering"]};const domains=exact[key]||skillDomains[skillCategory(name)]||skillDomains.other;return graph.concepts.filter(c=>domains.includes(c.domain)).slice(0,4);}
  function renderSkillDetail(name){selectedSkill=name;selectedId="";const category=skillCategory(name),ev=evidence(),related=conceptsForSkill(name).filter(c=>ev.known.has(c.concept_id));$("#kg-detail").innerHTML='<div class="kg-detail-top"><div><span class="card-kicker">YOUR DECLARED SKILL</span><h3>'+esc(name)+'</h3><p>This technology is in your Skill Studio stack. It is self-reported; the links below appear only where you have separately recorded learning evidence.</p></div><span class="kg-status declared">Self-reported</span></div><div class="kg-detail-tags"><span>'+esc(category.replace(/-/g," "))+'</span><span>Personal skill</span><span>Not assessed</span></div><div class="kg-detail-section"><h4>Related learning areas</h4><p class="kg-muted">These concepts have their own recorded learning signal. Declaring the technology did not automatically mark them as learned.</p><div class="kg-chip-list">'+related.map(c=>'<button type="button" data-kg-open="'+esc(c.concept_id)+'">'+esc(c.name)+' ↗</button>').join("")+'</div></div><p class="kg-detail-note">Only concepts with their own recorded learning evidence are linked here; this technology declaration alone does not imply mastery.</p>';$("#kg-insight-content").innerHTML='<div class="kg-insight-stat"><b>'+related.length+'</b><span>related learning areas</span></div><p><b>'+esc(name)+'</b> is part of your declared technical skill stack.</p><p>It is shown separately from assessment results to keep the evidence clear.</p>';}

  const skillConceptMap={
    python:["python-basics","python-control-flow","python-functions","python-packages","python-automation","algorithms-basics"],
    sql:["sql-basics","sql-joins","db-modeling","sql-performance"],
    pandas:["pandas-basics","data-joins","missing-data","eda"],
    numpy:["numpy-arrays","linear-algebra"],
    "scikit learn":["train-test-split","cross-validation","model-metrics","regression-basics","logistic-regression","decision-trees","ensemble-methods","feature-engineering","pca-basics","kmeans-basics","svm-basics"],
    pytorch:["nn-basics","backpropagation","pytorch-basics","gradient-descent"],
    tensorflow:["nn-basics","backpropagation","gradient-descent"],
    keras:["nn-basics","backpropagation"],
    docker:["containers-basics","docker-practice","app-deployment"],
    kubernetes:["containers-basics","deployment-strategies","observability","cloud-architecture"],
    git:["git-basics","git-collaboration"],
    github:["git-basics","git-collaboration","ci-basics"],
    javascript:["javascript-basics","html-css","api-design"],
    typescript:["javascript-basics","html-css","api-design"],
    html:["html-css"],css:["html-css"],bootstrap:["html-css"],"tailwind css":["html-css"],
    react:["javascript-basics","html-css","api-design"],
    "node.js":["javascript-basics","api-design","api-validation","app-deployment"],
    fastapi:["api-design","api-validation","model-serving","app-deployment"],
    flask:["api-design","api-validation","app-deployment"],
    django:["api-design","api-validation","app-deployment"],
    php:["html-css","api-design","api-validation","app-deployment"],
    postgresql:["sql-basics","sql-joins","db-modeling","sql-performance"],
    mysql:["sql-basics","sql-joins","db-modeling","sql-performance"],
    mongodb:["db-modeling","api-design"],
    redis:["caching-basics","systems-design"],
    aws:["cloud-compute","cloud-storage","cloud-iam","cloud-networking","cloud-architecture","app-deployment"],
    azure:["cloud-compute","cloud-storage","cloud-iam","cloud-architecture"],
    "google cloud":["cloud-compute","cloud-storage","cloud-iam","cloud-architecture"],
    "amazon web services aws":["cloud-compute","cloud-storage","cloud-iam","cloud-networking","cloud-architecture","app-deployment"],
    "microsoft azure":["cloud-compute","cloud-storage","cloud-iam","cloud-architecture"],
    "microsoft power bi":["data-visualization","interactive-dashboards","kpi-dashboards"],
    "express.js":["api-design","api-validation","app-deployment"],
    linux:["linux-shell","linux-permissions","containers-basics"],
    terraform:["infra-as-code","cloud-architecture","deployment-strategies"],
    jupyter:["python-basics","pandas-basics","numpy-arrays","eda"],
    tableau:["data-visualization","interactive-dashboards","data-storytelling"],
    "power bi":["data-visualization","interactive-dashboards","kpi-dashboards"],
    excel:["spreadsheet-basics","spreadsheet-formulas"],
    matplotlib:["data-visualization"],seaborn:["data-visualization"],
    xgboost:["ensemble-methods","model-metrics"],
    figma:["requirements-gathering","product-communication"]
  };
  function conceptsForSkill(name){
    const key=normSkill(name);
    const canonical=(taxonomy?.terms||[]).find(t=>[t.name,...(t.aliases||[])].some(x=>normSkill(x)===key))?.name;
    const ids=skillConceptMap[normSkill(canonical||name)]||[];
    const map=conceptMap();
    return ids.map(id=>map.get(id)).filter(Boolean);
  }
  function personalEvidence(){
    const ev=evidence(),profile=read(PROFILE);
    const skills=[...new Set((Array.isArray(profile.technicalSkills)?profile.technicalSkills:[]).filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim()))];
    const concepts=graph.concepts.filter(c=>ev.known.has(c.concept_id));
    return {skills,concepts,passed:ev.passed,declared:ev.declared,known:ev.known};
  }
  function renderPersonalGraph(){
    const data=personalEvidence(),query=$("#kg-search").value.trim().toLowerCase();
    const matchedSkills=data.skills.filter(name=>!query||(name+" "+skillCategory(name)).toLowerCase().includes(query));
    const matchedConcepts=data.concepts.filter(c=>!query||(c.name+" "+c.domain).toLowerCase().includes(query));
    let skillItems=matchedSkills,conceptItems=matchedConcepts;
    if(query){
      if(matchedSkills.length){
        const relatedIds=new Set(matchedSkills.flatMap(name=>conceptsForSkill(name).map(c=>c.concept_id)));
        conceptItems=data.concepts.filter(c=>matchedConcepts.includes(c)||relatedIds.has(c.concept_id));
      }else{
        const conceptSet=new Set(matchedConcepts.map(c=>c.concept_id));
        skillItems=data.skills.filter(name=>conceptsForSkill(name).some(c=>conceptSet.has(c.concept_id)));
      }
    }
    const conceptIds=new Set(conceptItems.map(c=>c.concept_id));
    const conceptLayout=buildLayout(conceptIds),offsetX=430;
    const height=Math.max(620,conceptLayout.height,skillItems.length*58+150);
    const width=Math.max(1120,conceptLayout.width+offsetX+100);
    const conceptNodes=conceptLayout.nodes.map(n=>({...n,x:n.x+offsetX}));
    const conceptById=new Map(conceptNodes.map(n=>[n.concept_id,n]));
    const skillNodes=skillItems.map((name,i)=>({name,category:skillCategory(name),x:80,y:85+(height-170)*(i+1)/(skillItems.length+1)}));
    const skillLinks=[];
    skillNodes.forEach(skill=>conceptsForSkill(skill.name).forEach(c=>{const target=conceptById.get(c.concept_id);if(target)skillLinks.push({from:skill,to:target});}));
    const prerequisiteLinks=conceptLayout.edges.map(e=>({from:{x:e.from.x+offsetX,y:e.from.y},to:{x:e.to.x+offsetX,y:e.to.y}}));
    const q=esc;
    const edgeMarkup=prerequisiteLinks.map(e=>'<path class="kg-edge personal-prerequisite-link" d="M '+(e.from.x+10)+' '+e.from.y+' C '+(e.from.x+105)+' '+e.from.y+', '+(e.to.x-105)+' '+e.to.y+', '+(e.to.x-12)+' '+e.to.y+'"/>').join("")+
      skillLinks.map(e=>'<path class="kg-edge personal-skill-link" d="M 345 '+e.from.y+' C 410 '+e.from.y+', '+(e.to.x-100)+' '+e.to.y+', '+(e.to.x-12)+' '+e.to.y+'"/>').join("");
    const skillMarkup=skillNodes.map(n=>{
      const selected=selectedSkill===n.name;
      const linked=conceptsForSkill(n.name).filter(c=>conceptIds.has(c.concept_id)).length;
      return '<g class="kg-personal-skill-node'+(selected?' selected':'')+'" data-kg-personal-skill="'+q(n.name)+'" tabindex="0" role="button" aria-label="'+q(n.name+', self-reported technology, '+linked+' recorded learning links')+'"><rect x="'+n.x+'" y="'+(n.y-19)+'" width="265" height="38" rx="10"/><circle cx="'+(n.x+14)+'" cy="'+n.y+'" r="5"/><text x="'+(n.x+28)+'" y="'+(n.y+4)+'">'+q(n.name.length>29?n.name.slice(0,27)+"…":n.name)+'</text><title>'+q(n.name)+' · '+q(n.category)+' · declared in Skill Studio</title></g>';
    }).join("");
    const conceptMarkup=conceptNodes.map(n=>{
      const st=status(n.concept_id,data),selected=selectedId===n.concept_id;
      const label=n.name.length>30?n.name.slice(0,28)+"…":n.name;
      return '<g class="kg-node '+q(n.level)+' '+st+(selected?' selected':'')+'" data-kg-personal-concept="'+q(n.concept_id)+'" tabindex="0" role="button" aria-label="'+q(n.name+', '+(st==="checked"?"practice check passed":"self-reported learning"))+'"><circle class="kg-node-halo" cx="'+n.x+'" cy="'+n.y+'" r="'+(selected?18:14)+'"/><circle class="kg-node-core" cx="'+n.x+'" cy="'+n.y+'" r="'+(selected?8:6)+'"/><text x="'+(n.x+21)+'" y="'+(n.y+4)+'">'+q(label)+'</text><title>'+q(n.name)+' · '+q(st==="checked"?"Practice check passed":"Self-reported learning")+'</title></g>';
    }).join("");
    const headers='<g class="kg-personal-headers"><text x="80" y="30">MY DECLARED TECHNOLOGIES</text><text x="'+offsetX+'" y="30">LEARNING CONCEPTS I HAVE RECORDED</text><line x1="390" y1="48" x2="390" y2="'+(height-30)+'"/></g>';
    $("#kg-canvas").style.width=Math.round(width*zoom)+"px";
    $("#kg-canvas").style.height=Math.round(height*zoom)+"px";
    $("#kg-zoom-label").textContent=Math.round(zoom*100)+"%";
    if(!skillNodes.length&&!conceptNodes.length){
      $("#kg-canvas").innerHTML=query
        ?'<div class="kg-personal-empty"><span>⌕</span><h3>No matching personal skills found.</h3><p>Try another technology or learning concept. This search only checks entries in your own recorded skill profile.</p></div>'
        :'<div class="kg-personal-empty"><span>◎</span><h3>Your skill map is ready to be built.</h3><p>Add technologies you have actually used in Skill Studio, mark learning topics you have completed, or pass a short skill check. Your recorded skills will appear here — not a pre-filled career wish-list.</p><button type="button" class="primary-btn" data-go="skills">Add my skills ↗</button></div>';
    }else{
      $("#kg-canvas").innerHTML='<svg class="kg-svg kg-personal-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+Math.round(width*zoom)+'" height="'+Math.round(height*zoom)+'" role="img" aria-label="Personal skill graph showing declared technologies connected only to learning concepts with recorded evidence"><g>'+headers+'</g><g class="kg-edges">'+edgeMarkup+'</g><g class="kg-nodes">'+conceptMarkup+'</g><g class="kg-personal-skills">'+skillMarkup+'</g></svg>';
    }
    const conceptCount=data.concepts.length,passedCount=data.concepts.filter(c=>data.passed.has(c.concept_id)).length;
    $("#kg-metrics").innerHTML='<div><strong>'+data.skills.length+'</strong><span>Technologies declared</span></div><div><strong>'+conceptCount+'</strong><span>Learning concepts recorded</span></div><div><strong>'+passedCount+'</strong><span>Practice checks passed</span></div><div><strong>'+skillLinks.length+'</strong><span>Skill-to-learning links</span></div>';
    $("#kg-visible-count").textContent=data.skills.length+" declared technologies · "+conceptCount+" recorded concepts · "+skillLinks.length+" mapped links";
    $("#kg-legend").innerHTML='<span><i class="kg-dot declared"></i> Technology you declared</span><span><i class="kg-dot checked"></i> Practice check passed</span><span><i class="kg-dot intermediate"></i> Completed / self-reported concept</span><span><i class="kg-line-key"></i> Mapped relationship to recorded learning</span>';
    if(selectedSkill&&data.skills.includes(selectedSkill))renderSkillDetail(selectedSkill);
    else if(selectedId&&data.known.has(selectedId))renderPersonalConceptDetail(selectedId);
    else if(!selectedSkill&&!selectedId)renderPersonalEmptyDetail(data);
    else{selectedSkill="";selectedId="";renderPersonalEmptyDetail(data);}
    $("#kg-insight-content").innerHTML='<div class="kg-insight-stat"><b>'+conceptCount+'</b><span>learning concepts in your personal map</span></div><p>'+passedCount+' concepts have a passed practice check; '+(conceptCount-passedCount)+' are self-reported or marked complete.</p><p>Only concepts with a recorded signal are included. Career requirements are not mixed into this view.</p>';
    layout=conceptNodes;
  }
  function renderPersonalConceptDetail(id){
    const map=conceptMap(),c=map.get(id),ev=evidence();if(!c)return;
    const st=status(id,ev),label=st==="checked"?"Practice check passed":"Self-reported / marked complete";
    const technologies=personalEvidence().skills.filter(name=>conceptsForSkill(name).some(x=>x.concept_id===id));
    const foundations=(c.prerequisite_ids||[]).map(x=>map.get(x)).filter(x=>x&&ev.known.has(x.concept_id));
    $("#kg-detail").innerHTML='<div class="kg-detail-top"><div><span class="card-kicker">RECORDED LEARNING CONCEPT</span><h3>'+esc(c.name)+'</h3><p>'+esc(c.description||"A learning concept in your recorded profile.")+'</p></div><span class="kg-status '+st+'">'+esc(label)+'</span></div><div class="kg-detail-tags"><span>'+esc(c.domain)+'</span><span>'+esc(c.level)+'</span><span>In your personal map</span></div><div class="kg-detail-section"><h4>Technologies you have declared</h4>'+(technologies.length?'<div class="kg-chip-list">'+technologies.map(x=>'<button type="button" data-kg-open-skill="'+esc(x)+'">'+esc(x)+'</button>').join("")+'</div>':'<p class="kg-muted">No directly mapped technology is in your declared stack yet.</p>')+'</div><div class="kg-detail-section"><h4>Foundations you have also recorded</h4>'+(foundations.length?'<div class="kg-chip-list">'+foundations.map(x=>'<span>'+esc(x.name)+'</span>').join("")+'</div>':'<p class="kg-muted">No prerequisite concept in this map has been recorded yet.</p>')+'</div><p class="kg-detail-note">This entry reflects a passed short practice check or a self-reported/completed topic. It is not a formal proficiency certification.</p>';
    $("#kg-insight-content").innerHTML='<div class="kg-insight-stat"><b>'+technologies.length+'</b><span>declared technologies mapped to this concept</span></div><p>'+esc(c.name)+' appears here because you have recorded learning evidence for it.</p><p>Only your recorded profile is shown in the personal map.</p>';
  }
  function renderPersonalEmptyDetail(data){
    $("#kg-detail").innerHTML='<div class="kg-detail-empty"><span class="kg-detail-symbol">◎</span><h3>Your recorded skills</h3><p>Select a technology or recorded learning concept in the graph to inspect its connections. Add more in Skill Studio or Skill Checks.</p></div>';
  }
  function selectPersonalConcept(id){
    if(!conceptMap().has(id))return;
    selectedId=id;selectedSkill="";renderPersonalGraph();renderPersonalConceptDetail(id);
  }

  const careerLabel=id=>paths.find(p=>p.id===id)?.label||id;
  function careerFromProfile(){const p=read(PROFILE);return String(p.career||paths[0]?.id||"ai");}
  function scopedIds(career){
    if(career==="all")return new Set(graph.concepts.map(c=>c.concept_id));
    const map=conceptMap(), ids=new Set();
    function add(id){if(ids.has(id)||!map.has(id))return;ids.add(id);(map.get(id).prerequisite_ids||[]).forEach(add);}
    graph.career_concepts.filter(x=>x.career_id===career).forEach(x=>add(x.concept_id));
    return ids;
  }
  function ancestors(id){
    const map=conceptMap(), out=new Set();
    function visit(x){(map.get(x)?.prerequisite_ids||[]).forEach(p=>{if(!out.has(p)){out.add(p);visit(p);}});}
    visit(id);return out;
  }
  function descendants(id){
    const out=new Set(), queue=[id];
    while(queue.length){const current=queue.shift();graph.concepts.forEach(c=>{if((c.prerequisite_ids||[]).includes(current)&&!out.has(c.concept_id)){out.add(c.concept_id);queue.push(c.concept_id);}});}
    return out;
  }
  function depth(id,map,memo=new Map()){
    if(memo.has(id))return memo.get(id);
    const c=map.get(id);if(!c)return 0;
    const d=(c.prerequisite_ids||[]).length?1+Math.max(...c.prerequisite_ids.map(x=>depth(x,map,memo))):0;
    memo.set(id,d);return d;
  }
  function makeRoute(target){
    const map=conceptMap(), ev=evidence(), required=ancestors(target);required.add(target);
    return [...required].filter(id=>!ev.known.has(id)).sort((a,b)=>depth(a,map)-depth(b,map)||map.get(a).name.localeCompare(map.get(b).name));
  }
  function status(id,ev){return ev.passed.has(id)?"checked":ev.declared.has(id)?"declared":"untracked";}
  function buildLayout(ids){
    const map=conceptMap(),memo=new Map(),groups=new Map();
    ids.forEach(id=>{const d=depth(id,map,memo);if(!groups.has(d))groups.set(d,[]);groups.get(d).push(map.get(id));});
    const maxCount=Math.max(1,...[...groups.values()].map(x=>x.length));
    const height=Math.max(650,maxCount*70+120),width=Math.max(1100,(Math.max(0,...groups.keys())+1)*250+130),nodes=[];
    for(const [d,items] of groups){items.sort((a,b)=>a.name.localeCompare(b.name));items.forEach((c,i)=>nodes.push({...c,x:75+d*250,y:75+(height-150)*(i+1)/(items.length+1)}));}
    const byId=new Map(nodes.map(n=>[n.concept_id,n]));
    const edges=[];nodes.forEach(n=>(n.prerequisite_ids||[]).forEach(id=>{if(byId.has(id))edges.push({from:byId.get(id),to:n});}));
    return {nodes,edges,width,height};
  }
  function currentFocusIds(all){
    if(mode==="all")return new Set(all.nodes.map(n=>n.concept_id));
    if(mode==="route")return routeTarget?new Set([...ancestors(routeTarget),routeTarget]):new Set(routeIds);
    if(!selectedId)return new Set(all.nodes.map(n=>n.concept_id));
    const focus=mode==="prerequisites"?ancestors(selectedId):descendants(selectedId);
    focus.add(selectedId);return focus;
  }
  function renderGraph(){
    if(!graph)return;
    if(mode==="personal"){renderPersonalGraph();return;}
    const career=$("#kg-career").value, domain=$("#kg-domain").value, query=$("#kg-search").value.trim().toLowerCase();
    const all=buildLayout(scopedIds(career)), ev=evidence(), focus=currentFocusIds(all);
    layout=all.nodes;
    const matches=new Set(all.nodes.filter(n=>(domain==="all"||n.domain===domain)&&(!query||(n.name+" "+n.description+" "+n.domain).toLowerCase().includes(query))&&focus.has(n.concept_id)).map(n=>n.concept_id));
    visible=all.nodes.filter(n=>matches.has(n.concept_id));
    const visibleIds=new Set(visible.map(n=>n.concept_id));
    const selectedAnc=selectedId?ancestors(selectedId):new Set(),selectedDesc=selectedId?descendants(selectedId):new Set();
    const routeSet=routeTarget?new Set([...ancestors(routeTarget),routeTarget]):new Set(routeIds);
    const edges=all.edges.filter(e=>visibleIds.has(e.from.concept_id)&&visibleIds.has(e.to.concept_id));
    const edgeMarkup=edges.map(e=>{
      const hot=selectedId&&(e.from.concept_id===selectedId||e.to.concept_id===selectedId||selectedAnc.has(e.from.concept_id)&&selectedDesc.has(e.to.concept_id))||routeSet.has(e.from.concept_id)&&routeSet.has(e.to.concept_id);
      return '<path class="kg-edge'+(hot?' hot':'')+'" d="M '+(e.from.x+10)+' '+e.from.y+' C '+(e.from.x+105)+' '+e.from.y+', '+(e.to.x-105)+' '+e.to.y+', '+(e.to.x-12)+' '+e.to.y+'"/>';
    }).join("");
    const nodesMarkup=visible.map(n=>{
      const st=status(n.concept_id,ev),sel=selectedId===n.concept_id, onRoute=routeSet.has(n.concept_id);
      const related=sel||selectedAnc.has(n.concept_id)||selectedDesc.has(n.concept_id)||onRoute;
      const faded=selectedId&&!related;
      const label=n.name.length>28?n.name.slice(0,26)+"…":n.name;
      return '<g class="kg-node '+esc(n.level)+' '+st+(sel?' selected':'')+(faded?' faded':'')+(onRoute?' on-route':'')+'" data-kg-node="'+esc(n.concept_id)+'" tabindex="0" role="button" aria-label="'+esc(n.name+', '+n.level+', '+st)+'">'+
        '<circle class="kg-node-halo" cx="'+n.x+'" cy="'+n.y+'" r="'+(sel?19:15)+'"/><circle class="kg-node-core" cx="'+n.x+'" cy="'+n.y+'" r="'+(sel?9:7)+'"/>'+
        (onRoute?'<circle class="kg-route-ring" cx="'+n.x+'" cy="'+n.y+'" r="23"/>':"")+
        '<text x="'+(n.x+22)+'" y="'+(n.y+4)+'">'+esc(label)+'</text><title>'+esc(n.name)+' · '+esc(n.domain)+' · '+esc(n.level)+'</title></g>';
    }).join("");
    const columns=[...new Set(visible.map(n=>n.x))].map((x,i)=>'<text class="kg-column-label" x="'+x+'" y="27">PREREQUISITE LEVEL '+(i+1)+'</text>').join("");
    const w=Math.round(all.width*zoom),h=Math.round(all.height*zoom);
    $("#kg-canvas").style.width=w+"px";$("#kg-canvas").style.height=h+"px";
    $("#kg-canvas").innerHTML='<svg class="kg-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+all.width+' '+all.height+'" width="'+w+'" height="'+h+'" role="img" aria-label="Interactive prerequisite knowledge graph"><defs><marker id="kg-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#568f96"/></marker></defs><g class="kg-columns">'+columns+'</g><g class="kg-edges">'+edgeMarkup+'</g><g class="kg-nodes">'+nodesMarkup+'</g></svg>';
    $("#kg-zoom-label").textContent=Math.round(zoom*100)+"%";
    const passed=visible.filter(n=>ev.passed.has(n.concept_id)).length,skills=Array.isArray(read(PROFILE).technicalSkills)?read(PROFILE).technicalSkills.length:0;
    $("#kg-metrics").innerHTML='<div><strong>'+graph.concepts.length+'</strong><span>Curriculum concepts</span></div><div><strong>'+graph.prerequisites.length+'</strong><span>Prerequisite links</span></div><div><strong>'+skills+'</strong><span>Your declared skills</span></div><div><strong>'+passed+'</strong><span>Practice checks passed</span></div>';
    $("#kg-visible-count").textContent=visible.length+" concepts · "+edges.length+" visible connections";
    const currentSkills=Array.isArray(read(PROFILE).technicalSkills)?read(PROFILE).technicalSkills:[];
    if(selectedSkill&&currentSkills.includes(selectedSkill))renderSkillDetail(selectedSkill);
    else if(selectedSkill){selectedSkill="";}
    else if(selectedId&&visibleIds.has(selectedId))renderDetail(selectedId);
    else if(selectedId&&mode!=="prerequisites"&&mode!=="unlocks"&&mode!=="route"){selectedId="";renderDetail("");}
  }
  function renderRoute(){
    const mount=$("#kg-route-result"),map=conceptMap(),ev=evidence();
    if(!routeTarget){mount.innerHTML='<div class="kg-route-empty">Choose a target concept to generate a prerequisite-aware learning route.</div>';return;}
    const target=map.get(routeTarget),full=[...ancestors(routeTarget),routeTarget],known=full.filter(id=>ev.known.has(id)).length;
    if(!routeIds.length){mount.innerHTML='<div class="kg-route-success"><strong>You are already there.</strong><span>All concepts in this recommended prerequisite chain have a recorded learning signal for <b>'+esc(target.name)+'</b>. This is not a mastery certification.</span></div>';return;}
    mount.innerHTML='<div class="kg-route-summary"><div><strong>'+routeIds.length+'</strong><span>concepts to explore</span></div><div><strong>'+known+'/'+full.length+'</strong><span>already recorded</span></div><div><strong>'+esc(target.name)+'</strong><span>your destination</span></div></div><div class="kg-route-list">'+routeIds.map((id,i)=>{const c=map.get(id),st=status(id,ev);return '<button type="button" class="kg-route-step '+st+'" data-kg-route="'+esc(id)+'"><span class="kg-route-number">'+(i+1)+'</span><span class="kg-route-step-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.domain)+' · '+esc(c.level)+'</small></span><span class="kg-route-state">'+(st==="checked"?"✓":st==="declared"?"~":"↗")+'</span></button>';}).join("")+'</div><p class="kg-route-footnote">Order follows the curated prerequisite depth. Self-reported concepts are treated as known for route planning but remain unassessed.</p>';
  }
  function renderDetail(id){
    const mount=$("#kg-detail");if(!id){mount.innerHTML='<div class="kg-detail-empty"><span class="kg-detail-symbol">◎</span><h3>Select a concept</h3><p>Inspect its foundations, unlocks, career connections and suggested practical work.</p></div>';return;}
    const map=conceptMap(),c=map.get(id),ev=evidence();if(!c)return;
    const pre=(c.prerequisite_ids||[]).map(x=>map.get(x)).filter(Boolean),next=graph.concepts.filter(x=>(x.prerequisite_ids||[]).includes(id));
    const careers=[...new Set(graph.career_concepts.filter(x=>x.concept_id===id).map(x=>x.career_id))];
    const topicIds=new Set(graph.topic_concepts.filter(x=>x.concept_id===id).map(x=>x.topic_id)),resources=[];
    paths.forEach(p=>p.topics.forEach(t=>{if(topicIds.has(t.id)&&t.resource&&/^https:\/\//i.test(t.resource))resources.push(t);}));
    const st=status(id,ev),stText=st==="checked"?"Practice check passed":st==="declared"?"Self-reported · not assessed":"Not yet recorded";
    const fullAnc=ancestors(id), knownAnc=[...fullAnc].filter(x=>ev.known.has(x)).length;
    mount.innerHTML='<div class="kg-detail-top"><div><span class="card-kicker">CONCEPT INTELLIGENCE</span><h3>'+esc(c.name)+'</h3><p>'+esc(c.description||"A concept in the WhatNext curriculum.")+'</p></div><span class="kg-status '+st+'">'+esc(stText)+'</span></div>'+
      '<div class="kg-detail-tags"><span>'+esc(c.domain)+'</span><span>'+esc(c.level)+'</span><span>'+careers.length+' career paths</span></div>'+
      '<div class="kg-detail-actions"><button type="button" data-kg-focus="prerequisites">Explore foundations</button><button type="button" data-kg-focus="unlocks">See what it unlocks</button><button type="button" data-kg-target="'+esc(id)+'">Build route to this</button></div>'+
      '<div class="kg-detail-progress"><div><span>Recorded foundations</span><b>'+knownAnc+'/'+fullAnc.size+'</b></div><div class="kg-progress-track"><i style="width:'+(fullAnc.size?knownAnc/fullAnc.size*100:100)+'%"></i></div></div>'+
      '<div class="kg-detail-section"><h4>Recommended foundations <small>'+pre.length+'</small></h4>'+(pre.length?'<div class="kg-chip-list">'+pre.map(x=>'<button type="button" data-kg-open="'+esc(x.concept_id)+'">'+esc(x.name)+' ↗</button>').join("")+'</div>':'<p class="kg-muted">This is a foundation concept in the current graph.</p>')+'</div>'+
      '<div class="kg-detail-section"><h4>What this can unlock <small>'+next.length+'</small></h4>'+(next.length?'<div class="kg-chip-list">'+next.map(x=>'<button type="button" data-kg-open="'+esc(x.concept_id)+'">'+esc(x.name)+' ↗</button>').join("")+'</div>':'<p class="kg-muted">No downstream concepts are currently mapped.</p>')+'</div>'+
      '<div class="kg-detail-section"><h4>Career connections</h4><div class="kg-chip-list">'+(careers.length?careers.map(x=>'<span>'+esc(careerLabel(x))+'</span>').join(""):'<span>Shared foundation</span>')+'</div></div>'+
      '<div class="kg-detail-section"><h4>Try demonstrating it</h4><p>'+esc(c.demonstration_task||"Explore this concept with a practical exercise.")+'</p></div>'+
      '<div class="kg-detail-section"><h4>Mapped learning resources</h4>'+(resources.length?resources.slice(0,5).map(t=>'<a href="'+esc(t.resource)+'" target="_blank" rel="noopener noreferrer">'+esc(t.title)+' ↗</a>').join(""):'<p class="kg-muted">No mapped resource is attached yet.</p>')+'</div>'+
      '<p class="kg-detail-note">Relationships are editorial curriculum suggestions. A local practice-check signal is not proof of professional proficiency.</p>';
    const shared=careers.length>1?c.name+" appears in "+careers.length+" career pathways, making it a shared foundation.":c.name+" currently maps to "+(careers[0]?careerLabel(careers[0]):"the shared curriculum")+".";
    const insight=$("#kg-insight-content");insight.innerHTML='<div class="kg-insight-stat"><b>'+fullAnc.size+'</b><span>transitive prerequisite concepts</span></div><p>'+esc(shared)+'</p><p>'+next.length+' directly connected concepts build on this topic.</p>';
  }
  function selectNode(id){
    if(!conceptMap().has(id))return;
    if(!visible.some(n=>n.concept_id===id)){$("#kg-career").value="all";$("#kg-domain").value="all";$("#kg-search").value="";}
    selectedId=id;selectedSkill="";mode="all";updateModeButtons();renderGraph();renderDetail(id);
    const node=$("#kg-canvas").querySelector('[data-kg-node="'+CSS.escape(id)+'"]');
    if(node){const wrap=$("#kg-canvas-wrap");wrap.scrollTo({left:Math.max(0,node.getBBox().x*zoom-wrap.clientWidth/2),top:Math.max(0,node.getBBox().y*zoom-wrap.clientHeight/2),behavior:"smooth"});}
  }
  function updateModeButtons(){document.querySelectorAll("[data-kg-mode]").forEach(b=>{const active=b.dataset.kgMode===mode;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});const personal=mode==="personal";$("#kg-planner").classList.toggle("kg-mode-hidden",personal);document.querySelectorAll(".kg-career-filter,.kg-domain-filter").forEach(el=>el.classList.toggle("kg-mode-hidden",personal));const label=$(".kg-search-label");if(label)label.firstChild.textContent=personal?"SEARCH MY SKILLS":"SEARCH THE GRAPH";$(".kg-filters").classList.toggle("personal-view",personal);$("#kg-search").placeholder=personal?"Search your technologies and learned concepts…":"Try Python, statistics, cloud…";}
  function setZoom(value,center){
    const wrap=$("#kg-canvas-wrap"),old=zoom;zoom=Math.max(.45,Math.min(1.5,value));
    const cx=wrap.scrollLeft+wrap.clientWidth/2,cy=wrap.scrollTop+wrap.clientHeight/2;
    renderGraph();
    if(center)wrap.scrollTo({left:cx*zoom/old-wrap.clientWidth/2,top:cy*zoom/old-wrap.clientHeight/2});
  }
  function init(){
    const career=$("#kg-career"),domain=$("#kg-domain"),target=$("#kg-target");
    career.innerHTML='<option value="current">My current destination</option><option value="all">All career paths</option>'+paths.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+'</option>').join("");
    domain.innerHTML='<option value="all">All domains</option>'+[...new Set(graph.concepts.map(c=>c.domain))].sort().map(d=>'<option value="'+esc(d)+'">'+esc(d.replace(/-/g," "))+'</option>').join("");
    target.innerHTML='<option value="">Choose a concept to unlock…</option>'+graph.concepts.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>'<option value="'+esc(c.concept_id)+'">'+esc(c.name)+' · '+esc(c.domain)+'</option>').join("");
    career.value="current";mode="personal";updateModeButtons();
    career.addEventListener("change",()=>{selectedId="";renderGraph();renderDetail("");});
    domain.addEventListener("change",renderGraph);$("#kg-search").addEventListener("input",renderGraph);
    $("#kg-build-route").addEventListener("click",()=>{
      const id=target.value;if(!id)return;
      routeTarget=id;routeIds=makeRoute(id);selectedId=id;mode="route";
      career.value="all";domain.value="all";$("#kg-search").value="";
      updateModeButtons();renderRoute();renderGraph();renderDetail(id);
    });
    document.querySelectorAll("[data-kg-mode]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.kgMode;selectedId="";selectedSkill="";updateModeButtons();renderGraph();if(mode==="personal")renderPersonalEmptyDetail(personalEvidence());else renderDetail("");}));
    $("#kg-zoom-in").addEventListener("click",()=>setZoom(zoom+.15,true));
    $("#kg-zoom-out").addEventListener("click",()=>setZoom(zoom-.15,true));
    $("#kg-fit").addEventListener("click",()=>{zoom=Math.max(.45,Math.min(1,($("#kg-canvas-wrap").clientWidth-35)/Math.max(1100,layout.reduce((m,n)=>Math.max(m,n.x),0)+300)));$("#kg-canvas-wrap").scrollTo({left:0,top:0,behavior:"smooth"});renderGraph();});
    $("#kg-reset").addEventListener("click",()=>{selectedId="";selectedSkill="";mode="personal";zoom=1;routeIds=[];routeTarget="";career.value="current";domain.value="all";target.value="";$("#kg-search").value="";updateModeButtons();renderRoute();renderGraph();renderPersonalEmptyDetail(personalEvidence());$("#kg-insight-content").textContent="Select a node to inspect your recorded skills.";});
    $("#kg-canvas").addEventListener("click",e=>{const skill=e.target.closest("[data-kg-personal-skill]"),concept=e.target.closest("[data-kg-personal-concept]"),n=e.target.closest("[data-kg-node]");if(skill){selectedSkill=skill.dataset.kgPersonalSkill;selectedId="";renderPersonalGraph();}else if(concept)selectPersonalConcept(concept.dataset.kgPersonalConcept);else if(n)selectNode(n.dataset.kgNode);});
    $("#kg-canvas").addEventListener("keydown",e=>{const skill=e.target.closest("[data-kg-personal-skill]"),concept=e.target.closest("[data-kg-personal-concept]"),n=e.target.closest("[data-kg-node]");if((skill||concept||n)&&(e.key==="Enter"||e.key===" ")){e.preventDefault();if(skill){selectedSkill=skill.dataset.kgPersonalSkill;selectedId="";renderPersonalGraph();}else if(concept)selectPersonalConcept(concept.dataset.kgPersonalConcept);else selectNode(n.dataset.kgNode);}});
    $("#kg-detail").addEventListener("click",e=>{
      const openSkill=e.target.closest("[data-kg-open-skill]"),open=e.target.closest("[data-kg-open]"),focus=e.target.closest("[data-kg-focus]"),to=e.target.closest("[data-kg-target]");
      if(openSkill){selectedSkill=openSkill.dataset.kgOpenSkill;selectedId="";mode="personal";updateModeButtons();renderGraph();return;}
      if(open)selectNode(open.dataset.kgOpen);
      if(focus){mode=focus.dataset.kgFocus;updateModeButtons();renderGraph();}
      if(to){target.value=to.dataset.kgTarget;$("#kg-build-route").click();$("#kg-route-result").scrollIntoView({behavior:"smooth",block:"nearest"});}
    });
    $("#kg-route-result").addEventListener("click",e=>{const b=e.target.closest("[data-kg-route]");if(b)selectNode(b.dataset.kgRoute);});
    const wrap=$("#kg-canvas-wrap");
    wrap.addEventListener("pointerdown",e=>{if(e.target.closest("[data-kg-node],[data-kg-personal-skill],[data-kg-personal-concept]"))return;drag={x:e.clientX,y:e.clientY,left:wrap.scrollLeft,top:wrap.scrollTop};wrap.classList.add("dragging");});
    window.addEventListener("pointermove",e=>{if(!drag)return;wrap.scrollLeft=drag.left-(e.clientX-drag.x);wrap.scrollTop=drag.top-(e.clientY-drag.y);});
    window.addEventListener("pointerup",()=>{drag=null;wrap.classList.remove("dragging");});
    const view=$("#view-knowledge-graph");
    if(typeof MutationObserver!=="undefined")new MutationObserver(()=>{if(view.classList.contains("active")){career.value="current";mode="personal";selectedId="";selectedSkill="";updateModeButtons();renderGraph();}}).observe(view,{attributes:true,attributeFilter:["class"]});
    renderRoute();updateModeButtons();renderGraph();
  }
  async function start(){
    try{
      const [g,p,t]=await Promise.all([fetch("data/learning_v2/graph.json").then(r=>{if(!r.ok)throw Error("Graph data unavailable");return r.json();}),fetch("data/paths.json").then(r=>{if(!r.ok)throw Error("Career pathways unavailable");return r.json();}),fetch("data/skill_taxonomy.json").then(r=>r.ok?r.json():null)]);
      if(!Array.isArray(g.concepts)||!Array.isArray(g.prerequisites)||!Array.isArray(g.career_concepts)||!Array.isArray(p))throw Error("Unexpected graph data structure.");
      graph=g;paths=p;taxonomy=t&&Array.isArray(t.terms)?t:null;init();
    }catch(e){$("#kg-canvas").innerHTML='<p class="quiet-state">The knowledge graph could not load: '+esc(e.message)+'</p>';}
  }
  root.WhatNextKnowledgeGraph={refresh:renderGraph,select:selectNode,buildRoute:id=>{if(conceptMap().has(id)){routeTarget=id;routeIds=makeRoute(id);renderRoute();}}};
  document.addEventListener("DOMContentLoaded",start);
})(window);
