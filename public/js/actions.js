/* Spheres Character Sheet: js/actions.js. Actions: what every button does (A.<name>, called by the click handler in boot.js), and importing.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== ACTIONS ===================== */
function amt(){ var e=$('amt'); var v=e?parseInt(e.value,10):NaN; return isNaN(v)?0:Math.max(0,v); }
function whyHTML(k){
  var b=D.bd[k]; if(!b) return '<p class="empty">No breakdown for this.</p>';
  var h='<div class="why">'+b.lines.map(function(l){ return '<div class="'+(l.counts===false&&l.type!=='first'?'off':'')+'"><span>'+esc(l.src)+(l.type&&l.type!=='base'&&l.type!=='dex'&&l.type!=='first'?' <span class="tag">'+esc(l.type)+'</span>':'')+(l.why&&l.counts===false?' <span class="note">('+esc(l.why)+')</span>':'')+'</span><b>'+(l.type==='first'&&!l.v?'':l.type==='base'&&b.lines[0]===l&&!/^(Ranks|BAB|Base save|Casting|MSB|Caster)/.test(l.src)?l.v:sgn(l.v))+'</b></div>'; }).join('')+
    '<div class="tot"><span>Total</span><span class="goldtxt">'+(/^(ac|cmd|hp|speed|cl|sp|dc|mdc|msd|str|dex|con|int|wis|cha|sr|talents|util)$/.test(k)?b.total:sgn(b.total))+(k==='speed'?' ft':'')+'</span></div></div>';
  if(b.note) h+='<p class="note">'+esc(b.note)+'</p>';
  if(D.sit[k]) h+='<p class="sit">Situational, not included: '+D.sit[k].map(function(x){ return sgn(x.v)+' '+esc(x.src)+(x.note?' ('+esc(x.note)+')':''); }).join('; ')+'</p>';
  if(b.lines.some(function(l){return l.counts===false;})) h+='<p class="note">Struck-through lines are on but don’t count: a bigger bonus of the same type, or the same source twice.</p>';
  if(b.lines.some(function(l){return l.bad;})) h+='<p class="bad">A formula here can’t be read; it counts as 0. Fix it on the Modifiers tab.</p>';
  return h;
}
/* every Remove asks first; the change itself runs only on "Remove" (and Undo still brings it back) */
function askRemove(what,extra,fn){ return confirmBox('Remove '+(what||'this')+'?',(extra?extra+' ':'')+'Undo can bring it back.','Remove',true).then(function(ok){ return ok?fn:null; }); }
function removeName(x,fb){ return x&&String(x.name||x.src||x.text||'').trim()?'“'+String(x.name||x.src||x.text).trim()+'”':fb; }
var A={
  /* wiki descriptions: link a pick to a wiki entry by hand, unlink, rename to the wiki name, show the search, show all text */
  wkLink:function(el){ var o=getPath(ch,el.dataset.p); if(!o||typeof o!=='object') return 'skip'; o.ref={s:el.dataset.s,n:el.dataset.n}; if(el.dataset.k) o.ref.k=el.dataset.k; if(UI.wkPick) delete UI.wkPick[el.dataset.p]; UI.lastOpen=null; say('Linked '+(o.name||'it')+' to the wiki text.'); },
  wkUnlink:function(el){ var o=getPath(ch,el.dataset.p); if(!o||!o.ref) return 'skip'; delete o.ref; say('Unlinked '+(o.name||'it')+' from the wiki text.'); },
  wkRename:function(el){ var o=getPath(ch,el.dataset.p); if(!o) return 'skip'; var was=o.name; o.name=el.dataset.v; say('Renamed '+(was||'it')+' to '+o.name+'.'); },
  wkClearNotes:function(el){ var o=getPath(ch,el.dataset.p); if(!o) return 'skip'; o.notes=''; say('Cleared the notes on '+(o.name||'it')+' (the wiki text shows instead).'); },
  wkPick:function(el){ UI.wkPick=UI.wkPick||{}; UI.wkPick[el.dataset.p]=1; UI.focusNew='#wkq-'+el.dataset.p.replace(/[^A-Za-z0-9]/g,'-'); return 'ui'; },
  wkMore:function(el){ UI.wkMore=UI.wkMore||{}; UI.wkMore[el.dataset.k]=!UI.wkMore[el.dataset.k]; return 'ui'; },
  skAbil:function(el){ var id=el.dataset.k, nm=el.dataset.n||id, std=el.dataset.std, cur=skAbOf(ch,id)||{a:std,why:'',sit:false};
    return modal({title:'Ability for '+nm,html:'<p class="note">'+esc(nm)+' normally uses '+ABN[std]+'. Some talents and feats let you use another ability score for it.</p>'+
        fSel('a','Use',AB.map(function(a){ return [a,ABN[a]+' ('+sgn(D.mod[a])+')']; }),cur.a)+
        '<label class="opt" style="display:block"><span>Why (the talent or feat)</span> <input type="text" name="why" value="'+esc(cur.why||'')+'" style="width:100%" placeholder="e.g. Intimidating Prowess"></label>'+
        fCheck('sit','Only sometimes (e.g. “as long as you demonstrate that ability”): keep the normal total and show this one under the skill',!!cur.sit,false),
      buttons:[{label:'Cancel',value:null},{label:'Back to '+ABS[std],value:'reset'},{label:'Save',value:'ok',primary:true}],
      read:function(root){ var f=rd(root); return {a:f.s('a'),why:f.s('why').trim().slice(0,200),sit:f.c('sit')}; }})
      .then(function(r){ if(r.value==='reset'||(r.value==='ok'&&r.data&&r.data.a===std)) return function(){ ch.skillAbil=Object.assign({},ch.skillAbil); delete ch.skillAbil[id]; say(nm+' uses '+ABN[std]+' again.'); };
        if(r.value!=='ok'||!r.data||!own(ABS,r.data.a)) return null;
        return function(){ ch.skillAbil=Object.assign({},ch.skillAbil); ch.skillAbil[id]=r.data; say(nm+(r.data.sit?' can sometimes use ':' uses ')+ABN[r.data.a]+' instead of '+ABN[std]+(r.data.why?' ('+r.data.why+')':'')+'.'); }; }); },
  xtalFree:function(){ var L=xtalFree(); if(!L.length) return 'skip'; L.forEach(function(r){ r.p.role=roleOf(r.p)==='basefree'?'sphere':'talent'; }); say('Now counted as normal talents: '+L.map(function(r){ return r.p.name; }).join(', ')+'.'); },
  xtalFix:function(el){ var k=ch.classes[el.dataset.id]; if(!k) return 'skip'; var n=+el.dataset.n||0; k.bonusTalents=Math.max(0,n0(k.bonusTalents)-n); say('Bonus talents for '+(k.name||'the class')+' lowered by '+n+' (the Extra Talent feats count on their own).'); },
  wkAddTal:function(el){ var k=el.dataset.k, e=wkEntry(el.dataset.s,el.dataset.n), S=WK.f[el.dataset.s]; if(!e) return 'skip';
    var p={id:newId(),kind:'talent',name:e[0],sphere:k,role:wkRoleOf(e),tkind:wkKind(S.k),notes:''}, lv=ch.levels.length;
    if(lv) ch.levels[lv-1].picks=(ch.levels[lv-1].picks||[]).concat([p]); else ch.extraPicks=(ch.extraPicks||[]).concat([p]);
    UI.openNew=pkKey(p); say('Added '+e[0]+(lv?' at level '+lv:'')+'.'); },
  wkbHide:function(el){ UI.wkbHide=UI.wkbHide||{}; UI.wkbHide[el.dataset.k]=!UI.wkbHide[el.dataset.k]; return 'ui'; },
  wkRetry:function(el){ el.dataset.k.split(' ').forEach(function(f){ if(WK.f[f]==='err') delete WK.f[f]; }); return 'ui'; },
  print:function(){ fillPrint(); setTimeout(function(){ window.print(); },50); return 'skip'; },
  bgPrompts:function(){ var cur=ch.notes.story||''; ch.notes.story=(cur?cur.replace(/\s*$/,'')+'\n\n':'')+BGQ.map(function(q){ return q+'\n'; }).join('\n'); UI.focusNew='[data-f="notes.story"]'; },
  xsAdd:function(el){ var b=el.dataset.k, e={id:'x'+uidG().slice(1),base:b,label:'',abil:'int',trained:false,acp:false}; ch.extraSkills=(ch.extraSkills||[]).concat([e]); UI.focusNew='[data-f="extraSkills.'+(ch.extraSkills.length-1)+'.label"]'; },
  xsDel:function(el){ var i=+el.dataset.i, e=(ch.extraSkills||[])[i]; if(!e) return 'skip'; return askRemove('“'+xsName(e)+'”',n0((ch.skillRanks||{})[e.id])?'Its '+plural(n0(ch.skillRanks[e.id]),'rank')+' go with it.':'',function(){ ch.extraSkills.splice(i,1); delete ch.skillRanks[e.id]; delete (ch.skillClass||{})[e.id]; }); },
  commonToggles:function(){ var have={}; (ch.groups||[]).forEach(function(g){ have[g.name.toLowerCase()]=1; });
    return modal({title:'Add Common Toggles',html:'<p class="note">Each becomes a toggle on the Sheet tab, off until you switch it on. Edit the rows afterwards like any other.</p>'+COMMON.map(function(c,i){ return fCheck('ct'+i,'<b>'+esc(c[0])+'</b> <span class="note">'+esc(c[2].map(function(r){ return (TNAME[r[0]]||r[0])+' '+r[1]+(r[2]!=='untyped'?' '+r[2]:''); }).join(' · ')+(c[3]?' — '+c[3]:''))+'</span>'+(have[c[0].toLowerCase()]?' <span class="tag">already added</span>':''),false); }).join(''),
      buttons:[{label:'Cancel',value:null},{label:'Add selected',value:'ok',primary:true}],read:function(root){ var f=rd(root); return COMMON.filter(function(c,i){ return f.c('ct'+i); }); }})
    .then(function(r){ if(r.value!=='ok'||!r.data.length) return null; return function(){ r.data.forEach(function(c){ var gid='g'+uidG().slice(1); ch.groups.push({id:gid,name:c[0],on:false,kind:c[1],body:!!BODY_TOGGLES[c[0]]});
      c[2].forEach(function(x){ ch.mods.push({id:uidG(),src:c[0],target:x[0],val:x[1],type:x[2],when:'toggle',group:gid,note:c[3]||''}); }); }); log('Added toggles: '+r.data.map(function(c){return c[0];}).join(', ')+'.'); }; }); },
  tempNew:function(){ var P=TEMP_PRESETS[+(($('tmp-preset')||{}).value||0)]||TEMP_PRESETS[TEMP_PRESETS.length-1], id='t'+uidG().slice(1);
    ch.tempSrc=(ch.tempSrc||[]).concat([{id:id,name:P[0]==='Other'?'':P[0],slots:P[1],on:true,excl:P[2],act:P[3]||'',uses:P[4]||'',used:0,rest:'keep',notes:''}]); UI.openNew='tmp-ed-'+id; log('Added a source of temporary talents'+(P[0]==='Other'?'':': '+P[0])+'.'); },
  tempAct:function(el){ var r=pickRefs().filter(function(x){ return x.p.id===el.dataset.id; })[0], p=r&&r.p, s=p&&tempSrc(ch,p.temp); if(!s||!tempLim(s)) return 'skip';
    if(p.on){ p.on=false; UI.toast=(p.name||'The talent')+' is no longer active.'; return; }
    var U=tempN(s,'uses'); if(U!=null&&n0(s.used)>=U){ toast('No uses of '+(s.name||'this source')+' left today.'); return 'skip'; }
    var A=tempN(s,'act'), on=tempPicks(s.id).filter(function(x){ return x.p.on; }).map(function(x){ return x.p; }).sort(function(a,b){ return n0(a.onAt)-n0(b.onAt); }), out=[];
    while(on.length&&on.length>=Math.max(1,A)){ var o=on.shift(); o.on=false; out.push(o.name||'a talent'); }
    p.on=true; p.onAt=Date.now(); if(U!=null) s.used=n0(s.used)+1; if(s.on===false) s.on=true;
    say((p.name||'The talent')+' active'+(out.length?' (replaces '+out.join(', ')+')':'')+(U!=null?'; '+plural(Math.max(0,U-s.used),'use')+' left':'')+'.'); },
  tempUses:function(el){ var s=tempSrc(ch,el.dataset.id); if(!s||!n0(s.used)) return 'skip'; s.used=0; say((s.name||'The source')+': uses back to full.'); },
  tempTog:function(el){ var s=tempSrc(ch,el.dataset.id); if(!s) return 'skip'; s.on=s.on===false; var off=[];
    if(s.on&&String(s.excl||'').trim()) (ch.tempSrc||[]).forEach(function(o){ if(o!==s&&o.on!==false&&String(o.excl||'').trim().toLowerCase()===String(s.excl).trim().toLowerCase()){ o.on=false; off.push(o.name||'another source'); } });
    say((s.name||'The source')+(s.on?' on':' off')+(off.length?' ('+off.join(', ')+' off)':'')+'.'); },
  tempAdd:function(el){ var id=el.dataset.id, s=tempSrc(ch,id); if(!s) return 'skip'; var nm=(($('tmpn-'+id)||{}).value||'').trim(), sp=(($('tmps-'+id)||{}).value||'').trim();
    if(!nm){ toast('Type the talent’s name first.'); return 'skip'; }
    ch.extraPicks=(ch.extraPicks||[]).concat([{id:newId(),kind:'talent',name:nm,sphere:sp,tkind:sp?sphereKind(sp):'',temp:id,notes:''}]); log('Temporary talent from '+(s.name||'a source')+': '+nm+(sp?' ('+sp+')':'')+'.'); },
  tempDel:function(el){ var id=el.dataset.id, s=tempSrc(ch,id); if(!s) return 'skip'; var n=tempPicks(id).length;
    return confirmBox('Remove '+(s.name||'this source')+'?',n?'Its '+plural(n,'temporary talent')+' go too. Undo can bring them back.':'Undo can bring it back.','Remove',true).then(function(ok){ return ok?function(){
      ch.tempSrc=(ch.tempSrc||[]).filter(function(x){ return x.id!==id; }); (ch.levels||[]).forEach(function(l){ l.picks=(l.picks||[]).filter(function(p){ return p.temp!==id; }); }); ch.extraPicks=(ch.extraPicks||[]).filter(function(p){ return p.temp!==id; });
      log('Removed '+(s.name||'a source of temporary talents')+(n?' and its '+plural(n,'talent'):'')+'.'); }:null; }); },
  reanMass:function(){ var L=(ch.companions||[]).map(function(c,i){ return {c:c,i:i,o:reanOn(c)?compStats(c):null}; }).filter(function(x){ return x.o&&x.c.on===false&&x.c.rean.dur!=='conc'&&!(x.o.hpMax-n0(x.c.dmg)<=0&&!reanVars(x.c).bloody); });
    if(!L.length){ toast('No collapsed undead to raise. (Your sustained undead is raised on its own.)'); return 'skip'; }
    var P=reanPool(), dcl=deathCL(), sr=spRes(), tally=function(ids){ var X=L.filter(function(x){ return ids.indexOf(x.i)>=0; });
      return {X:X,cast:X.reduce(function(a,x){ return a+x.o.rean.castHD; },0),cnt:X.reduce(function(a,x){ return a+x.o.rean.counts; },0),cost:X.length?2+(X.some(function(x){ return x.c.rean.dur==='perm'; })?2:0):0}; };
    var pick=function(root){ var f=rd(root); return L.filter(function(x){ return f.c('m-'+x.i); }).map(function(x){ return x.i; }); };
    return modal({title:'Raise several at once',html:'<p class="note">One casting with Mass Death Magic: 1 spell point +1'+(L.some(function(x){ return x.c.rean.dur==='perm'; })?' (+2 if any are permanent)':'')+'. The limits apply to the total: up to '+2*dcl+' Hit Dice when casting, and your pool ('+P.used+' of '+P.pool+' in use now).</p>'+
        L.map(function(x){ var I=x.o.rean; return fCheck('m-'+x.i,esc(x.c.name||I.title)+' <span class="note">'+I.castHD+' HD when casting · '+I.counts+' of your pool'+(x.c.rean.dur==='perm'?' · permanent':'')+'</span>',false,false); }).join(''),
      buttons:[{label:'Cancel',value:null},{label:'Raise',value:'ok',primary:true}],read:pick,
      check:function(root,v){ if(v!=='ok') return ''; var t=tally(pick(root)); if(!t.X.length) return 'Tick at least one.'; if(t.cast>2*dcl) return 'Together they count as '+t.cast+' Hit Dice when casting, over your '+2*dcl+' maximum.';
        if(P.used+t.cnt>P.pool) return 'That’s '+(P.used+t.cnt)+' of '+P.pool+' Hit Dice: collapse or release some undead first.'; if(sr&&n0(sr.cur)<t.cost) return 'Not enough '+sr.name+' ('+n0(sr.cur)+' left, '+t.cost+' needed).'; return ''; }})
      .then(function(r){ if(r.value!=='ok'||!r.data||!r.data.length) return null; return function(){ var t=tally(r.data), sust=deathTal().sustained; if(sr) sr.cur=n0(sr.cur)-t.cost;
        t.X.forEach(function(x){ var c=ch.companions[x.i]; c.on=true; if(c.rean.dur==='timed'){ c.rean.total=c.rean.left=(sust?600:10)*dcl; } else { c.rean.left=null; c.rean.total=null; } });
        say('Raised '+t.X.map(function(x){ return ch.companions[x.i].name||x.o.rean.title; }).join(', ')+(sr?' (−'+t.cost+' '+sr.name+')':'')+'. '+(P.used+t.cnt)+' of '+P.pool+' Hit Dice in use.'); }; }); },
  seqAdd:function(el){ ch.seq=ch.seq&&typeof ch.seq==='object'?ch.seq:{n:0}; var n=n0(ch.seq.n), d=+el.dataset.n, mx=seqMax(); var m=Math.max(0,Math.min(mx,n+d)); if(m===n) return 'skip'; ch.seq.n=m;
    UI.toast=d>0?(n?'Sequence: '+m+' links.':'Sequence started (1 link).'):(m?'Sequence: '+m+' links.':'The sequence ends (0 links).'); },
  seqEnd:function(){ if(!ch.seq||!n0(ch.seq.n)) return 'skip'; var n=ch.seq.n; ch.seq.n=0; UI.toast='Sequence ended ('+n+' links).'; },
  wsAll:function(){ UI.wsAll=!UI.wsAll; return 'ui'; },
  wsMake:function(el){ var k=el.dataset.k, W=ch.ws[k], nm=el.dataset.n, lim=wsLimit(k); if(lim!=null&&wsCount(k)>=lim){ toast('You can have only '+lim+' prepared at one time.'); return 'skip'; } W.made=W.made||[]; var m=W.made.filter(function(x){ return x.name===nm; })[0]; if(m) m.n=n0(m.n)+1; else W.made.push({id:'w'+uidG().slice(1),name:nm,n:1}); UI.toast='Made '+nm+'.'; },
  wsOther:function(el){ var k=el.dataset.k, nm=(($('ws-other-'+k)||{}).value||'').trim(); if(!nm){ toast('Type what you made first.'); return 'skip'; } var W=ch.ws[k]; W.made=(W.made||[]).concat([{id:'w'+uidG().slice(1),name:nm,n:1}]); UI.toast='Added '+nm+'.'; },
  wsUse:function(el){ var W=ch.ws[el.dataset.k], m=(W.made||[]).filter(function(x){ return x.id===el.dataset.id; })[0]; if(!m) return 'skip'; m.n=n0(m.n)-1; if(m.n<=0) W.made=W.made.filter(function(x){ return x!==m; }); log('Used '+m.name+'.'); UI.toast=(el.dataset.k==='tech'?'Disassembled ':'Used ')+m.name+(m.n>0?' ('+m.n+' left)':'')+'.'; },
  wsDel:function(el){ var W=ch.ws[el.dataset.k]; W.made=(W.made||[]).filter(function(x){ return x.id!==el.dataset.id; }); },
  herbAdj:function(el){ var W=ch.ws.herb, t=el.dataset.t; W.herbs=W.herbs||{}; var v=Math.max(0,n0(W.herbs[t])+(+el.dataset.n)); if(v===n0(W.herbs[t])) return 'skip'; W.herbs[t]=v; },
  herbBatch:function(){ var W=ch.ws.herb, S=wsSkill('herb'), om=W.om&&ABS[W.om]?D.mod[W.om]:D.om; if(n0(W.batches)>=Math.max(0,om)) return 'skip'; W.batches=n0(W.batches)+1; say('Gathered a batch of herbs: add '+plural(Math.max(0,S.r+om),'herb')+' to the types you picked ('+W.batches+' of '+Math.max(0,om)+' today).'); },
  techCh:function(el){ var W=ch.ws.tech, S=wsSkill('tech'), mx=Math.max(4,S.r+wsTals('tech').length), v=Math.max(0,Math.min(mx,n0(W.charges)+(+el.dataset.n))); if(v===n0(W.charges)) return 'skip'; W.charges=v; UI.toast='Charges: '+v+' / '+mx+'.'; },
  tinkAdd:function(){ var nm=(($('ws-gizmo')||{}).value||'').trim(); if(!nm){ toast('Type the gizmo’s name first.'); return 'skip'; } var W=ch.ws.tink; W.gizmos=(W.gizmos||[]).concat([{id:'g'+uidG().slice(1),name:nm,lvl:'',bat:/battery/i.test(nm),dep:false}]); log('Crafted '+nm+'.'); },
  tinkDel:function(el){ var W=ch.ws.tink, g=(W.gizmos||[])[+el.dataset.i]; if(!g) return 'skip'; W.gizmos.splice(+el.dataset.i,1); log('Removed '+(g.name||'a gizmo')+'.'); },
  tinkDep:function(el){ var g=(ch.ws.tink.gizmos||[])[+el.dataset.i]; if(!g) return 'skip'; g.dep=!g.dep; UI.toast=(g.name||'Gizmo')+(g.dep?' depleted.':' ready.'); },
  tinkMaint:function(){ var n=0; (ch.ws.tink.gizmos||[]).forEach(function(g){ if(g.dep){ g.dep=false; n++; } }); if(!n) return 'skip'; say('Maintained your gizmos: '+plural(n,'gizmo')+' restored.'); },
  trapPlace:function(){ var kind=(($('trap-kind')||{}).value||'Trap'), r=parseInt((($('trap-check')||{}).value||''),10); if(isNaN(r)){ toast('Type your Craft (traps) check result first.'); return 'skip'; }
    if(r<=5){ toast('A check of '+r+' doesn’t beat DC 5: the trap isn’t placed.'); return 'skip'; } var W=ch.ws.trap; W.placed=(W.placed||[]).concat([{id:'p'+uidG().slice(1),kind:kind,left:r-5}]); say(kind+' placed for '+plural(r-5,'round')+'.'); },
  trapTick:function(el){ var W=ch.ws.trap, t=(W.placed||[]).filter(function(x){ return x.id===el.dataset.id; })[0]; if(!t) return 'skip'; t.left=n0(t.left)-1; if(t.left<=0){ W.placed=W.placed.filter(function(x){ return x!==t; }); UI.toast=t.kind+' is gone (time’s up).'; } },
  trapDel:function(el){ var W=ch.ws.trap; W.placed=(W.placed||[]).filter(function(x){ return x.id!==el.dataset.id; }); },
  persNew:function(){ var P=ch.pers||(ch.pers={list:[],active:'',qc:0,borrow:[]}), id='q'+uidG().slice(1);
    P.list=(P.list||[]).concat([{id:id,name:'',look:'',tropes:[{k:'',alt:false}],quirks:[],notes:''}]);
    ch.tempSrc=(ch.tempSrc||[]).concat([{id:'ps-'+id,name:'Persona: ',slots:'',on:false,excl:'',act:'',uses:'',used:0,rest:'keep',notes:'',pers:id}]);
    ch.groups=(ch.groups||[]).concat([{id:'pg-'+id,name:'Persona: ',on:false,kind:'buff'}]); UI.focusNew='[data-f="pers.list.'+(P.list.length-1)+'.name"]'; log('New persona.'); },
  persPrep:function(el){ say(persSwitch(el.dataset.id||'','prep')); },
  persQuick:function(el){ var P=ch.pers, t=trLvl(ch); if(n0(P.qc)>=persQC(t)){ toast('No Quick Changes left today.'); return 'skip'; } P.qc=n0(P.qc)+1; say(persSwitch(el.dataset.id||'','quick')+' '+Math.max(0,persQC(t)-P.qc)+' left today.'); },
  persQcReset:function(){ if(!n0(ch.pers.qc)) return 'skip'; ch.pers.qc=0; say('Quick Changes back to full.'); },
  persQAdd:function(el){ var p=ch.pers.list[+el.dataset.i]; if(!p) return 'skip'; var v=(($('pq-'+p.id)||{}).value||'').split('|'); if(!v[1]) return 'skip';
    if((p.quirks||[]).length>=persQuirkN(trLvl(ch))){ toast('This persona already has its '+persQuirkN(trLvl(ch))+' quirks at your level.'); return 'skip'; }
    p.quirks=(p.quirks||[]).concat([{k:v[0],n:v[1]}]); log((p.name||'Persona')+': quirk '+v[1]+'.'); },
  persQDel:function(el){ var p=ch.pers.list[+el.dataset.i]; if(!p) return 'skip'; p.quirks.splice(+el.dataset.j,1); },
  persPickAdd:function(el){ var id=el.dataset.id, nm=(($('ppn-'+id)||{}).value||'').trim(), kd=(($('ppk-'+id)||{}).value)==='feat'?'feat':'talent', sp=kd==='talent'?(($('pps-'+id)||{}).value||'').trim():'';
    if(!nm){ toast('Type the feat or talent first.'); return 'skip'; }
    ch.extraPicks=(ch.extraPicks||[]).concat([{id:newId(),kind:kd,name:nm,sphere:sp,tkind:sp?sphereKind(sp):'',temp:'ps-'+id,notes:''}]); log(((persOf(ch,id)||{}).name||'Persona')+': '+nm+'.'); },
  persPickDel:function(el){ var id=el.dataset.id; (ch.levels||[]).forEach(function(l){ l.picks=(l.picks||[]).filter(function(q){ return q.id!==id; }); }); ch.extraPicks=(ch.extraPicks||[]).filter(function(q){ return q.id!==id; }); },
  deckDraw:function(el){ var d=ch.deck, n=el.dataset.n?+el.dataset.n:deckDrawN(d); UI.toast=deckDrewMsg(d,deckDrawCards(d,n),n); },
  deckFresh:function(){ var d=ch.deck, n=deckDrawN(d); d.piles.deck=d.piles.deck.concat(d.piles.hand); d.piles.hand=[]; deckShuffle(d.piles.deck); UI.toast='Fresh Hand: hand shuffled in. '+deckDrewMsg(d,deckDrawCards(d,n),n); },
  deckPeek:function(){ var d=ch.deck, x=d.piles.deck[0], c=x&&deckCard(d,x); toast(c?'Top of the deck: '+(c.name||'Unnamed card')+'.':'The deck is empty.',true); return 'skip'; },
  deckBottom:function(){ var d=ch.deck; if(!d.piles.deck.length) return 'skip'; var x=d.piles.deck.shift(), c=deckCard(d,x); d.piles.deck.push(x); UI.toast=(c&&c.name||'The top card')+' went to the bottom of the deck.'; },
  deckManDel:function(el){ var d=ch.deck; if(!d.man[+el.dataset.i]) return 'skip'; d.man.splice(+el.dataset.i,1); },
  deckShuffle:function(){ deckShuffle(ch.deck.piles.deck); UI.toast='Deck shuffled.'; },
  deckMove:function(el){ var d=ch.deck, cid=el.dataset.c, to=el.dataset.to; if(!deckCard(d,cid)) return 'skip'; deckPileIds(d).forEach(function(k){ d.piles[k]=d.piles[k].filter(function(x){ return x!==cid; }); });
    d.piles[to].push(cid); if(to==='deck') deckShuffle(d.piles.deck); },
  deckReset:function(){ var d=ch.deck; return confirmBox('Reset the deck?','Every card in every pile goes back into the deck, shuffled.','Reset').then(function(ok){ return ok?function(){ deckPileIds(d).forEach(function(k){ if(k!=='deck'){ d.piles.deck=d.piles.deck.concat(d.piles[k]||[]); d.piles[k]=[]; } }); deckShuffle(d.piles.deck); UI.toast='All cards back in the deck, shuffled.'; }:null; }); },
  deckBack:function(el){ var d=ch.deck, k=el.dataset.k; d.piles.deck=d.piles.deck.concat(d.piles[k]||[]); d.piles[k]=[]; deckShuffle(d.piles.deck); UI.toast=deckPileName(d,k)+' shuffled into the deck.'; },
  deckAdd:function(el){ var d=ch.deck, m=!!el.dataset.mana; d.cards.push({id:'k'+uidG().slice(1),name:m?'Mana Point':'',cost:'',color:'',notes:'',n:m?5:1,mana:m,act:''}); deckSync(d); UI.focusNew='[data-f="deck.cards.'+(d.cards.length-1)+'.'+(m?'n':'name')+'"]'; },
  deckDel:function(el){ var d=ch.deck, i=+el.dataset.i, c=d.cards[i]; if(!c) return 'skip'; return askRemove('“'+(c.name||'this card')+'” and its '+plural(c.n,'copy','copies'),'',function(){ d.cards.splice(i,1); deckSync(d); }); },
  deckPile:function(){ var d=ch.deck; d.custom.push({id:'p'+uidG().slice(1),name:'Pile '+(d.custom.length+1)}); deckSync(d); },
  deckPileDel:function(el){ var d=ch.deck, x=d.custom[+el.dataset.i]; if(!x) return 'skip'; d.piles.deck=d.piles.deck.concat(d.piles[x.id]||[]); delete d.piles[x.id]; d.custom.splice(+el.dataset.i,1); UI.toast='Its cards went to the bottom of the deck.'; },
  persMod:function(el){ var p=persOf(ch,el.dataset.id); if(!p) return 'skip'; ch.mods.push({id:uidG(),src:p.name||'Persona',target:'saves',val:'0',type:'untyped',when:'toggle',group:'pg-'+p.id}); goTab('mods'); UI.focusNew='[data-tgt="'+(ch.mods.length-1)+'"]'; log('New modifier for '+(p.name||'the persona')+': set what it affects.'); },
  persDel:function(el){ var id=el.dataset.id, p=persOf(ch,id); if(!p) return 'skip';
    return confirmBox('Remove '+(p.name||'this persona')+'?','Its feats, talents and modifiers go too. Undo can bring it back.','Remove',true).then(function(ok){ return ok?function(){ var P=ch.pers;
      P.list=P.list.filter(function(x){ return x.id!==id; }); if(P.active===id) P.active=''; ch.tempSrc=(ch.tempSrc||[]).filter(function(x){ return x.id!=='ps-'+id; });
      (ch.levels||[]).forEach(function(l){ l.picks=(l.picks||[]).filter(function(q){ return q.temp!=='ps-'+id; }); }); ch.extraPicks=(ch.extraPicks||[]).filter(function(q){ return q.temp!=='ps-'+id; });
      ch.groups=(ch.groups||[]).filter(function(g){ return g.id!=='pg-'+id; }); ch.mods=(ch.mods||[]).filter(function(m){ return m.group!=='pg-'+id; }); log('Removed '+(p.name||'a persona')+'.'); }:null; }); },
  reanRaise:function(el){ var c=ch.companions[+el.dataset.i]; if(!reanOn(c)) return 'skip'; var o=compStats(c), I=o.rean, R=c.rean, nm=c.name||I.title;
    if(o.hpMax-n0(c.dmg)<=0&&!reanVars(c).bloody){ toast('It was destroyed at 0 hit points, so it can’t be reanimated again.'); return 'skip'; }
    if(I.castHD>I.maxCast){ toast('Too many Hit Dice to raise: it counts as '+I.castHD+' when casting, over your '+I.maxCast+' maximum.'); return 'skip'; }
    var sr=spRes(), cost=I.sp; if(cost&&sr){ if(n0(sr.cur)<cost){ toast('Not enough '+sr.name+' ('+n0(sr.cur)+' left, '+cost+' needed).'); return 'skip'; } sr.cur=n0(sr.cur)-cost; }
    var gone=[]; if(R.dur==='conc') ch.companions.forEach(function(x){ if(x!==c&&reanOn(x)&&x.rean.dur==='conc'&&x.on!==false){ x.on=false; x.rean.left=null; gone.push(x.name||'your other sustained undead'); } });
    var P=reanPool(c.id), after=P.used+I.counts; c.on=true;
    if(R.dur==='timed'){ R.total=R.left=(deathTal().sustained?600:10)*I.dcl; } else { R.left=null; R.total=null; }
    say(nm+' reanimated'+(cost&&sr?' (−'+cost+' '+sr.name+')':'')+'. '+(gone.length?gone.join(', ')+' collapsed (only one sustained undead). ':'')+(after>P.pool?'That’s '+after+' of '+P.pool+' Hit Dice: collapse or release some undead.':after+' of '+P.pool+' Hit Dice in use.')); },
  reanTick:function(el){ var c=ch.companions[+el.dataset.i]; if(!reanOn(c)||c.rean.left==null) return 'skip'; var R=c.rean; R.left=Math.max(0,n0(R.left)-(+el.dataset.n));
    if(!R.left){ R.left=null; c.on=false; say((c.name||compStats(c).rean.title)+' collapses: time’s up.'); } },
  reanEnd:function(el){ var c=ch.companions[+el.dataset.i]; if(!reanOn(c)) return 'skip'; c.on=false; c.rean.left=null; say((c.name||compStats(c).rean.title)+' collapses.'); },
  reanStart:function(el){ var c=ch.companions[+el.dataset.i]; if(!c||c.kind!=='undead') return 'skip'; if(c.rean){ c.rean.v2=false; reanClean(c); c.rean.tmpl=c.rean.tmpl==='skeleton'?'skeleton':'zombie'; say((c.name||'The undead')+' is worked out from its corpse again.'); return; } c.rean=reanBlank(); c.rean.v2=false; reanClean(c); c.attacks=(c.attacks||[]).filter(function(a){ return !/^(slam|claws?)$/i.test(String(a.name||'').trim()); }); say((c.name||'The undead')+' is now worked out from its corpse.'); },
  cExport:function(el){ var L=ch.companions||[]; if(!L.length) return 'skip'; var G=cmpGroups(), pre=el.dataset.g&&G.indexOf(el.dataset.g)>=0?'g:'+el.dataset.g:'all';
    var opts=[['all','All companions ('+L.length+')']].concat(G.map(function(g){ return ['g:'+g,'Group: '+g+' ('+L.filter(function(c){ return cgrp(c)===g; }).length+')']; })).concat(L.map(function(c){ return ['c:'+c.id,(c.name||'Unnamed')+' ('+(CKN[c.kind]||'Creature')+')']; }));
    var pick=function(v){ return v==='all'?L.slice():v.indexOf('g:')===0?L.filter(function(c){ return cgrp(c)===v.slice(2); }):L.filter(function(c){ return 'c:'+c.id===v; }); };
    var nG=function(v){ var X=cmpCarried(ch,pick(v).map(function(c){ return c.id; })); return X.gear.length+X.containers.length; };
    modal({title:'Export Companions',html:fSel('what','Which',opts,pre)+'<div data-cg>'+fCheck('gear','Include what they carry',true)+'</div><p class="note">Saves a file you can import into another character (Companions → Import…), or share. They’re saved unhurt, and without links to this character (mount, possession, packs, a shapeshift form).</p>',
      buttons:[{label:'Cancel',value:null},{label:'Export',value:'ok',primary:true}],
      onOpen:function(root){ var sel=root.querySelector('[name=what]'), box=root.querySelector('[data-cg]'), upd=function(){ var n=nG(sel.value); box.hidden=!n; box.querySelector('span').textContent='Include what they carry ('+plural(n,'item')+')'; }; sel.addEventListener('change',upd); upd(); },
      read:function(root){ return {what:rd(root).s('what'),gear:rd(root).c('gear')}; }})
    .then(function(r){ if(r.value!=='ok'||!r.data) return; var X=pick(r.data.what); if(!X.length) return;
      var nm=r.data.what.indexOf('c:')===0?(X[0].name||'companion'):r.data.what.indexOf('g:')===0?r.data.what.slice(2):(ch.name||'character');
      download(slug(nm)+(X.length===1?'.companion.json':'.companions.json'),JSON.stringify(cmpExportData(X,r.data.gear&&nG(r.data.what)>0),null,1),'application/json'); });
    return 'skip'; },
  cImport:function(){ return pickFile('Import Companions','A companion file exported from this sheet. A character file, a sheet saved as a file or a backup works too: you choose which of its companions to bring in. You can also drop a file on the page.','cmp').then(function(o){ if(!o) return null;
    if(o.app!=='spheres-sheet-companion'&&o.app!=='spheres-sheet'&&o.app!=='spheres-sheet-backup'){ alertBox('That isn’t a companion or character file from this sheet.'); return null; } return cmpImportFlow(o); }); },
  cMore:function(el){ var id=el.dataset.id; UI.cmpMore=UI.cmpMore===id?null:id; UI.focusSel='#cmp-'+CSS.escape(id)+' [data-a="cMore"]'; return 'ui'; },
  cFold:function(el){ var id=el.dataset.id; if(!(ch.companions||[]).some(function(c){ return c.id===id; })) return 'skip'; cmpSetFold([id],!own(cmpFoldMap(),id)); return 'ui'; },
  cFoldAll:function(el){ cmpSetFold((ch.companions||[]).filter(function(c){ return cmpShown(c)&&cmpMatch(c); }).map(function(c){ return c.id; }),el.dataset.v==='1'); return 'ui'; },
  /* portrait (artPick, artCrop) */
  /* the large view: the sharp crop (the card until it arrives), and the whole picture when there is one */
  artView:function(){ var A=ch.art||{}; if(!artHas(A)) return 'skip'; var nm=ch.name||'this character', first=artSrc(A,'b')||artSrc(A,'c')||A.th;
    modal({title:ch.name||'Portrait',html:'<img class="artbig" id="artBig" src="'+esc(first)+'" alt="Portrait of '+esc(nm)+'"><div class="row" style="justify-content:center;margin:8px 0 0"><button class="mini" id="artWhole" hidden aria-pressed="false">Whole picture</button></div>',buttons:[{label:'Close',value:null,primary:true}],
      onOpen:function(root){ var im=root.querySelector('#artBig'), wb=root.querySelector('#artWhole'), U={b:'',f:''}, show=function(){ var w=wb.getAttribute('aria-pressed')==='true'; im.classList.toggle('whole',w); wb.textContent=w?'Portrait crop':'Whole picture'; if(w?U.f:U.b) im.src=w?U.f:U.b; };
        wb.addEventListener('click',function(){ wb.setAttribute('aria-pressed',String(wb.getAttribute('aria-pressed')!=='true')); show(); });
        var get=function(k){ var P=A.pics||{}; return P[k]?Promise.resolve(P[k]):A.p?picGet(A.p,k):Promise.resolve(''); };
        get('b').then(function(u){ if(u){ U.b=u; show(); } }); get('f').then(function(u){ if(u){ U.f=u; wb.hidden=false; } }); } }); return 'skip'; },
  artSet:function(){ return artPick().then(function(r){ if(!r) return null; return function(){ var A=ch.art||{}, old=(A.old||[]).concat(A.p?[A.p]:[]);
    ch.art={th:r.th,p:'',old:old,pics:r.pics}; artAdopt(ch); UI.toast='Portrait saved'; }; }); },
  artDel:function(){ var A=ch.art||{}; if(!artHas(A)) return 'skip'; ch.art={th:'',p:'',old:(A.old||[]).concat(A.p?[A.p]:[])}; UI.toast='Portrait removed'; UI.focusSel='[data-a="artSet"]'; },
  /* arranging the Play page (playLay, playSet) */
  pArr:function(){ UI.playArr=!UI.playArr; UI.focusSel=UI.playArr?'.parrbar [data-a="pArr"]':'.parr [data-a="pArr"]'; return 'ui'; },
  pFold:function(el){ var k=el.dataset.k, m=playFoldMap(); if(!own(PLAY_N,k)) return 'skip'; if(m[k]) delete m[k]; else m[k]=1; lsSet('spheres-play-fold:'+ch.id,m); UI.focusSel='#play-'+k+' [data-a="pFold"]'; return 'ui'; },
  pMv:function(el){ var k=el.dataset.k, Y=playLay(), c=Y.L.indexOf(k)>=0?Y.L:Y.R, i=c.indexOf(k), d=+el.dataset.d<0?-1:1, j=playStep(c,k,d); if(i<0||j<0) return 'skip';
    c.splice(i,1); c.splice(j,0,k); playSet(Y); UI.focusSel='#play-'+k+' [data-a="pMv"][data-d="'+d+'"]'; },
  pSide:function(el){ var k=el.dataset.k, Y=playLay(), a=Y.L.indexOf(k)>=0?Y.L:Y.R, b=a===Y.L?Y.R:Y.L, i=a.indexOf(k); if(i<0) return 'skip';
    /* the same height on the page: after as many drawn cards as were above it */
    var sh=UI.playShown||{}, n=a.slice(0,i).filter(function(x){ return sh[x]; }).length, at=0; while(at<b.length&&n>0){ if(sh[b[at]]) n--; at++; }
    a.splice(i,1); b.splice(at,0,k); playSet(Y); UI.focusSel='#play-'+k+' [data-a="pSide"]'; },
  pHide:function(el){ var k=el.dataset.k, Y=playLay(); if(!own(PLAY_N,k)||Y.hide.indexOf(k)>=0) return 'skip';
    [Y.L,Y.R].forEach(function(c){ var i=c.indexOf(k); if(i>=0) c.splice(i,1); }); Y.hide.push(k); playSet(Y); UI.focusSel='.parrbar [data-a="pShow"][data-k="'+k+'"]'; },
  pShow:function(el){ var k=el.dataset.k, Y=playLay(), i=Y.hide.indexOf(k); if(i<0) return 'skip';
    Y.hide.splice(i,1); ch.play.hide=Y.hide; /* playLay puts it back in its standard column */ playSet(playLay()); UI.focusSel='#play-'+k+' [data-a="pHide"]'; },
  pReset:function(){ ch.play={L:[],R:[],hide:[]}; UI.focusSel='.parrbar [data-a="pArr"]'; },
  cFilterOff:function(){ UI.cmpQ=''; UI.cmpKind=''; UI.cmpAct=false; var q=$('cmpQ'); if(q) q.value=''; return 'ui'; },
  cMove:function(el){ var i=+el.dataset.i, j=cmpNeighbour(i,+el.dataset.d<0?-1:1), L=ch.companions; if(!L||!L[i]||j<0) return 'skip'; var c=L.splice(i,1)[0]; L.splice(j,0,c); UI.focusSel='#cmp-'+CSS.escape(c.id)+' [data-a="cMove"][data-d="'+(+el.dataset.d<0?-1:1)+'"]'; },
  cCopy:function(el){ var i=+el.dataset.i, c=ch.companions[i]; if(!c) return 'skip';
    return modal({title:'Copy '+(c.name||'this companion'),html:fNum('n','How many copies',1,1,20)+'<p class="note">Each copy is a separate companion, placed after this one, with its stats, attacks, bonuses and notes. Copies start unhurt'+(reanOn(c)?' and not raised':'')+'; what it carries, being your mount or possessed stays with this one.</p>',buttons:[{label:'Cancel',value:null},{label:'Copy',value:'ok',primary:true}],read:function(root){ return rd(root).n('n'); }})
    .then(function(r){ if(r.value!=='ok') return null; var n=Math.max(1,Math.min(20,r.data||1)); return function(){ var L=ch.companions, at=L.indexOf(c); if(at<0) return; var made=[]; UI.cmpMore=null;
      for(var k=0;k<n;k++){ var x=cmpCopy(c,L.map(function(z){ return z.name; })); made.push(x); L.splice(at+1+k,0,x); }
      if(cmpFolded(c)) cmpSetFold(made.map(function(x){ return x.id; }),true);
      log('Copied '+(c.name||'a companion')+(n>1?' ×'+n:'')+'.'); UI.toast=n>1?plural(n,'copy','copies')+' added.':'Added '+(made[0].name||'a copy')+'.'; }; }); },
  cGrpRen:function(el){ var g=el.dataset.g, M=(ch.companions||[]).filter(function(c){ return cgrp(c)===g; }); if(!g||!M.length) return 'skip';
    return modal({title:'Rename “'+g+'”',html:'<label class="fld"><span>New name (blank = no group)</span><input type="text" name="n" maxlength="40" value="'+esc(g)+'" list="cmpGrps"></label><p class="note">Moves all '+plural(M.length,'companion')+' in it. A name that’s already a group joins the two.</p>',buttons:[{label:'Cancel',value:null},{label:'Rename',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim().slice(0,40); }})
    .then(function(r){ if(r.value!=='ok'||r.data===g) return null; return function(){ M.forEach(function(c){ if(r.data) c.grp=r.data; else delete c.grp; }); }; }); },
  cGrpOff:function(el){ var g=el.dataset.g, M=(ch.companions||[]).filter(function(c){ return cgrp(c)===g; }); if(!g||!M.length) return 'skip'; M.forEach(function(c){ delete c.grp; }); UI.toast='“'+g+'” ungrouped ('+plural(M.length,'companion')+').'; },
  cAdd:function(){ var k=($('cmp-kind')||{}).value||'conj', c=blankComp(k); c.name=k==='conj'?'Companion':''; ch.companions=(ch.companions||[]).concat([c]); UI.focusNew='[data-f="companions.'+(ch.companions.length-1)+'.name"]'; log('Added a companion ('+CKN[k]+').'); },
  cDel:function(el){ var i=+el.dataset.i, c=ch.companions[i]; if(!c) return 'skip'; var mine=(ch.gear||[]).filter(function(g){ return (g.where||'')==='c:'+c.id; }).length; return askRemove(c.name?'“'+c.name+'”':'this companion',(mine?'What it carries ('+plural(mine,'item')+') goes back to you. ':'')+(ch.possess&&ch.possess.host===c.id?'Your possession of it ends.':''),function(){ if(ch.possess&&ch.possess.host===c.id) possLeave(false); if(ch.mount&&ch.mount.id===c.id) delete ch.mount; ch.companions=ch.companions.filter(function(x){ return x!==c; }); (ch.gear||[]).concat(ch.containers||[]).forEach(function(g){ if((g.where||'')==='c:'+c.id) g.where=''; }); }); },
  cOn:function(el){ var c=ch.companions[+el.dataset.i]; if(!c) return 'skip'; var on=c.on===false, rule=!!ch.rules.compLimit;
    var grp=rule&&c.pack?packMembers(c.pack):[c]; grp.forEach(function(x){ x.on=on; });
    log((c.pack&&rule?packName(c.pack)+' ('+grp.length+')':(c.name||'Companion'))+(on?(rule?' is active.':' is present.'):(rule?' is no longer active.':' is gone.')));
    var w=on?compLimitWarn():''; if(w) UI.toast=w; },
  cMount:function(el){ var c=ch.companions[+el.dataset.i]; if(!c) return 'skip'; if(ch.mount&&ch.mount.id===c.id){ delete ch.mount; log((c.name||'Companion')+' is no longer your mount.'); return; }
    ch.mount={id:c.id,on:false,frenzy:false}; log((c.name||'Companion')+' is your mount.'); },
  mountOn:function(){ var m=mountOf(); if(!m) return 'skip'; ch.mount.on=!ch.mount.on; if(ch.mount.on){ m.on=true; } else ch.mount.frenzy=false;
    log(ch.mount.on?'Mounted on '+(m.name||'your mount')+'.':'Dismounted.'); var w=ch.mount.on?compLimitWarn():''; if(w) UI.toast=w; },
  mountFrenzy:function(){ if(!ch.mount||!ch.mount.on) return 'skip'; ch.mount.frenzy=!ch.mount.frenzy; say(ch.mount.frenzy?'Frenzy Rider: you −'+frenzyN(ch)+', your mount +'+frenzyN(ch)+' on natural attacks, until your next turn.':'Frenzy Rider off.'); },
  cPackOut:function(el){ var c=ch.companions[+el.dataset.i]; if(!c) return 'skip'; c.pack=''; },
  cHp:function(el){ var i=+el.dataset.i, c=ch.companions[i]; if(!c) return 'skip'; var inp=$('camt-'+c.id), n=Math.max(0,parseInt(inp&&inp.value,10)||0); if(!n) return 'skip'; var k=el.dataset.k;
    if(k==='dmg'){ var t=Math.min(n0(c.temp),n); c.temp=n0(c.temp)-t; c.dmg=n0(c.dmg)+(n-t); } else if(k==='heal') c.dmg=Math.max(0,n0(c.dmg)-n); else c.temp=Math.max(n0(c.temp),n);
    log((c.name||'Companion')+': '+(k==='dmg'?'took '+n+' damage':k==='heal'?'healed '+n:'temporary hp '+n)+'.'); },
  cAddX:function(el){ var arr=getPath(ch,el.dataset.p); if(!arr) return 'skip'; var last=el.dataset.p.split('.').pop();
    arr.push(last==='attacks'?{name:'',kind:'primary',dice:'1d6',ab:'str',atk:'',dmg:''}:last==='mods'?{src:'',target:'ac',val:'0',type:'untyped',on:true}:{name:'',notes:''}); UI.focusNew='[data-f="'+el.dataset.p+'.'+(arr.length-1)+'.'+(last==='mods'?'src':'name')+'"]'; },
  cDelX:function(el){ var path=el.dataset.p, j=+el.dataset.j, arr=getPath(ch,path); if(!arr||!arr[j]) return 'skip'; return askRemove(removeName(arr[j],'this row'),'',function(){ getPath(ch,path).splice(j,1); }); },
  cModOn:function(el){ var m=((ch.companions[+el.dataset.i]||{}).mods||[])[+el.dataset.j]; if(m) m.on=m.on===false; },
  subAdd:function(el){ var inp=$(el.dataset.in), v=inp?inp.value.trim():''; if(!v) return 'skip'; var p=(getPath(ch,el.dataset.w)||[])[+el.dataset.i]; if(!p) return 'skip'; var lv=+(($(el.dataset.in+'-lv')||{}).value||0);
    p.subs=(p.subs||[]).concat(v.split(/\s*;\s*/).filter(Boolean).map(function(n){ return {name:n,lvl:lv,notes:''}; })); inp.value=''; UI.focusNew='#'+el.dataset.in; },
  subDel:function(el){ var w=el.dataset.w, i=+el.dataset.i, j=+el.dataset.j, p=(getPath(ch,w)||[])[i]; if(!p||!p.subs||!p.subs[j]) return 'skip';
    return askRemove('“'+p.subs[j].name+'”','',function(){ (getPath(ch,w)||[])[i].subs.splice(j,1); }); },
  subEdit:function(el){ var w=el.dataset.w, i=+el.dataset.i, j=+el.dataset.j, p=(getPath(ch,w)||[])[i]; if(!p||!p.subs||!p.subs[j]) return 'skip'; var x=p.subs[j];
    return modal({title:p.name||'Feature choice',html:'<label class="opt" style="display:block"><span>Name</span> <input type="text" name="nm" value="'+esc(x.name)+'" style="width:100%"></label>'+
      fSel('lv','Taken at',[['0','No level']].concat(ch.levels.map(function(l,k){ return [String(k+1),'Level '+(k+1)]; })),String(x.lvl||0))+
      '<label class="opt" style="display:block"><span>What it does</span><textarea name="tx" style="min-height:12rem">'+esc(x.notes||'')+'</textarea></label><p class="note">Blank lines start a new paragraph; **bold**, - lists and | tables | work.</p>',
      buttons:[{label:'Cancel',value:null},{label:'Save',value:'ok',primary:true}],
      read:function(root){ var f=rd(root); return {name:f.s('nm').trim()||x.name,lvl:+f.s('lv')||0,notes:f.s('tx')}; }})
      .then(function(r){ if(r.value!=='ok') return null; return function(){ var q=(getPath(ch,w)||[])[i]; if(q&&q.subs) q.subs[j]=r.data; }; }); },
  home:function(){ histNow(); if(pushT) cloudPush(); UI.home=true; if(CL.user) refreshList(); return 'ui'; },
  signIn:function(){ if(!window.SheetCloud) return 'skip'; CL.signingIn=true; var t0=Date.now(); window.SheetCloud.signIn().catch(function(e){ CL.signingIn=false;
    if(e&&e.code==='auth/popup-closed-by-user'&&Date.now()-t0>4000){ alertBox('The Google window closed without signing you in. If you had already picked your account, your browser blocked the sign-in from reaching the sheet: allow pop-ups and cookies for this site, or try again in another browser.'); return; } if(e&&e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request') alertBox('Sign-in didn’t work: '+(e.code||e.message)); }); return 'skip'; },
  signOut:function(){ if(pushT) cloudPush(); return confirmBox('Sign out?','Your characters stay in your account. Copies also stay on this device so you can keep playing offline.','Sign out').then(function(ok){ if(ok){ CL.signingOut=true; window.SheetCloud.signOut(); } return null; }); },
  openChar:function(el){ var id=el.dataset.id; if(ch&&ch.id===id){ UI.home=false; return 'ui'; } var loc=lsGet(KEY+':'+id);
    if(CL.user&&(CL.list||[]).some(function(x){return x.id===id;})){ setStat('Opening…');
      window.SheetCloud.get(id).then(function(r){ var cloud=null; try{ cloud=r&&r.json?JSON.parse(r.json):null; if(cloud) cloud.savedAt=r.savedAt; }catch(e){}
        if(loc&&cloud&&syncConflict(loc,cloud)){ openChar(loc,false); syncOpen(); }
        else if(loc&&cloud){ var useLoc=(loc.savedAt||0)>(cloud.savedAt||0); openChar(useLoc?loc:cloud,useLoc); if(!useLoc) setSynced(id,cloud.savedAt); } else if(cloud||loc) openChar(cloud||loc,!cloud); })
        .catch(function(e){ if(loc) openChar(loc,false); else alertBox('Couldn’t open it: '+(e&&e.code||'offline')); });
      return 'skip'; }
    if(loc) openChar(loc,!!CL.user); return 'skip'; },
  pinChar:function(el){ var id=el.dataset.id, x=homeList().filter(function(y){ return y.id===id; })[0]; if(!x) return 'skip'; setMeta([id],{pin:!x.meta.pin}); return 'skip'; },
  homeSort:function(el){ UI.homeSort=el.dataset.k; paint(); homeFilter(); return 'skip'; },
  orgChar:function(el){ var id=el.dataset.id, x=homeList().filter(function(y){ return y.id===id; })[0]; if(!x) return 'skip'; var m=x.meta;
    modal({title:'Organize '+(x.name||'this character'),html:'<label class="fld"><span>Campaign</span><input type="text" name="camp" list="campList" value="'+esc(m.campaign)+'" placeholder="e.g. Wraith game (blank = Unsorted)" autocomplete="off"></label><datalist id="campList">'+campaigns().map(function(c){ return '<option value="'+esc(c)+'">'; }).join('')+'</datalist>'+
      '<label class="fld" style="margin-top:8px"><span>Status</span><select name="st">'+STATUSES.map(function(s2){ return '<option value="'+s2[0]+'"'+(s2[0]===m.status?' selected':'')+'>'+s2[1]+'</option>'; }).join('')+'</select></label><p class="note">Retired and dead characters fold into “Archived” in their campaign.</p>'+fCheck('pin','Pin to the top of the list',m.pin),
      buttons:[{label:'Cancel',value:null},{label:'Save',value:'ok',primary:true}],read:function(root){ var f=rd(root); return {campaign:f.s('camp').trim(),status:f.s('st'),pin:f.c('pin')}; }})
    .then(function(r){ if(r.value==='ok') setMeta([id],r.data); }); return 'skip'; },
  campRename:function(el){ var k=el.dataset.k, ids=homeList().filter(function(x){ return x.meta.campaign===k; }).map(function(x){ return x.id; });
    modal({title:'Rename “'+k+'”',html:'<label class="fld"><span>New name (blank = Unsorted)</span><input type="text" name="n" value="'+esc(k)+'"></label><p class="note">Moves all '+plural(ids.length,'character')+' in it.</p>',buttons:[{label:'Cancel',value:null},{label:'Rename',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim(); }})
    .then(function(r){ if(r.value==='ok'&&r.data!==k) setMeta(ids,{campaign:r.data}); }); return 'skip'; },
  dupChar:function(el){ var id=el.dataset.id, x=homeList().filter(function(y){ return y.id===id; })[0]; if(!x) return 'skip';
    modal({title:'Duplicate '+(x.name||'this character'),html:'<label class="fld"><span>Name of the copy</span><input type="text" name="n" value="'+esc((x.name||'Character')+' (copy)')+'"></label><p class="note">A separate character in the same campaign, e.g. to try another build or keep a snapshot before levelling up. The original isn’t touched.</p>',buttons:[{label:'Cancel',value:null},{label:'Duplicate',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim(); }})
    .then(function(r){ if(r.value!=='ok') return; charFull(id).then(function(c){ if(!c){ alertBox('Couldn’t read that character.'); return; }
      var d=sanitizeChar(JSON.parse(JSON.stringify(c))); d.id=uidG(); d.name=r.data||((c.name||'Character')+' (copy)'); d.meta=Object.assign(metaOf(c),{pin:false}); d.log=[{t:'Duplicated from '+(c.name||'a character')+'.',at:Date.now()}].concat(d.log||[]); delete d.share; d.parties=[];
      return artClone(d).then(function(){ return charStore(d,'both'); }).then(function(){ toast('Made '+d.name+'.'); paint(); }); }).catch(function(e){ alertBox('Couldn’t duplicate it: '+(e&&e.code||e)); }); }); return 'skip'; },
  backupAll:function(){ var ids=homeList().map(function(x){ return x.id; }); setStat&&CL.user&&setStat('Gathering characters…');
    Promise.all(ids.map(charFull)).then(function(cs){ return Promise.all(cs.filter(Boolean).map(artWithPics)); }).then(function(cs){ download('spheres-characters-'+stamp()+'.json',JSON.stringify({app:'spheres-sheet-backup',v:1,savedAt:Date.now(),chars:cs}),'application/json'); toast('Backed up '+plural(cs.length,'character')+'.'); if(CL.user) setStat('Saved to your account'); })
      .catch(function(e){ alertBox('Couldn’t gather every character: '+(e&&e.code||e)); }); return 'skip'; },
  uploadChar:function(el){ var id=el.dataset.id, o=ch&&ch.id===id&&!UI.ro?ch:lsGet(KEY+':'+id); if(!o||!CL.user) return 'skip'; el.disabled=true; var rec=cloudRec(o), sig=sentSig(o);
    window.SheetCloud.put(o.id,rec).then(function(res){ CL.sent[sig.k]=sig.v; setSynced(o.id,rec.savedAt); sizeNote(o,res); toast('Sent '+(o.name||'the character')+' to your account.'); refreshList(); }).catch(function(e){ el.disabled=false; alertBox(cloudErrMsg(e,o)); }); return 'skip'; },
  cloudRetry:function(){ if(!CL.user) return 'skip'; setStat('Trying again…'); if(ch&&!UI.ro){ var sig=sentSig(ch); delete CL.sent[sig.k]; cloudPush(); } refreshList(); return 'skip'; },
  removeChar:function(el){ var id=el.dataset.id, inCloud=el.dataset.c==='1', o=lsGet(KEY+':'+id)||((CL.list||[]).filter(function(x){return x.id===id;})[0])||{};
    confirmBox('Delete '+(o.name?'“'+o.name+'”':'this character')+'?',(inCloud?'It’s removed from your Google account and this device. ':'It’s removed from this device. ')+'This can’t be undone, so export it first (Save & Print tab) if you might want it back.','Delete',true).then(function(ok){ if(!ok) return;
      var loc=lsGet(KEY+':'+id), open0=ch&&ch.id===id?ch:null;
      var dropArt=function(c){ var A=c&&c.art; if(A) [A.p].concat(A.old||[]).forEach(picDrop); }; dropArt(open0); dropArt(loc);
      try{ localStorage.removeItem(KEY+':'+id); }catch(e){}
      if(ch&&ch.id===id){ ch=null; hist=[]; redoH=[]; try{ localStorage.removeItem(KEY+':last'); }catch(e){} }
      var done=function(){ CL.list=(CL.list||[]).filter(function(x){return x.id!==id;}); UI.home=true; paint(); };
      /* its share link and party copies go too, so nobody keeps reading a character its player deleted */
      if(CL.user) unlinkChar(id,[open0,loc],inCloud).then(function(){ if(!open0&&!loc&&inCloud) return window.SheetCloud.get(id).then(function(r){ try{ dropArt(JSON.parse(r.json)); }catch(e){} }).catch(function(){}); }).then(function(){ return inCloud?window.SheetCloud.del(id):null; }).then(done).catch(function(e){ alertBox('Couldn’t delete it from your account: '+(e&&e.code||'offline')); done(); });
      else { done(); if([open0,loc].some(function(c){ return c&&(c.share||(c.parties||[]).length); })) alertBox('Its share link and party copies are still online: sign in, then delete them from another copy of the character, or ask the party’s GM to remove it.'); } });
    return 'skip'; },
  tradMode:function(el){ var m=el.dataset.k, T=ch.traditions; if(T.mode===m) return 'skip';
    if(m==='unified'){ T.mode='unified'; if(!T.unifiedName) T.unifiedName=[T.casting.name,T.martial.name].filter(Boolean).join(' / '); log('Traditions: unified.'); return; }
    T.mode='separate'; T.casting.on=T.martial.on=true; if(!T.casting.name) T.casting.name=T.unifiedName; if(!T.martial.name) T.martial.name=T.unifiedName; log('Traditions: separate casting and martial.'); },
  tradToggle:function(el){ var k=el.dataset.k, T=ch.traditions;
    if(k==='unified') return askRemove(T.unifiedName?'“'+T.unifiedName+'”':'the unified tradition','Its drawbacks, boons and everything it gives go with it.',function(){ var keep=ch.traditions.trade; ch.traditions=blankTrads(); ch.traditions.trade=keep; log('Removed the unified tradition.'); });
    if(!T[k].on){ T[k].on=true; UI.focusNew='[data-f="traditions.'+k+'.name"]'; log('Added a '+k+' tradition.'); return; }
    return askRemove(T[k].name?'“'+T[k].name+'”':'the '+k+' tradition','Everything listed in it goes with it.',function(){ ch.traditions[k]=blankTrad(k); log('Removed the '+k+' tradition.'); }); },
  tradAdd:function(el){ var arr=getPath(ch,el.dataset.p); if(!arr) return; var k=el.dataset.p.split('.')[1], last=el.dataset.p.split('.').pop();
    arr.push(last==='drawbacks'?{name:'',kind:'general',weight:1,sphere:'',notes:''}:last==='boons'?{name:'',notes:''}:{kind:'talent',name:'',sphere:'',tkind:k==='casting'?'magic':k==='trade'?'skill':'combat',adroit:false,notes:''});
    if(last==='grants'){ arr[arr.length-1].id=newId(); UI.openNew='gr-'+arr[arr.length-1].id; }
    UI.focusNew='[data-f="'+el.dataset.p+'.'+(arr.length-1)+'.name"]'; },
  tradDel:function(el){ var path=el.dataset.p, i=+el.dataset.i, arr=getPath(ch,path); if(!arr||!arr[i]) return; var what=path.split('.').pop();
    return askRemove(removeName(arr[i],'this '+(what==='drawbacks'?'drawback':what==='boons'?'boon':'entry')),'',function(){ getPath(ch,path).splice(i,1); }); },
  tradExport:function(el){ var k=el.dataset.k, T=ch.traditions, strip=function(x){ return JSON.parse(JSON.stringify(x)); };
    var data={app:'spheres-sheet-preset',kind:'tradition',slot:k,name:k==='unified'?T.unifiedName:T[k].name};
    if(k==='unified'){ data.unifiedNotes=T.unifiedNotes; data.casting=strip(T.casting); data.martial=strip(T.martial); data.castAbil=ch.castAbil; }
    else { data[k]=strip(T[k]); if(k==='casting') data.castAbil=ch.castAbil; }
    download(slug(data.name||k+'-tradition')+'.tradition.json',JSON.stringify(data,null,1),'application/json'); return 'skip'; },
  undo:function(){ toastHide(); undo(); return 'skip'; },
  redo:function(){ toastHide(); redo(); return 'skip'; },
  fhelp:function(){ return modal({title:'Formula Guide',html:fGuideHTML(true)+'<label class="opt" style="display:block;margin-top:10px"><span>Try one</span> <input type="text" name="try" placeholder="hd, minimum 3" style="width:100%"></label><p id="tryout" class="note">&nbsp;</p>',
    buttons:[{label:'Close',value:null,primary:true}],onOpen:function(root){ var i=root.querySelector('[name=try]'), o=root.querySelector('#tryout'); i.addEventListener('input',function(){ o.innerHTML=fRes(i.value); }); }}).then(function(){return null;}); },
  why:function(el){ var k=el.dataset.k; return modal({title:(D.bd[k]||{}).label||'Breakdown',html:whyHTML(k),buttons:[{label:'Close',value:null,primary:true}]}).then(function(){return null;}); },
  hpDo:function(el){ var n=amt(), k=el.dataset.k; UI.amt=n||UI.amt; if(!n) return; var hp=hpObj();
    if(k==='dmg'){ var t=Math.min(n0(hp.temp),n); hp.temp=n0(hp.temp)-t; hp.dmg=n0(hp.dmg)+(n-t); if(n>t) hp.stable=false; say('Took '+n+' damage'+(t?' ('+t+' from temp hp)':'')+'.'); UI.toast+=deckHpNote('dmg',n-t); }
    else if(k==='heal'){ var d0=n0(hp.dmg); hp.dmg=Math.max(0,n0(hp.dmg)-n); hp.non=Math.max(0,n0(hp.non)-n); if(D.hpMax-hp.dmg>=0) hp.stable=false; say('Healed '+n+'.'); UI.toast+=deckHpNote('heal',d0-hp.dmg); }
    else if(k==='temp'){ hp.temp=Math.max(n0(hp.temp),n); say('Temporary hp: '+hp.temp+'.'); }
    else { hp.non=n0(hp.non)+n; say('Took '+n+' nonlethal.'); } },
  hpFull:function(){ var hp=hpObj(); if(!n0(hp.dmg)&&!n0(hp.non)) return 'skip'; hp.dmg=0; hp.non=0; hp.stable=false; say('Healed to full ('+D.hpMax+').'); },
  toastX:function(){ toastHide(); return 'skip'; },
  histAdd:function(){ var t=($('hist-note')||{}).value; if(!String(t||'').trim()) return 'skip'; histNow(); histPush(ch,{t:'note',text:String(t).trim()}); say('Note added to the history.'); },
  histArchive:function(){ histNow(); var H0=ch.history||[], lv={}; H0.forEach(function(e){ lv[n0(e.lvl)]=1; }); var levels=Object.keys(lv).map(Number).sort(function(a,b){ return a-b; }).filter(function(n){ return n>0&&H0.some(function(e){ return n0(e.lvl)<n; }); });
    if(!levels.length){ alertBox('Nothing to archive yet: all of the history is from your current level.'); return 'skip'; }
    return modal({title:'Archive Old History',html:'<p class="note">Downloads the older entries to a text file, then takes them out of the character to make room. A line in the history records that it happened. This can be undone straight away with Undo; after that, the file is your copy.</p><label class="fld"><span>Archive everything from before</span><select name="lv">'+levels.map(function(n){ var c0=H0.filter(function(e){ return n0(e.lvl)<n; }).length; return '<option value="'+n+'"'+(n===levels[levels.length-1]?' selected':'')+'>level '+n+' ('+plural(c0,'entry','entries')+')</option>'; }).join('')+'</select></label>',
      buttons:[{label:'Cancel',value:null},{label:'Download and archive',value:'ok',primary:true}],read:function(root){ return +rd(root).s('lv'); }})
      .then(function(r){ if(r.value!=='ok') return null; var cut=r.data, old=H0.filter(function(e){ return n0(e.lvl)<cut; }); if(!old.length) return null; var name=slug(ch.name||'character')+'-history-before-level-'+cut+'-'+stamp()+'.txt';
        download(name,(ch.name||'Character')+' — history before level '+cut+'\n\n'+histText(old),'text/plain');
        return function(){ ch.history=(ch.history||[]).filter(function(e){ return n0(e.lvl)>=cut; }); histPush(ch,{t:'archive',text:'Archived '+plural(old.length,'entry','entries')+' from before level '+cut+' to “'+name+'”'}); say('Archived '+plural(old.length,'entry','entries')+' to '+name+'.'); }; }); },
  histTxt:function(){ histNow(); var out=(ch.name||'Character')+' — history\n\n'+histText(ch.history||[]);
    download(slug(ch.name||'character')+'-history-'+stamp()+'.txt',out,'text/plain'); return 'skip'; },
  modMv:function(el){ var i=+el.dataset.i, m=ch.mods[i]; if(!m) return 'skip'; var sec=secOf(m), sib=ch.mods.map(function(x,j){ return j; }).filter(function(j){ return secOf(ch.mods[j])===sec; }), k=sib.indexOf(i), t=sib[k+(+el.dataset.n)]; if(t==null) return 'skip'; ch.mods[i]=ch.mods[t]; ch.mods[t]=m; },
  modHeadRen:function(el){ var g=el.dataset.k; return modal({title:'Rename “'+g+'”',html:'<label class="fld"><span>New name (blank removes the heading)</span><input type="text" name="n" value="'+esc(g)+'"></label>',buttons:[{label:'Cancel',value:null},{label:'Rename',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim(); }})
    .then(function(r){ if(r.value!=='ok') return null; return function(){ (ch.mods||[]).forEach(function(m){ if(m.grp===g&&m.when!=='sit'&&m.when!=='toggle') m.grp=r.data; }); }; }); },
  pkMv:function(el){ var ref=pickRefs().filter(function(r){ return r.p.id===el.dataset.id; })[0]; if(!ref) return 'skip'; var sib=pkSiblings(ref.p), k=sib.indexOf(sib.filter(function(r){ return r.p===ref.p; })[0]), t=k+(+el.dataset.n); if(t<0||t>=sib.length) return 'skip';
    var a=sib[k]; sib[k]=sib[t]; sib[t]=a; sib.forEach(function(r,j){ r.p.ord=j; }); UI.openNew=null; },
  apropAdd:function(el){ var k=el.dataset.k, it=ch[k]; if(!it) return 'skip'; var n=(($('apadd-'+k)||{}).value||''), P=APROPN[n.toLowerCase()];
    it.props=(it.props||[]).concat([P?{id:newId(),name:P[0],eff:P[1],val:P[2]||0,energy:P[1]==='resist'?P[3]:'',skill:P[1]==='skill'?P[3]:'',bypass:P[1]==='dr'?P[3]:'',target:P[1]==='mod'?P[3]:'',type:P[1]==='mod'?P[4]:'',cond:P[1]==='mod'?(P[5]||''):'',on:true,res:'',cost:'1',notes:''}
      :{id:newId(),name:'New ability',eff:'note',val:0,on:true,res:'',cost:'1',notes:''}]); },
  apropDel:function(el){ var it=ch[el.dataset.k]; if(!it||!it.props) return 'skip'; it.props.splice(+el.dataset.j,1); },
  apropNote:function(el){ var it=ch[el.dataset.k], q=it&&(it.props||[])[+el.dataset.j]; if(!q) return 'skip'; q.notes=q.notes||' '; },
  apropUse:function(el){ var it=ch[el.dataset.k], q=it&&(it.props||[]).filter(function(y){ return y.id===el.dataset.id; })[0], r=q&&(ch.resources||[]).filter(function(y){ return y.id===q.res; })[0]; if(!r) return 'skip';
    var c=evalF(q.cost||'1',D.V); c=isNaN(c)?1:c; if(n0(r.cur)<c){ toast('Not enough '+r.name+'.'); return 'skip'; } r.cur=n0(r.cur)-c; say((it.name||'Armor')+': '+(q.name||'ability')+' (−'+c+' '+r.name+', '+r.cur+' left).'); },
  wpropAdd:function(el){ var w=ch.weapons[+el.dataset.i]; if(!w) return 'skip'; var k=(($('wpadd-'+w.id)||{}).value||''), P=WPROPN[k.toLowerCase()];
    w.props=(w.props||[]).concat([P?{id:newId(),name:P[0],dmg:P[1],dtype:P[2],when:P[3]==='vs (chosen type)'?'vs ':P[3],crit:P[4],atk:P[5],on:true,res:'',cost:'1',notes:P[0]==='Keen'?'Doubles the threat range (not with other threat-range increases).':P[0]==='Speed'?'One extra attack at your highest bonus on a full attack (doesn’t stack with haste).':P[0]==='Vicious'?'You take 1d6 damage on each hit.':P[0]==='Bane'?'Also +2 enhancement against the chosen type.':''}:{id:newId(),name:'New ability',dmg:'',dtype:'',when:'always',crit:'',atk:0,on:true,res:'',cost:'1',notes:''}]); UI.openNew='wpp-'+w.id; },
  wpropDel:function(el){ var w=ch.weapons[+el.dataset.i]; if(!w) return 'skip'; w.props.splice(+el.dataset.j,1); },
  wpropNote:function(el){ var w=ch.weapons[+el.dataset.i], x=w&&(w.props||[])[+el.dataset.j]; if(!x) return 'skip'; x.notes=x.notes||' '; },
  wpropUse:function(el){ var w=(ch.weapons||[]).filter(function(y){ return y.id===el.dataset.w; })[0], x=w&&(w.props||[]).filter(function(y){ return y.id===el.dataset.id; })[0], r=x&&(ch.resources||[]).filter(function(y){ return y.id===x.res; })[0]; if(!r) return 'skip';
    var c=evalF(x.cost||'1',D.V); c=isNaN(c)?1:c; if(n0(r.cur)<c){ toast('Not enough '+r.name+'.'); return 'skip'; } r.cur=n0(r.cur)-c; say((w.name||'Weapon')+': '+(x.name||'ability')+' (−'+c+' '+r.name+', '+r.cur+' left).'); },
  formNew:function(){ var id='f'+uidG().slice(1); ch.forms=(ch.forms||[]).concat([{id:id,name:'New form',tf:'animal',traits:[],notes:'',meld:'',group:''}]); UI.openNew='fm-'+id; say('Added a form.'); },
  formDel:function(el){ var i=+el.dataset.i, f=(ch.forms||[])[i]; if(!f) return 'skip'; return askRemove('“'+(f.name||'this form')+'”',ch.shape&&ch.shape.form===f.id?'You’re in this form: it ends.':'',function(){ if(ch.shape&&ch.shape.form===f.id) ch.shape=null; (ch.companions||[]).forEach(function(c){ if(c.shape&&c.shape.form===f.id) c.shape=null; }); ch.forms.splice(i,1); }); },
  formTraitAdd:function(el){ var i=+el.dataset.i, f=(ch.forms||[])[i], sel=f&&$('ftadd-'+f.id); if(!sel) return 'skip'; var k=sel.value, d=STRAIT[k]; if(!d) return 'skip';
    if(!d.rep&&(f.traits||[]).some(function(t){ return t.k===k; })){ toast(d.n+' can only be granted once.'); return 'skip'; }
    f.traits=(f.traits||[]).concat([{k:k,p:d.p==='steps'?'1':STRAIT_P[d.p]?STRAIT_P[d.p][0][0]:'',legs:false,free:false,name:'',notes:'',group:''}]); UI.openNew='fm-'+f.id; },
  formTraitDel:function(el){ var f=(ch.forms||[])[+el.dataset.i]; if(!f) return 'skip'; f.traits.splice(+el.dataset.j,1); UI.openNew='fm-'+f.id; },
  shapeStart:function(){ var id=($('shape-form')||{}).value, f=(ch.forms||[]).filter(function(x){ return x.id===id; })[0]; if(!f) return 'skip';
    var tg=[].map.call(document.querySelectorAll('[name="shape-tgt"]:checked'),function(x){ return x.value; }); if(!tg.length){ toast('Pick who takes the form.'); return 'skip'; }
    var dr=document.querySelector('[name="shape-dur"]:checked'), dur=dr?dr.value:'conc', acl=shapeCL(ch,D), info=shapeView(ch,f,acl,D).info, O=ch.shapeOpt||{}, maxT=1+Math.max(1,Math.floor(acl/2));
    if(tg.length>1&&!O.massT){ toast('Shapeshifting several creatures at once needs Mass Alteration (tick it under Duration talents).'); return 'skip'; }
    if(tg.length>maxT){ toast('Mass Alteration reaches '+maxT+' creatures at CL '+acl+'.'); return 'skip'; }
    if(tg.indexOf('self')>=0&&possActive()){ toast('End the possession first.'); return 'skip'; }
    if(dur==='free'&&tg.some(function(t){ return t!=='self'; })){ toast('Second Skin only works on yourself.'); return 'skip'; }
    var cost=(dur==='min'?1:dur==='perm'?2:0)+info.cost+(tg.length>1?1:0), r=spRes();
    if(cost&&r){ if(n0(r.cur)<cost){ toast('Not enough '+(r.name||'spell points')+' ('+cost+' needed).'); return 'skip'; } r.cur=n0(r.cur)-cost; }
    var names=[]; tg.forEach(function(t){ var self=t==='self', sd=shapeDur(acl,!self), S={form:f.id,dur:dur,at:Date.now(),left:dur==='min'?sd.rounds:null,total:dur==='min'?sd.rounds:null};
      if(self){ ch.shape=S; names.push('you'); } else { var c=(ch.companions||[]).filter(function(x){ return x.id===t; })[0]; if(c){ c.shape=S; names.push(c.name||'a companion'); } } });
    var sd0=shapeDur(acl,tg[0]!=='self');
    say((f.name||'A form')+': '+names.join(', ')+(cost&&r?' (−'+cost+' '+r.name+')':'')+(dur==='min'?', '+sd0.label:dur==='perm'?', permanently':dur==='free'?', Second Skin':', concentrating')+'.'); },
  shapeExtend:function(){ var S=ch.shape, r=spRes(); if(!S||!r) return 'skip'; if(n0(r.cur)<1){ toast('No '+r.name+' left.'); return 'skip'; } r.cur=n0(r.cur)-1; var acl=D.form?D.form.acl:shapeCL(ch,D), sd=shapeDur(acl); S.dur='min'; S.left=S.total=sd.rounds; say('The form now lasts '+sd.label+' (−1 '+r.name+').'); },
  shapeTick:function(el){ var c=el.dataset.id?(ch.companions||[]).filter(function(x){ return x.id===el.dataset.id; })[0]:null, S=c?c.shape:ch.shape; if(!S||S.left==null) return 'skip'; S.left=Math.max(0,n0(S.left)-(+el.dataset.n));
    if(!S.left){ var nm=((ch.forms||[]).filter(function(f){ return f.id===S.form; })[0]||{}).name||'The form'; if(c) c.shape=null; else ch.shape=null; say(nm+' ends'+(c?' for '+(c.name||'the companion'):'')+': time’s up.'); } },
  shapeEnd:function(el){ var id=el&&el.dataset.id; if(id){ var c=(ch.companions||[]).filter(function(x){ return x.id===id; })[0]; if(!c||!c.shape) return 'skip'; c.shape=null; say((c.name||'The companion')+' is back in its own form.'); return; }
    var f=shapeForm(); if(!f) return 'skip'; ch.shape=null; say('Back in your own form (from '+(f.name||'a form')+').'); },
  possStart:function(el){ var i=el.dataset.i!=null?+el.dataset.i:+(($('poss-host')||{}).value), c=(ch.companions||[])[i]; if(!c) return 'skip';
    if(ch.shape){ toast('Dismiss your form first (Shapeshift tab).'); return 'skip'; }
    var mr=document.querySelector('[name="poss-mode"]:checked'), mode=ch.possessCollective?'active':(el.dataset.i!=null?'active':mr?mr.value:'active');
    var wEl=$('poss-willing'), willing=wEl&&el.dataset.i==null?!!wEl.checked:c.kind==='cohort'||c.kind==='animal'||c.kind==='conj';
    var switching=ch.possessCollective&&possHost()&&c.kind==='cohort', cost=switching?0:possCost(c,mode,willing), r=spRes();
    if(cost&&r){ if(n0(r.cur)<cost){ toast('Not enough '+(r.name||'spell points')+' to possess it.'); return 'skip'; } r.cur=n0(r.cur)-cost; }
    var keep=possHost()?possLeave(false,true):null;
    var held={}; Object.keys(ch.conds||{}).forEach(function(k){ if(ch.conds[k]&&!MIND_CONDS[k]){ held[k]=true; delete ch.conds[k]; } });
    if(keep) held=keep;
    if(c.freshHost){ c.dmg=0; c.temp=0; c.non=0; c.stable=false; }
    ch.possess={host:c.id,mode:mode,willing:willing,lengthen:false,at:Date.now(),held:held}; c.on=true; c.possFails=0; possTimerStart();
    say((switching?'Acting through ':'Possessing ')+(c.name||'it')+' ('+mode+')'+(cost&&r?': −'+cost+' '+r.name:'')+(Object.keys(held).length&&!keep?'; your body’s '+Object.keys(held).join(', ').toLowerCase()+' waits':'')+'.'); },
  possMode:function(){ var P=ch.possess; if(!P||ch.possessCollective) return 'skip'; var used=possUsedR(); P.mode=P.mode==='active'?'passive':'active';
    possRetime(used); say((P.mode==='active'?'Took control of ':'Now riding along in ')+((possHost()||{}).name||'the host')+'.'); },
  possEnd:function(el){ var c=possHost(); if(!c) return 'skip'; var slain=el.dataset.k==='slain', wf=el.dataset.k==='wf', nm=c.name||'the host', O=(ch.possessOpt||{}), act=possActive(), wr=(ch.resources||[]).filter(function(r){ return r.id===O.wfRes; })[0];
    if(wf){ if(!wr||n0(wr.cur)<1){ toast('No '+(wr?wr.name:'wraith form')+' rounds left.'); return 'skip'; } wr.cur=n0(wr.cur)-1; }
    var gone=possLeave(slain), rem=[];
    if(!slain&&act&&O.disorient) rem.push('Disorienting Possession: it saves (Fort) or is nauseated '+Math.max(1,D.cam)+' rounds (sickened 1 round on a save)');
    if(!slain&&O.amnesiac) rem.push('Amnesiac Possession: it saves (Will) or forgets the possession');
    say((slain?nm+' was slain: you’re dazed for 1 round':'You leave '+nm+(wf?' in wraith form (−1 '+wr.name+')':''))+(gone?'; '+nm+' is removed from your creatures':'')+'.'+(rem.length?' '+rem.join('. ')+'.':'')); },
  possTick:function(el){ var P=ch.possess; if(!P||P.left==null) return 'skip'; P.left=Math.max(0,P.left-(+el.dataset.n||1)); if(!P.left) say('Possession time is up.'); },
  possRenew:function(el){ var c=possHost(), P=ch.possess; if(!c) return 'skip'; var ext=el.dataset.k==='extend', cost=possCost(c,P.mode,P.willing), r=spRes();
    if(cost&&r){ if(n0(r.cur)<cost){ toast('Not enough '+(r.name||'spell points')+'.'); return 'skip'; } r.cur=n0(r.cur)-cost; }
    var u=durUnits(possDur().text); if(u){ P.left=ext?n0(P.left)+u.n:u.n; P.total=ext?n0(P.total)+u.n:u.n; P.unit=u.u; }
    say((ext?'Extended':'Renewed')+' the possession'+(u?': '+P.left+' '+u.u+' left':'')+(cost&&r?' (−'+cost+' '+r.name+')':'')+'.'); },
  possFail:function(el){ var c=(ch.companions||[])[+el.dataset.i]; if(!c) return 'skip'; c.possFails=n0(c.possFails)+1; say((c.name||'It')+' resisted: possessing it costs +'+c.possFails+' spell point'+(c.possFails>1?'s':'')+' for 24 hours.'); },
  possFailClear:function(el){ var c=(ch.companions||[])[+el.dataset.i]; if(!c||!n0(c.possFails)) return 'skip'; c.possFails=0; say('Extra cost for '+(c.name||'it')+' cleared.'); },
  possConsume:function(){ var c=possHost(), n=Math.max(0,parseInt(($('consume-amt')||{}).value,10)||0), r=spRes(); if(!c||!n) return 'skip';
    if(r){ if(n0(r.cur)<1){ toast('Not enough '+(r.name||'spell points')+'.'); return 'skip'; } r.cur=n0(r.cur)-1; }
    c.dmg=n0(c.dmg)+n; ch.hp.dmg=Math.max(0,n0(ch.hp.dmg)-n); say('Consume Host: '+(c.name||'the host')+' takes '+n+', you heal '+n+(r?' (−1 '+r.name+')':'')+'.'); },
  possNewHost:function(){ var c=blankComp('host'); c.name='Host'; ch.companions=(ch.companions||[]).concat([c]); goTab('comp'); UI.focusNew='[data-f="companions.'+(ch.companions.length-1)+'.name"]'; log('Added a creature to possess.'); },
  tabsCfg:function(){ var off=ch.tabsOff||{};
    return modal({title:'Tabs for '+(ch.name||'this character'),html:'<p class="note">Hide the tabs this character doesn’t use. Nothing is deleted: what’s on a hidden tab still counts (companions still show on the Sheet), and links to it still open it. Saved with the character.</p>'+
      TGROUPS.map(function(G){ return '<h3>'+esc(G[1])+'</h3>'+G[2].map(function(k){ return fCheck('tab-'+k,esc(TABN[k])+(TAB_LOCKED[k]?' <span class="note">(always shown)</span>':TAB_DEFAULT[k]?' <span class="note">('+({poss:'off unless you have a Wraith class',shape:'off unless you have the Alteration sphere, a Shifter class or a saved form',ws:'off unless you have Alchemy, Herbalism, Tech, Tinker or Trap',pers:'off unless you have a Troubadour class or a persona',deck:'off unless you have the Card Casting drawback or a deck'})[k]+')</span>':''),tabOn(k),!!TAB_LOCKED[k]); }).join(''); }).join('')+
      '<h3>Optional Sections</h3>'+fCheck('tab-temp','Temporary Talents <span class="note">(a card on Talents and switches on the Sheet, for Quick Study, Armiger weapon sets and the like; off unless you have a source, or an Armiger, Bravo or Mastermind class)</span>',tabOn('temp'),false),
      buttons:[{label:'Cancel',value:null},{label:'Save',value:'ok',primary:true}],
      read:function(root){ var f=rd(root), o={}; TGROUPS.concat([['opt','',['temp']]]).forEach(function(G){ G[2].forEach(function(k){ if(TAB_LOCKED[k]) return; if(TAB_DEFAULT[k]){ if(f.c('tab-'+k)!==!!TAB_DEFAULT[k]()) o[k]=!f.c('tab-'+k); } else if(!f.c('tab-'+k)) o[k]=true; }); }); return o; }})
      .then(function(r){ if(r.value!=='ok') return null; return function(){ ch.tabsOff=r.data; var n=Object.keys(r.data).length; if(!tabOn(UI.tab)) goTab('sheet'); var hid=Object.keys(r.data).filter(function(k){ return r.data[k]; }); n=hid.length; say(n?plural(n,'tab')+' hidden: '+hid.map(function(k){ return TABN[k]; }).join(', ')+'.':'All tabs showing.'); }; }); },
  themeCfg:function(){
    var W=themeClean(ch.theme)||{preset:'dark',c:{}}, orig=ch.theme;
    var sw=function(k){ var c=THEMES[k].c; return '<button type="button" data-thpre="'+k+'" aria-pressed="false" style="background:'+c.panel+';border-color:'+c.rule2+';color:'+c.ink+'"><span class="thsw" style="background:'+c.ground+';color:'+c.ink+'">Aa <i style="background:'+c.gold+'"></i><i style="background:'+c.bad+'"></i><i style="background:'+c.ok+'"></i></span>'+esc(THEMES[k].n)+'</button>'; };
    var html='<p class="note">Colors for '+esc(ch.name||'this character')+' only; other characters keep theirs. Changes show as you pick. Printing always uses black on white.</p>'+
      '<h3>Start From</h3><div class="thpre">'+Object.keys(THEMES).map(sw).join('')+'</div>'+
      '<h3>Quick Colors</h3><p class="note" style="margin-top:0">Pick three and the sheet works out the rest.</p><div class="thcol"><label><input type="color" data-thq="ground">Background</label><label><input type="color" data-thq="ink">Text</label><label><input type="color" data-thq="gold">Accent</label></div>'+
      '<details style="margin-top:8px"><summary style="color:var(--ink)"><b>Fine-tune every color</b></summary>'+THEME_GROUPS.map(function(G){ return '<h3>'+G[1]+'</h3><div class="thcol">'+THEME_KEYS.filter(function(k){ return k[2]===G[0]; }).map(function(k){ return '<label><input type="color" data-thk="'+k[0]+'">'+esc(k[1])+'</label>'; }).join('')+'</div>'; }).join('')+'</details>'+
      '<div id="thWarn" style="margin-top:10px"></div>'+
      '<div class="row" style="margin-top:10px"><button type="button" class="mini" id="thExp">Export theme</button><label class="mini" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--rule2);border-radius:var(--r);padding:0 10px;min-height:30px;font-size:13px">Import theme<input type="file" id="thImp" accept=".json,application/json" style="display:none"></label><button type="button" class="mini" id="thReset">Back to standard dark</button></div><p class="note" id="thMsg"></p>';
    UI.themeDlg=true;
    return modal({title:'Theme for '+(ch.name||'this character'),html:html,buttons:[{label:'Cancel',value:null},{label:'Save',value:'ok',primary:true}],
      onOpen:function(root){
        var sync=function(){ var pal=themePal(W); applyTheme(W);
          root.querySelectorAll('[data-thpre]').forEach(function(b){ b.setAttribute('aria-pressed',String(b.dataset.thpre===W.preset)); });
          root.querySelectorAll('[data-thk]').forEach(function(i){ i.value=pal[i.dataset.thk]; }); root.querySelectorAll('[data-thq]').forEach(function(i){ i.value=pal[i.dataset.thq]; });
          var w=themeWarn(pal); root.querySelector('#thWarn').innerHTML=w.length?'<p class="warn" style="margin:0 0 4px"><b>Hard to read:</b></p><ul class="thwarn">'+w.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>':'<p class="note" style="color:var(--ok);margin:0">✓ Everything is easy to read.</p>'; };
        root.addEventListener('click',function(e){ var b=e.target.closest('[data-thpre]'); if(b){ W={preset:b.dataset.thpre,c:{}}; sync(); return; }
          if(e.target.id==='thReset'){ W={preset:'dark',c:{}}; sync(); }
          if(e.target.id==='thExp'){ var nm=W.name||(Object.keys(W.c||{}).length?(ch.name||'Custom')+' colors':THEMES[W.preset].n); download(slug(nm)+'-theme.json',JSON.stringify({app:'spheres-sheet-theme',name:nm,preset:W.preset,c:themePal(W)},null,1),'application/json'); root.querySelector('#thMsg').textContent='Downloaded. Anyone can import it in their own Theme dialog.'; } });
        root.addEventListener('input',function(e){ var t=e.target;
          if(t.dataset.thk){ W.c=Object.assign({},W.c); W.c[t.dataset.thk]=t.value; delete W.name; sync(); }
          else if(t.dataset.thq){ var pal=themePal(W), q={ground:pal.ground,ink:pal.ink,gold:pal.gold}; q[t.dataset.thq]=t.value; W={preset:lumC(q.ground)<0.2?'dark':'light',c:themeFrom(q.ground,q.ink,q.gold)}; sync(); } });
        root.querySelector('#thImp').addEventListener('change',function(e){ var f=e.target.files&&e.target.files[0]; if(!f) return; var rr=new FileReader(); rr.onload=function(){ var msg=root.querySelector('#thMsg'), o=null; try{ o=JSON.parse(String(rr.result||'')); }catch(x){}
            var t2=o&&o.app==='spheres-sheet-theme'?themeClean(o):null; if(!t2){ msg.textContent='That file isn’t a sheet theme.'; return; } W=t2; sync(); msg.textContent='Imported '+themeName(t2)+'. Save to keep it.'; }; rr.readAsText(f); });
        sync(); }})
      .then(function(r){ UI.themeDlg=false; if(r.value!=='ok'){ applyTheme(orig||null); return null; }
        return function(){ var std=W.preset==='dark'&&!Object.keys(W.c||{}).length; if(std) delete ch.theme; else ch.theme=W; say('Theme: '+themeName(std?null:W)+'.'); }; }); },
  editName:function(){ goTab('build'); UI.focusNew='[data-f="name"]'; return 'ui'; },
  itemsAll:function(el){ var on=el.dataset.v==='1'; $('main').querySelectorAll('details.item').forEach(function(d){ d.open=on; }); return 'skip'; },
  negAdj:function(el){ ch.negLevels=Math.max(0,n0(ch.negLevels)+(+el.dataset.n)); log('Negative levels: '+ch.negLevels+'.'); },
  grp:function(el){ var g=grp(el.dataset.id); if(!g) return; g.on=!g.on; var off=[]; if(g.on&&g.kind==='stance') (ch.groups||[]).forEach(function(o){ if(o!==g&&o.kind==='stance'&&o.on){ o.on=false; off.push(o.name); } }); say((g.on?'On: ':'Off: ')+g.name+(off.length?' (off: '+off.join(', ')+')':'')+'.'); },
  cond:function(el){ var k=el.dataset.k; ch.conds[k]=!ch.conds[k]; if(!ch.conds[k]) delete ch.conds[k]; else UI.condQ=''; say((ch.conds[k]?'Now ':'No longer ')+k.toLowerCase()+'.'); },
  resAdj:function(el){ var r=(ch.resources||[]).filter(function(x){return x.id===el.dataset.id;})[0]; if(!r) return; var m=D.res[r.id].max; r.cur=Math.max(0,Math.min(m,Math.min(m,n0(r.cur))+(+el.dataset.n))); },
  rest:function(el){ var k=el.dataset.k, names=[];
    var emptied=[]; (ch.resources||[]).forEach(function(r){ if(r.reset==='long'&&k==='long'||r.reset==='short'){ r.cur=D.res[r.id].max; names.push(r.name); }
      else if(r.reset==='short0'||r.reset==='long0'&&k==='long'){ if(n0(r.cur)) emptied.push(r.name); r.cur=0; } });
    var wsGone=false; if(k==='long'){ var WS=ch.ws=ch.ws&&typeof ch.ws==='object'?ch.ws:{}, WB0=wsBlank(); Object.keys(WB0).forEach(function(q){ WS[q]=Object.assign(WB0[q],WS[q]||{}); }); /* any card missing (an unusual file) gets its empty lists */ wsGone=!!((WS.alch.made||[]).length||(WS.herb.made||[]).length||(WS.trap.placed||[]).length||Object.keys(WS.herb.herbs||{}).some(function(t){ return n0(WS.herb.herbs[t]); })||n0(WS.herb.batches));
      WS.alch.made=[]; WS.herb.made=[]; WS.herb.herbs={}; WS.herb.batches=0; WS.trap.placed=[]; }
    if(k==='long'&&ch.pers) ch.pers.qc=0;
    var tOff=[]; if(k==='long') (ch.tempSrc||[]).forEach(function(x){ x.used=0; });
    if(k==='long') (ch.tempSrc||[]).forEach(function(x){ if(x.rest==='off'&&x.on!==false){ x.on=false; tOff.push(x.name||'a source'); } }); 
    if(k==='long'){ (ch.companions||[]).forEach(function(c){ c.temp=0; c.non=0; c.dmg=c.kind==='conj'?0:reanOn(c)?n0(c.dmg):Math.max(0,n0(c.dmg)-compStats(c).hd); }); ch.hp.non=0; var heal=Math.max(1,D.lvl); ch.hp.dmg=Math.max(0,n0(ch.hp.dmg)-heal); if(n0(ch.negLevels)) {} }
    say((k==='long'?'Long rest (8 hours): ':'Short rest: ')+(names.length?names.join(', ')+' restored':'nothing to restore')+(emptied.length?'; '+emptied.join(', ')+' emptied':'')+(tOff.length?'; temporary talents off: '+tOff.join(', '):'')+(wsGone?'; formulae, herbs, concoctions and traps expired':'')+(k==='long'?'; natural healing '+Math.max(1,D.lvl)+' hp, nonlethal cleared.':'.')); },
  useAct:function(el){ var a=(ch.actions||[]).filter(function(x){return x.id===el.dataset.id;})[0]; if(!a) return; var x=actInfo(a);
    if(x.res&&x.cost){ if(x.rcur<x.cost) return; x.res.cur=x.rcur-x.cost; }
    var g=a.group?grp(a.group):null, turned=g&&!g.on; if(turned){ if(g.kind==='stance') (ch.groups||[]).forEach(function(o){ if(o.kind==='stance') o.on=false; }); g.on=true; }
    log(a.name+(a.lore&&loreFits(a)?' (forbidden lore +'+loreBonus()+')':'')+(x.fx&&x.fx.names.length?' ['+x.fx.names.join(', ')+']':'')+(a.act?' ('+a.act+')':'')+(x.fx&&x.fx.line?': '+x.fx.line:'')+(x.bits.length?(x.fx&&x.fx.line?', ':': ')+x.bits.join(', '):'')+'.');
    UI.toast=a.name+[x.res&&x.cost?'−'+x.cost+' '+x.res.name+' ('+n0(x.res.cur)+' left)':'',turned?g.name+' on':''].filter(Boolean).map(function(s,i){ return (i?', ':': ')+s; }).join('')+'.'; },
  clearLog:function(){ return confirmBox('Clear the log?','Removes every entry in the log. Undo can bring it back.','Clear',true).then(function(ok){ return ok?function(){ ch.log=[]; }:null; }); },
  allSk:function(){ UI.allSk=!UI.allSk; return 'ui'; },
  r20copy:function(el){ var m=roll20Macros()[+el.dataset.i]; if(!m) return 'skip'; copyText(m.text).then(function(ok){ toast(ok?'Copied “'+m.name+'”. Paste it into a new Ability in Roll20.':'Couldn’t copy: open “Show the text” and copy it by hand.'); }); return 'skip'; },
  r20all:function(){ var t=roll20Macros().map(function(m){ return '=== '+m.name+' ===\n'+m.text; }).join('\n\n'); download(slug(ch.name||'character')+'-roll20-macros.txt',t,'text/plain'); return 'skip'; },
  roExit:function(){ roExit(); return 'skip'; },
  tradeRankSet:function(el){ var r=el.dataset.k; if(r!=='adroit'&&r!=='competent') return 'skip'; ch.traditions.trade.rank=r; say('Trade rank: '+r+'.'); },
  /* the viewed sheet becomes a new character of your own (new id, no share link or parties); the original is never touched */
  roCopy:function(){ if(!UI.ro||!ch) return 'skip'; var c=JSON.parse(JSON.stringify(ch)); noLinks(c); delete c.histSnap; c.history=[];
    c.id=uidG(); c.name=(c.name||'Character')+' (copy)'; c.meta=Object.assign(metaOf(c),{pin:false});
    var p=UI.roPrev||{}, from=UI.ro.kind==='party'?'a party member’s sheet':'a shared sheet'; UI.ro=null; UI.roPrev=null;
    ch=safeChar(c); if(!ch){ ch=p.ch||null; alertBox(DAMAGED); paint(); return 'skip'; } hist=[]; redoH=[]; UI.home=false; UI.tab='sheet';
    log('Copied from '+from+'. The original isn’t affected.'); save(); paint(); window.scrollTo(0,0);
    var cp=ch; artClone(cp).then(function(){ if(ch===cp){ save(); paint(); } });
    toast('Saved “'+ch.name+'” to your characters. It’s yours to change; the original isn’t affected.'); return 'skip'; },
  /* Pathfinder 1e point buy for the base scores (before racial adjustments): a running total from 0, no race, no budget */
  pointBuy:function(){ var COST={7:-4,8:-2,9:-1,10:0,11:1,12:2,13:3,14:5,15:7,16:10,17:13,18:17}, sc={};
    AB.forEach(function(a){ var v=n0(ch.abil[a],10); sc[a]=v>=7&&v<=18?v:10; });
    var row=function(a){ return '<div class="li pbrow"><span style="flex:1 1 auto"><b>'+ABN[a]+'</b></span><button type="button" class="mini" data-pb="'+a+'" data-n="-1" aria-label="Lower '+ABN[a]+'">−</button><b class="pbv" id="pbv-'+a+'" style="min-width:2.2em;text-align:center">'+sc[a]+'</b><button type="button" class="mini" data-pb="'+a+'" data-n="1" aria-label="Raise '+ABN[a]+'">+</button><span class="note pbc" id="pbc-'+a+'" style="min-width:5.5em;text-align:right"></span></div>'; };
    var html='<p class="note" style="margin-top:0">Base scores from 7 to 18, before racial adjustments. The total counts up from 0; dump stats below 10 give points back.</p><div class="list">'+AB.map(row).join('')+'</div>'+
      '<div class="row" style="justify-content:space-between;margin-top:10px"><span style="font-size:18px">Points spent: <b id="pbTot"></b></span><button type="button" class="mini" id="pbReset">All 10s</button></div>'+
      '<p class="note">Usual budgets: Low fantasy 10 · Standard 15 · High fantasy 20 · Epic 25.</p>';
    return modal({title:'Point Buy',html:html,buttons:[{label:'Cancel',value:null},{label:'Use these scores',value:'ok',primary:true}],
      onOpen:function(root){ var upd=function(){ var t=0; AB.forEach(function(a){ t+=COST[sc[a]]; root.querySelector('#pbv-'+a).textContent=sc[a]; var c=COST[sc[a]]; root.querySelector('#pbc-'+a).textContent=(c>0?'+':'')+c+(Math.abs(c)===1?' point':' points');
            root.querySelector('[data-pb="'+a+'"][data-n="-1"]').disabled=sc[a]<=7; root.querySelector('[data-pb="'+a+'"][data-n="1"]').disabled=sc[a]>=18; }); root.querySelector('#pbTot').textContent=t; };
        root.addEventListener('click',function(e){ var b=e.target.closest('[data-pb]'); if(b){ var a=b.dataset.pb; sc[a]=Math.max(7,Math.min(18,sc[a]+(+b.dataset.n))); upd(); return; } if(e.target.id==='pbReset'){ AB.forEach(function(a){ sc[a]=10; }); upd(); } });
        upd(); },
      read:function(){ return Object.assign({},sc); }})
    .then(function(r){ if(r.value!=='ok') return null; return function(){ var t=0; AB.forEach(function(a){ ch.abil[a]=r.data[a]; t+=COST[r.data[a]]; }); say('Point Buy: '+AB.map(function(a){ return ABS[a]+' '+r.data[a]; }).join(', ')+' ('+t+' points).'); }; }); },
  shareOn:function(){ if(!CL.user||!window.SheetCloud) return 'skip'; ch.share={id:CL.user.uid+'_'+window.SheetCloud.rnd(),uid:CL.user.uid}; say('Made a read-only share link.'); var c=ch;
    setTimeout(function(){ window.SheetCloud.sharePut(c.share.id,copyRec(c)).then(function(){ PUB.at['sh:'+c.share.id]=Date.now(); },function(e){ alertBox('Couldn’t create the link ('+(e&&e.code||'offline')+'). Try again in a moment.'); }); },0); },
  shareCopy:function(){ if(!ch.share) return 'skip'; copyText(shareURL(ch.share.id)).then(function(ok){ toast(ok?'Link copied.':'Couldn’t copy: select the link and copy it.'); }); return 'skip'; },
  shareOff:function(){ if(!ch.share) return 'skip'; var id=ch.share.id; return confirmBox('Stop sharing?','The link stops working for everyone who has it. You can make a new link later.','Stop sharing',true).then(function(ok){ if(!ok) return null;
    return function(){ window.SheetCloud.shareDel(id).catch(function(){}); delete ch.share; say('Stopped sharing.'); }; }); },
  partyLeave:function(el){ var pid=el.dataset.id, p=(ch.parties||[]).filter(function(x){ return x.pid===pid; })[0]; if(!p) return 'skip';
    return confirmBox('Leave “'+(p.name||'the party')+'”?','Its GMs stop seeing '+(ch.name||'this character')+'. To join again you’ll need an invite link.','Leave',true).then(function(ok){ if(!ok) return null;
      return function(){ var key=memberKey(ch); window.SheetCloud.memberDel(pid,key).catch(function(){}); window.SheetCloud.sheetDel(pid,key).catch(function(){}); delete PUB.last[pid+'/'+key]; ch.parties=ch.parties.filter(function(x){ return x.pid!==pid; }); say('Left “'+(p.name||'the party')+'”.'); }; }); },
  partyNew:function(){ return modal({title:'Create a Party',html:'<label class="fld"><span>Party name</span><input type="text" name="n" placeholder="e.g. Tuesday group"></label><p class="note">You’ll get an invite link to send your players, and a separate one for other GMs.</p>',buttons:[{label:'Cancel',value:null},{label:'Create',value:'ok',primary:true}],
      check:function(root,v){ return v==='ok'&&!rd(root).s('n').trim()?'Give the party a name.':''; },read:function(root){ return rd(root).s('n').trim().slice(0,80); }})
    .then(function(r){ if(r.value!=='ok') return null; window.SheetCloud.partyCreate(r.data).then(function(){ CL.parties=null; loadParties(); toast('Created “'+r.data+'”. Copy its player invite link to send to your players.'); },function(e){ alertBox('Couldn’t create the party ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyOpen:function(el){ openParty(el.dataset.id); return 'skip'; },
  partySort:function(el){ if(!PSORT.some(function(x){ return x[0]===el.dataset.k; })) return 'skip'; partyPref('sort',el.dataset.k); return 'ui'; },
  partyCompact:function(){ partyPref('compact',!partyPref('compact')); return 'ui'; },
  partyClose:function(){ closeParty(); return 'skip'; },
  partyInvite:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; var gm=el.dataset.k==='gm';
    copyText(inviteURL(P,gm)).then(function(ok){ toast(ok?(gm?'GM invite link copied: send it only to other GMs. Whoever opens it can see every character in the party.':'Player invite link copied: send it to your players. They pick a character when they open it.'):'Couldn’t copy the link.'); }); return 'skip'; },
  partyRename:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; return modal({title:'Rename the Party',html:'<label class="fld"><span>Party name</span><input type="text" name="n" value="'+esc(P.name||'')+'"></label><p class="note">Players already in it keep seeing the old name on their sheets.</p>',buttons:[{label:'Cancel',value:null},{label:'Rename',value:'ok',primary:true}],read:function(root){ return rd(root).s('n').trim().slice(0,80); }})
    .then(function(r){ if(r.value!=='ok'||!r.data) return null; window.SheetCloud.partyUpdate(P.id,{name:r.data}).then(function(){ P.name=r.data; paint(); },function(e){ alertBox('Couldn’t rename it ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyCode:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; return confirmBox('Make a new player invite link?','The old link stops working for anyone who hasn’t joined yet. Characters already in the party stay.','New link').then(function(ok){ if(!ok) return null;
    window.SheetCloud.partyNewCode(P.id).then(function(c){ P.code=c; toast('New player invite link made. Copy it with “Player invite”.'); paint(); },function(e){ alertBox('Couldn’t change it ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyGMCode:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; return confirmBox('Make a new GM invite link?','The old GM link stops working. GMs who already joined stay.','New link').then(function(ok){ if(!ok) return null;
    window.SheetCloud.partyNewGMCode(P.id).then(function(c){ P.gmCode=c; toast('New GM invite link made. Copy it with “GM invite”.'); paint(); },function(e){ alertBox('Couldn’t change it ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyGMLeave:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; return confirmBox('Stop being a GM of “'+(P.name||'the party')+'”?','You stop seeing its dashboard. The other GMs keep it.','Stop',true).then(function(ok){ if(!ok) return null;
    window.SheetCloud.partyLeaveGM(P.id).then(function(){ CL.parties=null; loadParties(); },function(e){ alertBox('Couldn’t do that ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyDel:function(el){ var P=partyOf(el.dataset.id); if(!P) return 'skip'; return confirmBox('Delete “'+(P.name||'the party')+'”?','The dashboard goes away for every GM. Players’ characters drop it the next time they save; the characters themselves aren’t touched. This can’t be undone.','Delete',true).then(function(ok){ if(!ok) return null;
    window.SheetCloud.partyDelete(P.id).then(function(){ CL.parties=null; loadParties(); toast('Deleted the party.'); },function(e){ alertBox('Couldn’t delete it ('+(e&&e.code||'offline')+').'); }); return null; }); },
  partyView:function(el){ var P=UI.party, key=el.dataset.k, m=P&&(P.members||[]).filter(function(x){ return x.key===key; })[0]; if(!m) return 'skip';
    window.SheetCloud.sheetGet(P.id,key).then(function(r){ if(!r||!r.json){ alertBox('Its sheet isn’t uploaded yet. It appears the next time its player saves.'); return; }
      try{ roOpen(JSON.parse(r.json),{kind:'party',label:'Played by '+(m.player||'a player')+(r.savedAt?' · as of '+new Date(r.savedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'')+(r.savedAt&&m.updatedAt-r.savedAt>5000?' (the card is newer: this catches up within 30 seconds)':''),back:'Back to the party'}); }catch(e){ alertBox('Couldn’t open its sheet: the copy looks damaged.'); } },function(e){ alertBox('Couldn’t open it ('+(e&&e.code||'offline')+').'); }); return 'skip'; },
  partyKick:function(el){ var P=UI.party, key=el.dataset.k, m=P&&(P.members||[]).filter(function(x){ return x.key===key; })[0]; if(!m) return 'skip';
    return confirmBox('Remove '+(m.name||'this character')+' from the party?','Their character isn’t touched; it just leaves this dashboard. The player invite link changes too, so they can’t rejoin with the old one; send the new link to anyone who still needs to join.','Remove',true).then(function(ok){ if(!ok) return null;
      window.SheetCloud.partyNewCode(P.id).then(function(c){ var D0=partyOf(P.id); if(D0) D0.code=c; return Promise.all([window.SheetCloud.memberDel(P.id,key),window.SheetCloud.sheetDel(P.id,key).catch(function(){})]); })
        .then(function(){ toast('Removed '+(m.name||'the character')+'.'); },function(e){ alertBox('Couldn’t remove it ('+(e&&e.code||'offline')+').'); }); return null; }); },
  loreTog:function(el){ var a=(ch.actions||[]).filter(function(x){ return x.id===el.dataset.id; })[0]; if(!a) return 'skip'; a.lore=!a.lore; UI.toast=a.name+': forbidden lore '+(a.lore?'on (+'+loreBonus()+' caster level)':'off')+'.'; },
  augTog:function(el){ var a=(ch.actions||[]).filter(function(x){ return x.id===el.dataset.id; })[0], g=a&&(a.aug||[])[+el.dataset.j]; if(!g) return 'skip';
    var gk=function(x){ return String(x.grp||'').trim().toLowerCase(); }; g.on=!g.on; if(g.on&&gk(g)) a.aug.forEach(function(o){ if(o!==g&&gk(o)===gk(g)) o.on=false; }); },
  fxAdd:function(el){ var a=ch.actions[+el.dataset.i]; if(!a) return 'skip'; var P=FXBASE.filter(function(x){ return x[0]===(($('fxbase-'+a.id)||{}).value||''); })[0]||FXBASE[0];
    a.fx=Object.assign({},P[1]); if(P[2]&&!String(a.sphere||'').trim()) a.sphere=P[2]; if(P[0]==='Destructive blast'){ if(!a.range) a.range='close'; if(!(a.aug||[]).length) a.aug=[augFrom(FXAUG[0])]; } say('Added an effect to '+(a.name||'the action')+'.'); },
  fxDel:function(el){ var a=ch.actions[+el.dataset.i]; if(!a) return 'skip'; return askRemove('the effect on '+(a.name||'this action'),'Its augments stay.',function(){ delete a.fx; }); },
  augAdd:function(el){ var a=ch.actions[+el.dataset.i]; if(!a) return 'skip'; var k=(($('augadd-'+a.id)||{}).value||''), P=FXAUGN[k.toLowerCase()];
    var g=augFrom(P||['New augment','',{}]);
    if(g.grp&&!(a.aug||[]).some(function(o){ return o.grp===g.grp; })) g.on=true; a.aug=(a.aug||[]).concat([g]); UI.openNew='au-'+g.id; },
  augDel:function(el){ var a=ch.actions[+el.dataset.i]; if(!a) return 'skip'; a.aug.splice(+el.dataset.j,1); },
  assocDel:function(el){ var k=el.dataset.k; UI.focusSel='select[data-assoc="'+CSS.escape(k+'|new')+'"]'; var cur=sphAssocBase(ch,k).slice(), gone=cur.splice(+el.dataset.i,1)[0]; ch.sphSkills=Object.assign({},ch.sphSkills); ch.sphSkills[k]=cur; log(k+' sphere: removed '+((SKN[gone]||[])[1]||'a skill')+' as an associated skill.'); },
  addLibClass:function(){ return modal({title:'Add from the class list',html:'<p class="note">'+CLASSLIB.length+' classes: Paizo base, hybrid, occult and prestige, NPC, creature types, psionics, Path of War, and Spheres classes from the wiki with their talent progressions.</p>'+libInput('lib'),
      buttons:[{label:'Cancel',value:null},{label:'Add class',value:'ok',primary:true}],onOpen:function(root){ libWire(root,'lib'); },read:function(root){ return libFind(rd(root).s('lib')); }})
    .then(function(r){ if(r.value!=='ok') return null; if(!r.data){ alertBox('Pick a class from the list (start typing its name).'); return null; } return function(){ var id='c'+uidG().slice(1), k=libClass(r.data); ch.classes[id]=k; var note=applyLibSideEffects(ch,k); log('Added '+k.name+' from the class list.'+(note?' '+note:'')); UI.focusNew='[data-f="classes.'+id+'.name"]'; }; }); },
  addClass:function(){ var id='c'+uidG().slice(1); ch.classes[id]=blankClass('New class'); UI.focusNew='[data-f="classes.'+id+'.name"]'; },
  delClass:function(el){ var id=el.dataset.id; return askRemove(removeName(ch.classes[id],'this class'),'',function(){ delete ch.classes[id]; }); },
  undoLevel:function(){ var n=ch.levels.length; if(!n) return; return confirmBox('Remove level '+n+'?','Takes away that level: its hit points, skill ranks and everything picked at it. Undo can bring it back.','Remove level',true).then(function(ok){ if(!ok) return null; return function(){
    var l=ch.levels.pop(); Object.keys(l.ranks||{}).forEach(function(s){ ch.skillRanks[s]=Math.max(0,n0(ch.skillRanks[s])-n0(l.ranks[s])); if(!ch.skillRanks[s]) delete ch.skillRanks[s]; });
    log('Removed level '+n+' ('+(ch.classes[l.cls]?ch.classes[l.cls].name:'?')+').'); }; }); },
  addPick:function(){ var nm=($('pk-name').value||'').trim(); if(!nm){ $('pk-name').focus(); return 'skip'; } var p={id:newId(),kind:$('pk-kind').value,name:nm,notes:($('pk-notes').value||'').trim()}; var lv=+$('pk-lvl').value;
    if(lv&&ch.levels[lv-1]){ ch.levels[lv-1].picks=(ch.levels[lv-1].picks||[]).concat([p]); } else ch.extraPicks=(ch.extraPicks||[]).concat([p]); UI.openNew=pkKey(p); $('pk-name').value=''; $('pk-notes').value=''; UI.focusNew='#pk-name'; log('Added '+nm+'.'); },
  addTalent:function(){ var nm=($('tk-name').value||'').trim(); if(!nm){ $('tk-name').focus(); return 'skip'; } var role=$('tk-role').value, sp=($('tk-sphere').value||'').trim(), m=/^(.+?)\s+sphere$/i.exec(nm);
    if(m&&role==='talent') role='sphere'; if(role==='sphere'&&!sp&&m) sp=m[1];
    var p={id:newId(),kind:'talent',name:nm,sphere:sp,role:role,tkind:$('tk-kind').value,notes:($('tk-notes').value||'').trim()}; if(role==='sphere') p.abilities=[]; var lv=+$('tk-lvl').value;
    var wkb=UI.tkPick&&wkNorm(nm)===UI.tkPick.n&&role!=='sphere'&&sp&&$('tk-base')&&$('tk-base').checked&&!wkHasSphere(UI.tkPick.s)?{id:newId(),kind:'talent',name:sp+' sphere',sphere:sp,role:'sphere',tkind:p.tkind,abilities:[],notes:''}:null, add=wkb?[wkb,p]:[p]; UI.tkPick=null;
    if(lv&&ch.levels[lv-1]){ ch.levels[lv-1].picks=(ch.levels[lv-1].picks||[]).concat(add); } else ch.extraPicks=(ch.extraPicks||[]).concat(add); if(wkb) log('Added the base '+sp+' sphere.'); UI.openNew=pkKey(p); $('tk-name').value=''; $('tk-notes').value=''; UI.focusNew='#tk-name'; log('Added the talent '+nm+(p.sphere?' ('+p.sphere+')':'')+'.'); },
  abilAdd:function(el){ var inp=$(el.dataset.in), v=inp?inp.value.trim():''; if(!v) return 'skip'; var p=(getPath(ch,el.dataset.w)||[])[+el.dataset.i]; if(!p) return 'skip';
    var k=el.dataset.k; p.abilities=abilList(p).concat(v.split(/\s*,\s*/).filter(Boolean).map(function(n){ var L=libFor(k), m=L&&L.a.filter(function(a){ return a[0].toLowerCase()===n.toLowerCase(); })[0]; return {name:m?m[0]:n,text:libText(k,n)}; }));
    inp.value=''; UI.focusNew='#'+el.dataset.in; },
  abilLib:function(el){ var p=(getPath(ch,el.dataset.w)||[])[+el.dataset.i], L=libFor(el.dataset.k); if(!p||!L) return 'skip'; var ab=abilList(p), have={}; ab.forEach(function(a){ have[a.name.toLowerCase()]=1; });
    var add=L.a.filter(function(a){ return !have[a[0].toLowerCase()]&&!/ \(?package\)?$/.test(a[0]); }).map(function(a){ return {name:a[0],text:a[1]}; }); p.abilities=ab.concat(add);
    log('Added '+add.map(function(a){return a.name;}).join(', ')+' to '+L.n+'.'); },
  abilEdit:function(el){ var w=el.dataset.w, i=+el.dataset.i, j=+el.dataset.j, k=el.dataset.k, p=(getPath(ch,w)||[])[i]; if(!p) return 'skip'; var a=abilList(p)[j]; if(!a) return 'skip'; var lt=libText(k,a.name);
    return modal({title:'Base Ability',html:'<label class="opt" style="display:block"><span>Name</span> <input type="text" name="nm" value="'+esc(a.name)+'" style="width:100%"></label><label class="opt" style="display:block"><span>Description</span><textarea name="tx" style="min-height:14rem">'+esc(a.text)+'</textarea></label>'+
      (lt?'<button type="button" class="mini" id="wikiFill">Fill from the wiki</button>':'')+'<p class="note">Plain text. Blank lines start a new paragraph; **bold**, - lists and | tables | work.</p>',
      buttons:[{label:'Cancel',value:null},{label:'Save',value:'ok',primary:true}],
      onOpen:function(root){ var b=root.querySelector('#wikiFill'); if(b) b.addEventListener('click',function(){ root.querySelector('[name=tx]').value=lt; }); },
      read:function(root){ var f=rd(root); return {name:f.s('nm').trim()||a.name,text:f.s('tx')}; }})
      .then(function(r){ if(r.value!=='ok') return null; return function(){ var q=(getPath(ch,w)||[])[i]; if(!q) return; var l2=abilList(q); l2[j]=r.data; q.abilities=l2; }; }); },
  abilDel:function(el){ var w=el.dataset.w, i=+el.dataset.i, j=+el.dataset.j, p=(getPath(ch,w)||[])[i]; if(!p) return 'skip'; var a=abilList(p)[j]; if(!a) return 'skip';
    return askRemove('“'+a.name+'”','',function(){ var q=(getPath(ch,w)||[])[i]; var l2=abilList(q); l2.splice(j,1); q.abilities=l2; }); },
  addBase:function(el){ var k=el.dataset.k, refs=pickRefs().filter(function(r){ return r.p.kind==='talent'&&(r.p.sphere||'').trim()===k&&!r.trad; }), first=refs.sort(function(a,b){return (a.lvl||99)-(b.lvl||99);})[0];
    var p={kind:'talent',name:k+' sphere',sphere:k,role:'sphere',tkind:first?first.p.tkind:'magic',abilities:[],notes:''};
    var arr=first?getPath(ch,first.where):(ch.extraPicks=ch.extraPicks||[]); arr.unshift(p); log('Added the base '+k+' sphere.'); },
  sphDbAdd:function(el){ var k=el.dataset.k, kind=sphereKind(k);
    if(kind==='magic'){ var t=ch.traditions.casting; t.drawbacks=(t.drawbacks||[]).concat([{name:'',kind:'sphere',weight:1,sphere:k,notes:''}]); UI.focusNew='[data-f="traditions.casting.drawbacks.'+(t.drawbacks.length-1)+'.name"]'; }
    else { ch.sphDrawbacks=(ch.sphDrawbacks||[]).concat([{id:newId(),name:'',sphere:k,weight:1,notes:'',tk:kind==='skill'?'skill':'combat'}]); UI.focusNew='[data-f="sphDrawbacks.'+(ch.sphDrawbacks.length-1)+'.name"]'; }
    UI.openNew=null; },
  sphDbDel:function(el){ var i=+el.dataset.i, own=el.dataset.src==='own', arr=own?(ch.sphDrawbacks||[]):(ch.traditions.casting.drawbacks||[]), d=arr[i]; if(!d) return 'skip';
    var kind=own?(d.tk==='skill'?'skill':'combat'):'magic';
    return askRemove('the drawback “'+(d.name||'unnamed')+'”',(n0(d.weight,1)>1?'Its '+n0(d.weight,1)+' bonus '+kind+' talents go':'Its bonus '+kind+' talent goes')+' too.',function(){ arr.splice(i,1); }); },
  sphMv:function(el){ var L0=sphCur(), k=el.dataset.k, i=L0.indexOf(k), j=i+(+el.dataset.n); if(i<0||j<0||j>=L0.length) return 'skip'; L0[i]=L0[j]; L0[j]=k; ch.sphOrder=L0; },
  sphToggle:function(el){ var k=el.dataset.k; UI.sphOpen[k]=UI.sphOpen[k]===false; return 'ui'; },
  delPick:function(el){ var arr=getPath(ch,el.dataset.w), i=+el.dataset.i; if(!arr||!arr[i]) return; return askRemove(removeName(arr[i],'this entry'),'',function(){ arr=getPath(ch,el.dataset.w); arr.splice(i,1); }); },
  pickMod:function(el){ ch.mods.push({id:uidG(),src:el.dataset.name,target:'atk',val:'0',type:'untyped',when:'always',group:''}); goTab('mods'); UI.focusNew='[data-tgt="'+(ch.mods.length-1)+'"]'; log('New modifier for '+el.dataset.name+' under Always on: set what it affects.'); },
  addMod:function(el){ var sec=el.dataset.sec||'always', m={id:uidG(),src:'New modifier',target:'atk',val:'0',type:'untyped',when:'always',group:''}; if(sec==='sit') m.when='sit'; else if(sec.indexOf('g:')===0){ m.when='toggle'; m.group=sec.slice(2); var g=grp(m.group); if(g) m.src=g.name; } ch.mods.push(m); UI.focusNew='[data-f="mods.'+(ch.mods.length-1)+'.src"]'; },
  delMod:function(el){ var i=+el.dataset.i; return askRemove(removeName(ch.mods[i],'this modifier'),'',function(){ ch.mods.splice(i,1); }); },
  addGroup:function(){ ch.groups.push({id:'g'+uidG().slice(1),name:'New toggle',on:false,kind:'buff'}); UI.focusNew='[data-f="groups.'+(ch.groups.length-1)+'.name"]'; },
  delGroup:function(el){ var id=el.dataset.id, g=grp(id), n=ch.mods.filter(function(m){return m.group===id;}).length;
    return confirmBox('Remove '+(g?g.name:'this toggle')+'?',(n?'Its '+plural(n,'modifier')+' go with it. ':'')+'Undo can bring it back.','Remove',true).then(function(ok){ if(!ok) return null; return function(){
      ch.groups=ch.groups.filter(function(x){return x.id!==id;}); ch.mods=ch.mods.filter(function(m){return m.group!==id;}); ch.actions.forEach(function(a){ if(a.group===id) a.group=''; }); (ch.dr||[]).forEach(function(d){ if(d.group===id) d.group=''; }); }; }); },
  addRes:function(){ ch.resources.push({id:'r'+uidG().slice(1),name:'New resource',max:'1',cur:1,reset:'long'}); UI.focusNew='[data-f="resources.'+(ch.resources.length-1)+'.name"]'; },
  delRes:function(el){ var i=+el.dataset.i, r=ch.resources[i]; if(!r) return; var n=ch.actions.filter(function(a){return a.res===r.id;}).length;
    return askRemove(removeName(r,'this resource'),n?plural(n,'action')+' that spend it will cost nothing.':'',function(){ ch.resources.splice(i,1); ch.actions.forEach(function(a){ if(a.res===r.id) a.res=''; }); }); },
  addAct:function(){ var aid='a'+uidG().slice(1); UI.openNew='ac-'+aid; ch.actions.push({id:aid,name:'New action',act:'standard',res:'',cost:'0',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'rounds',group:'',text:''}); UI.focusNew='[data-f="actions.'+(ch.actions.length-1)+'.name"]'; },
  delAct:function(el){ var i=+el.dataset.i; return askRemove(removeName(ch.actions[i],'this action'),'',function(){ ch.actions.splice(i,1); }); },
  drAdd:function(){ ch.dr=(ch.dr||[]).concat([{src:'',val:'5',bypass:'',group:''}]); UI.focusNew='[data-f="dr.'+(ch.dr.length-1)+'.src"]'; },
  drDel:function(el){ var i=+el.dataset.i; return askRemove(removeName((ch.dr||[])[i],'this damage reduction'),'',function(){ ch.dr.splice(i,1); }); },
  twfToggle:function(){ ch.combat=ch.combat||{}; ch.combat.twfOn=!ch.combat.twfOn; log(ch.combat.twfOn?'Fighting with two weapons.':'Back to one weapon.'); },
  addWeapon:function(){ var wid='w'+uidG().slice(1); UI.openNew='wp-'+wid; ch.weapons.push({id:wid,name:'New weapon',kind:'melee',hand:'main',base:'bab',abil:'str',dmgAbil:'str',mult:1,dice:'1d8',dtype:'',crit:'×2',range:'',enh:0,mw:false,atk:'',dmg:'',notes:''}); UI.focusNew='[data-f="weapons.'+(ch.weapons.length-1)+'.name"]'; },
  delWeapon:function(el){ var i=+el.dataset.i; return askRemove(removeName(ch.weapons[i],'this weapon'),'',function(){ ch.weapons.splice(i,1); }); },
  addGear:function(){ var c=($('g-cat')||{}).value||'gear'; var id=newId(); ch.gear.push({id:id,name:'',qty:1,wt:0,price:0,notes:'',cat:c,where:''}); UI.openNew='gi-'+id; UI.focusNew='[data-f="gear.'+(ch.gear.length-1)+'.name"]'; },
  gAddSlot:function(el){ var id=newId(); ch.gear.push({id:id,name:'',qty:1,wt:0,price:0,notes:'',cat:'worn',slot:el.dataset.s,where:el.dataset.w||''}); UI.openNew='gi-'+id; UI.focusNew='[data-f="gear.'+(ch.gear.length-1)+'.name"]'; },
  gOpen:function(el){ var g=ch.gear[+el.dataset.i]; if(!g) return 'skip'; UI.openNew='gi-'+g.id; UI.focusNew='[data-f="gear.'+el.dataset.i+'.name"]'; return 'ui'; },
  gUse:function(el){ var g=ch.gear[+el.dataset.i]; if(!g) return 'skip';
    if(n0(g.usesMax)){ if(n0(g.uses)<=0) return 'skip'; g.uses=n0(g.uses)-1; say('Used '+(g.name||'it')+' ('+g.uses+' / '+n0(g.usesMax)+' charges left).'); }
    else { if(n0(g.qty,1)<=0) return 'skip'; g.qty=n0(g.qty,1)-1; say('Used '+(g.name||'it')+' ('+g.qty+' left).'); } },
  kDel:function(el){ var id=el.dataset.id, k=(ch.containers||[]).filter(function(x){ return x.id===id; })[0]; if(!k) return 'skip'; var n=(ch.gear||[]).filter(function(g){ return (g.where||'')==='k:'+id; }).length;
    return askRemove(removeName(k,'this container'),n?(n===1?'The item inside goes ':'The '+n+' items inside go ')+(k.where?(k.where==='stored'?'to storage':'to '+whereName(k.where).replace(/ carries it$/,'')):'back to you')+'.':'',function(){ ch.gear.forEach(function(g){ if((g.where||'')==='k:'+id) g.where=k.where||''; }); ch.containers=ch.containers.filter(function(x){ return x.id!==id; }); }); },
  delGear:function(el){ var i=+el.dataset.i; return askRemove(removeName(ch.gear[i],'this item'),'',function(){ ch.gear.splice(i,1); }); },
  rule:function(el){ var k=el.dataset.k; ch.rules[k]=!ch.rules[k]; },
  addCRule:function(){ ch.customRules.push({id:'h'+uidG().slice(1),name:'New rule',desc:'',on:true}); UI.focusNew='[data-f="customRules.'+(ch.customRules.length-1)+'.name"]'; },
  crule:function(el){ var r=ch.customRules[+el.dataset.i]; if(r) r.on=!r.on; },
  delCRule:function(el){ var i=+el.dataset.i, r=ch.customRules[i]; if(!r) return; var n=ch.mods.filter(function(m){return m.group===r.id;}).length;
    return confirmBox('Remove '+(r.name||'this rule')+'?',(n?'Its '+plural(n,'modifier')+' go with it. ':'')+'Undo can bring it back.','Remove',true).then(function(ok){ if(!ok) return null; return function(){
      ch.customRules.splice(i,1); ch.mods=ch.mods.filter(function(m){return m.group!==r.id;}); ch.actions.forEach(function(a){ if(a.group===r.id) a.group=''; }); (ch.dr||[]).forEach(function(d){ if(d.group===r.id) d.group=''; }); }; }); },
  addRuling:function(){ ch.rulings.push({id:uidG(),text:''}); UI.focusNew='[data-f="rulings.'+(ch.rulings.length-1)+'.text"]'; },
  delRuling:function(el){ var i=+el.dataset.i; return askRemove(removeName(ch.rulings[i],'this ruling'),'',function(){ ch.rulings.splice(i,1); }); },
  exportGroup:function(el){ var g=grp(el.dataset.id); if(!g) return; var data={app:'spheres-sheet-preset',kind:'toggle',name:g.name,group:{name:g.name,kind:g.kind,body:!!g.body,notes:g.notes||''},mods:ch.mods.filter(function(m){return m.group===g.id;}).map(function(m){ return {src:m.src,target:m.target,val:m.val,type:m.type,note:m.note||''}; })};
    download(slug(g.name)+'.preset.json',JSON.stringify(data,null,1),'application/json'); return 'skip'; },
  exportAct:function(el){ var a=ch.actions[+el.dataset.i]; if(!a) return; var r=(ch.resources||[]).filter(function(x){return x.id===a.res;})[0];
    var data={app:'spheres-sheet-preset',kind:'action',name:a.name,action:Object.assign({},a,{id:undefined}),resource:r?{name:r.name,max:r.max,reset:r.reset}:null};
    download(slug(a.name)+'.preset.json',JSON.stringify(data,null,1),'application/json'); return 'skip'; },
  importPreset:function(){ return pickFile('Import a preset','A toggle (buff, stance), action or tradition someone exported from their sheet.').then(function(o){ if(!o) return null;
    if(o.app!=='spheres-sheet-preset'){ alertBox('That isn’t a preset file.'); return null; }
    return function(){
      if(o.kind==='toggle'){ var gid='g'+uidG().slice(1); ch.groups.push({id:gid,name:o.group.name||o.name,on:false,kind:o.group.kind||'buff',body:!!(o.group.body||BODY_TOGGLES[o.group.name||o.name]),notes:String(o.group.notes||'')}); (o.mods||[]).forEach(function(m){ ch.mods.push({id:uidG(),src:String(m.src||''),target:TNAME[m.target]||/^(dc|cl)\.sphere\./.test(m.target)?m.target:'atk',val:String(m.val||'0'),type:TYPES.indexOf(m.type)>=0?m.type:'untyped',when:'toggle',group:gid,note:String(m.note||'')}); }); log('Imported toggle: '+(o.group.name||o.name)+'.'); }
      else if(o.kind==='tradition'){ var T=ch.traditions, take=function(k){ var x=Object.assign(blankTrad(k),o[k]||{}); x.on=true; T[k]=x; };
        if(o.slot==='unified'){ T.mode='unified'; T.unifiedName=String(o.name||''); T.unifiedNotes=String(o.unifiedNotes||''); take('casting'); take('martial'); }
        else if(T[o.slot]){ if(o.slot!=='trade'&&T.mode==='unified'){ T.mode='separate'; T.casting.on=T.martial.on=true; } take(o.slot); }
        if(o.castAbil&&{int:1,wis:1,cha:1,highest:1}[o.castAbil]) ch.castAbil=o.castAbil;
        log('Imported tradition: '+(o.name||o.slot)+'.'); }
      else if(o.kind==='action'){ var a=Object.assign({},o.action,{id:'a'+uidG().slice(1),group:''}); if(o.resource){ var r=(ch.resources||[]).filter(function(x){return x.name===o.resource.name;})[0]; if(!r){ r={id:'r'+uidG().slice(1),name:o.resource.name,max:o.resource.max||'1',cur:0,reset:o.resource.reset||'long'}; ch.resources.push(r); } a.res=r.id; } else a.res=''; ch.actions.push(a); log('Imported action: '+a.name+'.'); }
    }; }); },
  exportRules:function(){ download('table-rules.json',JSON.stringify({app:'spheres-sheet-rules',v:1,rules:ch.rules,customRules:ch.customRules.map(function(r){return {id:r.id,name:r.name,desc:r.desc,on:r.on};}),rulings:ch.rulings},null,1),'application/json'); return 'skip'; },
  importRules:function(){ return pickFile('Import table rules','The table-rules file your GM (or anyone) exported. It replaces the house-rule switches, custom rules and rulings here.').then(function(o){ if(!o) return null;
    if(o.app!=='spheres-sheet-rules'){ alertBox('That isn’t a table-rules file.'); return null; }
    return function(){ ch.rules=rulesFix(Object.assign({},o.rules||{})); var keep={}; (ch.customRules||[]).forEach(function(r){ keep[r.id]=r; });
      ch.customRules=(o.customRules||[]).map(function(r){ return {id:String(r.id||'h'+uidG().slice(1)),name:String(r.name||''),desc:String(r.desc||''),on:!!r.on}; });
      ch.rulings=(o.rulings||[]).map(function(r){ return {id:String(r.id||uidG()),text:String(r.text||'')}; });
      var byName={}, ok={}; ch.customRules.forEach(function(r){ byName[String(r.name).toLowerCase()]=r.id; ok[r.id]=1; }); (ch.groups||[]).forEach(function(g){ ok[g.id]=1; }); var lost=0;
      var fix=function(x,isMod){ if(!x.group||ok[x.group]) return; var old=keep[x.group], nid=old&&byName[String(old.name).toLowerCase()]; if(nid){ x.group=nid; return; } x.group=''; if(isMod&&x.when==='toggle'){ x.when='always'; lost++; } };
      ch.mods.forEach(function(m){ fix(m,true); }); (ch.dr||[]).forEach(function(d){ fix(d,false); }); (ch.actions||[]).forEach(function(a){ fix(a,false); });
      log('Imported the table rules.'+(lost?' '+plural(lost,'modifier')+' from a rule that’s gone moved to Always on.':'')); }; }); },
  newChar:function(){ return Promise.resolve(function(){ ch=sanitizeChar(blankChar()); /* the same clean-up a loaded character gets */ ch.name='New character'; hist=[]; redoH=[]; UI.home=false; UI.tab='build'; log('New character. Fill in the Build tab, then Level Up.'); }); },
  example:function(el){ var k=el.dataset.k; return Promise.resolve(function(){ ch=sanitizeChar(k==='striker'?exampleStriker():exampleIncanter()); ch.id=uidG(); hist=[]; redoH=[]; UI.home=false; UI.tab='sheet'; log('Loaded the example: '+ch.name+'.'); }); },
  saveFile:function(){ saveFileFlow(); return 'skip'; },
  exportJson:function(){ save(); var nm=slug(ch.name||'character')+'-'+stamp()+'.json'; artWithPics(ch).then(function(x){ download(nm,JSON.stringify(noLinks(x)),'application/json'); }); return 'skip'; },
  importJson:function(){ return pickFile('Import a character','A character exported from this sheet, a sheet saved as a file (.html), or a “Back up all characters” file. You can also drop a file anywhere on the page.',true).then(function(o){ return o?importChar(o):null; }); },
  levelUp:function(){ return levelUpFlow(); },
  planLevel:function(el){ return planLevelFlow(+el.dataset.k); },
  planDel:function(el){ var k=+el.dataset.k, P=planOf(ch); if(!P[k]) return 'skip'; ch.plan=P.filter(function(x,i){ return i!==k; }); say('Removed planned level '+(ch.levels.length+k+1)+(k<P.length-1?'; the later ones move up a level':'')+'.'); },
  planClear:function(){ if(!planOf(ch).length) return 'skip'; return confirmBox('Clear the level plan?','All '+plural(planOf(ch).length,'planned level')+' go. Your character doesn’t change.','Clear').then(function(ok){ return ok?function(){ ch.plan=[]; say('Cleared the level plan.'); }:null; }); }
};
/* boxes that select all their text on click (the share link); a listener, not an onclick="" attribute, so a script policy can block those */
document.addEventListener('click',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.selall&&t.select) t.select(); });
/* ---------- importing ---------- */
/* text from a file or a paste → {o} or {err: a message that says what's wrong}. Takes this sheet's .json exports, backups,
   and a sheet saved as a file (.html: the character inside it) */
function parseImport(text,isChar){ text=String(text==null?'':text);
  if(!text.trim()) return {err:'Nothing to import: choose a file or paste its text.'};
  if(text.length>IMPORT_MAX) return {err:'That file is too big to be from this sheet ('+Math.round(text.length/1048576)+' MB; the limit is '+Math.round(IMPORT_MAX/1048576)+' MB).'};
  var src=text;
  if(isChar&&/^\s*</.test(text)){ var m=/<script type="application\/json" id="savedState">([\s\S]*?)<\/script>/.exec(text);
    if(!m) return {err:'That page isn’t a sheet saved from this site: there’s no character inside it.'};
    if(m[1].trim()==='null') return {err:'That saved sheet is empty: it was saved before a character was made in it.'}; src=m[1]; }
  var o; try{ o=JSON.parse(src); }catch(e){ var msg=String(e&&e.message||'it can’t be read'), pos=/position (\d+)/.exec(msg), at='';
    if(pos&&!/line \d+/.test(msg)){ var i=+pos[1], before=src.slice(0,i); at=' (line '+before.split('\n').length+', character '+(i-before.lastIndexOf('\n'))+')'; }
    return {err:'That text isn’t a valid file'+at+': '+msg+'. If you copied and pasted it, check nothing is missing at the start or the end.'}; }
  if(!o||typeof o!=='object'||Array.isArray(o)) return {err:'That file holds '+(Array.isArray(o)?'a list':o===null?'nothing':'a single '+typeof o)+', not '+(isChar?'a character':'something this sheet exported')+'.'};
  if(!isChar) return {o:o};
  if(isChar==='cmp'&&o.app==='spheres-sheet-companion') return {o:o};
  if(o.app==='spheres-sheet-backup') return Array.isArray(o.chars)?{o:o}:{err:'That backup file has no list of characters in it.'};
  if(o.app!=='spheres-sheet') return {err:'That isn’t a character from this sheet'+(o.app?' (it says it’s from “'+String(o.app).slice(0,40)+'”).':': files from this sheet start with {"app":"spheres-sheet".')};
  return {o:o}; }
/* what loading changed in a file's character: lists with rows left out, and parts of the wrong kind that were reset */
function importRepairs(o,c){ var out=[]; Object.keys(o).forEach(function(k){ if(!own(c,k)||k==='parties'||k==='share') return; var a=o[k], b=c[k];
    if(Array.isArray(a)&&Array.isArray(b)){ if(b.length<a.length) out.push(k+': '+plural(a.length-b.length,'damaged row')+' left out'); }
    else if(a!=null&&(Array.isArray(a)!==Array.isArray(b)||(typeof a==='object')!==(b!==null&&typeof b==='object'))) out.push(k+': wasn’t the right kind, reset'); });
  return out; }
/* an imported character, or a backup. Already in the list: show both and ask whether to replace it or keep both. */
function importChar(o){
  if(o.app==='spheres-sheet-backup'){ restoreBackup(o.chars); return Promise.resolve(null); }
  var c1=safeChar(noLinks(JSON.parse(JSON.stringify(o)))); if(!c1){ alertBox(DAMAGED+(safeChar.err?' (What went wrong: '+safeChar.err+')':'')); return Promise.resolve(null); }
  var fix=importRepairs(o,c1), note=fix.length?'Repaired while importing: '+fix.slice(0,6).join('; ')+(fix.length>6?'; and '+(fix.length-6)+' more':'')+'.':'';
  var done=function(mode){ return function(){
    if(mode==='copy'){ c1.id=uidG(); c1.name=(c1.name||'Character')+' (imported)'; }
    if(mode==='replace'){ var old=ch&&ch.id===c1.id?ch:lsGet(KEY+':'+c1.id); if(old){ if(old.share) c1.share=old.share; c1.parties=Array.isArray(old.parties)?old.parties:[]; } }
    histNow(); ch=c1; hist=[]; redoH=[]; UI.home=false; UI.tab='sheet';
    log('Imported '+(ch.name||'a character')+(mode==='copy'?' as a separate copy (that one was already in your list).':mode==='replace'?', replacing the copy that was in your list.':'.'));
    if(note){ log(note); UI.toast=note; } }; };
  var have=homeList().filter(function(x){ return x.id===c1.id; })[0];
  if(!have) return Promise.resolve(done('new'));
  return charFull(c1.id).then(function(old){ old=old||have; var newer=(c1.savedAt||0)>(old.savedAt||0), older=(c1.savedAt||0)<(old.savedAt||0);
    return modal({title:'Already in your characters',html:'<p class="dlg-msg">'+esc(c1.name||'This character')+' is already in your list. Replace it with the file’s version, or keep both?</p>'+copyCompare([['From the file',c1],['In your list',old]])+(older?'<p class="note warn">The file’s version is older than the one in your list.</p>':''),
      buttons:[{label:'Cancel',value:null},{label:'Keep both',value:'copy',primary:!newer},{label:'Replace'+(newer?' (the file’s is newer)':''),value:'replace',primary:newer}]})
      .then(function(r){ return r&&r.value?done(r.value):null; }); }); }
/* drop a file anywhere on the page to import it (in an open import box, it fills the box instead) */
function fileText(f){ return new Promise(function(res,rej){ if(f.size>IMPORT_MAX){ rej(new Error('That file is too big to be from this sheet ('+Math.round(f.size/1048576)+' MB; the limit is '+Math.round(IMPORT_MAX/1048576)+' MB).')); return; } var r=new FileReader(); r.onload=function(){ res(String(r.result||'')); }; r.onerror=function(){ rej(new Error('Couldn’t read that file.')); }; r.readAsText(f); }); }
var dropDepth=0;
function dragHasFiles(e){ var t=e.dataTransfer&&e.dataTransfer.types; return !!t&&[].indexOf.call(t,'Files')>=0; }
document.addEventListener('dragenter',function(e){ if(!dragHasFiles(e)) return; dropDepth++; if(!UI.ro) document.body.classList.add('dropping'); });
document.addEventListener('dragleave',function(e){ if(!dragHasFiles(e)) return; dropDepth=Math.max(0,dropDepth-1); if(!dropDepth) document.body.classList.remove('dropping'); });
document.addEventListener('dragover',function(e){ if(dragHasFiles(e)) e.preventDefault(); });
document.addEventListener('drop',function(e){ if(!dragHasFiles(e)) return; e.preventDefault(); dropDepth=0; document.body.classList.remove('dropping');
  var f=e.dataTransfer.files&&e.dataTransfer.files[0]; if(!f||UI.ro) return;
  var box=document.querySelector('.dlg-back textarea[name="j"]');
  fileText(f).then(function(t){ if(box){ box.value=t; return; } if(document.querySelector('.dlg-back')) return;
    var p=parseImport(t,ch&&!UI.home?'cmp':true); if(p.err){ alertBox(p.err); return; } runAction(function(){ return p.o.app==='spheres-sheet-companion'?cmpImportFlow(p.o):importChar(p.o); }); }, function(err){ alertBox(err.message); }); });
/* share links and party memberships stay with the account that made them: never taken from a file */
function noLinks(c){ if(c&&typeof c==='object'){ delete c.share; c.parties=[]; } return c; }
function restoreBackup(cs){ var n0c=cs.length; cs=cs.filter(function(c){ return c&&c.app==='spheres-sheet'&&c.id; }).map(function(c){ var s0=c.savedAt; c=safeChar(noLinks(c)); if(c) c.savedAt=typeof s0==='number'?s0:0; return c; }).filter(Boolean);
  var bad=n0c-cs.length, have=Object.create(null); homeList().forEach(function(x){ have[x.id]=x.savedAt||0; });
  var nw=cs.filter(function(c){ return !(c.id in have); }).length, upd=cs.filter(function(c){ return c.id in have&&(c.savedAt||0)>have[c.id]; }).length, old=cs.length-nw-upd;
  confirmBox('Restore '+plural(cs.length,'character')+'?',plural(nw,'new character')+', '+plural(upd,'newer copy','newer copies')+' replacing what’s here'+(old?', and '+old+' skipped because what you have is the same or newer':'')+'.'+(bad?' '+plural(bad,'entry','entries')+' in the file '+(bad===1?'is':'are')+' damaged and will be left out.':''),'Restore').then(function(ok){ if(!ok) return;
    var todo=cs.filter(function(c){ return !(c.id in have)||(c.savedAt||0)>have[c.id]; });
    Promise.all(todo.map(function(c){ c.savedAt=c.savedAt||Date.now(); artAdopt(c); lsSet(KEY+':'+c.id,c); if(ch&&ch.id===c.id){ ch=c; hist=[]; redoH=[]; } if(!CL.user) return; var rec=cloudRec(c); return window.SheetCloud.put(c.id,rec).then(function(){ CL.list=(CL.list||[]).filter(function(x){ return x.id!==c.id; }).concat([listRec(c,rec)]); }); }))
      .then(function(){ toast('Restored '+plural(todo.length,'character')+'.'); }).catch(function(e){ alertBox('Some characters didn’t reach your account: '+cloudErrMsg(e)); }).then(function(){ UI.home=true; paint(); }); }); }
function slug(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'sheet'; }
function download(name,text,type){ try{ var b=new Blob([text],{type:type||'application/octet-stream'}), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); return true; }catch(e){ return false; } }
function stamp(){ var d0=new Date(); return d0.toISOString().slice(0,10)+'-'+String(d0.getHours()).padStart(2,'0')+String(d0.getMinutes()).padStart(2,'0'); }
function alertBox(msg){ return modal({title:'Hmm',html:'<p class="dlg-msg">'+esc(msg)+'</p>',buttons:[{label:'OK',value:null,primary:true}]}); }
/* a character is usually well under 1 MB; a backup of many characters can be several. Anything far bigger isn't one of ours. */
var IMPORT_MAX=32*1048576;
/* isChar: a character import (also takes a saved .html sheet, and says what's wrong if it isn't a character) */
function pickFile(title,note,isChar){
  return modal({title:title,html:'<p class="note">'+esc(note)+'</p><input type="file" name="file" accept="'+(isChar?'.json,.html,.htm,application/json,text/html,text/plain':'.json,application/json,text/plain')+'" aria-label="Choose a file"><textarea name="j" aria-label="Or paste the text here" placeholder="…or paste the text here" style="margin-top:8px;min-height:7rem"></textarea>',
    buttons:[{label:'Cancel',value:null},{label:'Import',value:'ok',primary:true}],
    onOpen:function(root){ root.querySelector('[name=file]').addEventListener('change',function(e){ var f=e.target.files&&e.target.files[0]; if(!f) return; var r=new FileReader(); r.onload=function(){ root.querySelector('[name=j]').value=String(r.result||''); }; r.readAsText(f); }); },
    read:function(root){ return rd(root).s('j'); }})
    .then(function(r){ if(r.value!=='ok') return null; var p=parseImport(r.data,isChar); if(p.err){ alertBox(p.err); return null; } return p.o; });
}
function saveFileFlow(){
  if(!PAGE0||!LIBS_JSON){ alertBox('This browser can’t read the page’s own source, so it can’t build a file. Use Export instead.'); return; }
  var name=(ch.name||'Character')+' - sheet - '+stamp()+'.html';
  log('Saved “'+name+'” with the character inside. Open it anywhere to pick up where you left off.');
  save(); var re=/(<script type="application\/json" id="savedState">)[\s\S]*?(<\/script>)/, reL=/(<script type="application\/json" id="sheetLibs">)[\s\S]*?(<\/script>)/;
  /* the rules libraries go inside too (pageSrc leaves out the lib/libs.js tag), so the file works offline */
  var libs=LIBS_JSON.replace(/</g,'\\u003c'), c0=ch;
  var undoLog=function(msg){ if(ch===c0){ ch.log.shift(); if(msg) log(msg); save(); } };
  Promise.all([pageSrc(),artWithPics(ch)]).then(function(r){ var page=r[0], json=JSON.stringify(r[1]).replace(/</g,'\\u003c');
    if(!re.test(page)||!reL.test(page)){ undoLog(); alertBox('Couldn’t find the data slot in the page. Use Export instead.'); return; }
    var html=page.replace(re,function(m,a,b){ return a+json+b; }).replace(reL,function(m,a,b){ return a+libs+b; });
    if(!download(name,html,'text/html')) undoLog('Your browser blocked the download. Use Export instead.'); },
    function(e){ undoLog(); alertBox(e&&e.local
      ?'Save file works on the website, or in a sheet that was itself saved with Save file. This copy was opened straight from the project folder, where the browser won’t let the page read its own script files. Use Export to keep the character.'
      :'Couldn’t build the file: '+(e&&e.message||e)+'. Use Export instead.'); })
    .then(function(){ paint(); });
}

