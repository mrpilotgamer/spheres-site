/* Spheres Character Sheet: js/levelup.js. Level Up and the Level plan.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== LEVEL UP ===================== */
/* ---------- level plan (Advanced → Level plan) ----------
   ch.plan: the next levels, in order. Each entry: {cls (class id; a class planned new gets its id now), newClass (its
   definition, if new), fcb, inc, hp (only when the table rolls), ranks {skill: n}, feats/talents/features (the dialog's text,
   to fill it again), picks (the finished picks, for previews and applying)}. Planning runs the Level Up dialog on a future
   copy of the character (planBase); while it's open, ch is that copy and saving, syncing and drawing are paused (UI.planning). */
function planOf(c){ return Array.isArray(c&&c.plan)?c.plan:[]; }
function planApply(c,e){ if(e.newClass&&!c.classes[e.cls]) c.classes[e.cls]=JSON.parse(JSON.stringify(e.newClass)); var k=c.classes[e.cls]; if(!k) return false;
  var hd=n0(k.hd,8), i=c.levels.length, hp=n0(e.hp)||(i===0&&c.rules.maxFirst!==false?hd:Math.floor(hd/2)+1);
  c.levels.push({cls:e.cls,hp:hp,fcb:e.fcb||'none',inc:(i+1)%4===0?(e.inc||''):'',ranks:JSON.parse(JSON.stringify(e.ranks||{})),picks:JSON.parse(JSON.stringify(e.picks||[])).map(function(p){ p.id=newId(); return p; }),note:''});
  Object.keys(e.ranks||{}).forEach(function(sk){ c.skillRanks[sk]=n0(c.skillRanks[sk])+n0(e.ranks[sk]); });
  luAddMods(c,luRowsOf(e)); /* planned effects (+3 hp from Toughness…) show in the plan's preview and in later planned levels */
  if(k.cast!=='none'&&!c.resources.some(function(r){return r.max==='spmax';})) c.resources.push({id:'r'+uidG().slice(1),name:'Spell points',max:'spmax',cur:0,reset:'long'});
  if(k.martial!=='none'&&!c.resources.some(function(r){return /martial focus/i.test(r.name);})) c.resources.push({id:'r'+uidG().slice(1),name:'Martial focus',max:'1',cur:1,reset:'short'});
  return true; }
/* the character as it would be with the first n planned levels taken */
function planBase(c,n){ var x=JSON.parse(JSON.stringify(c)); delete x.plan; planOf(c).slice(0,n).forEach(function(e){ planApply(x,e); }); return x; }
function planClassName(c,e){ return ((c.classes[e.cls]||e.newClass||{}).name)||'a class'; }
/* level-up feat and class feature rows (2026-11-12): feats {name, kind 'feat'|'bonus', notes, mods}, features {name, under, notes, mods};
   under = the feature this is a choice under ('' = a new feature); mods = [{target, val, type}], added as Always-on modifiers named after the row */
function luFx(a){ return (Array.isArray(a)?a:[]).filter(function(m){ return m&&typeof m==='object'&&typeof m.target==='string'&&m.target; }).slice(0,20)
  .map(function(m){ return {target:m.target.slice(0,80),val:String(m.val==null?'':m.val).trim().slice(0,200),type:TYPES.indexOf(m.type)>=0?m.type:'untyped'}; }).filter(function(m){ return m.val!==''&&m.val!=='0'; }); }
function luRowsClean(a,feature){ return (Array.isArray(a)?a:[]).filter(function(r){ return r&&typeof r==='object'; }).slice(0,40).map(function(r){
  var o={name:String(r.name||'').trim().slice(0,200),notes:String(r.notes||'').trim().slice(0,2000),mods:luFx(r.mods)}; if(feature) o.under=String(r.under||'').trim().slice(0,200); else o.kind=r.kind==='bonus'?'bonus':'feat'; return o; }).filter(function(r){ return r.name; }); }
/* rows of a plan entry or the dialog; entries from before the rows have the old one-per-line text ("Feature: Choice" = a choice) */
function luRowsOf(e){ var L=function(t){ return String(t||'').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); };
  return {fr:Array.isArray(e.fr)?luRowsClean(e.fr,false):L(e.feats).map(function(x){ return {name:x,kind:'feat',notes:'',mods:[]}; }),
    xr:(Array.isArray(e.xr)?luRowsClean(e.xr,true):L(e.features).map(function(x){ return {name:x,under:'',notes:'',mods:[]}; })).map(luUnder)}; }
/* typing "Feature: Choice" in a new feature's name still files it as a choice */
function luUnder(r){ if(r.under) return r; var m=/^([^:]+):\s*(.+)$/.exec(r.name); return m?Object.assign({},r,{under:m[1].trim(),name:m[2].trim()}):r; }
function luModsOf(R){ var out=[]; R.fr.concat(R.xr).forEach(function(r){ (r.mods||[]).forEach(function(m){ out.push({src:r.name,target:m.target,val:m.val,type:m.type}); }); }); return out; }
function luAddMods(c2,R){ c2.mods=c2.mods||[]; return luModsOf(R).map(function(m){ var id=uidG(); c2.mods.push({id:id,src:m.src,target:m.target,val:m.val,type:m.type,when:'always',group:''}); return id; }); }
function luFxText(m){ var t=(targetOpts().filter(function(o){ return o[0]===m.target; })[0]||[0,m.target])[1].replace(/^[^:]+: /,''); return t+' '+(/^[-+]/.test(m.val)?'':'+')+m.val+(m.type&&m.type!=='untyped'?' '+m.type:''); }
function planBits(e){ var b=[], L=function(t){ return String(t||'').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); };
  var R=luRowsOf(e), tl=L(e.talents), rk=Object.keys(e.ranks||{}).filter(function(k){ return n0(e.ranks[k]); }), fx=luModsOf(R);
  if(tl.length) b.push(['Talents',tl.join(', ')]);
  if(R.fr.length) b.push(['Feats',R.fr.map(function(r){ return r.name+(r.kind==='bonus'?' (bonus)':''); }).join(', ')]);
  if(R.xr.length) b.push(['Class features',R.xr.map(function(r){ return r.under?r.under+': '+r.name:r.name; }).join(', ')]);
  if(fx.length) b.push(['Effects',fx.map(function(m){ return m.src+': '+luFxText(m); }).join(', ')]);
  if(rk.length) b.push(['Skill ranks',rk.map(function(k){ return ((SKN[k]||[])[1]||k)+' '+e.ranks[k]; }).join(', ')]);
  if(e.inc) b.push(['Ability increase','+1 '+(ABN[e.inc]||e.inc)]); if(e.fcb&&e.fcb!=='none') b.push(['Favored class bonus',{hp:'+1 hp',skill:'+1 skill rank',other:'something else'}[e.fcb]||e.fcb]);
  return b; }
function rPlan(){
  var P=planOf(ch), L=ch.levels.length, h='<section class="card"><div class="cardhead"><h2>Level Plan</h2><button class="mini primary" data-a="planLevel" data-k="-1">Plan level '+(L+P.length+1)+'</button></div>'+
    '<p class="note">Choose your next levels ahead of time: class, talents, feats, skill ranks, ability increases. When you level up, the dialog opens with the plan filled in and a summary of what you’re getting; you can still change anything. Planned levels change nothing until then.</p>';
  if(!P.length) return h+'<p class="empty">Nothing planned yet.</p></section>';
  var prev=derive(ch);
  P.forEach(function(e,j){ var x=planBase(ch,j+1), Dx=derive(x), cn=planClassName(x,e), nIn=(classCounts(x)[e.cls]||0);
    var stat=[['HP',Dx.hpMax,prev.hpMax],['BAB',sgn(Dx.bab),sgn(prev.bab)],['Fort',sgn(Dx.fort),sgn(prev.fort)],['Ref',sgn(Dx.ref),sgn(prev.ref)],['Will',sgn(Dx.will),sgn(prev.will)],['CL',Dx.cl,prev.cl],['Talents',Dx.talentsExpected,prev.talentsExpected]];
    h+='<div class="li" style="flex-wrap:wrap;align-items:flex-start;gap:4px 10px;border-top:1px solid var(--soft);padding:8px 0"><span style="flex:1 1 260px"><b>Level '+(L+j+1)+'</b> · '+esc(cn)+' '+nIn+(e.newClass?' <span class="tag">new class</span>':'')+
      '<br>'+planBits(e).map(function(b){ return '<span class="note"><b>'+esc(b[0])+':</b> '+esc(b[1])+'</span>'; }).join('<br>')+(planBits(e).length?'':'<span class="note">No choices yet.</span>')+
      '<br><span class="note">'+stat.map(function(s2){ return s2[0]+' '+(String(s2[1])!==String(s2[2])?'<b class="goldtxt">'+s2[1]+'</b>':s2[1]); }).join(' · ')+(e.hp?'':(ch.rules.hpMethod||'rolled')==='rolled'&&!ch.rules.avgHP?' (HP: average until you roll)':'')+'</span></span>'+
      '<span class="row" style="margin:0"><button class="mini" data-a="planLevel" data-k="'+j+'">Edit</button><button class="mini danger" data-a="planDel" data-k="'+j+'">Remove</button></span></div>';
    prev=Dx; });
  return h+'<div class="row" style="margin-top:8px"><button class="mini danger" data-a="planClear">Clear the plan</button></div></section>'; }
/* runs the Level Up dialog for planned level k (k = -1: a new one at the end) on a future copy, and saves what it returns into the plan */
function planLevelFlow(k){ var real=ch, realD=D, P=planOf(real), idx=k<0?P.length:k;
  histNow(); if(pushT) cloudPush();
  UI.planning=true; ch=planBase(real,idx); D=derive(ch);
  var back=function(){ ch=real; D=realD; UI.planning=false; };
  return Promise.resolve().then(function(){ return levelUpFlow({plan:true,preset:k>=0?P[k]:null}); }).then(function(r){ back(); if(!r||typeof r!=='object'||!r.entry) return null;
    return function(){ ch.plan=planOf(ch).slice(); if(k<0) ch.plan.push(r.entry); else ch.plan[k]=r.entry; say((k<0?'Planned':'Updated the plan for')+' level '+(ch.levels.length+idx+1)+'.'); }; },
    function(e){ back(); throw e; }); }
function levelUpFlow(opts){
  opts=opts||{}; var PM=!!opts.plan;
  var L=ch.levels.length, W={cls:ch.levels.length?ch.levels[L-1].cls:(Object.keys(ch.classes)[0]||'__lib'),nk:blankClass(''),hp:'',fcb:'hp',inc:'',ranks:{},feats:'',talents:'',features:'',fr:[],xr:[]};
  /* a plan entry fills the dialog: when planning (editing it) or levelling up (the next planned level) */
  function fromPlan(e){ if(!e) return; if(e.newClass&&!ch.classes[e.cls]){ W.cls='__new'; W.nk=JSON.parse(JSON.stringify(e.newClass)); W.newId=e.cls; } else W.cls=e.cls;
    W.fcb=e.fcb||'none'; W.inc=e.inc||''; W.ranks=JSON.parse(JSON.stringify(e.ranks||{})); W.feats=e.feats||''; W.talents=e.talents||''; W.features=e.features||''; var R0=luRowsOf(e); W.fr=R0.fr; W.xr=R0.xr; W.cwSkip=true; if(n0(e.hp)) W.hp=n0(e.hp); }
  var NEXT=PM?null:planOf(ch)[0]||null; if(PM) fromPlan(opts.preset);
  var before=D;
  function stepsBar(n){ return '<div class="steps">'+['Class','Hit points','Feats & talents','Skills','Review'].map(function(s,i){ return '<span class="'+(i===n?'cur':'')+'">'+(i+1)+' · '+s+'</span>'; }).join('')+'</div>'; }
  function K(){ return W.cls==='__new'?W.nk:ch.classes[W.cls]; }
  function nIn(){ return (D.cc[W.cls]||0)+1; }
  function step1(){
    var opts=Object.keys(ch.classes).map(function(id){ return [id,ch.classes[id].name+(D.cc[id]?' (level '+(D.cc[id]+1)+')':' (new to this class)')]; }).concat([['__lib','From the class list…'],['__new','A new class, described by hand…']]);
    var k=W.nk, html=stepsBar(0)+'<p>Level '+(L+1)+'. Which class?</p>'+fSel('cls','Class',opts,W.cls)+(PM?'':fNum('cnt','Levels to gain (more than 1: a quick level-up, choices afterwards)',W.cnt||1,1,20))+
      '<div id="nklib"'+(W.cls==='__lib'?'':' hidden')+'>'+libInput('lib',W.fromLib)+'<p class="note">Everything stays editable on the Build tab (archetypes: rename it and change what differs).</p></div>'+
      '<div id="nk"'+(W.cls==='__new'?'':' hidden')+'><p class="note">Describe the class once; the sheet uses it from now on. You can refine it later on the Build tab.</p>'+
      '<label class="opt"><span>Name</span> <input type="text" name="nk-name" value="'+esc(k.name)+'"></label>'+fNum('nk-hd','Hit die (d4–d12)',k.hd,4,12)+
      fSel('nk-bab','Base attack',Object.keys(BABP).map(function(b){return [b,BABP[b][1]];}),k.bab)+fNum('nk-sk','Skill ranks per level',k.skills,0,20)+
      '<div class="opt"><span>Good saves</span>'+['fort','ref','will'].map(function(s){ return '<label class="ck"><input type="checkbox" name="nk-'+s+'"'+(k.good.indexOf(s)>=0?' checked':'')+'> '+({fort:'Fort',ref:'Ref',will:'Will'})[s]+'</label>'; }).join(' ')+'</div>'+
      fSel('nk-cast','Casting',Object.keys(CASTP).map(function(c){return [c,CASTP[c]];}),k.cast)+fSel('nk-mart','Martial',Object.keys(MARTP).map(function(c){return [c,MARTP[c]];}),k.martial)+
      fSel('nk-skill','Skill expertise',Object.keys(SKILLP).map(function(c){return [c,SKILLP[c]];}),k.skill)+fSel('nk-tal','Talents',Object.keys(TALP).map(function(c){return [c,TALP[c]];}),k.talents)+fNum('nk-bt','Bonus talents from class features (the 2 for casting are automatic)',k.bonusTalents,0,20)+fSel('nk-tx','More talents from class features',Object.keys(TALX).map(function(c){return [c,TALX[c]];}),k.talx||'')+
      '<p class="note">Class skills can be ticked on the Build tab afterwards.</p></div>';
    return modal({title:PM?'Plan Level '+(L+1):'Level Up',html:html,buttons:[{label:'Cancel',value:null},{label:'Next',value:'next',primary:true}],
      check:function(root,v){ return v==='next'&&rd(root).s('cls')==='__lib'&&!libFind(rd(root).s('lib'))?'Pick a class from the list (start typing its name).':''; },
      onOpen:function(root){ var s=root.querySelector('[name=cls]'); libWire(root,'lib'); s.addEventListener('change',function(){ root.querySelector('#nk').hidden=s.value!=='__new'; root.querySelector('#nklib').hidden=s.value!=='__lib'; }); },
      read:function(root){ var f=rd(root); W.cnt=PM?1:Math.max(1,Math.min(20,Math.floor(f.n('cnt'))||1)); W.cls=f.s('cls'); W.libE=null; if(W.cls==='__lib'){ W.libE=libFind(f.s('lib')); if(W.libE){ W.nk=libClass(W.libE); } return 1; } if(W.cls==='__new'){ W.nk={name:f.s('nk-name').trim()||'New class',hd:f.n('nk-hd')||8,bab:f.s('nk-bab'),skills:f.n('nk-sk')||0,good:['fort','ref','will'].filter(function(s){return f.c('nk-'+s);}),cast:f.s('nk-cast'),martial:f.s('nk-mart'),skill:f.s('nk-skill'),talents:f.s('nk-tal'),bonusTalents:f.n('nk-bt')||0,talx:own(TALX,f.s('nk-tx'))?f.s('nk-tx'):'',classSkills:[],features:''}; W.nk=Object.assign(blankClass(),W.nk); } return 1; }})
      .then(function(r){ if(r.value!=='next') return null; W.fromLib=null; if(W.cls==='__lib'){ if(!W.libE) return alertBox('Pick a class from the list (start typing its name).').then(step1); W.fromLib=W.libE; W.cls='__new'; } W.hps=null;
        if(NEXT&&W.cnt===1&&W.cls!==NEXT.cls&&!(W.cls==='__new'&&W.newId===NEXT.cls)&&!W.planAsk) return modal({title:'Not the planned class',html:'<p class="dlg-msg">Your plan has '+esc(planClassName(ch,NEXT))+' for level '+(L+1)+'. Keep the plan for later levels, or drop it?</p>',
          buttons:[{label:'Keep the plan',value:'keep'},{label:'Drop the plan',value:'drop',primary:true}]}).then(function(q){ W.planAsk=q&&q.value==='keep'?'keep':'drop'; return step2(); });
        return W.cnt>1?stepMass():step2(); });
  }
  /* ---------- several levels at once (up to 20, from any level): hit points by the table's method, ability increases and the
     favored class bonus here; feats, talents and skill ranks are left to place afterwards (the tabs show what's left) ---------- */
  function massIdx(){ var o=[]; for(var j=0;j<W.cnt;j++) o.push(L+j); return o; }
  function stepMass(){
    var k=K(), hd=n0(k.hd,8), meth=ch.rules.hpMethod||'rolled', rolled=meth==='rolled'&&!ch.rules.avgHP, incs=massIdx().filter(function(i){ return (i+1)%4===0; });
    W.incs=W.incs||{}; var PU=massPlan(); PU.forEach(function(e,j){ if(e.inc&&!W.incs[L+j]) W.incs[L+j]=e.inc; });
    var html='<p><b>'+esc(k.name)+'</b>: '+W.cnt+' levels, '+(L+1)+' to '+(L+W.cnt)+'. Hit die d'+hd+'.</p>'+
      '<p class="note">Hit points: '+(rolled?'your table rolls them, so the sheet rolls each level for you (you’ll see the rolls next, and can reroll).':'“'+esc((HPM.filter(function(x){ return x[0]===meth; })[0]||[0,ch.rules.avgHP?'Average':meth])[1])+'”'+(ch.rules.avgHP&&meth==='rolled'?' (house rule: average)':'')+'.')+'</p>'+
      '<div class="opt"><span>Favored class bonus (every level)</span>'+fRadio('fcb',[['hp','+1 hp',W.fcb==='hp'],['skill','+1 skill rank',W.fcb==='skill'],['other','Something else',W.fcb==='other'],['none','Not favored',W.fcb==='none']])+'</div>'+
      incs.map(function(i){ return fSel('inc'+i,'Level '+(i+1)+': ability increase (+1)',[['','Choose…']].concat(AB.map(function(a){ return [a,ABN[a]]; })),W.incs[i]||''); }).join('')+
      '<p class="note">Class features are filled in from the wiki class table (and your archetypes); feats, talents, skill ranks and feature choices are left for you to choose afterwards: the Feats, Talents and Skills tabs show how many are left to place.</p>';
    return modal({title:'Level Up: '+W.cnt+' levels',html:html,buttons:[{label:'Back',value:'back'},{label:'Next',value:'next',primary:true}],
      read:function(root){ var f=rd(root); W.fcb=f.r('fcb')||'none'; incs.forEach(function(i){ W.incs[i]=f.s('inc'+i); }); return 1; }})
      .then(function(r){ if(r.value==='back'){ if(W.fromLib) W.cls='__lib'; return step1(); } if(r.value!=='next') return null;
        if(incs.some(function(i){ return !W.incs[i]; })) return alertBox('Choose the ability increase for each 4th level.').then(stepMass); return cwLoad(K()).then(function(d){ W.cwMass=d; return stepMassReview(); }); });
  }
  /* planned levels that mass level-up can use: the first ones in order, while they're for the class you chose */
  function massPlan(){ var P=planOf(ch), out=[]; for(var j=0;j<W.cnt&&j<P.length;j++){ if(P[j].cls!==W.cls) break; out.push(P[j]); } return out; }
  function buildMass(){
    var c2=JSON.parse(JSON.stringify(ch)), id=W.cls;
    if(id==='__new'){ id='c'+uidG().slice(1); c2.classes[id]=JSON.parse(JSON.stringify(W.nk)); applyLibSideEffects(c2,c2.classes[id]); }
    var k=c2.classes[id], hd=n0(k.hd,8), meth=ch.rules.hpMethod||'rolled';
    if(!W.hps) W.hps=massIdx().map(function(i){ if(i===0&&ch.rules.maxFirst!==false) return hd; if(meth!=='rolled'){ var f=levelHP(c2,{cls:id,hp:0},i); if(f!=null) return Math.ceil(f); }
      if(ch.rules.avgHP) return Math.floor(hd/2)+1; return 1+Math.floor(Math.random()*hd); });
    var PU=massPlan(), mIds=[], got=[], todo={}, haveAcc=haveFeatures().slice(), n0c=(D.cc[W.cls]||0);
    /* class features from the wiki for a level that has no plan entry (2026-11-12): the same rows the dialog fills in;
       a feature becomes a pick, a choice the table names goes under its feature, open choices and bonus feats are left to choose */
    var cwPicks=function(j){ var d=W.cwMass, n=n0c+j+1, picks=[];
      if(n===1){ var hs=sphereNames().map(function(x){ return x.toLowerCase(); });
        clsPre(k,'bs').forEach(function(sp){ if(hs.indexOf(sp.toLowerCase())<0) picks.push({id:newId(),kind:'talent',name:sp+' sphere',sphere:sp,role:'basefree',abilities:[],tkind:sphereKind(sp)}); });
        clsPre(k,'rs').forEach(function(sp){ if(hs.indexOf(sp.toLowerCase())<0) picks.push({id:newId(),kind:'talent',name:sp+' sphere',sphere:sp,role:'sphere',abilities:[],tkind:sphereKind(sp)}); }); }
      if(!d) return picks; var pf=cwPrefill(d,n,haveAcc,k);
      var featIn=function(nm){ var all=[]; c2.levels.forEach(function(l){ (l.picks||[]).forEach(function(q){ all.push(q); }); }); (c2.extraPicks||[]).forEach(function(q){ all.push(q); }); picks.forEach(function(q){ all.push(q); });
        return all.filter(function(q){ return q.kind==='feature'&&wkNorm(q.name)===wkNorm(nm); })[0]; };
      pf.xr.forEach(function(r){ if(!r.under){ if(r.name){ picks.push({id:newId(),kind:'feature',name:r.name}); haveAcc.push(r.name); got.push(r.name+' ('+n+')'); } return; }
        if(!r.name){ todo[r.under]=(todo[r.under]||0)+1; return; }
        var f=featIn(r.under); if(!f){ f={id:newId(),kind:'feature',name:r.under,subs:[]}; picks.push(f); haveAcc.push(r.under); }
        f.subs=(f.subs||[]).concat([{name:r.name,lvl:i0+j+1,notes:''}]); got.push(r.under+': '+r.name+' ('+n+')'); });
      pf.fr.forEach(function(){ todo['bonus feat']=(todo['bonus feat']||0)+1; });
      return picks; }, i0=L;
    massIdx().forEach(function(i,j){ var e=PU[j]; c2.levels.push({cls:id,hp:W.hps[j],fcb:e?e.fcb||W.fcb:W.fcb,inc:(i+1)%4===0?(W.incs[i]||''):'',ranks:e?JSON.parse(JSON.stringify(e.ranks||{})):{},picks:e?JSON.parse(JSON.stringify(e.picks||[])).map(function(p){ p.id=newId(); return p; }):cwPicks(j),note:''});
      if(e) Object.keys(e.ranks||{}).forEach(function(sk){ c2.skillRanks[sk]=n0(c2.skillRanks[sk])+n0(e.ranks[sk]); });
      if(e) mIds=mIds.concat(luAddMods(c2,luRowsOf(e))); });
    if(PU.length){ c2.plan=planOf(c2).slice(PU.length); if(!c2.plan.length) delete c2.plan; }
    if(k.cast!=='none'&&!c2.resources.some(function(r){return r.max==='spmax';})) c2.resources.push({id:'r'+uidG().slice(1),name:'Spell points',max:'spmax',cur:0,reset:'long'});
    if(k.martial!=='none'&&!c2.resources.some(function(r){return /martial focus/i.test(r.name);})) c2.resources.push({id:'r'+uidG().slice(1),name:'Martial focus',max:'1',cur:1,reset:'short'});
    return {c2:c2,id:id,modIds:mIds,got:got,todo:todo};
  }
  function stepMassReview(){
    var b=buildMass(), A2=derive(b.c2), B=before, meth=ch.rules.hpMethod||'rolled', rolled=meth==='rolled'&&!ch.rules.avgHP;
    var rows=[['Level',B.lvl,A2.lvl],['Hit points',B.hpMax,A2.hpMax],['Base attack',sgn(B.bab),sgn(A2.bab)],['Fortitude',sgn(B.fort),sgn(A2.fort)],['Reflex',sgn(B.ref),sgn(A2.ref)],['Will',sgn(B.will),sgn(A2.will)],
      ['Caster level',B.cl,A2.cl],['Magic skill bonus',sgn(B.msb),sgn(A2.msb)],['Spell points',B.spMax,A2.spMax],['Magic DC',B.dc,A2.dc],['Martial DC',B.mdc,A2.mdc]];
    var get=[['talent',A2.talentsExpected-A2.talentsHave],['feat',A2.featsExpected-A2.featsHave],['skill rank',A2.skBudget-A2.skSpent]].filter(function(x){ return x[1]>0; })
      .concat(Object.keys(b.todo).map(function(t){ return [t==='bonus feat'?'bonus feat':cwName(t).replace(/\s*\((Ex|Su|Sp)\)$/,'')+' choice',b.todo[t]]; }));
    var html='<p>'+esc(b.c2.classes[b.id].name)+' '+(A2.cc[b.id]||W.cnt)+' (character level '+A2.lvl+'). What changes:</p><div class="diff">'+rows.filter(function(r){ return String(r[1])!==String(r[2])||r[0]==='Level'; }).map(function(r){ return '<div><span>'+r[0]+'</span><span>'+r[1]+' → <b class="goldtxt">'+r[2]+'</b></span></div>'; }).join('')+'</div>'+
      (massPlan().length?'<p class="note">Using your level plan for '+(massPlan().length>1?'levels '+(L+1)+'–'+(L+massPlan().length):'level '+(L+1))+'.</p>':'')+
      (b.got.length?'<p><b>Class features</b> (from the wiki'+(cwArchs(W.cwMass,b.c2.classes[b.id]).length?', with '+esc(cwArchs(W.cwMass,b.c2.classes[b.id]).map(function(a){ return a[0]; }).join(' and ')):'')+'; class level in brackets): '+esc(b.got.join(', '))+'.</p>':'')+
      (get.length?'<p><b>To choose afterwards:</b> '+get.map(function(x){ return plural(x[1],x[0]); }).join(', ')+' (Talents, Feats & Features and Skills tabs).</p>':'')+
      (rolled?'<p class="note">Hit points rolled: '+W.hps.map(function(h,j){ return 'level '+(L+j+1)+' <b>'+h+'</b>'; }).join(', ')+'.</p>':'')+
      '<p class="note">Each level is saved as its own entry (Build tab), so you can fill in its picks or remove it later.</p>';
    return modal({title:'Level Up: '+W.cnt+' levels',html:html,buttons:[{label:'Back',value:'back'}].concat(rolled?[{label:'Reroll hit points',value:'reroll'}]:[]).concat([{label:'Level Up ×'+W.cnt,value:'ok',primary:true}])})
      .then(function(r){ if(r.value==='back') return stepMass(); if(r.value==='reroll'){ W.hps=null; return stepMassReview(); } if(r.value!=='ok') return null;
        return function(){ var oldRes=D.res, nb=buildMass(); ch=nb.c2; var D2=derive(ch); ch.resources.forEach(function(r0){ var was=oldRes[r0.id]?oldRes[r0.id].max:0, now=D2.res[r0.id]?D2.res[r0.id].max:0; if(now>was&&r0.reset!=='short0'&&r0.reset!=='long0') r0.cur=Math.min(now,n0(r0.cur)+(now-was)); });
          var nm=ch.classes[nb.id].name, lvTo=ch.levels.length, lvFrom=lvTo-W.cnt+1;
          log('Level Up ×'+W.cnt+': '+nm+' '+classCounts(ch)[nb.id]+' (character level '+lvTo+').'+(get.length?' To choose: '+get.map(function(x){ return plural(x[1],x[0]); }).join(', ')+'.':''));
          if(histT){ clearTimeout(histT); histT=null; } ensureIds(ch);
          if(!ch.histSnap) histSync(ch); else { var nowK=histKeys(ch), snap=ch.histSnap; var newP={}; ch.levels.slice(lvFrom-1).forEach(function(l){ (l.picks||[]).forEach(function(p0){ newP['p:'+p0.id]=1; }); });
            Object.keys(nowK).forEach(function(k2){ if(!snap[k2]&&(/^k:|^r:/.test(k2)||newP[k2]||nb.modIds.some(function(m0){ return 'm:'+m0===k2; }))) snap[k2]=nowK[k2]; }); histSync(ch); }
          histPush(ch,{t:'level',text:'Reached levels '+lvFrom+'–'+lvTo+' at once: '+nm+' ×'+W.cnt+(rolled?' · '+W.hps.reduce(function(a,h){ return a+h; },0)+' hp rolled':'')+(Object.keys(W.incs||{}).filter(function(i){ return +i>=L&&W.incs[i]; }).length?' · +1 '+Object.keys(W.incs).filter(function(i){ return +i>=L&&W.incs[i]; }).map(function(i){ return ABN[W.incs[i]]||W.incs[i]; }).join(', +1 '):'')});
          UI.toast='Now level '+lvTo+'.'+(get.length?' To choose: '+get.map(function(x){ return plural(x[1],x[0]); }).join(', ')+'.':''); }; });
  }
  function step2(){
    var k=K(), hd=n0(k.hd,8), first=L===0&&ch.rules.maxFirst!==false, avg=Math.floor(hd/2)+1, meth=ch.rules.hpMethod||'rolled', fixed=meth!=='rolled'?levelHP(ch,{cls:W.cls==='__new'?'__x':W.cls,hp:0},L):null;
    if(fixed!=null&&W.cls==='__new') fixed=meth==='max'||(L===0&&/max$/.test(meth))?hd:/^avgup/.test(meth)?avg:(hd+1)/2;
    var def=fixed!=null?fixed:W.hp!==''?W.hp:first?hd:ch.rules.avgHP?avg:'';
    var html=stepsBar(1)+'<p>'+esc(k.name)+' '+nIn()+': hit die d'+hd+'.'+(fixed!=null?' Your table uses “'+HPM.filter(function(x){return x[0]===meth;})[0][1]+'”: '+fixed+' hp this level.':first?' First level: maximum.':ch.rules.avgHP?' House rule: average.':' Roll it, or take the average ('+avg+').')+' Con '+sgn(D.mod.con)+' is added on the sheet.</p>'+
      '<div class="opt"><span>Hit points rolled</span> <input type="number" name="hp" aria-label="Hit points for this level" min="1" max="'+hd+'" step="0.5" value="'+def+'"'+(fixed!=null?' disabled':'')+'> <button type="button" class="mini" id="roll"'+(fixed!=null?' disabled':'')+'>Roll d'+hd+'</button> <button type="button" class="mini" id="avg"'+(fixed!=null?' disabled':'')+'>Average</button></div>'+
      '<div class="opt"><span>Favored class bonus</span>'+fRadio('fcb',[['hp','+1 hp',W.fcb==='hp'],['skill','+1 skill rank',W.fcb==='skill'],['other','Something else',W.fcb==='other'],['none','Not favored',W.fcb==='none']])+'</div>'+
      ((L+1)%4===0?fSel('inc','Ability increase (+1, every 4th level)',[['','Choose…']].concat(AB.map(function(a){return [a,ABN[a]+' ('+D.score[a]+' → '+(D.score[a]+1)+')'];})),W.inc):'');
    return modal({title:PM?'Plan Level '+(L+1):'Level Up',html:html,buttons:[{label:'Back',value:'back'},{label:'Next',value:'next',primary:true}],
      check:function(root,v){ if(v!=='next') return ''; var f=rd(root); if(fixed==null&&!f.n('hp')) return 'Enter the hit points for this level (or press Roll or Average).'; if(fixed==null&&f.n('hp')>hd) return 'A d'+hd+' can’t roll '+f.n('hp')+'. Enter 1 to '+hd+'.'; if((L+1)%4===0&&!f.s('inc')) return 'Choose which ability gets the +1.'; return ''; },
      onOpen:function(root){ var i=root.querySelector('[name=hp]'); root.querySelector('#roll').addEventListener('click',function(){ i.value=1+Math.floor(Math.random()*hd); }); root.querySelector('#avg').addEventListener('click',function(){ i.value=avg; }); },
      read:function(root){ var f=rd(root); W.hp=fixed!=null?Math.ceil(fixed):(f.n('hp')||''); W.fcb=f.r('fcb')||'none'; if((L+1)%4===0) W.inc=f.s('inc'); return 1; }})
      .then(function(r){ if(r.value==='back'){ if(W.fromLib) W.cls='__lib'; return step1(); } if(r.value!=='next') return null; if(!W.hp){ return alertBox('Enter the hit points for this level.').then(step2); } if((L+1)%4===0&&!W.inc) return alertBox('Choose which ability gets the +1.').then(step2); return W.quick?step5():step4(); });
  }
  /* free sphere ranks in a skill at the new level (the cap rises with Hit Dice) */
  /* the skills step comes after the talents step, so it counts the spheres and talents picked this level (SPN, from build()) */
  var SPN=null;
  function spNew(id){ return Math.min(L+1,((SPN||D.sphSk)[id]||[]).reduce(function(a,x){ return Math.max(a,x.v); },0)); }
  function step3(){
    try{ SPN=sphRanks(build().c2); }catch(e){ SPN=null; }
    var k=K(), budget=Math.max(1,(ch.rules.min4?Math.max(4,n0(k.skills)):n0(k.skills))+D.intPermMod)+n0(ch.skillPerLevel)+(W.fcb==='skill'?1:0), cap=L+1, cls={}; if(!D.tradeSkills) (k.classSkills||[]).forEach(function(s){cls[s]=1;}); Object.keys(D.cls).forEach(function(s){cls[s]=1;});
    var html=stepsBar(3)+'<p>'+budget+' ranks to spend ('+(ch.rules.min4&&n0(k.skills)<4?'4 (house rule minimum)':n0(k.skills))+' class + Int '+sgn(D.intPermMod)+(n0(ch.skillPerLevel)?' + '+n0(ch.skillPerLevel)+' racial':'')+(W.fcb==='skill'?' + 1 favored':'')+'). No skill can go above '+plural(cap,'rank')+'. ● class skill.</p><p class="note" id="skleft"></p><div class="skgrid">'+
      SKILLS.concat((ch.extraSkills||[]).map(function(e){ if(cls[e.base]) cls[e.id]=1; return [e.id,xsName(e)]; })).map(function(s){ var cur=n0(ch.skillRanks[s[0]]), sp=spNew(s[0]); return '<label><span>'+(cls[s[0]]?'● ':'')+s[1]+' <span class="note">'+cur+(sp?' +'+sp+' sphere':'')+'</span></span><input type="number" name="sk-'+s[0]+'" min="0" max="'+Math.max(0,cap-cur-sp)+'" value="'+(W.ranks[s[0]]||'')+'" placeholder="0"></label>'; }).join('')+'</div>'+
      (Object.keys(SPN||D.sphSk||{}).length?'<p class="note">Sphere ranks are free and already counted (including talents picked on the last step): a skill’s bought ranks plus its sphere ranks can’t go above '+cap+'.</p>':'');
    return modal({title:PM?'Plan Level '+(L+1):'Level Up',html:html,buttons:[{label:'Back',value:'back'},{label:'Next',value:'next',primary:true}],
      check:function(root,v){ if(v!=='next') return ''; var t2=0; root.querySelectorAll('[name^=sk-]').forEach(function(i){ t2+=Math.max(0,parseInt(i.value,10)||0); }); return t2>budget?'That’s '+t2+' ranks; this level gives '+budget+'.':''; },
      onOpen:function(root){ function upd(){ var t=0; root.querySelectorAll('[name^=sk-]').forEach(function(i){ t+=Math.max(0,parseInt(i.value,10)||0); }); root.querySelector('#skleft').innerHTML='Spent '+t+' of '+budget+(t>budget?' <span class="bad">: too many</span>':t<budget?' ('+(budget-t)+' left; you can bank them)':''); } root.addEventListener('input',upd); upd(); },
      read:function(root){ W.ranks={}; root.querySelectorAll('[name^=sk-]').forEach(function(i){ var v=Math.max(0,parseInt(i.value,10)||0), id=i.name.slice(3), cur=n0(ch.skillRanks[id]); v=Math.min(v,Math.max(0,cap-cur-spNew(id))); if(v) W.ranks[id]=v; }); return 1; }})
      .then(function(r){ if(r.value==='back') return step4(); if(r.value!=='next') return null; var t=Object.keys(W.ranks).reduce(function(s,k2){return s+W.ranks[k2];},0); if(t>budget) return alertBox('That’s '+t+' ranks; this level gives '+budget+'.').then(step3); return step5(); });
  }
  /* the class's wiki file loads first (a short wait the first time; nothing if the class has none or it can't load) */
  function step4(){ return cwLoad(K()).then(step4b); }
  function step4b(){
    var k=K(), n=nIn(), feat=(L+1)%2===1, tsN=classTalentSplit(k,n), tsP=classTalentSplit(k,n-1), utl=tsN.util-tsP.util, tal=tsN.any-tsP.any+(k.cast!=='none'&&!D.castLv&&!D.trad.bonus2&&ch.traditions.mode!=='unified'?2:0);
    var TOPT=targetOpts(), HAVE=haveFeatures(), kn=String(k.features||'').trim(), CD=cwOf(k), key=W.cls+':'+n, CI=[];
    /* class presets at the class's first level: its free base sphere(s) and a sphere it must take, as talent rows */
    var PRE=n===1?{bs:clsPre(k,'bs'),rs:clsPre(k,'rs')}:{bs:[],rs:[]}, haveSph=sphereNames().map(function(x){ return x.toLowerCase(); }), PREN=[];
    W.bsph=PRE.bs.slice();
    if((PRE.bs.length||PRE.rs.length)&&!W.cwSkip&&W.preKey!==key){ W.preKey=key; var tl=lines(W.talents);
      PRE.bs.concat(PRE.rs).forEach(function(sp){ if(haveSph.indexOf(sp.toLowerCase())>=0) return; var ln=sp+' sphere'; if(tl.every(function(x){ return x.toLowerCase()!==ln.toLowerCase(); })) tl.push(ln); });
      W.talents=tl.join('\n'); }
    PRE.bs.forEach(function(sp){ PREN.push(sp+(haveSph.indexOf(sp.toLowerCase())>=0?' (you have it already: the class may give a talent from it instead, see its feature)':' sphere, free (a base sphere from a class feature)')); });
    PRE.rs.forEach(function(sp){ PREN.push(sp+(haveSph.indexOf(sp.toLowerCase())>=0?' (you have it already)':' sphere, required as this level’s talent')); });
    if(CD&&!W.cwSkip&&W.cwKey!==key){
      /* a different class or level than last time: drop the rows filled in for it that nobody changed */
      if(W.cwKey){ W.xr=(W.xr||[]).filter(function(r){ return !r.auto||r.notes||(r.mods||[]).length; }); W.fr=(W.fr||[]).filter(function(r){ return r.name; }); }
      W.cwKey=key; var pf=cwPrefill(CD,n,HAVE,k); W.xr=(W.xr||[]).concat(pf.xr); W.fr=(W.fr||[]).concat(pf.fr); W.cwInfo=pf.info; }
    if(CD) CI=(W.cwKey===key&&W.cwInfo)||cwPrefill(CD,n,HAVE,k).info;
    var html=stepsBar(2)+(PREN.length?'<p class="note" style="margin:0 0 4px">From '+esc(k.name)+' at 1st level: '+esc(PREN.join('; '))+'.</p>':'')+'<p>'+(feat?'<b>A feat</b> this level (odd character level). ':'No feat this level. ')+(tal||utl?'<b>'+[tal?plural(tal,'talent'):'',utl?plural(utl,'[utility] talent'):''].filter(Boolean).join(' and ')+'</b> from '+esc(k.name)+' (as the sheet reads its progression; follow your class table if it differs).':'No talents from the class progression this level (check your class table).')+'</p>'+
      '<div class="opt" style="display:block"><span>Talents</span><div id="talRows"></div><button type="button" class="mini" id="talMore">Add another talent</button></div>'+
      '<datalist id="luSph">'+luSpheres().map(function(n){ return '<option value="'+esc(n)+'">'; }).join('')+'</datalist>'+
      '<div class="opt" style="display:block"><span>Feats</span><p class="note" id="ftleft" style="margin:2px 0"></p><div id="ftRows"></div><button type="button" class="mini" id="ftMore">Add a feat</button></div>'+
      '<div class="opt" style="display:block"><span>Class features</span><p class="note" style="margin:2px 0">A new feature, or a choice under one you have (an arsenal trick, a knack, a bonus feat pick…).</p>'+
        (CD&&CD.pz&&!cwArchs(CD,k).length?'<p class="note" style="margin:2px 0">The wiki has '+plural(CD.a.length,'sphere conversion')+' for '+esc(CD.n)+' ('+esc(CD.a.map(function(a){ return a[0]; }).join(', '))+'): tick one under the class on the Build tab and level up fills in its features.</p>':'')+
        (CD&&!(CD.pz&&!cwArchs(CD,k).length)?'<p class="note" style="margin:2px 0">From '+(CD.pz?esc(cwArchs(CD,k).map(function(a){ return a[0]; }).join(' and ')):'the '+esc(CD.n)+' table'+(cwArchs(CD,k).length?' with '+esc(cwArchs(CD,k).map(function(a){ return a[0]; }).join(' and ')):''))+' at class level '+n+(CI.length?': '+CI.map(function(x){ return esc(x[0])+(x[1]?' <i>('+esc(x[1])+')</i>':''); }).join(', '):': nothing listed')+'. Rows are filled in; change or remove them as your class and archetype say. <a href="'+esc(WK_WIKI+(CD.p||(cwArchs(CD,k)[0]||[0,''])[1]))+'" target="_blank" rel="noopener">Wiki page</a></p>'+
          CD.f.map(function(f,i){ var op=cwOpts(CD,k,i); return op.length?'<datalist id="cwo'+i+'">'+op.map(function(o){ return '<option value="'+esc(cwName(o[0]))+'">'; }).join('')+'</datalist>':''; }).join(''):
          (clsWiki(k)?'<p class="note" style="margin:2px 0">The wiki class features for '+esc(k.name)+' couldn’t be loaded (offline?). Type them in.</p>':''))+
        (kn?'<details class="lu-kn"><summary class="note">Your notes on '+esc(k.name)+' (Build tab)</summary><p class="note" style="white-space:pre-wrap;margin:4px 0">'+esc(kn)+'</p></details>':'')+
        '<div id="xrRows"></div><button type="button" class="mini" id="xrMore">Add a class feature</button></div>'+
      '<p class="note">“+ Effect” adds an always-on modifier named after the feat or feature (Modifiers tab), and the review shows what it changes. Situational or toggled bonuses: add them on the Modifiers tab afterwards.</p>';
    function fxHtml(m){ m=m||{target:'atk',val:'',type:'untyped'};
      return '<div class="fxrow row" style="margin:2px 0 2px 1rem;gap:4px"><span class="note">Effect</span><select class="fx-t" aria-label="Effect: what it changes" style="max-width:15rem">'+TOPT.map(function(o){ return '<option value="'+esc(o[0])+'"'+(o[0]===m.target?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select>'+
        '<input type="text" class="fx-v" aria-label="Effect: by how much (a number or a formula)" placeholder="+1" style="width:5rem" value="'+esc(m.val)+'"><select class="fx-ty" aria-label="Bonus type">'+TYPES.map(function(t){ return '<option value="'+t+'"'+(t===m.type?' selected':'')+'>'+t+'</option>'; }).join('')+'</select>'+
        '<button type="button" class="mini fx-del" aria-label="Remove this effect">×</button></div>'; }
    function itemTail(r,what){ return '<button type="button" class="mini lu-fx">+ Effect</button><button type="button" class="mini danger lu-del" aria-label="Remove this '+what+'">×</button></div>'+
      '<textarea class="lu-notes" aria-label="'+what+' notes" rows="1" placeholder="Notes (optional): what it does, prerequisites… (Enter for a new line)" style="width:100%;min-height:2.4rem;resize:vertical">'+esc(r.notes||'')+'</textarea><div class="fxs">'+(r.mods||[]).map(fxHtml).join('')+'</div></div>'; }
    function ftHtml(r){ r=r||{name:'',kind:'feat'}; return '<div class="lu-item ft-item" style="border-top:1px solid var(--soft);padding:4px 0"><div class="row" style="margin:4px 0;gap:4px">'+
      '<input type="text" class="lu-nm" aria-label="Feat" placeholder="'+esc(r.ph||'Feat name')+'" autocomplete="off" style="flex:1 1 11rem" value="'+esc(r.name||'')+'">'+
      '<select class="ft-kind" aria-label="Feat or bonus feat"><option value="feat">Feat</option><option value="bonus"'+(r.kind==='bonus'?' selected':'')+'>Bonus feat (no feat slot)</option></select>'+itemTail(r,'feat'); }
    function xrHtml(r){ r=r||{name:'',under:''}; return '<div class="lu-item xr-item"'+(r.auto?' data-auto="'+esc((r.under||'')+'|'+(r.name||''))+'"':'')+' style="border-top:1px solid var(--soft);padding:4px 0"><div class="row" style="margin:4px 0;gap:4px">'+
      '<select class="xr-under" aria-label="A new feature, or a choice under one" data-v="'+esc(r.under||'')+'" style="max-width:14rem"></select>'+
      '<input type="text" class="lu-nm" aria-label="Class feature" autocomplete="off" style="flex:1 1 11rem" value="'+esc(r.name||'')+'">'+itemTail(r,'class feature').replace(/<\/div>$/,'<div class="lu-wk"></div></div>'); }
    function readFx(it){ return luFx([].slice.call(it.querySelectorAll('.fxrow')).map(function(x){ return {target:x.querySelector('.fx-t').value,val:x.querySelector('.fx-v').value,type:x.querySelector('.fx-ty').value}; })); }
    return modal({title:PM?'Plan Level '+(L+1):'Level Up',html:html,buttons:[{label:'Back',value:'back'},{label:'Next',value:'next',primary:true}],
      onOpen:function(root){ var box=root.querySelector('#talRows'), fb=root.querySelector('#ftRows'), xb=root.querySelector('#xrRows'), lc=function(t){ return String(t||'').trim().toLowerCase(); };
        function row(sp,nm,isBase,meta){ box.insertAdjacentHTML('beforeend','<div class="talrow"'+(meta?' data-wkn="'+esc(wkNorm(nm))+'" data-tk="'+esc(meta.tk||'')+'" data-role="'+esc(meta.role||'')+'"':'')+'><div class="row" style="margin:4px 0"><input type="text" class="tr-sph" list="luSph" placeholder="Sphere" aria-label="Sphere" style="width:9rem" value="'+esc(sp||'')+'"><input type="text" class="tr-nm" data-wkpick="lu" autocomplete="off" placeholder="Talent: type to search the wiki (blank for the base sphere)" aria-label="Talent" style="flex:1 1 11rem" value="'+esc(nm||'')+'"><label class="ck" style="font-size:13px"><input type="checkbox" class="tr-base"'+(isBase?' checked':'')+'> base sphere</label></div><div class="wkres"></div><div class="lu-note"></div></div>'); }
        box.addEventListener('wkaddbase',function(ev){ row(ev.detail,'',true); });
        var ls=lines(W.talents); ls.forEach(function(x){ var m=/^([^:]+):\s*(.+)$/.exec(x), bs=/^(.+?)\s+sphere$/i.exec(x); if(m) row(m[1].trim(),m[2].trim(),false,(W.talMeta||{})[x]); else if(bs) row(bs[1].trim(),'',true); else row('',x,false); });
        for(var q=ls.length;q<Math.max(1,tal);q++) row('','',false);
        root.querySelector('#talMore').addEventListener('click',function(){ row('','',false); var ins=box.querySelectorAll('.tr-sph'); ins[ins.length-1].focus(); });
        /* feats: the slot this level, and how many are filled */
        function ftCount(){ var nf=0, nb=0; fb.querySelectorAll('.ft-item').forEach(function(it){ if(!it.querySelector('.lu-nm').value.trim()) return; if(it.querySelector('.ft-kind').value==='bonus') nb++; else nf++; });
          root.querySelector('#ftleft').textContent=(feat?'1 feat slot this level: '+(nf?nf+' chosen'+(nf>1?' (more than this level gives: fine if they come from somewhere else; a class bonus feat can be marked “Bonus feat”)':''):'not chosen yet'):'No feat slot this level'+(nf?' ('+plural(nf,'feat')+' chosen anyway)':''))+(nb?' · '+plural(nb,'bonus feat'):'')+'.'; }
        /* notes boxes grow with their text (up to about 12 lines, then they scroll) */
        function grow(t){ t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2,300)+'px'; }
        /* features: "choice under" lists the features you have plus the new ones typed above */
        function unders(){ xb.querySelectorAll('.xr-item').forEach(function(it){ var sel=it.querySelector('.xr-under'), cur='v' in sel.dataset?sel.dataset.v:sel.value, names=HAVE.slice();
          delete sel.dataset.v;
          xb.querySelectorAll('.xr-item').forEach(function(o){ if(o===it) return; var u=o.querySelector('.xr-under'); if(('v' in u.dataset?u.dataset.v:u.value)) return; var nm=o.querySelector('.lu-nm').value.trim(); if(nm&&!/:/.test(nm)&&names.map(lc).indexOf(lc(nm))<0) names.push(nm); });
          if(cur&&names.map(lc).indexOf(lc(cur))<0) names.push(cur);
          sel.innerHTML='<option value="">New feature</option>'+names.map(function(nm){ return '<option value="'+esc(nm)+'"'+(lc(nm)===lc(cur)?' selected':'')+'>Choice under '+esc(nm)+'</option>'; }).join('');
          var nmI=it.querySelector('.lu-nm'), pf0=sel.value?cwFind(CD,sel.value):null;
          nmI.placeholder=sel.value?(pf0&&cwOpts(CD,k,pf0.f).length?'Choose from its list (type to search)':'Choice (e.g. Weapon Summon)'):'Feature name';
          if(pf0&&cwOpts(CD,k,pf0.f).length) nmI.setAttribute('list','cwo'+pf0.f); else nmI.removeAttribute('list');
          wkRow(it); }); }
        /* the wiki text of a row's feature or choice, folded under it */
        function wkRow(it){ var box=it.querySelector('.lu-wk'); if(!box) return; var nm=it.querySelector('.lu-nm').value.trim(), u=it.querySelector('.xr-under').value, hit=nm?cwFind(CD,nm,u,k):null;
          if(hit&&u&&hit.o<0) hit=null; var ax=!hit&&!u&&nm?cwArchFind(CD,k,nm):null, ptx=!hit&&!ax&&nm?cwPathText(CD,nm,u):null;
          if(ptx){ var kp='p:'+u+':'+nm; if(box.dataset.k===kp) return; box.dataset.k=kp; box.innerHTML='<details><summary class="note">Wiki Text: '+esc(ptx.n)+'</summary><div style="font-size:14px;line-height:1.5">'+mdLite(ptx.t)+'</div></details>'; return; }
          var tx=hit?(hit.o>=0?cwOpts(CD,k,hit.f)[hit.o][1]:CD.f[hit.f][1]):ax?ax.x[1]+(ax.x[4]&&ax.x[1].indexOf(ax.x[4])<0?'\n\n'+ax.x[4]:''):'', k2=hit?hit.f+':'+hit.o:ax?'a:'+ax.a[0]+':'+ax.x[0]:'';
          var tn=hit?cwName(hit.o>=0?cwOpts(CD,k,hit.f)[hit.o][0]:CD.f[hit.f][0]):ax?cwName(ax.x[0])+' ('+ax.a[0]+')':'';
          if(box.dataset.k===k2) return; box.dataset.k=k2; box.innerHTML=tx?'<details><summary class="note">Wiki Text: '+esc(tn)+'</summary><div style="font-size:14px;line-height:1.5">'+mdLite(tx)+'</div></details>':''; }
        (W.fr||[]).forEach(function(r){ fb.insertAdjacentHTML('beforeend',ftHtml(r)); }); if(!(W.fr||[]).length&&feat) fb.insertAdjacentHTML('beforeend',ftHtml());
        (W.xr||[]).forEach(function(r){ xb.insertAdjacentHTML('beforeend',xrHtml(r)); }); if(!(W.xr||[]).length) xb.insertAdjacentHTML('beforeend',xrHtml());
        ftCount(); unders(); root.querySelectorAll('.lu-notes').forEach(grow);
        root.querySelector('#ftMore').addEventListener('click',function(){ fb.insertAdjacentHTML('beforeend',ftHtml()); var a=fb.querySelectorAll('.lu-nm'); a[a.length-1].focus(); ftCount(); });
        root.querySelector('#xrMore').addEventListener('click',function(){ xb.insertAdjacentHTML('beforeend',xrHtml()); unders(); var a=xb.querySelectorAll('.lu-nm'); a[a.length-1].focus(); });
        [fb,xb].forEach(function(bx){
          bx.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b) return; var it=b.closest('.lu-item');
            if(b.classList.contains('lu-fx')){ it.querySelector('.fxs').insertAdjacentHTML('beforeend',fxHtml()); it.querySelector('.fxs .fxrow:last-child .fx-t').focus(); }
            else if(b.classList.contains('fx-del')){ var fr0=b.closest('.fxrow'), nx=fr0.nextElementSibling||fr0.previousElementSibling; fr0.remove(); (nx?nx.querySelector('.fx-t'):it.querySelector('.lu-fx')).focus(); }
            else if(b.classList.contains('lu-del')){ var nx2=it.nextElementSibling||it.previousElementSibling; it.remove(); (nx2?nx2.querySelector('.lu-nm'):(bx===fb?root.querySelector('#ftMore'):root.querySelector('#xrMore'))).focus(); }
            ftCount(); unders(); });
          bx.addEventListener('input',function(ev){ if(ev.target.classList.contains('lu-notes')) grow(ev.target); if(bx===fb) ftCount(); else if(ev.target.classList.contains('lu-nm')){ unders(); } });
          bx.addEventListener('change',function(){ if(bx===fb) ftCount(); else unders(); }); }); },
      check:function(root,v){ if(v!=='next') return ''; var bad=[].slice.call(root.querySelectorAll('.talrow')).filter(function(r){ return r.querySelector('.tr-base').checked&&!r.querySelector('.tr-sph').value.trim(); }); if(bad.length) return 'A base sphere needs its sphere name.';
        var it=[].slice.call(root.querySelectorAll('.lu-item'));
        if(it.some(function(x){ return !x.querySelector('.lu-nm').value.trim()&&(readFx(x).length||x.querySelector('.lu-notes').value.trim()); })) return 'A feat or class feature with notes or an effect needs its name.';
        return ''; },
      read:function(root){
        W.fr=luRowsClean([].slice.call(root.querySelectorAll('.ft-item')).map(function(it){ return {name:it.querySelector('.lu-nm').value,kind:it.querySelector('.ft-kind').value,notes:it.querySelector('.lu-notes').value,mods:readFx(it)}; }),false);
        W.xr=luRowsClean([].slice.call(root.querySelectorAll('.xr-item')).map(function(it){ return {name:it.querySelector('.lu-nm').value,under:it.querySelector('.xr-under').value,notes:it.querySelector('.lu-notes').value,mods:readFx(it)}; }),true).map(luUnder);
        /* rows filled in from the class table and left as they were (so a change of class or level can take them out again) */
        var AK={}; root.querySelectorAll('.xr-item[data-auto]').forEach(function(it){ if(it.dataset.auto===it.querySelector('.xr-under').value+'|'+it.querySelector('.lu-nm').value.trim()) AK[it.dataset.auto]=1; });
        W.xr.forEach(function(r){ if(AK[(r.under||'')+'|'+r.name]) r.auto=1; });
        W.feats=W.fr.map(function(r){ return r.name; }).join('\n'); W.features=W.xr.map(function(r){ return r.under?r.under+': '+r.name:r.name; }).join('\n');
        W.talMeta={};
        W.talents=[].slice.call(root.querySelectorAll('.talrow')).map(function(r){ var sp=r.querySelector('.tr-sph').value.trim(), nm=r.querySelector('.tr-nm').value.trim(), line=r.querySelector('.tr-base').checked&&sp?sp+' sphere':sp&&nm?sp+': '+nm:nm||(sp?sp+' sphere':'');
          if(line&&r.dataset.wkn&&r.dataset.wkn===wkNorm(nm)&&!r.querySelector('.tr-base').checked) W.talMeta[line]={tk:r.dataset.tk||'',role:r.dataset.role||''}; return line; }).filter(Boolean).join('\n'); return 1; }})
      .then(function(r){ if(r.value==='back') return step2(); if(r.value!=='next') return null; return step3(); });
  }
  /* the class features the character has (and, when planning, the earlier planned levels): choices can go under them */
  function haveFeatures(){ var o=[], seen={}; (ch.levels||[]).forEach(function(l){ (l.picks||[]).forEach(function(q){ add(q); }); }); (ch.extraPicks||[]).forEach(add);
    function add(q){ var nm=String(q&&q.kind==='feature'&&q.name||'').trim(); if(nm&&!seen[nm.toLowerCase()]){ seen[nm.toLowerCase()]=1; o.push(nm); } } return o; }
  /* a talent picked from the wiki list keeps the wiki's type and [utility] role */
  function luMeta(x,o){ var mm=(W.talMeta||{})[x]; if(mm&&o.role!=='sphere'){ if(mm.tk) o.tkind=mm.tk; if(mm.role&&mm.role!=='talent') o.role=mm.role; } return o; }
  function luSpheres(){ var m={}; sphereNames().forEach(function(n){ m[n]=1; }); Object.keys(BASELIB).forEach(function(k){ m[BASELIB[k].n]=1; }); return Object.keys(m).sort(); }
  function lines(t){ return String(t||'').split('\n').map(function(x){return x.trim();}).filter(Boolean); }
  function build(){
    var c2=JSON.parse(JSON.stringify(ch)), id=W.cls;
    if(id==='__new'){ id=W.newId||'c'+uidG().slice(1); W.newId=id; c2.classes[id]=JSON.parse(JSON.stringify(W.nk)); applyLibSideEffects(c2,c2.classes[id]); }
    var R=luRowsOf(W), withN=function(o,t){ if(t) o.notes=t; return o; };
    var picks=R.fr.map(function(r){ return withN({kind:r.kind==='bonus'?'bonus':'feat',name:r.name},r.notes); }).concat(lines(W.talents).map(function(x){ return luMeta(x,(function(){ var m=/^([^:]+):\s*(.+)$/.exec(x), K0=W.cls==='__new'?W.nk:ch.classes[W.cls], tk=K0&&K0.martial!=='none'&&K0.cast==='none'?'combat':K0&&K0.cast!=='none'&&K0.martial==='none'?'magic':''; var bs=/^(.+?)\s+sphere$/i.exec(m?m[2]:x); if(bs&&!m){ var fr=(W.bsph||[]).some(function(q){ return q.toLowerCase()===bs[1].trim().toLowerCase(); }); return {kind:'talent',name:x,sphere:bs[1].trim(),role:fr?'basefree':'sphere',abilities:[],tkind:fr||!tk?sphereKind(bs[1].trim()):tk}; } return m?{kind:'talent',name:m[2],sphere:m[1].trim(),tkind:tk}:{kind:'talent',name:x,tkind:tk}; })()); }));
    var newFeat=[];
    var CDq=cwOf(K()), pfq=CDq&&CDq.paths&&CDq.paths.f>=0?wkNorm(CDq.f[CDq.paths.f][0]):'';
    R.xr.filter(function(x){ return !(pfq&&x.under&&wkNorm(x.under)===pfq&&CDq.paths.p.some(function(q){ return wkNorm(q.n)===wkNorm(x.name); })); }).forEach(function(x){ if(!x.under){ newFeat.push(withN({kind:'feature',name:x.name},x.notes)); return; }
      var nm=x.under.toLowerCase(), all=[]; (c2.levels||[]).forEach(function(l){ (l.picks||[]).forEach(function(q){ all.push(q); }); }); (c2.extraPicks||[]).forEach(function(q){ all.push(q); }); newFeat.forEach(function(q){ all.push(q); });
      var f=all.filter(function(q){ return q.kind==='feature'&&String(q.name||'').trim().toLowerCase()===nm; })[0];
      if(!f){ f={kind:'feature',name:x.under,subs:[]}; newFeat.push(f); }
      f.subs=(f.subs||[]).concat([{name:x.name,lvl:L+1,notes:x.notes||''}]); });
    picks=picks.concat(newFeat);
    var CDp=cwOf(K()); W.pathSaid=[];
    if(CDp&&CDp.paths&&CDp.paths.f>=0){ var pfn=wkNorm(CDp.f[CDp.paths.f][0]), chosen=R.xr.filter(function(r){ return r.under&&wkNorm(r.under)===pfn; }).map(function(r){ var x=CDp.paths.p.filter(function(q){ return wkNorm(q.n)===wkNorm(r.name); })[0]; return x?x.n:''; }).filter(Boolean);
      W.pathPick={names:chosen,d:CDp}; } else W.pathPick=null;
    c2.levels.push({cls:id,hp:n0(W.hp),fcb:W.fcb,inc:W.inc||'',ranks:JSON.parse(JSON.stringify(W.ranks)),picks:picks,note:''});
    Object.keys(W.ranks).forEach(function(s){ c2.skillRanks[s]=n0(c2.skillRanks[s])+W.ranks[s]; });
    /* paths picked on this level (a class's first level): class skills, path sphere and its caster level, free spheres */
    if(W.pathPick&&W.pathPick.names.length&&c2.classes[id]&&JSON.stringify(c2.classes[id].paths||[])!==JSON.stringify(W.pathPick.names)) W.pathSaid=applyPaths(c2,id,W.pathPick.names,c2.classes[id].pathSph,W.pathPick.d);
    /* effects typed on the feat and feature rows: always-on modifiers named after them */
    var modIds=luAddMods(c2,R);
    var k=c2.classes[id];
    if(k.cast!=='none'&&!c2.resources.some(function(r){return r.max==='spmax';})) c2.resources.push({id:'r'+uidG().slice(1),name:'Spell points',max:'spmax',cur:0,reset:'long'});
    if(k.martial!=='none'&&!c2.resources.some(function(r){return /martial focus/i.test(r.name);})) c2.resources.push({id:'r'+uidG().slice(1),name:'Martial focus',max:'1',cur:1,reset:'short'});
    return {c2:c2,id:id,modIds:modIds};
  }
  function step5(){
    var b=build(), A2=derive(b.c2), B=before;
    var rows=[['Level',B.lvl,A2.lvl],['Hit points',B.hpMax,A2.hpMax],['Base attack',sgn(B.bab),sgn(A2.bab)],['Fortitude',sgn(B.fort),sgn(A2.fort)],['Reflex',sgn(B.ref),sgn(A2.ref)],['Will',sgn(B.will),sgn(A2.will)],
      ['Caster level',B.cl,A2.cl],['Magic skill bonus',sgn(B.msb),sgn(A2.msb)],['Spell points',B.spMax,A2.spMax],['Magic DC',B.dc,A2.dc],].concat(Object.keys(b.c2.classes).some(function(id){return A2.cc[id]&&b.c2.classes[id].martial!=='none';})?[['Martial DC',B.mdc,A2.mdc]]:[]).concat([['Skill ranks (budget)',B.skBudget,A2.skBudget],['Feats (expected)',B.featsExpected,A2.featsExpected],['Talents (guide)',B.talentsExpected,A2.talentsExpected],['Utility talents (guide)',B.utilExpected,A2.utilExpected]]);
    var html=stepsBar(4)+'<p>'+esc(b.c2.classes[b.id].name)+' '+((A2.cc[b.id])||1)+'. What changes:</p><div class="diff">'+rows.filter(function(r){return String(r[1])!==String(r[2])||r[0]==='Level';}).map(function(r){ return '<div><span>'+r[0]+'</span><span>'+r[1]+' → <b class="goldtxt">'+r[2]+'</b></span></div>'; }).join('')+'</div>'+
      (function(){ var bits=planBits({talents:W.talents,feats:W.feats,features:W.features,fr:W.fr,xr:W.xr,ranks:W.ranks,inc:W.inc,fcb:W.fcb}); return bits.length?'<p style="margin:8px 0 2px"><b>'+(PM?'Planned':'You’re getting')+':</b></p><div class="diff">'+bits.map(function(x){ return '<div><span>'+esc(x[0])+'</span><span>'+esc(x[1])+'</span></div>'; }).join('')+'</div>':''; })()+
      (PM?'<p class="note">Nothing changes now: this goes into your level plan, and fills in the Level Up dialog when you reach level '+(L+1)+'.</p>':'<p class="note">Saved as its own level entry, so you can see what you took at each level or remove the level later (Build tab).</p>');
    return modal({title:PM?'Plan Level '+(L+1):'Level Up',html:html,buttons:[{label:'Back',value:'back'},{label:PM?'Save to plan':'Level Up',value:'ok',primary:true}]})
      .then(function(r){ if(r.value==='back') return W.quick?step2():step3(); if(r.value!=='ok') return null;
        if(PM){ var nbp=build(), lvp=nbp.c2.levels[nbp.c2.levels.length-1], meth0=ch.rules.hpMethod||'rolled';
          return {entry:{cls:nbp.id,newClass:W.cls==='__new'?JSON.parse(JSON.stringify(W.nk)):undefined,fcb:W.fcb,inc:W.inc||'',hp:meth0==='rolled'&&!ch.rules.avgHP?n0(W.hp):0,ranks:JSON.parse(JSON.stringify(W.ranks)),feats:W.feats,talents:W.talents,features:W.features,fr:JSON.parse(JSON.stringify(W.fr||[])),xr:JSON.parse(JSON.stringify(W.xr||[])),picks:lvp.picks}}; }
        return function(){ var oldRes=D.res, nb=build(); ch=nb.c2;
          /* the plan: this level used it (shift), or you kept it for later, or dropped it */
          if(planOf(ch).length){ if(W.planAsk==='drop') ch.plan=[]; else if(W.planAsk!=='keep') ch.plan=planOf(ch).slice(1); if(!planOf(ch).length) delete ch.plan; } var D2=derive(ch); ch.resources.forEach(function(r0){ var was=oldRes[r0.id]?oldRes[r0.id].max:0, now=D2.res[r0.id]?D2.res[r0.id].max:0; if(now>was&&r0.reset!=='short0'&&r0.reset!=='long0') r0.cur=Math.min(now,n0(r0.cur)+(now-was)); }); log('Level Up: '+ch.classes[nb.id].name+' '+classCounts(ch)[nb.id]+' (character level '+ch.levels.length+').');
      (function(){ var lv=ch.levels[ch.levels.length-1], det=[ch.classes[nb.id].name+' '+classCounts(ch)[nb.id]];
        if(n0(lv.hp)) det.push(n0(lv.hp)+' hp rolled'); if(lv.fcb&&lv.fcb!=='none') det.push('favored class: '+lv.fcb); if(lv.inc) det.push('+1 '+(ABN[lv.inc]||lv.inc));
        var rk=Object.keys(lv.ranks||{}).filter(function(k2){ return n0(lv.ranks[k2]); }); if(rk.length) det.push('ranks: '+rk.map(function(k2){ return ((SKN[k2]||[])[1]||k2)+' '+lv.ranks[k2]; }).join(', '));
        var pk=(lv.picks||[]).map(function(p0){ return (KINDN[p0.kind]||'Feat').toLowerCase()+' '+(p0.kind==='talent'&&p0.sphere?p0.sphere+': ':'')+p0.name; }); if(pk.length) det.push(pk.join(', '));
        /* the level's own picks, class and new resources go in the level entry, not as separate "added" lines */
        if(histT){ clearTimeout(histT); histT=null; } ensureIds(ch);
        if(!ch.histSnap) histSync(ch); else { var nowK=histKeys(ch), snap=ch.histSnap;
          Object.keys(nowK).forEach(function(k2){ if(!snap[k2]&&(/^k:|^r:/.test(k2)||(lv.picks||[]).some(function(p0){ return 'p:'+p0.id===k2; })||(nb.modIds||[]).some(function(m0){ return 'm:'+m0===k2; }))) snap[k2]=nowK[k2]; }); histSync(ch); } histPush(ch,{t:'level',text:'Reached level '+ch.levels.length+': '+det.join(' · ')}); })(); }; });
  }
  /* the next level is planned: show it, then apply it (confirm hit points, see the review), step through it, or ignore it */
  function step0(){ var e=NEXT, bits=planBits(e);
    return modal({title:'Level Up',html:'<p>Your plan for level '+(L+1)+': <b>'+esc(planClassName(ch,e))+' '+((D.cc[e.cls]||0)+1)+'</b></p>'+(bits.length?'<div class="diff">'+bits.map(function(x){ return '<div><span>'+esc(x[0])+'</span><span>'+esc(x[1])+'</span></div>'; }).join('')+'</div>':'<p class="note">No choices planned for it.</p>')+
      '<p class="note">“Apply as planned”: confirm the hit points, then see what you’re getting before anything changes. “Step through”: the usual steps, filled in from the plan.</p>',
      buttons:[{label:'Ignore the plan',value:'ignore'},{label:'Step through',value:'step'},{label:'Apply as planned',value:'apply',primary:true}]})
      .then(function(r){ if(!r||!r.value) return null; if(r.value==='ignore'){ W.planAsk='keep'; NEXT=null; return step1(); } fromPlan(e); W.cnt=1; W.planAsk=''; if(r.value==='step') return step1(); W.quick=true; return step2(); }); }
  return NEXT?step0():step1();
}

