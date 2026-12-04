/* WhatNext — Knowledge Graph Intelligence Engine.
   Explainable, deterministic recommendations over curated graph data.
   Reads learner evidence and profile from this browser only; never uploads either. */
(function(root){
  "use strict";
  const EVIDENCE_KEY="whatnext:learning:evidence:v1", PROFILE_KEY="whatnext:profile:v1";
  const $=s=>document.querySelector(s);
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let graph=null,paths=[],selected="",ranked=[];
  function read(key){try{const v=JSON.parse(localStorage.getItem(key)||"null");return v&&typeof v==="object"?v:{};}catch(_){return {};}}
  function evidence(){
    const e=read(EVIDENCE_KEY),profile=read(PROFILE_KEY),map=new Map((graph?.concepts||[]).map(c=>[c.concept_id,c]));
    const passed=new Set(Object.entries(e.assessmentResults||{}).filter(([id,v])=>map.has(id)&&v?.passed===true).map(([id])=>id));
    const declared=new Set((Array.isArray(e.selfReportedConcepts)?e.selfReportedConcepts:[]).filter(id=>map.has(id)&&!passed.has(id)));
    // Profile topic checkboxes flow into the graph as self-reports, not assessment passes.
    const completedTopics=new Set(Array.isArray(profile.completed)?profile.completed:[]);
    (graph.topic_concepts||[]).forEach(link=>{if(completedTopics.has(link.topic_id)&&map.has(link.concept_id)&&!passed.has(link.concept_id))declared.add(link.concept_id);});
    return {passed,declared,known:new Set([...passed,...declared])};
  }
  const careerLabel=id=>paths.find(p=>p.id===id)?.label||id;
  function currentCareer(){const p=read(PROFILE_KEY);return paths.some(x=>x.id===p.career)?p.career:(paths[0]?.id||"");}
  function domainInterests(profile){
    const map={coding:["programming","engineering"],modeling:["ml","ai"],data:["data"],math:["math","data"],research:["communication","product","data"],engineering:["engineering","cloud"],design:["product","communication"],security:["security"]};
    const selectedInterests=new Set(Array.isArray(profile.interests)?profile.interests:[]);
    const domains=new Set();selectedInterests.forEach(k=>(map[k]||[]).forEach(v=>domains.add(v)));
    return domains;
  }
  function closureForCareer(career){
    const byId=new Map(graph.concepts.map(c=>[c.concept_id,c])),required=new Set(),visiting=new Set();
    function add(id){if(required.has(id))return;if(visiting.has(id))throw Error("The curriculum contains a prerequisite cycle.");const c=byId.get(id);if(!c)throw Error("Missing concept "+id);visiting.add(id);(c.prerequisite_ids||[]).forEach(add);visiting.delete(id);required.add(id);}
    graph.career_concepts.filter(x=>x.career_id===career).forEach(x=>add(x.concept_id));
    return {byId,required,focus:new Set(graph.career_concepts.filter(x=>x.career_id===career).map(x=>x.concept_id))};
  }
  function depth(id,byId,memo=new Map()){if(memo.has(id))return memo.get(id);const c=byId.get(id);const d=(c?.prerequisite_ids||[]).length?1+Math.max(...c.prerequisite_ids.map(x=>depth(x,byId,memo))):0;memo.set(id,d);return d;}
  function recommend(){
    const career=currentCareer(),profile=read(PROFILE_KEY),ev=evidence(),{byId,required,focus}=closureForCareer(career),interestDomains=domainInterests(profile);
    const remaining=[...required].filter(id=>!ev.known.has(id));
    const eligible=remaining.filter(id=>(byId.get(id).prerequisite_ids||[]).every(p=>ev.known.has(p)));
    const descendants=new Map();
    for(const id of required){let n=0;for(const other of required){if(other===id)continue;const seen=new Set(),stack=[...(byId.get(other).prerequisite_ids||[])];let found=false;while(stack.length){const x=stack.pop();if(x===id){found=true;break;}if(seen.has(x))continue;seen.add(x);stack.push(...(byId.get(x)?.prerequisite_ids||[]));}if(found)n++;}descendants.set(id,n);}
    const maxUnlock=Math.max(1,...eligible.map(id=>descendants.get(id)||0));
    ranked=eligible.map(id=>{
      const c=byId.get(id),prereqs=c.prerequisite_ids||[],unlocks=descendants.get(id)||0;
      const alignment=focus.has(id)?1:0.55;
      const interest=interestDomains.size?(interestDomains.has(c.domain)?1:0.25):0.5;
      const unlock=unlocks/maxUnlock;
      const readiness=prereqs.length?prereqs.reduce((sum,id)=>sum+(ev.passed.has(id)?1:0.72),0)/prereqs.length:0.82;
      const parts={career:alignment*25,unlock:unlock*25,interest:interest*15,readiness:readiness*35};
      const score=Object.values(parts).reduce((a,b)=>a+b,0);
      const reasons=[];
      reasons.push(focus.has(id)?"Directly mapped to your selected career":"A bridging prerequisite that supports your selected career");
      reasons.push(unlocks?("Unlocks "+unlocks+" downstream concept"+(unlocks===1?"":"s")):"A foundational step with no mapped downstream unlock in this pathway");
      reasons.push(interestDomains.size?(interestDomains.has(c.domain)?"Matches one of your saved interest areas":"Lower interest match based on your saved profile"):"Interest weighting is neutral until you add profile interests");
      if(prereqs.length)reasons.push("All "+prereqs.length+" prerequisite"+(prereqs.length===1?" is":"s are")+" recorded as complete");
      else reasons.push("No prerequisite concepts are required in the curated graph");
      return {id,name:c.name,domain:c.domain,level:c.level,score,parts,unlocks,prereqs,reasons,task:c.demonstration_task,focus:focus.has(id),depth:depth(id,byId)};
    }).sort((a,b)=>b.score-a.score||b.unlocks-a.unlocks||a.depth-b.depth||a.name.localeCompare(b.name));
    const blocked=remaining.length-eligible.length,knownCount=[...required].filter(id=>ev.known.has(id)).length;
    return {career,required,remaining,eligible,blocked,knownCount,ev};
  }
  function scoreRows(parts){return [["Career alignment",parts.career,25],["Unlock potential",parts.unlock,25],["Interest alignment",parts.interest,15],["Foundation readiness",parts.readiness,35]].map(([label,value,max])=>'<div class="ki-score-row"><span>'+label+'</span><b>'+Math.round(value)+' / '+max+'</b><div class="ki-score-track"><i style="width:'+Math.round(value/max*100)+'%"></i></div></div>').join("");}
  function explain(item){
    const box=$("#ki-explain");if(!box||!item)return;
    const names=new Map(graph.concepts.map(c=>[c.concept_id,c.name]));
    box.innerHTML='<span class="kg-step">WHY THIS RECOMMENDATION?</span><h4 class="ki-explain-title">'+esc(item.name)+'</h4><p>'+esc(item.domain+" · "+item.level+" · "+(item.focus?"Direct career concept":"Bridging foundation"))+'</p>'+scoreRows(item.parts)+
      '<div class="ki-explain-section"><strong>Why it appears here</strong><p>'+item.reasons.map(esc).join(" · ")+'</p></div>'+
      '<div class="ki-explain-section"><strong>Prerequisite evidence</strong><p>'+(item.prereqs.length?item.prereqs.map(id=>esc(names.get(id)||id)).join(", "):"No prerequisite concepts in the curated graph")+'</p></div>'+
      '<div class="ki-explain-section"><strong>Try demonstrating it</strong><p>'+esc(item.task||"Choose a practical exercise for this concept.")+'</p></div>'+
      '<div class="ki-explain-section"><strong>Interpretation</strong><p>Score is a normalized editorial priority (0–100), not a probability, skill level, employability score or learned model output.</p></div>';
  }
  function render(){
    if(!graph)return;
    const result=recommend(),overview=$("#ki-overview"),list=$("#ki-candidates"),label=$("#ki-ranking-label");
    if(label)label.textContent=careerLabel(result.career);
    if(overview)overview.innerHTML=[
      [result.knownCount,"Known concepts"],[result.remaining.length,"Career concepts left"],[result.eligible.length,"Ready to learn"],[result.blocked,"Currently blocked"]
    ].map(([n,t])=>'<div><strong>'+n+'</strong><span>'+t+'</span></div>').join("");
    if(!ranked.length){if(list)list.innerHTML='<div class="quiet-state">Everything in this pathway is currently marked complete. Try another career destination or review your existing evidence.</div>';selected="";explain(null);return;}
    if(!ranked.some(x=>x.id===selected))selected=ranked[0].id;
    if(list)list.innerHTML=ranked.slice(0,6).map((x,i)=>'<article class="ki-candidate '+(x.id===selected?"selected":"")+'"><span class="ki-rank">'+String(i+1).padStart(2,"0")+'</span><div class="ki-candidate-copy"><strong>'+esc(x.name)+'</strong><small>'+esc(x.domain+" · "+x.level+" · "+x.unlocks+" downstream unlocks · "+Math.round(x.score)+"/100 priority")+'</small></div><button type="button" data-ki-select="'+esc(x.id)+'">Why this? ↗</button></article>').join("");
    explain(ranked.find(x=>x.id===selected));
  }
  function init(){
    const mount=$("#kg-intelligence-engine");if(!mount)return;
    fetch("data/learning_v2/graph.json").then(r=>{if(!r.ok)throw Error("Curriculum graph could not be loaded.");return r.json();}).then(g=>{
      if(!Array.isArray(g.concepts)||!Array.isArray(g.career_concepts))throw Error("Curriculum graph format is invalid.");
      graph=g;return fetch("data/paths.json").then(r=>{if(!r.ok)throw Error("Career pathways could not be loaded.");return r.json();});
    }).then(p=>{paths=Array.isArray(p)?p:[];render();}).catch(err=>{
      const list=$("#ki-candidates");if(list)list.innerHTML='<p class="quiet-state">'+esc(err.message)+'</p>';
    });
    mount.addEventListener("click",event=>{
      const button=event.target.closest("[data-ki-select]");if(!button)return;
      selected=button.dataset.kiSelect;render();
      const item=ranked.find(x=>x.id===selected);
      if(item){const target=$("#kg-target");if(target){target.value=item.id;$("#kg-build-route")?.click();}}
    });
    document.addEventListener("change",event=>{
      if(event.target.matches('#kg-career,#career-select,[name="career"],#profile-career'))window.setTimeout(render,50);
    });
    window.addEventListener("storage",render);
    const profileForm=$("#profile-form");profileForm?.addEventListener("submit",()=>window.setTimeout(render,100));
    const graphView=$("#view-knowledge-graph");
    if(graphView&&typeof MutationObserver!=="undefined")new MutationObserver(()=>{if(graphView.classList.contains("active"))render();}).observe(graphView,{attributes:true,attributeFilter:["class"]});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
  root.WhatNextIntelligence=Object.freeze({refresh:render});
})(window);
