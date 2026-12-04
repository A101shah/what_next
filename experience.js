/* WhatNext experience layer: keyboard navigation and accessible mobile shell. */
(function(){
  "use strict";
  function init(){
    const search=document.querySelector("#quick-search-query"),form=document.querySelector("#quick-search-form");
    const menu=document.querySelector("#mobile-menu"),sidebar=document.querySelector("#sidebar-nav"),scrim=document.querySelector("#sidebar-scrim");
    const sync=()=>document.body.classList.toggle("nav-open",Boolean(sidebar?.classList.contains("open")));
    const closeMenu=restoreFocus=>{
      sidebar?.classList.remove("open");menu?.setAttribute("aria-expanded","false");document.body.classList.remove("nav-open");
      if(restoreFocus)menu?.focus();
    };
    document.querySelector(".brand")?.addEventListener("click",event=>{
      event.preventDefault();document.querySelector('[data-view="overview"]')?.click();
    });
    document.addEventListener("keydown",event=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){
        if(!search)return;event.preventDefault();search.focus();search.select();
      }
      if(event.key==="Escape"&&sidebar?.classList.contains("open")){
        event.preventDefault();closeMenu(true);
      }
    });
    menu?.addEventListener("click",()=>window.setTimeout(()=>{
      sync();
      if(sidebar?.classList.contains("open"))sidebar.querySelector("[data-view]")?.focus();
    },0));
    sidebar?.addEventListener("keydown",event=>{
      if(event.key!=="Tab"||!sidebar.classList.contains("open"))return;
      const items=[...sidebar.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')].filter(item=>item.getClientRects().length);
      if(!items.length)return;
      const first=items[0],last=items[items.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    });
    sidebar?.querySelectorAll("[data-view]").forEach(item=>item.addEventListener("click",()=>window.setTimeout(()=>{
      sync();if(window.innerWidth<=850)document.querySelector("#main-content")?.focus({preventScroll:true});
    },0)));
    scrim?.addEventListener("click",()=>closeMenu(true));
    form?.addEventListener("submit",()=>search?.blur());
    window.addEventListener("resize",()=>{if(window.innerWidth>850)closeMenu(false);});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
