/* WhatNext experience layer: keyboard navigation and mobile shell behavior. */
(function(){
  "use strict";
  function init(){
    const search=document.querySelector("#quick-search-query"),form=document.querySelector("#quick-search-form");
    document.querySelector(".brand")?.addEventListener("click",event=>{event.preventDefault();document.querySelector('[data-view="overview"]')?.click();});
    const menu=document.querySelector("#mobile-menu"),sidebar=document.querySelector("#sidebar-nav"),scrim=document.querySelector("#sidebar-scrim");
    const sync=()=>document.body.classList.toggle("nav-open",Boolean(sidebar?.classList.contains("open")));
    document.addEventListener("keydown",event=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){
        if(!search)return;event.preventDefault();search.focus();search.select();
      }
      if(event.key==="Escape"){
        if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
        sidebar?.classList.remove("open");menu?.setAttribute("aria-expanded","false");document.body.classList.remove("nav-open");
      }
    });
    menu?.addEventListener("click",()=>window.setTimeout(sync,0));
    sidebar?.querySelectorAll("[data-view]").forEach(item=>item.addEventListener("click",()=>window.setTimeout(sync,0)));
    scrim?.addEventListener("click",()=>{
      sidebar?.classList.remove("open");menu?.setAttribute("aria-expanded","false");document.body.classList.remove("nav-open");
    });
    form?.addEventListener("submit",()=>search?.blur());
    window.addEventListener("resize",()=>{if(window.innerWidth>850){sidebar?.classList.remove("open");document.body.classList.remove("nav-open");menu?.setAttribute("aria-expanded","false");}});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
