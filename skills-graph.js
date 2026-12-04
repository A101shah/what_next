/* WhatNext Skills Hub — Obsidian-inspired personal skill graph. */
(function(root){
  "use strict";
  const PROFILE="whatnext:profile:v1";
  const EVIDENCE="whatnext:learning:evidence:v1";
  const $=s=>document.querySelector(s);
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const norm=v=>String(v||"").toLowerCase().replace(/[^a-z0-9+#.]+/g," ").replace(/ +/g," ").trim();
  let graph=null,taxonomy=null,model={nodes:[],edges:[]},selected="",query="",view="all",scale=1,offset={x:0,y:0},drag=null,canvas=null,ctx=null,width=0,height=0,dpr=1,fingerprint="";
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
    "power bi":["data-visualization","interactive-dashboards","kpi-dashboards"],
    linux:["linux-shell","linux-permissions","containers-basics"],
    terraform:["infra-as-code","cloud-architecture","deployment-strategies"],
    "jupyter notebook":["python-basics","pandas-basics","numpy-arrays","eda"],
    tableau:["data-visualization","interactive-dashboards","data-storytelling"],
    excel:["spreadsheet-basics","spreadsheet-formulas"],
    matplotlib:["data-visualization"],seaborn:["data-visualization"],
    xgboost:["ensemble-methods","model-metrics"],
    figma:["requirements-gathering","product-communication"],
    "express.js":["api-design","api-validation","app-deployment"]
  };
  function read(key){try{const v=JSON.parse(localStorage.getItem(key)||"null");return v&&typeof v==="object"?v:{};}catch(_){return {};}}
  function categoryFor(name){
    const key=norm(name);
    for(const t of taxonomy?.terms||[])if([t.name,...(t.aliases||[])].some(x=>norm(x)===key))return t.category;
    return "other";
  }
  function categoryLabel(id){return (taxonomy?.categories||[]).find(x=>x.id===id)?.label||"Other skills";}
  function canonical(name){
    const key=norm(name);
    return (taxonomy?.terms||[]).find(t=>[t.name,...(t.aliases||[])].some(x=>norm(x)===key))?.name||name;
  }
  function getEvidence(profile){
    const saved=read(EVIDENCE),valid=new Set((graph?.concepts||[]).map(c=>c.concept_id));
    const passed=new Set(Object.entries(saved.assessmentResults||{}).filter(([id,v])=>valid.has(id)&&v?.passed===true).map(([id])=>id));
    const declared=new Set((Array.isArray(saved.selfReportedConcepts)?saved.selfReportedConcepts:[]).filter(id=>valid.has(id)&&!passed.has(id)));
    const completed=new Set(Array.isArray(profile.completed)?profile.completed:[]);
    (graph.topic_concepts||[]).forEach(link=>{if(completed.has(link.topic_id)&&valid.has(link.concept_id)&&!passed.has(link.concept_id))declared.add(link.concept_id);});
    return {passed,declared,known:new Set([...passed,...declared])};
  }
  function relatedConcepts(name){
    const key=norm(canonical(name)),ids=skillConceptMap[key]||[];
    const known=getEvidence(read(PROFILE)).known,map=new Map(graph.concepts.map(c=>[c.concept_id,c]));
    return ids.filter(id=>known.has(id)).map(id=>map.get(id)).filter(Boolean);
  }
  function makeModel(){
    const profile=read(PROFILE),evidence=getEvidence(profile),skills=[...new Set((Array.isArray(profile.technicalSkills)?profile.technicalSkills:[]).filter(x=>typeof x==="string"&&x.trim()).map(canonical))];
    const concepts=graph.concepts.filter(c=>evidence.known.has(c.concept_id));
    const nodes=[],edges=[],byId=new Map();
    const addNode=n=>{nodes.push(n);byId.set(n.id,n);return n;};
    const counts=new Map();
    skills.forEach(name=>{const cat=categoryFor(name);counts.set(cat,(counts.get(cat)||0)+1);});
    const activeCats=[...counts.keys()];
    activeCats.forEach((cat,i)=>{
      const angle=-Math.PI/2+(Math.PI*2*i/Math.max(1,activeCats.length));
      addNode({id:"group:"+cat,type:"group",label:categoryLabel(cat),category:cat,x:0,y:0,vx:0,vy:0,angle,degree:counts.get(cat)});
    });
    skills.forEach((name,i)=>{
      const cat=categoryFor(name),id="skill:"+norm(name);
      const node=addNode({id,type:"skill",label:name,category:cat,status:"declared",x:0,y:0,vx:0,vy:0,degree:0});
      edges.push({source:"group:"+cat,target:id,type:"category"});
    });
    concepts.forEach(c=>{
      const status=evidence.passed.has(c.concept_id)?"passed":"completed";
      addNode({id:"concept:"+c.concept_id,type:"concept",label:c.name,category:c.domain,status,conceptId:c.concept_id,x:0,y:0,vx:0,vy:0,degree:0,description:c.description||""});
    });
    skills.forEach(name=>{
      const source="skill:"+norm(name);
      relatedConcepts(name).forEach(c=>{
        const target="concept:"+c.concept_id;
        if(byId.has(target))edges.push({source,target,type:"skill"});
      });
    });
    concepts.forEach(c=>(c.prerequisite_ids||[]).forEach(id=>{
      const source="concept:"+id,target="concept:"+c.concept_id;
      if(byId.has(source)&&byId.has(target))edges.push({source,target,type:"prerequisite"});
    }));
    edges.forEach(e=>{const a=byId.get(e.source),b=byId.get(e.target);if(a&&b){a.degree++;b.degree++;}});
    const seed=(str)=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967295;};
    const groups=nodes.filter(n=>n.type==="group");
    const cx=width/2,cy=height/2,orbit=Math.min(width,height)*.31;
    groups.forEach(n=>{n.anchorX=cx+Math.cos(n.angle)*orbit;n.anchorY=cy+Math.sin(n.angle)*orbit;n.x=n.anchorX;n.y=n.anchorY;});
    nodes.filter(n=>n.type==="skill").forEach(n=>{const g=byId.get("group:"+n.category),a=seed(n.id)*Math.PI*2,r=45+seed(n.label)*58;n.x=g.anchorX+Math.cos(a)*r;n.y=g.anchorY+Math.sin(a)*r;});
    nodes.filter(n=>n.type==="concept").forEach(n=>{
      const related=skills.filter(skill=>(skillConceptMap[norm(canonical(skill))]||[]).includes(n.conceptId));
      const anchors=related.map(skill=>byId.get("skill:"+norm(skill))).filter(Boolean);
      const base=anchors.length?anchors.reduce((p,x)=>({x:p.x+x.x/anchors.length,y:p.y+x.y/anchors.length}),{x:0,y:0}):{x:cx,y:cy};
      const a=seed(n.id)*Math.PI*2,r=65+seed(n.label)*75;n.x=base.x+Math.cos(a)*r;n.y=base.y+Math.sin(a)*r;
      if(anchors.length)n.anchorSkillIds=anchors.map(x=>x.id);
    });
    model={nodes,edges,skills,concepts,evidence};
    fingerprint=JSON.stringify({skills,completed:profile.completed||[],passed:[...evidence.passed],declared:[...evidence.declared]});
    simulate();
    syncAccessible();
    return model;
  }
  function simulate(){
    const nodes=model.nodes,edges=model.edges,byId=new Map(nodes.map(n=>[n.id,n]));
    if(!nodes.length)return;
    const iterations=Math.min(260,150+nodes.length);
    for(let step=0;step<iterations;step++){
      nodes.forEach(n=>{n.fx=0;n.fy=0;});
      for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i],b=nodes[j],dx=a.x-b.x,dy=a.y-b.y,d2=Math.max(100,dx*dx+dy*dy),d=Math.sqrt(d2),force=1850/d2;
        const fx=dx/d*force,fy=dy/d*force;a.fx+=fx;a.fy+=fy;b.fx-=fx;b.fy-=fy;
      }
      edges.forEach(e=>{
        const a=byId.get(e.source),b=byId.get(e.target);if(!a||!b)return;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy));
        const rest=e.type==="category"?95:e.type==="skill"?145:105;
        const strength=e.type==="category"?.018:.009,force=(d-rest)*strength;
        const fx=dx/d*force,fy=dy/d*force;
        a.fx+=fx;a.fy+=fy;b.fx-=fx;b.fy-=fy;
      });
      nodes.forEach(n=>{
        if(n.type==="group"){
          n.fx+=(n.anchorX-n.x)*.045;n.fy+=(n.anchorY-n.y)*.045;
        }else{
          const anchor=n.type==="skill"?byId.get("group:"+n.category):null;
          if(anchor){n.fx+=(anchor.x-n.x)*.0016;n.fy+=(anchor.y-n.y)*.0016;}
          n.fx+=(width/2-n.x)*.00022;n.fy+=(height/2-n.y)*.00022;
        }
        n.vx=(n.vx+n.fx)*.78;n.vy=(n.vy+n.fy)*.78;
        n.x=Math.max(24,Math.min(width-24,n.x+n.vx));n.y=Math.max(24,Math.min(height-24,n.y+n.vy));
      });
    }
    fitView();
  }
  function visibleNode(n){
    if(view==="skills"&&n.type==="concept")return false;
    if(view==="learning"&&n.type!=="concept")return false;
    if(query&&!norm(n.label).includes(norm(query)))return false;
    return true;
  }
  function syncAccessible(){
    const accessible=$("#skills-graph-accessible");
    if(accessible)accessible.innerHTML=model.nodes.filter(visibleNode).map(n=>'<button type="button" data-skill-graph-node="'+esc(n.id)+'">'+esc(n.label)+' · '+esc(n.type==="group"?"Skill family":n.type==="skill"?"Declared technology":n.status==="passed"?"Practice check passed":"Recorded learning")+'</button>').join("");
  }
  function resize(){
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect(),oldW=width,oldH=height;
    width=Math.max(320,Math.round(rect.width));height=Math.max(380,Math.round(rect.height));dpr=Math.min(2,root.devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
    if(oldW&&oldH&&model.nodes.length){model.nodes.forEach(n=>{n.x=n.x/oldW*width;n.y=n.y/oldH*height;if(n.anchorX!=null){n.anchorX=n.anchorX/oldW*width;n.anchorY=n.anchorY/oldH*height;}});}
    if(model.nodes.length)draw();
  }
  function fitView(){
    const nodes=model.nodes.filter(visibleNode);
    if(!nodes.length){scale=1;offset={x:0,y:0};return;}
    const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y),minX=Math.min(...xs)-70,maxX=Math.max(...xs)+70,minY=Math.min(...ys)-60,maxY=Math.max(...ys)+60;
    const spanX=Math.max(220,maxX-minX),spanY=Math.max(220,maxY-minY);
    scale=Math.max(.35,Math.min(1.35,Math.min((width-50)/spanX,(height-50)/spanY)));
    offset.x=(width-spanX*scale)/2-minX*scale;offset.y=(height-spanY*scale)/2-minY*scale;
    draw();
  }
  function screenPoint(x,y){return {x:x*scale+offset.x,y:y*scale+offset.y};}
  function draw(){
    if(!ctx)return;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle="#09111f";ctx.fillRect(0,0,width,height);
    ctx.save();ctx.strokeStyle="rgba(118,151,193,.075)";ctx.lineWidth=1;
    const step=26;for(let x=((offset.x% (step*scale))+step*scale)%(step*scale);x<width;x+=step*scale){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=((offset.y%(step*scale))+step*scale)%(step*scale);y<height;y+=step*scale){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    ctx.restore();
    ctx.save();ctx.translate(offset.x,offset.y);ctx.scale(scale,scale);
    const byId=new Map(model.nodes.map(n=>[n.id,n]));
    model.edges.forEach(e=>{
      const a=byId.get(e.source),b=byId.get(e.target);if(!a||!b||!visibleNode(a)||!visibleNode(b))return;
      const hot=selected===a.id||selected===b.id;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.strokeStyle=e.type==="skill"?(hot?"rgba(103,178,255,.82)":"rgba(89,148,210,.37)"):e.type==="prerequisite"?(hot?"rgba(100,221,172,.8)":"rgba(93,184,149,.28)"):(hot?"rgba(166,145,255,.62)":"rgba(115,123,169,.22)");
      ctx.lineWidth=(hot?2:1)*(1/Math.max(.55,scale));ctx.setLineDash(e.type==="prerequisite"?[5,6]:[]);ctx.stroke();ctx.setLineDash([]);
    });
    model.nodes.forEach(n=>{
      if(!visibleNode(n))return;
      const active=selected===n.id,dim=Boolean(query&&!norm(n.label).includes(norm(query))),p=dim?0.22:1;
      const r=(n.type==="group"?10:n.type==="skill"?7.5:6.5)+(active?3:0);
      const color=n.type==="group"?"#9b8cff":n.type==="skill"?"#67aaff":n.status==="passed"?"#67e3b0":"#70cda6";
      ctx.globalAlpha=p;
      ctx.beginPath();ctx.arc(n.x,n.y,r*2.5,0,Math.PI*2);ctx.fillStyle=color;ctx.globalAlpha=p*.11;ctx.fill();
      ctx.beginPath();ctx.arc(n.x,n.y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.globalAlpha=p;ctx.shadowColor=color;ctx.shadowBlur=active?20:10;ctx.fill();ctx.shadowBlur=0;
      ctx.lineWidth=active?2.2:1;ctx.strokeStyle=active?"#f4f8ff":"rgba(228,241,255,.68)";ctx.stroke();
      const showLabel=active||n.type==="group"||n.type==="skill"||scale>.88;
      if(showLabel){
        ctx.font=(n.type==="group"?"600 10px":"600 11px")+" -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif";
        ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle=active?"#ffffff":n.type==="group"?"#bdb5ff":"#dceaff";
        const label=n.label.length>28?n.label.slice(0,26)+"…":n.label;
        ctx.fillText(label,n.x+r+7,n.y);
      }
      ctx.globalAlpha=1;
    });
    ctx.restore();
    const info=$("#skills-graph-count");if(info){const skills=model.nodes.filter(n=>n.type==="skill").length,concepts=model.nodes.filter(n=>n.type==="concept").length;info.textContent=skills+" technologies · "+concepts+" recorded learning concepts · "+model.edges.length+" connections";}
    const empty=$("#skills-graph-empty");if(empty)empty.hidden=model.nodes.length>0;
  }
  function getHit(x,y){
    const wx=(x-offset.x)/scale,wy=(y-offset.y)/scale;
    return [...model.nodes].reverse().filter(visibleNode).find(n=>Math.hypot(n.x-wx,n.y-wy)<(n.type==="group"?14:12));
  }
  function describe(node){
    const box=$("#skills-graph-detail");if(!box)return;
    if(!node){box.innerHTML='<div class="skills-graph-detail-empty"><span>◎</span><h3>Select a node</h3><p>Click a technology, category cluster or recorded learning concept to inspect its connections.</p></div>';return;}
    const neighbours=model.edges.filter(e=>e.source===node.id||e.target===node.id).map(e=>model.nodes.find(n=>n.id===(e.source===node.id?e.target:e.source))).filter(Boolean);
    const related=neighbours.filter(n=>n.type!=="group");
    const status=node.type==="group"?"Skill family":node.type==="concept"?(node.status==="passed"?"Practice check passed":"Marked complete / self-reported"):"Self-reported";
    const kind=node.type==="group"?"Skill category":node.type==="skill"?"Your declared technology":"Recorded learning concept";
    const extra=node.type==="skill"?"Adding this technology records your self-reported experience; it does not certify proficiency.":node.type==="concept"?"This concept is included because you completed its mapped topic or passed its short practice check.": "This cluster groups technologies with a shared taxonomy category.";
    box.innerHTML='<div class="skills-graph-detail-top"><span class="skills-graph-kind">'+esc(kind)+'</span><span class="skills-graph-status '+(node.status||node.type)+'">'+esc(status)+'</span></div><h3>'+esc(node.label)+'</h3><p>'+esc(node.description||extra)+'</p><div class="skills-graph-neighbours"><strong>'+related.length+' connected item'+(related.length===1?"":"s")+'</strong><div>'+related.slice(0,12).map(n=>'<span>'+esc(n.label)+'</span>').join("")+'</div></div>'+(node.type==="skill"?'<p class="skills-graph-hint">To remove or edit this skill, use “My declared skills” below.</p>':"");
  }
  function select(node){
    selected=node?.id||"";describe(node);draw();
  }
  function zoomAt(next,x=width/2,y=height/2){
    const worldX=(x-offset.x)/scale,worldY=(y-offset.y)/scale;
    scale=Math.max(.35,Math.min(2.2,next));offset.x=x-worldX*scale;offset.y=y-worldY*scale;draw();
  }
  function onPointerDown(e){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,hit=getHit(x,y);
    canvas.setPointerCapture?.(e.pointerId);
    if(hit){select(hit);drag={kind:"node",node:hit};}
    else{drag={kind:"pan",x,y,ox:offset.x,oy:offset.y};}
  }
  function onPointerMove(e){
    if(!drag){const rect=canvas.getBoundingClientRect(),hit=getHit(e.clientX-rect.left,e.clientY-rect.top);canvas.style.cursor=hit?"pointer":"grab";return;}
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    if(drag.kind==="node"){drag.node.x=(x-offset.x)/scale;drag.node.y=(y-offset.y)/scale;draw();}
    else{offset.x=drag.ox+x-drag.x;offset.y=drag.oy+y-drag.y;draw();}
  }
  function onPointerUp(){drag=null;}
  function bind(){
    canvas=$("#skills-graph-canvas");if(!canvas)return;
    ctx=canvas.getContext("2d");
    canvas.addEventListener("pointerdown",onPointerDown);
    canvas.addEventListener("pointermove",onPointerMove);
    canvas.addEventListener("pointerup",onPointerUp);
    canvas.addEventListener("pointercancel",onPointerUp);
    canvas.addEventListener("wheel",e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoomAt(scale*(e.deltaY<0?1.1:.9),e.clientX-r.left,e.clientY-r.top);},{passive:false});
    $("#skills-graph-search")?.addEventListener("input",e=>{query=e.target.value.trim();syncAccessible();draw();});
    $("#skills-graph-view")?.addEventListener("change",e=>{view=e.target.value;if(selected&&!visibleNode(model.nodes.find(n=>n.id===selected)||{}))select(null);syncAccessible();draw();});
    $("#skills-graph-accessible")?.addEventListener("click",e=>{const button=e.target.closest("[data-skill-graph-node]");if(button)select(model.nodes.find(n=>n.id===button.dataset.skillGraphNode));});
    $("#skills-graph-zoom-in")?.addEventListener("click",()=>zoomAt(scale*1.18));
    $("#skills-graph-zoom-out")?.addEventListener("click",()=>zoomAt(scale/1.18));
    $("#skills-graph-fit")?.addEventListener("click",fitView);
    $("#skills-graph-reset")?.addEventListener("click",()=>{query="";view="all";$("#skills-graph-search").value="";$("#skills-graph-view").value="all";select(null);syncAccessible();fitView();});
    root.addEventListener("resize",()=>{const oldW=width,oldH=height;resize();if(oldW&&oldH)fitView();});
    root.addEventListener("storage",e=>{if(e.key===PROFILE||e.key===EVIDENCE)refresh(true);});
  }
  function refresh(force=false){
    if(!graph||!canvas)return;
    const profile=read(PROFILE),e=getEvidence(profile);
    const next=JSON.stringify({skills:profile.technicalSkills||[],completed:profile.completed||[],passed:[...e.passed],declared:[...e.declared]});
    if(!force&&next===fingerprint)return;
    const oldSelected=selected;
    makeModel();
    selected=model.nodes.find(n=>n.id===oldSelected)?.id||"";
    describe(model.nodes.find(n=>n.id===selected));
    draw();
  }
  async function start(){
    try{
      const [g,t]=await Promise.all([fetch("data/learning_v2/graph.json").then(r=>{if(!r.ok)throw Error("Learning graph unavailable");return r.json();}),fetch("data/skill_taxonomy.json").then(r=>r.ok?r.json():null)]);
      graph=g;taxonomy=t&&Array.isArray(t.terms)?t:null;
      bind();resize();refresh(true);
      const viewNode=$("#view-skills");
      if(typeof MutationObserver!=="undefined")new MutationObserver(()=>{if(viewNode.classList.contains("active")){resize();refresh(true);}}).observe(viewNode,{attributes:true,attributeFilter:["class"]});
    }catch(err){const mount=$("#skills-graph-detail");if(mount)mount.innerHTML='<p class="quiet-state">Your skill graph could not load: '+esc(err.message)+'</p>';}
  }
  root.WhatNextSkillGraph={refresh:()=>refresh(false),forceRefresh:()=>refresh(true),select,fit:fitView};
  document.addEventListener("DOMContentLoaded",start);
})(window);
