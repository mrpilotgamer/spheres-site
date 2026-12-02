/* Spheres Character Sheet: js/boot.js. Events (clicks, edits, keys, dropping files), the read-only test handle, and start-up.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== EVENTS ===================== */
var pendingPaint=false, ptrDown=false;
/* A repaint rebuilds the page, so keep what lives only in the page: open sections, scroll inside boxes,
   half-typed "add" forms, and which control had focus (so keyboard users keep their place). */
var SCROLLERS='.skgrid,.table-wrap,.log';
function selFor(el){
  if(!el||el===document.body||!el.closest||!el.closest('#main,#quick,#tabs')) return null;
  if(el.id) return '#'+CSS.escape(el.id);
  var at=[].slice.call(el.attributes).filter(function(x){ return /^data-/.test(x.name); });
  if(!at.length) return null;
  return el.tagName.toLowerCase()+at.map(function(x){ return '['+x.name+'="'+CSS.escape(x.value)+'"]'; }).join('');
}
function snapUI(){
  var m=$('main'), ae=document.activeElement, o={focus:selFor(ae),open:{},scroll:[],drafts:{},sel:null};
  try{ if(ae&&ae.selectionStart!=null) o.sel=[ae.selectionStart,ae.selectionEnd,ae.selectionDirection]; }catch(e){}
  o.isNum=!!(ae&&ae.type==='number');
  m.querySelectorAll('details[data-keep]').forEach(function(d){ o.open[d.dataset.keep]=d.open; });
  m.querySelectorAll(SCROLLERS).forEach(function(e){ o.scroll.push([e.scrollTop,e.scrollLeft]); });
  m.querySelectorAll('input[id]:not([data-f]),textarea[id]:not([data-f]),select[id]:not([data-f])').forEach(function(e){ if(e.id!=='amt') o.drafts[e.id]=e.value; });
  return o;
}
function restoreUI(o){
  var m=$('main');
  m.querySelectorAll('details[data-keep]').forEach(function(d){ if(o.open[d.dataset.keep]!=null&&d.dataset.keep!==UI.lastOpen) d.open=o.open[d.dataset.keep]; }); UI.lastOpen=null;
  var sc=m.querySelectorAll(SCROLLERS); if(sc.length===o.scroll.length) sc.forEach(function(e,i){ e.scrollTop=o.scroll[i][0]; e.scrollLeft=o.scroll[i][1]; });
  Object.keys(o.drafts).forEach(function(id){ var e=document.getElementById(id); if(e&&o.drafts[id]!==''&&id!=='condQ') e.value=o.drafts[id]; });
  if(UI.focusSel){ var fs=null; try{ fs=document.querySelector(UI.focusSel); }catch(e){} UI.focusSel=null; if(fs){ try{ fs.focus({preventScroll:true}); }catch(e){} return; } }
  if(UI.focusNew){ var nf=document.querySelector(UI.focusNew); UI.focusNew=null; if(nf){ try{ nf.focus(); if(nf.select) nf.select(); nf.scrollIntoView({block:'center'}); }catch(e){} return; } }
  if(o.focus){ var n=null; try{ n=document.querySelector(o.focus); }catch(e){} if(n&&n!==document.activeElement){ try{ n.focus({preventScroll:true});
      /* a rebuilt box would put the caret at the start: put it back (number boxes can't report it, so select all) */
      if(o.sel&&n.setSelectionRange) n.setSelectionRange(o.sel[0],o.sel[1],o.sel[2]||'none'); else if(o.isNum&&n.select) n.select(); }catch(e){} } }
}
function paint(){ if(UI.planning) return; /* a plan dialog is open over a future copy: draw the real character when it closes */
  if(ch&&!UI.ro){ var artCh=artAdopt(ch); if(artTidy(ch)||artCh) save(); }
  var o=ch&&$('main').firstChild?snapUI():null;
  try{ render(); }catch(e){ renderFailed(e); return; }
  if(o) restoreUI(o);
  try{ wkScan(); }catch(e){}
}
/* something in a character broke drawing it: don't leave a blank page; go to the Characters screen and say so */
function renderFailed(e){ try{ console.error(e); }catch(x){}
  var bad=ch, wasRo=!!UI.ro; if(UI.ro){ UI.ro=null; var pv=UI.roPrev||{}; UI.roPrev=null; ch=pv.ch||null; hist=pv.hist||[]; } UI.home=true;
  try{ render(); }catch(x){ ch=null; try{ lsSet(KEY+':last',null); }catch(y){} render(); }
  alertBox((wasRo?'That character':(bad&&bad.name||'This character'))+' couldn’t be shown: part of it is damaged ('+(e&&e.message||e)+'). '+(wasRo?'':'Its saved copy is untouched; try another browser or an older backup, or send the file to whoever looks after the sheet.')); }
document.addEventListener('pointerdown',function(){ ptrDown=true; },true);
document.addEventListener('pointerup',function(){ ptrDown=false; setTimeout(function(){ if(pendingPaint){ pendingPaint=false; paint(); } },0); },true);
function paintSoon(){ if(ptrDown){ pendingPaint=true; return; } setTimeout(paint,0); }
/* an action that throws part-way may have changed the character in memory: put the snapshot back (as Undo does, keeping the share link and party list), say so, and leave history alone */
function actionFailed(e,before){ try{ console.error(e); }catch(x){}
  try{ UI.toast=null; if(before!=='null'&&ch){ var snap=JSON.parse(before); if(snap&&snap.id===ch.id){ var keepS=ch.share, keepP=ch.parties; ch=sanitizeChar(snap); if(keepS) ch.share=keepS; else delete ch.share; ch.parties=keepP||[]; } } }catch(x){ try{ console.error(x); }catch(y){} }
  alertBox('That didn’t work: '+(e&&e.message||e)+'. Nothing was saved.'); paint(); }
function runAction(f,el){
  var before=ch?JSON.stringify(ch):'null', r;
  try{ r=f(el); }catch(e){ actionFailed(e,before); return; }
  if(r==='skip') return;
  if(r==='ui'){ paint(); return; }
  if(r&&typeof r.then==='function'){ r.then(function(mut){ if(typeof mut!=='function'){ paint(); return; } var pre=ch?JSON.stringify(ch):null, preId=ch&&ch.id; mut(); if(pre&&ch&&ch.id===preId) remember(pre); save(); paint(); showToast(); })
    .catch(function(e){ try{ console.error(e); }catch(x){} alertBox('That didn’t work: '+(e&&e.message||e)+'. Nothing was saved.'); paint(); }); return; }
  if(ch&&before!=='null') remember(before); save(); paint(); showToast();
}
function showToast(){ if(UI.toast){ var m=UI.toast; UI.toast=null; toast(m,true); } }
document.addEventListener('click',function(e){
  if(e.target.closest('.dlg-back')) return;
  var tg=e.target.closest('[data-tgrp]'); if(tg){ var gk=tg.dataset.tgrp; if(groupOf(UI.tab)!==gk){ var GG=TGROUPS.filter(function(x){ return x[0]===gk; })[0], sh=GG[2].filter(tabOn); goTab(sh.indexOf(UI.lastIn[gk])>=0?UI.lastIn[gk]:sh[0]||GG[2][0]); paint(); window.scrollTo(0,0); } return; }
  var tb=e.target.closest('[data-tab]'); if(tb){ goTab(tb.dataset.tab); paint(); window.scrollTo(0,0); return; }
  var b=e.target.closest('[data-a]'); if(!b||b.disabled) return; if(UI.ro&&!RO_OK[b.dataset.a]) return;
  if(b.closest('summary')) e.preventDefault(); /* a button in a summary shouldn't also open or close it */
  var f=A[b.dataset.a]; if(f) runAction(f,b);
});
document.addEventListener('change',function(e){
  var t=e.target; if(!t||!t.dataset||t.closest('.dlg-back')||!ch||UI.ro) return;
  var before=JSON.stringify(ch);
  if(t.dataset.f){ var v=t.type==='checkbox'?t.checked:t.dataset.num?(t.value===''?0:parseInt(t.value,10)||0):t.dataset.dec?(parseFloat(t.value)||0):t.value;
    if(t.dataset.num&&t.value===''&&/(^|\.)abil\.(str|dex|con|int|wis|cha)$/.test(t.dataset.f)){ t.value=n0(getPath(ch,t.dataset.f),10); return; } /* a cleared score keeps its value, not 0 */
    var rc=/^resources\.(\d+)\.cur$/.exec(t.dataset.f); if(rc){ var rr=ch.resources[+rc[1]], mx=rr&&D.res[rr.id]?D.res[rr.id].max:v; v=Math.max(0,Math.min(mx,v)); }
    if(/^weapons\.\d+\.mult$/.test(t.dataset.f)&&v!=='custom') v=parseFloat(v)||1;
    if(/\.maxDex$/.test(t.dataset.f)&&t.value==='') v=99;
    var plUsed=/^possess\.(lengthen|willing)$/.test(t.dataset.f)?possUsedR():null;
    setPath(ch,t.dataset.f,v);
    if(t.dataset.f==='possess.lengthen'&&ch.possess){ var lr=spRes(); if(v&&lr) lr.cur=Math.max(0,n0(lr.cur)-1); log(v?'Lengthened Control'+(lr?' (−1 '+lr.name+')':'')+'.':'Lengthened Control off.');
    }
    if(/^possess\.(lengthen|willing)$/.test(t.dataset.f)&&ch.possess) possRetime(plUsed);
    if(t.dataset.f==='possessOpt.timer'&&v&&ch.possess&&ch.possess.left==null) possTimerStart();
    var hm=/^companions\.(\d+)\.rean\.housed$/.exec(t.dataset.f); if(hm&&v){ var hc=ch.companions[+hm[1]]; if(hc&&hc.rean) hc.rean.dur='perm'; }
    if(/^deck\.opt\./.test(t.dataset.f)){ ch.deck.opt.colored=+ch.deck.opt.colored||0; ch.deck.opt.bleeding=+ch.deck.opt.bleeding||0; deckWeightSync(); }
    if(/^deck\.cards\.\d+\.n$/.test(t.dataset.f)) deckSync(ch.deck);
    if(/^deck\.man\.\d+\.c$/.test(t.dataset.f)) (ch.deck.man||[]).forEach(function(x){ x.c=Math.max(1,Math.min(10,Math.floor(n0(x.c,1)))); }); }
  else if(t.dataset.dman!==undefined){ var nm=t.value; if(!nm) return;
    runAction(function(){ var dm=ch.deck, ex=(dm.man||[]).filter(function(y){ return y.n===nm; })[0]; if(ex) ex.c=Math.min(10,ex.c+1); else dm.man.push({n:nm,c:1}); UI.toast=nm+' added.'; return 'done'; }); return; }
  else if(t.dataset.dmove!==undefined){ var dk=ch.deck, cid=t.dataset.dmove, to=t.value; if(!to) return;
    runAction(function(){ deckPileIds(dk).forEach(function(k){ dk.piles[k]=dk.piles[k].filter(function(x){ return x!==cid; }); }); if(to==='decktop') dk.piles.deck.unshift(cid); else if(to==='deck'){ dk.piles.deck.push(cid); deckShuffle(dk.piles.deck); } else dk.piles[to].push(cid); return 'done'; }); return; }
  else if(t.dataset.dadd!==undefined){ var ac=(ch.actions||[]).filter(function(a){ return a.id===t.value; })[0]; if(!ac) return;
    runAction(function(){ var V=actVars(ac), cst=evalF(ac.cost,V); ch.deck.cards.push({id:'k'+uidG().slice(1),name:ac.name||'Action',cost:isNaN(cst)?String(ac.cost||''):String(cst),color:'',notes:String(ac.text||'').slice(0,500),n:1,mana:false,act:ac.id}); deckSync(ch.deck); return 'done'; }); return; }
  else if(t.dataset.pth!==undefined||t.dataset.pthsph!==undefined){ var pk=ch.classes[t.dataset.cid], pd=pk?cwOf(pk):null; if(!pd||!pd.paths) return;
    var names=(pk.paths||[]).slice(), ps=Object.assign({},pk.pathSph||{});
    if(t.dataset.pth!==undefined){ names=names.filter(function(x){ return wkNorm(x)!==wkNorm(t.dataset.pth); }); if(t.checked){ if(names.length>=pd.paths.n){ t.checked=false; toast('That’s '+pd.paths.n+' already: untick one first.'); return; } names.push(t.dataset.pth); } }
    else ps[t.dataset.pthsph]=t.value;
    var cid=t.dataset.cid; runAction(function(){ var said=applyPaths(ch,cid,names,ps,pd); log((pk.name||'Class')+' paths: '+(names.join(', ')||'none')+(said.length?' ('+said.join('; ')+')':'')+'.'); return 'done'; }); return; }
  else if(t.dataset.in){ var arr=getPath(ch,t.dataset.in)||[]; arr=arr.filter(function(x){return x!==t.dataset.v;}); if(t.checked) arr.push(t.dataset.v);
    /* archetypes of a class that already has levels: the retrain preview decides (2026-11-12) */
    var am=/^classes\.([^.]+)\.arch$/.exec(t.dataset.in);
    if(am&&archSwapPlan(am[1],arr)){ var newA=arr, cid=am[1]; t.checked=!t.checked; runAction(function(){ return archSwapFlow(cid,newA); }); return; }
    setPath(ch,t.dataset.in,arr); }
  else if(t.dataset.tgt!==undefined){ var mt=ch.mods[+t.dataset.tgt]; if(!mt) return; var tv=t.value.trim().toLowerCase(), hit=targetOpts().filter(function(o){ return o[1].toLowerCase()===tv||o[0].toLowerCase()===tv; })[0]||targetOpts().filter(function(o){ return o[1].toLowerCase().indexOf(tv)>=0; })[0];
    if(!tv||!hit){ if(tv) toast('Nothing matches “'+t.value.trim()+'”: try reflex, climb, fire…'); paintSoon(); return; } mt.target=hit[0]; }
  else if(t.dataset.msec!==undefined){ var m=ch.mods[+t.dataset.msec]; if(!m) return; var sv=t.value;
    if(sv==='h:+'){ modal({title:'New Heading',html:'<label class="fld"><span>Heading (e.g. Racial, Magic items, Feats)</span><input type="text" name="n"></label>',buttons:[{label:'Cancel',value:null},{label:'Add',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim(); }})
      .then(function(r){ if(r.value==='ok'&&r.data){ var b0=JSON.stringify(ch); m.when='always'; m.group=''; m.grp=r.data; remember(b0); save(); } paint(); }); return; }
    if(sv==='sit'){ m.when='sit'; m.group=''; m.grp=''; } else if(sv==='always'){ m.when='always'; m.group=''; m.grp=''; } else if(sv.indexOf('h:')===0){ m.when='always'; m.group=''; m.grp=sv.slice(2); } else { m.when='toggle'; m.group=sv.slice(2); m.grp=''; } }
  else if(t.dataset.wpreset!==undefined){ if(t.value==='') return; var wp0=WEAPONS[+t.value], wr; if(!wp0) return;
    if(t.dataset.wpreset==='new'){ var wid2='w'+uidG().slice(1); wr={id:wid2,name:'',kind:'melee',hand:'main',base:'bab',abil:'str',dmgAbil:'str',mult:1,dice:'',dtype:'',crit:'',range:'',enh:0,mw:false,atk:'',dmg:'',notes:''}; ch.weapons.push(wr); UI.openNew='wp-'+wid2; }
    else { wr=ch.weapons[+t.dataset.wpreset]; if(!wr) return; }
    weaponPreset(wr,wp0,ch.size); log('Now using '+wp0[0]+'.'); }
  else if(t.dataset.apreset!==undefined){ if(t.value==='') return; var isA=t.dataset.apreset==='armor', a=(isA?ARMORS:SHIELDS)[+t.value]; if(!a) return;
    if(isA) Object.assign(ch.armor,{name:a[0],bonus:a[1],maxDex:a[2]==null?99:a[2],acp:-a[3],asf:a[4],type:a[5],wt:a[6]||ch.armor.wt||0});
    else Object.assign(ch.shield,{name:a[0],bonus:a[1],maxDex:a[2]==null?99:a[2],acp:-a[3],asf:a[4],wt:a[5]||ch.shield.wt||0,tower:a[0]==='Tower Shield'});
    log('Now using '+a[0]+'.'); }
  else if(t.dataset.grbase!==undefined){ var gb=getPath(ch,t.dataset.grbase); if(!gb) return;
    if(t.checked){ gb.role='sphere'; var gs=String(gb.sphere||'').trim(); if(!gs){ var mm=/^(.+?)(\s+sphere)?$/i.exec(String(gb.name||'').trim()); gs=gb.sphere=mm?mm[1]:''; }
      if(!String(gb.name||'').trim()&&gs) gb.name=gs+' sphere'; if(!abilList(gb).length&&libFor(gs)) gb.abilities=baseAb(gs); log('“'+(gb.name||'Base sphere')+'” is a base sphere from your tradition.'); }
    else gb.role='talent'; }
  else if(t.dataset.cpack!==undefined){ var cp=ch.companions[+t.dataset.cpack]; if(!cp) return; var pv=t.value;
    if(pv==='new'){ var used=packIds(), pn=1; while(used.indexOf('p'+pn)>=0) pn++; pv='p'+pn; }
    if(pv&&!/^p\d{1,3}$/.test(pv)) return; cp.pack=pv;
    /* joining a pack: take the pack's Active state, since members switch together */
    var mem=pv?packMembers(pv).filter(function(x){ return x!==cp; }):[]; if(mem.length) cp.on=mem[0].on!==false;
    log((cp.name||'Companion')+(pv?' is in '+packName(pv)+'.':' left its pack.')); }
  else if(t.dataset.kpreset!==undefined){ if(t.value==='') return; var kp=KPRESETS[+t.value], kid='k'+uidG().slice(1);
    ch.containers=(ch.containers||[]).concat([kp?{id:kid,name:kp[0],wt:kp[1],cap:kp[2],extradim:kp[3],price:kp[4],strBonus:kp[5],where:''}:{id:kid,name:'',wt:0,cap:0,extradim:false,price:0,strBonus:0,where:''}]); UI.openNew='kc-'+kid; if(!kp) UI.focusNew='[data-f="containers.'+(ch.containers.length-1)+'.name"]'; log('Added '+(kp?kp[0]:'a container')+'.'); }
  else if(t.dataset.cform!==undefined){ var cc=ch.companions[+t.dataset.cform]; if(!cc) return; applyForm(cc,t.value); log((cc.name||'Companion')+' is now a '+t.value+' form.'); }
  else if(t.dataset.fmove!==undefined){ if(!t.value) return; var fa=t.dataset.fmove.split('|'), fb=t.value.split('|'), src=getPath(ch,fa[0]), it2=src&&src[+fa[1]], dst=(getPath(ch,fb[0])||[])[+fb[1]]; if(!it2||!dst) return;
    var lvOf=function(w){ var m=/^levels\.(\d+)\./.exec(w); return m?+m[1]+1:0; };
    dst.subs=(dst.subs||[]).concat([{name:it2.name,lvl:lvOf(fa[0]),notes:it2.notes||''}]).concat(it2.subs||[]); src.splice(+fa[1],1); log('Put '+it2.name+' under '+dst.name+'.'); }
  else if(t.dataset.pmove){ var pr=t.dataset.pmove.split('|'), arr0=getPath(ch,pr[0]), it=arr0&&arr0[+pr[1]]; if(!it) return; arr0.splice(+pr[1],1); var lv2=+t.value; if(lv2&&ch.levels[lv2-1]) ch.levels[lv2-1].picks=(ch.levels[lv2-1].picks||[]).concat([it]); else ch.extraPicks=(ch.extraPicks||[]).concat([it]); }
  else if(t.dataset.assoc!==undefined){ var ai=t.dataset.assoc.lastIndexOf('|'), ak=t.dataset.assoc.slice(0,ai), aw=t.dataset.assoc.slice(ai+1), cur=sphAssocBase(ch,ak).slice();
    if(aw==='new'){ if(!t.value) return; cur.push(t.value); } else cur[+aw]=t.value;
    /* keep the keyboard where the player is: on the skill just set (an added one gets its own box) */
    UI.focusSel='select[data-assoc="'+CSS.escape(ak+'|'+(aw==='new'?cur.length-1:aw))+'"]';
    ch.sphSkills=Object.assign({},ch.sphSkills); var dd=(SSK[sphKey(ak)]||{}).dup||{}, seen={}; ch.sphSkills[ak]=cur.filter(function(x){ if(!x) return false; seen[x]=(seen[x]||0)+1; return seen[x]<=(dd[x]||1); }); /* Athletics: Acrobatics twice (Leap and Run packages) */ log(ak+' sphere: associated skill'+(ch.sphSkills[ak].length>1?'s':'')+' '+ch.sphSkills[ak].map(function(id){ var e=(ch.extraSkills||[]).filter(function(x){ return x.id===id; })[0]; return e?xsName(e):(SKN[id]||[])[1]||id; }).join(', ')+'.'); }
  else if(t.dataset.sphren!==undefined){ var from=t.dataset.sphren, to=t.value.trim(); if(!to||to===from) return; pickRefs().forEach(function(r){ if((r.p.sphere||'').trim()===from) r.p.sphere=to; }); ch.sphOrder=(ch.sphOrder||[]).map(function(x){ return x===from?to:x; });
    if(ch.sphSkills&&ch.sphSkills[from]){ if(!ch.sphSkills[to]) ch.sphSkills[to]=ch.sphSkills[from]; delete ch.sphSkills[from]; }
    ((ch.traditions.casting||{}).drawbacks||[]).forEach(function(d){ if(d.kind==='sphere'&&String(d.sphere||'').trim()===from) d.sphere=to; });
    (ch.sphDrawbacks||[]).forEach(function(d){ if(String(d.sphere||'').trim()===from) d.sphere=to; }); if(UI.sphOpen[from]===false){ UI.sphOpen[to]=false; } log('Renamed the '+from+' sphere to '+to+'.'); }
  else if(t.dataset.rnpreset!==undefined){ var cR=ch.companions[+t.dataset.rnpreset], PR=RN_PRESETS[+t.value]; if(!cR||!cR.rean||!PR||t.value===''){ return; } var RR=cR.rean;
    RR.what=PR[0]; cR.size=PR[1]; cR.hd=String(PR[2]); AB.forEach(function(a,k){ cR.abil[a]=PR[3][k]; }); cR.speed=PR[4]; RR.flysrc='wings'; RR.hands=PR[5]; RR.ex='';
    cR.attacks=PR[6].map(function(a){ return {name:a[0],kind:a[1],dice:a[2],ab:'str',atk:'',dmg:''}; }); log((cR.name||'Undead')+': base creature set to '+PR[0]+'.'); }
  else if(t.dataset.cohprof!==undefined){ var cc=ch.companions[+t.dataset.cohprof]; if(!cc) return; var pk=t.value; cc.coh=Object.assign({prof:'',troop:false},cc.coh||{},{prof:own(COH_P,pk)?pk:''});
    if(cc.coh.prof){ AB.forEach(function(a,k){ cc.abil[a]=COH_P[pk].a[k]; }); cc.noAb={}; log((cc.name||'Cohort')+': profession '+COH_P[pk].n+' (base ability scores filled in; race and increases go in Bonus).'); } else log((cc.name||'Cohort')+': stats typed by hand.'); }
  else if(t.dataset.lead){ var LO=(ch.leadOpt=ch.leadOpt&&typeof ch.leadOpt==='object'?ch.leadOpt:{}); LO.tal=LO.tal||{}; var lk=t.dataset.lead;
    if(t.checked===!!leadAuto()[lk]) delete LO.tal[lk]; else LO.tal[lk]=t.checked; }
  else if(t.dataset.death){ var DO=(ch.deathOpt=ch.deathOpt&&typeof ch.deathOpt==='object'?ch.deathOpt:{}); DO.tal=DO.tal||{}; var dk=t.dataset.death;
    if(t.checked===!!deathAuto()[dk]) delete DO.tal[dk]; else DO.tal[dk]=t.checked; }
  else if(t.id==='amt'){ UI.amt=Math.max(0,parseInt(t.value,10)||0); return; }
  else return;
  remember(before); save(); paintSoon();
});
var fresT=null;
document.addEventListener('input',function(e){ var t=e.target; if(t&&t.id==='homeQ'){ UI.homeQ=t.value; homeFilter(); return; } if(t&&t.id==='cmpQ'){ UI.cmpQ=t.value; cmpFilter(); return; } if(t&&t.id==='histQ'){ UI.histQ=t.value; histFilter(); return; } });
var DRAG=null;
document.addEventListener('dragstart',function(e){ if(UI.ro){ e.preventDefault(); return; } var d=e.target.closest&&e.target.closest('[data-drag]'); if(!d) return; DRAG={type:d.dataset.drag,id:d.dataset.id}; var row=d.closest('[data-drop]');
  try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain',d.dataset.id); if(row) e.dataTransfer.setDragImage(row,10,10); }catch(x){} if(row) row.classList.add('dragging'); });
function dropTarget(e){ if(!DRAG||!e.target.closest) return null; var t=e.target.closest('[data-drop="'+DRAG.type+'"]'); return t&&t.dataset.id!==DRAG.id?t:null; }
document.addEventListener('dragover',function(e){ var t=dropTarget(e); document.querySelectorAll('.dropbefore,.dropafter').forEach(function(x){ x.classList.remove('dropbefore','dropafter'); }); if(!t) return; e.preventDefault(); var r=t.getBoundingClientRect(); t.classList.add(e.clientY>r.top+r.height/2?'dropafter':'dropbefore'); });
document.addEventListener('dragend',function(){ DRAG=null; document.querySelectorAll('.dragging,.dropbefore,.dropafter').forEach(function(x){ x.classList.remove('dragging','dropbefore','dropafter'); }); });
document.addEventListener('drop',function(e){ var t=dropTarget(e); if(!t||!ch||UI.ro) return; e.preventDefault(); var r=t.getBoundingClientRect(), after=e.clientY>r.top+r.height/2, D0=DRAG, before=JSON.stringify(ch); DRAG=null;
  if(D0.type==='mod'){ var from=ch.mods.filter(function(m){ return m.id===D0.id; })[0], to=ch.mods.filter(function(m){ return m.id===t.dataset.id; })[0]; if(!from||!to) return;
    from.when=to.when; from.group=to.group; from.grp=to.grp||''; ch.mods.splice(ch.mods.indexOf(from),1); ch.mods.splice(ch.mods.indexOf(to)+(after?1:0),0,from); }
  else if(D0.type==='pk'){ var fr=pickRefs().filter(function(x){ return x.p.id===D0.id; })[0], tr=pickRefs().filter(function(x){ return x.p.id===t.dataset.id; })[0]; if(!fr||!tr||(fr.p.kind||'feat')!==(tr.p.kind||'feat')) return;
    if(fr.p.kind==='talent'&&String(fr.p.sphere||'').trim()!==String(tr.p.sphere||'').trim()) return;
    if(fr.p.kind!=='talent') fr.p.grp=tr.p.grp||''; var sib=pkSiblings(tr.p).filter(function(x){ return x.p!==fr.p; }), at=sib.map(function(x){ return x.p; }).indexOf(tr.p)+(after?1:0); sib.splice(at,0,fr); sib.forEach(function(x,j){ x.p.ord=j; }); }
  else if(D0.type==='cmp'){ var CL=ch.companions||[], cf=CL.filter(function(c){ return c.id===D0.id; })[0], ct=CL.filter(function(c){ return c.id===t.dataset.id; })[0]; if(!cf||!ct) return;
    if(cgrp(ct)) cf.grp=cgrp(ct); else delete cf.grp; CL.splice(CL.indexOf(cf),1); CL.splice(CL.indexOf(ct)+(after?1:0),0,cf); }
  else if(D0.type==='play'){ var Y=playLay(), tid=t.dataset.id; if(!own(PLAY_N,D0.id)||Y.hide.indexOf(D0.id)>=0) return;
    [Y.L,Y.R].forEach(function(c){ var i=c.indexOf(D0.id); if(i>=0) c.splice(i,1); });
    if(tid==='@L'||tid==='@R') (tid==='@L'?Y.L:Y.R).push(D0.id); else { var tc=Y.L.indexOf(tid)>=0?Y.L:Y.R, ti=tc.indexOf(tid); if(ti<0) return; tc.splice(ti+(after?1:0),0,D0.id); }
    playSet(Y); }
  else if(D0.type==='sph'){ var L0=sphCur().filter(function(k){ return k!==D0.id; }), at=L0.indexOf(t.dataset.id)+(after?1:0); L0.splice(at,0,D0.id); ch.sphOrder=L0; }
  remember(before); save(); paint(); });
document.addEventListener('change',function(e){ var t=e.target; if(t&&t.id==='hist-lvl'){ UI.histLvl=t.value; paint(); histFilter(); } if(t&&t.id==='cmpKind'){ UI.cmpKind=t.value; paint(); } if(t&&t.id==='cmpAct'){ UI.cmpAct=t.checked; paint(); } });
document.addEventListener('input',function(e){ var t=e.target; if(!t||!ch||UI.ro||t.closest('.dlg-back')) return;
  if(t.id==='condQ'){ UI.condQ=t.value; var q=t.value.toLowerCase(); t.parentNode.querySelectorAll('.chips button').forEach(function(b){ b.hidden=!!q&&b.dataset.k.toLowerCase().indexOf(q)<0; }); return; }
  if(t.dataset&&t.dataset.dice){ var dbx=t.closest('.fld'), dpv=dbx&&dbx.querySelector('.dres'); if(dpv) dpv.innerHTML=dicePrev(t.value,ch.actions[+t.dataset.fv]?actVars(ch.actions[+t.dataset.fv]):D.V); }
  if(t.dataset&&t.dataset.f){ var box=t.closest('.fld,td'), pv=box&&box.querySelector('.fres'); if(pv){ clearTimeout(fresT); fresT=setTimeout(function(){ pv.innerHTML=fRes(t.value,!!t.dataset.soft,box.tagName!=='TD',t.dataset.fv!=null&&ch.actions[+t.dataset.fv]?actVars(ch.actions[+t.dataset.fv]):null); },150); } }
});
document.addEventListener('focusin',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.tgt!==undefined&&t.select) t.select(); });
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target&&e.target.dataset&&e.target.dataset.enter){ var bt=$(e.target.dataset.enter); if(bt){ e.preventDefault(); bt.click(); } return; }
  if(e.key==='Enter'&&e.target&&e.target.id==='amt'){ var dm=document.querySelector('[data-a="hpDo"][data-k="dmg"]'); if(dm){ e.preventDefault(); dm.click(); } return; }
  /* arrow keys move between tabs */
  if(e.target&&e.target.getAttribute&&e.target.getAttribute('role')==='tab'&&/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)){
    var tl=[].slice.call(e.target.parentNode.querySelectorAll('[role=tab]')), ix=tl.indexOf(e.target), nx=e.key==='Home'?0:e.key==='End'?tl.length-1:(ix+(e.key==='ArrowRight'?1:-1)+tl.length)%tl.length;
    e.preventDefault(); var id=tl[nx].dataset.tab; goTab(id); paint(); var nb=$('tab-'+id); if(nb) nb.focus(); return; }
  var k=String(e.key).toLowerCase(), isUndo=k==='z'&&!e.shiftKey, isRedo=k==='z'&&e.shiftKey||k==='y'&&!e.shiftKey;
  if(!(e.ctrlKey||e.metaKey)||!(isUndo||isRedo)) return;
  var t=e.target, tag=t&&t.tagName; if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||document.querySelector('.dlg-back')) return;
  e.preventDefault(); if(isUndo) undo(); else redo();
});

/* ===================== TEST HANDLE ===================== */
/* For the automated checks (tests/engine-check.js): read-only calculations, no clicking needed. It never exposes the open character, the cloud
   object or anything that saves. derive() works the way the Level plan does (swap the open character and its result for the given one, derive, put everything back),
   on a copy, and without save() or paint(). The result is JSON data (D keeps no functions; NaN and Infinity would become null). */
function engineAs(c,fn){ var x=JSON.parse(JSON.stringify(c)), sc=ch, sD=D, sT=TOFF, sN=TON, sP=PERSX;
  try{ ch=x; D=derive(x); return fn(D); } finally{ ch=sc; D=sD; TOFF=sT; TON=sN; PERSX=sP; } }
if(LIBS_OK) window.SheetEngine=Object.freeze({
  derive:function(c){ return engineAs(c,function(d){ return JSON.parse(JSON.stringify(d)); }); },
  sphereStats:function(c,name){ return engineAs(c,function(){ return JSON.parse(JSON.stringify(sphereStats(name))); }); },
  blankComp:function(kind){ return blankComp(kind); },
  compStats:function(comp,vars,c){ return engineAs(c||blankChar(),function(d){ return JSON.parse(JSON.stringify(compStats(JSON.parse(JSON.stringify(comp)),Object.assign({},d.V,vars||{})))); }); },
  sanitize:function(o){ return sanitizeChar(JSON.parse(JSON.stringify(o))); },
  cloudPack:function(o){ return cloudPack(o); },
  examples:function(){ return {incanter:sanitizeChar(exampleIncanter()),striker:sanitizeChar(exampleStriker())}; },
  blank:function(){ return blankChar(); },
  evalF:evalF, fParse:fParse, scaleDice:scaleDice, stackLines:stackLines, drawbackSP:drawbackSP, tierSplit:tierSplit, classTalentSplit:classTalentSplit,
  babFor:babFor, clFor:clFor, heavyLoad:heavyLoad, loadFor:loadFor, amod:amod, advCap:advCap,
  FEXAMPLES:JSON.parse(JSON.stringify(FEXAMPLES)),
  tables:JSON.parse(JSON.stringify({SIZES:SIZES,XPT:XPT,CARRY:CARRY,ARMORS:ARMORS,WEAPONS:WEAPONS,SSK:SSK,CONDS:CONDS}))
});

/* ===================== BOOT ===================== */
(function boot(){
  if(!LIBS_OK) return; /* no rules library: engine.js said so on the page; open nothing, save nothing */
  try{ var tb=sessionStorage.getItem(KEY+':tab'); if(tb&&TABN[tb]) goTab(tb); }catch(e){}
  var emb=null; try{ var el=$('savedState'); emb=el?JSON.parse(el.textContent):null; }catch(e){}
  if(emb&&emb.app==='spheres-sheet'){
    var loc=lsGet(KEY+':'+emb.id);
    /* only ask when the two really differ: choosing a copy saves it again with a new time, which alone isn't a difference */
    var sameBut=function(a,b){ try{ var x=Object.assign({},a), y=Object.assign({},b); delete x.savedAt; delete y.savedAt; return JSON.stringify(x)===JSON.stringify(y); }catch(e){ return false; } };
    if(loc&&loc.savedAt&&emb.savedAt&&loc.savedAt!==emb.savedAt&&!sameBut(loc,emb)){
      ch=safeChar(emb); if(!ch){ ch=safeChar(loc); paint(); alertBox(DAMAGED); return; } render();
      modal({title:'Two Saves Found',html:'<p class="dlg-msg">This file and this browser both hold '+esc(emb.name||'the character')+', saved at different times. Which should the sheet use?</p>'+copyCompare([['The file',emb],['This browser',loc]]),
        buttons:[{label:'The file’s',value:'emb'},{label:'This browser’s'+(loc.savedAt>emb.savedAt?' (newer)':''),value:'loc',primary:loc.savedAt>emb.savedAt}]})
        /* closing the dialog without choosing (Esc, a click outside) keeps the newer copy, never the older one */
        .then(function(r){ var pick=r&&r.value||(loc.savedAt>emb.savedAt?'loc':'emb'); if(pick==='loc'){ ch=safeChar(loc)||ch; } save(); paint(); });
      return;
    }
    ch=safeChar(emb); if(!ch){ paint(); alertBox(DAMAGED); return; }
  } else {
    var last=lsGet(KEY+':last'); var o=last?lsGet(KEY+':'+last):null; if(o&&o.app==='spheres-sheet'){ ch=safeChar(o); if(!ch){ paint(); alertBox(DAMAGED); return; } }
  }
  paint();
})();

