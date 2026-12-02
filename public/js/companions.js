/* Spheres Character Sheet: js/companions.js. Companions: summons and companions, reanimated undead, companions that don’t count, mounts, limits and packs,
   organizing the tab, companion files.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ---------- COMPANIONS ---------- */
var CKINDS=[['conj','Conjuration companion'],['undead','Undead (Death sphere)'],['tamed','Tamed animal (Beastmastery)'],['animal','Animal companion or familiar'],['cohort','Cohort or follower'],['other','Other creature'],['host','Creature to possess']];
var CKN={}; CKINDS.forEach(function(k){ CKN[k[0]]=k[1]; });
/* Conjuration base forms (Conjuration sphere, Ultimate): [speed, natural armor, good saves, Str..Cha, attacks [name, kind, dice]] */
var CFORMS={
  avian:['20 ft., fly 15 ft. (average, own turn only)',2,['fort','ref'],[12,16,13,7,10,11],[['Bite','primary','1d4'],['Talon','primary','1d4'],['Talon','primary','1d4']]],
  biped:['30 ft.',2,['fort','will'],[16,12,13,7,10,11],[['Slam','primary','1d4'],['Slam','primary','1d4']]],
  ooze:['20 ft.',4,['fort'],[16,8,16,7,12,11],[['Slam','primary','1d6']]],
  orb:['5 ft. hover, 30 ft. (average)',2,['ref','will'],[7,16,13,7,12,11],[['Bite or slam','primary','1d6']]],
  quadruped:['40 ft.',2,['fort','ref'],[14,14,13,7,10,11],[['Bite','primary','1d6']]],
  serpentine:['20 ft.',4,['ref','will'],[12,16,13,7,10,11],[['Bite','primary','1d6'],['Tail slap','primary','1d6']]],
  vermin:['20 ft., climb 20 ft.',2,['fort','ref'],[12,16,13,7,10,11],[['Bite','primary','1d6']]]};
var CTARGETS=[['ac','AC'],['atk','Attacks'],['dmg','Damage'],['saves','All saves'],['fort','Fortitude'],['ref','Reflex'],['will','Will'],['hp','Hit points'],['init','Initiative'],['cmb','CMB'],['cmd','CMD'],['dr','DR/— (any weapon)'],['hardness','Hardness (objects, constructs)'],['sr','Spell resistance'],['resist.fire','Fire resistance'],['resist.cold','Cold resistance'],['resist.acid','Acid resistance'],['resist.elec','Electricity resistance'],['resist.sonic','Sonic resistance']].concat(AB.map(function(a){ return [a,ABS[a]]; }));
function blankComp(kind){
  var c={id:'k'+uidG().slice(1),name:'',kind:kind||'conj',on:true,form:'biped',size:'M',hd:'',die:kind==='conj'?10:8,bab:kind==='conj'?'full':'3/4',good:['fort','ref'],
    abil:{str:10,dex:10,con:10,int:2,wis:10,cha:10},inc:{str:0,dex:0,con:0,int:0,wis:0,cha:0},hpAb:kind==='undead'?'cha':'con',hpF:'',na:'',armor:0,shield:0,speed:'30 ft.',
    attacks:[],mods:[],traits:[],skills:'',notes:'',dmg:0,temp:0,cr:'',tempHost:kind==='host'};
  if(kind==='host'){ c.good=[]; c.abil.int=10; }
  if(kind==='undead'){ c.good=['will']; c.abil.con=10; c.abil.int=10; c.noAb={con:true}; c.rean=reanBlank(); c.rean.what='Human commoner'; c.hd='1'; c.on=false; }
  if(kind==='conj') applyForm(c,'biped');
  return c;
}
function applyForm(c,f){ var F=CFORMS[f]; if(!F) return; c.form=f; c.speed=F[0]; c.good=F[2].slice(); AB.forEach(function(a,i){ c.abil[a]=F[3][i]; }); c.attacks=F[4].map(function(x){ return {name:x[0],kind:x[1],dice:x[2],ab:'str',atk:'',dmg:''}; }); }
/* everything about a companion from its own numbers plus the master's (formulas see lvl, cl, castmod… and chd = its Hit Dice) */
/* Alteration CL from formula variables (used for companions, worked out while their own stats are) */
function compACL(V){ var O=ch.shapeOpt||{}, o=String(O.cl||'').trim(); if(o){ var v=evalF(o,V); if(!isNaN(v)) return Math.max(0,Math.floor(v)); }
  var cc=classCounts(ch), sh=0; Object.keys(cc).forEach(function(id){ var k=ch.classes[id]; if(k&&/shifter/i.test(k.name||'')) sh+=cc[id]-clFor(k.cast,cc[id]); });
  return Math.max(0,n0(V.cl)+sh+stackLines(modsFor(ch,['cl.sphere.alteration'],V))); }
var CT_OK={ac:1,atk:1,dmg:1,saves:1,fort:1,ref:1,will:1,hp:1,init:1,cmb:1,cmd:1,dr:1,hardness:1,sr:1,str:1,dex:1,con:1,int:1,wis:1,cha:1};
/* a companion in one of your forms: run the same form engine on a stand-in, then map the result back onto the companion */
function compShaped(c,V){ var S=c.shape, f=S&&(ch.forms||[]).filter(function(x){ return x.id===S.form; })[0]; if(!f) return null;
  var acl=compACL(V), conj=c.kind==='conj', hd=evalF(c.hd||(conj?'cl-floor(cl/4)':'1'),V), ps=parseSpeeds(c.speed), base=SIZES[c.size]?c.size:'M';
  hd=isNaN(hd)?1:Math.max(1,Math.floor(hd));
  var stand={size:base,mods:[],weapons:(c.attacks||[]).map(function(a,i){ return {id:'ca'+i,name:a.name,kind:a.kind==='primary'?'nat1':a.kind==='secondary'?'nat2':(a.kind||'melee'),dice:a.dice,keepShape:a.keepShape,_a:a}; }),
    dr:[],groups:(ch.groups||[]),move:Object.assign({flyMan:ps.man||'average'},ps.move),baseSpeed:ps.land||30,carry:{},levels:new Array(hd),shapeOpt:ch.shapeOpt};
  var sv=shapeView(stand,f,acl,null), I=sv.info, o2=sv.c, notes=I.notes.slice(), bIdx=SIZEK.indexOf(base), st=I.sizeSteps||0;
  var cv=Object.assign({},c,{shape:null});
  if(st) cv.size=SIZEK[Math.max(0,Math.min(8,bIdx+st))];
  var mods=[]; o2.mods.forEach(function(m){ if(m.target==='size') return; if(I.na&&m.target==='ac'&&m.type==='natural armor'&&/natural armor$/.test(m.src)) return;
    if(m.when==='sit'||!CT_OK[m.target]&&!/^resist\./.test(m.target)){ var v=evalF(m.val,V); notes.push(m.src+': '+(TNAME[m.target]||m.target.replace(/^skill\./,''))+' '+sgn(isNaN(v)?0:v)+(m.note?' ('+m.note+')':'')); return; }
    mods.push({src:m.src,target:m.target,val:m.val,type:m.type,on:true}); });
  cv.mods=(c.mods||[]).concat(mods);
  if(I.na){ var own=evalF(c.na||'0',V); cv.na=String(Math.max(isNaN(own)?0:own,I.na)); }
  o2.dr.forEach(function(d){ notes.push('DR '+d.val+'/'+d.bypass+' ('+d.src+')'); });
  cv.attacks=o2.weapons.map(function(w){ var a=w._a||{}, d=st?scaleDice(w.dice||a.dice||'',bIdx,st):(w.dice||a.dice||'');
    return Object.assign({},a,{name:w.name,kind:w.kind==='nat1'?'primary':w.kind==='nat2'?'secondary':w.kind,dice:d,ab:a.ab||w.abil||'str',atk:a.atk||'',dmg:a.dmg||''}); });
  cv.speed=o2.baseSpeed+' ft.'+['climb','swim','burrow','fly'].filter(function(m){ return n0(o2.move[m])>0; }).map(function(m){ return ', '+m+' '+o2.move[m]+' ft.'+(m==='fly'?' ('+(o2.move.flyMan||'average')+')':''); }).join('');
  if(I.meld){ cv.armor=0; cv.shield=0; }
  if(!I.hands&&(c.attacks||[]).some(function(a){ return a.kind==='melee'||a.kind==='ranged'; })) notes.push('No hands: it can’t wield weapons');
  return {c:cv,info:Object.assign({},I,{notes:notes,acl:acl})}; }
function compStats(c,V0,opt){
  if(reanOn(c)) c=reanView(c); else if(cohOn(c)) c=cohView(c);
  var cs=c.shape&&ch&&(ch.forms||[]).length?compShaped(c,Object.assign({},V0||D.V)):null; if(cs) c=cs.c;
  var V=Object.assign({},V0||D.V), aB=null, o={lines:{}}, conj=c.kind==='conj', F=conj?CFORMS[c.form]:null, SZ=SIZES[c.size]||SIZES.M;
  var hd=evalF(c.hd||(conj?'cl-floor(cl/4)':'1'),V); o.hd=isNaN(hd)?1:Math.max(1,Math.floor(hd)); V.chd=o.hd;
  var MM=mountCompMods(c.id), mods=(c.mods||[]).filter(function(m){ return m.on!==false; }).map(function(m){ var v=evalF(m.val,V); return {src:m.src||'Modifier',v:isNaN(v)?0:v,type:m.type||'untyped',target:m.target}; }).concat(MM.rows);
  function mt(ts){ var l=mods.filter(function(m){ return ts.indexOf(m.target)>=0; }).map(function(m){ return Object.assign({},m); }); return stackLines(l); }
  o.score={}; o.mod={};
  AB.forEach(function(a){ var sc=n0(c.abil[a],10)+n0((c.inc||{})[a])+(conj&&c.size==='S'?(a==='str'?-2:a==='dex'?2:0):0)+mt([a]); o.score[a]=sc; o.mod[a]=amod(sc); });
  /* a "—" score (undead and constructs have no Con, mindless creatures no Int): no modifier, counts as 10 where a number is needed */
  AB.forEach(function(a){ if((c.noAb||{})[a]){ o.score[a]='—'; o.mod[a]=0; } });
  if(c.kind==='undead'&&!n0(c.abil.con)){ o.score.con='—'; o.mod.con=0; }
  o.bab=babFor(conj?'full':c.bab,o.hd); aB=opt&&opt.bab!=null?opt.bab:o.bab;
  var good=conj&&F?F[2]:(c.good||[]), sv={fort:o.score.con==='—'&&c.hpAb==='cha'?'cha':'con',ref:'dex',will:'wis'}; /* undead: Charisma for Fortitude */
  ['fort','ref','will'].forEach(function(s){ o[s]=(good.indexOf(s)>=0?2+Math.floor(o.hd/2):Math.floor(o.hd/3))+o.mod[sv[s]]+mt(['saves',s]); });
  var hpm=c.hpAb==='none'?0:o.mod[c.hpAb||'con'], avg=Math.max(o.hd,Math.floor(o.hd*(n0(c.die,8)/2+0.5))+hpm*o.hd); /* average per Hit Die, at least 1 hp each */
  var hpo=c.hpF?evalF(c.hpF,V):NaN; o.hpMax=Math.max(1,(isNaN(hpo)?avg:hpo)+mt(['hp']));
  var na=evalF(c.na||'0',V); na=isNaN(na)?0:na; if(conj&&F) na+=F[1]+Math.floor(o.hd/2); o.na=na;
  var dex=o.mod.dex, acm=mt(['ac']);
  o.ac=10+dex+na+SZ[1]+n0(c.armor)+n0(c.shield)+acm; o.touch=10+dex+SZ[1]+acm; o.ff=10+Math.min(0,dex)+na+SZ[1]+n0(c.armor)+n0(c.shield)+acm;
  o.init=dex+mt(['init']);
  var cmbAb=SZ[2]<=-2?'dex':'str'; o.cmb=aB+o.mod[cmbAb]+SZ[2]+mt(['cmb']); o.cmd=10+o.bab+o.mod.str+o.mod.dex+SZ[2]+mt(['cmd']);
  o.feats=1+Math.floor((o.hd-1)/2);
  var nat=(c.attacks||[]).filter(function(a){ return a.kind==='primary'||a.kind==='secondary'; }).length, am=mt(['atk']), dm=mt(['dmg']);
  o.attacks=(c.attacks||[]).map(function(a){ var ab=o.mod[a.ab||'str'], x=evalF(a.atk||'0',V), y=evalF(a.dmg||'0',V);
    var hit=aB+ab+SZ[1]+am+(isNaN(x)?0:x)-(a.kind==='secondary'?5:0)+((a.kind==='primary'||a.kind==='secondary')?MM.nat:0); /* Frenzy Rider: natural attacks */
    var sm=o.mod.str, mult=a.kind==='secondary'?0.5:a.kind==='ranged'?0:(a.kind==='primary'&&nat===1?1.5:1), db=a.kind==='ranged'?0:(sm>0?Math.floor(sm*mult):sm);
    var its=[hit]; if(a.kind==='melee'||a.kind==='ranged') for(var b2=aB-5;aB>=6&&b2>0&&its.length<4;b2-=5) its.push(hit-(aB-b2));
    return {name:a.name,its:its,dice:a.dice,dmg:db+dm+(isNaN(y)?0:y),kind:a.kind,extra:a.extra||'',tmpl:!!a.tmpl}; });
  o.special=[]; if(conj){ if(o.hd>=2) o.special.push(o.hd>=11?'Improved evasion':'Evasion'); if(o.hd>=5) o.special.push('Devotion (+4 morale on Will vs charm and enchantment)'); if(o.hd>=7) o.special.push(nat>=3?'Multiattack':'Extra natural attack at −5'); }
  o.dr=mt(['dr']); o.hard=mt(['hardness']); o.sr=mt(['sr']); o.res={}; ['fire','cold','acid','elec','sonic'].forEach(function(r){ var v=mt(['resist.'+r]); if(v>0) o.res[r]=v; });
  o.incs=conj?Math.floor(o.hd/4):0; o.incUsed=AB.reduce(function(s2,a){ return s2+Math.max(0,n0((c.inc||{})[a])); },0);
  if(cs){ o.form=cs.info; o.view=cs.c; }
  if(c._coh){ o.coh=cohInfo(c,o); o.special=o.coh.special; }
  if(c._rean){ o.rean=reanInfo(c,o); o.special=o.rean.special; o.feats=c._rean.intel?2+Math.floor((o.hd-1)/2):1; if(!o.view) o.view=c; } /* zombies and skeletons get one template feat, no more as Hit Dice rise; an intelligent one also gets feats for its Hit Dice */
  return o;
}
/* ---------- reanimated undead (Death sphere Reanimate, with the Bestiary skeleton and zombie templates) ----------
   An undead companion with c.rean is worked out from its corpse: c.rean = {tmpl:'skeleton'|'zombie', vars:[variant ids], what (the
   creature it was), hd (racial HD; class-level creatures count as 1), str, dex, spd, fly, flysrc:'wings'|'magic', other (other
   movement), hands (skeletons get a claw per hand), ex (kept Ex qualities), dur:'timed'|'conc'|'perm', left, total (rounds)}.
   Size is c.size, the natural attacks it keeps are c.attacks, and c.inc / c.mods / c.traits still add on top.
   Rules: Death sphere (Reanimate; Expanded and Sustained Necromancy, Greater Reanimate, Permanent Undead, Empowered Reanimate,
   Superior Reanimation, Ranged Death, Undead Whisperer, Reanimated Warriors, Fortified Corpsecraft, Revenant Militia), the
   Bestiary skeleton and zombie templates with their variants (Archives of Nethys), brutal undead (Spheres bestiary). */
var RN_NA={skeleton:[0,0,0,1,2,2,3,6,10],zombie:[0,0,0,1,2,3,4,7,11]}, RN_ZHD=[0,0,0,1,1,2,4,6,10];
/* Table 3-1 (natural attacks by size): a skeleton's claw at its size; a zombie's slam as if one size larger (Colossal follows the bite row) */
var RN_CLAW=['','1','1d2','1d3','1d4','1d6','1d8','2d6','2d8'], RN_SLAM=['1','1d2','1d3','1d4','1d6','1d8','2d6','2d8','4d6'];
/* [id, name, summary, CR +] */
var RN_TMPLS=[['zombie','Zombie'],['skeleton','Skeleton'],['none','None: a creature typed in by hand (custom NPC, no template)']];
var RN_VARS={skeleton:[['bloody','Bloody','fast healing, deathless, channel resistance +4, Cha 14',1],['burning','Burning','fiery aura, +1d6 fire on melee attacks, fiery death; immune to fire instead of cold, vulnerable to cold; Cha 12',1],['brutal','Brutal','Wis and Cha +2, bonus combat talents',1],['energy','Acid (or another energy)','+1d6 of that energy on melee attacks and to anyone hitting it unarmed or with a natural attack; immune to that energy instead of cold; Cha 12',1,'p'],['exploding','Exploding','bursts when destroyed: 1d6 per Hit Die within 10 ft. (Reflex half)',0,'p'],['host','Host corpse','carries a swarm it releases (the swarm is a separate creature)',0,'p'],['mudra','Mudra','four or more arms; Dex +4 instead of +2; Multiweapon Fighting and Weapon Finesse',1,'p'],['multiplying','Multiplying','reforms 1d4 rounds after destruction as two smaller skeletons with half the Hit Dice',1,'p'],['archer','Skeletal archer','Point-Blank Shot and Precise Shot',0,'p']],
  zombie:[['fast','Fast','+10 ft. land speed, Dex +2 instead of −2, quick strikes; no DR, not staggered',0],['plague','Plague','zombie rot and death burst; no DR',0],['brutal','Brutal','Wis and Cha +2, bonus combat talents',1],['energy','Acid (or another energy)','+1d6 of that energy on melee attacks and to anyone hitting it unarmed or with a natural attack; immune to that energy; Cha 12',1,'p'],['exploding','Exploding','bursts when destroyed: 1d6 per Hit Die within 10 ft. (Reflex half)',0,'p'],['host','Host corpse','carries a swarm it releases (the swarm is a separate creature)',0,'p']]};
/* variants that can't be combined (Faces of Death): [variant, the ones it excludes] */
var RN_EXCL=[['exploding',['bloody','burning','multiplying']],['host',['energy','bloody','burning']],['multiplying',['bloody','burning','exploding']]];
var RN_EN={acid:'acid',elec:'electricity',cold:'cold',fire:'fire',sonic:'sonic'};
var RN_CR={skeleton:[[1,1/3],[3,1],[5,2],[7,3],[9,4],[11,5],[14,6],[17,7],[20,8]],zombie:[[1,1/4],[2,1/2],[4,1],[6,2],[8,3],[10,4],[12,5],[16,6],[20,7],[24,8],[28,9]]};
/* corpses to start from (Bestiary stat blocks, checked on Archives of Nethys): [name, size, racial HD, Str, Dex, land, fly, hands, attacks [name, kind, dice]] */
/* creatures to start from (Bestiary stat blocks on Archives of Nethys): [name, size, racial HD, [Str, Dex, Con, Int, Wis, Cha], speed, hands, attacks [name, kind, dice]] */
var RN_PRESETS=[['Human commoner','M',1,[10,10,10,10,10,10],'30 ft.',true,[]],['Orc warrior','M',1,[17,11,12,7,8,6],'30 ft.',true,[]],['Wolf','M',2,[13,15,15,2,12,6],'50 ft.',false,[['Bite','primary','1d6']]],
  ['Horse','L',2,[16,14,17,2,13,7],'50 ft.',false,[['Hoof','secondary','1d4'],['Hoof','secondary','1d4']]],['Ogre','L',4,[21,8,15,6,10,7],'40 ft.',true,[]],
  ['Owlbear','L',5,[19,12,18,2,12,10],'30 ft.',false,[['Claw','primary','1d6'],['Claw','primary','1d6'],['Bite','primary','1d6']]],
  ['Griffon','L',5,[16,15,16,5,13,8],'30 ft., fly 80 ft. (average)',false,[['Bite','primary','1d6'],['Talon','primary','1d6'],['Talon','primary','1d6']]],['Hill giant','L',10,[25,8,19,6,10,7],'40 ft.',true,[]]];
function reanBlank(){ return {v2:true,v3:true,tmpl:'zombie',vars:[],what:'',flysrc:'wings',hands:true,ex:'',dur:'timed',left:null,total:null,housed:false,int:''}; }
/* ---------- companions that don't count (2026-11-14, owner) ----------
   c.free: an undead, cohort or tamed animal that doesn't count against its Hit Dice cap (c.freeWhy says why: hired, a possessed
   body, a yellow musk zombie…); it still counts as an active companion under the house rule. A housed soul (c.rean.housed:
   Guide of the Dead, or Shepherd of the Lost with soul weaver level as incanter level) never counts: it is permanent, has Hit Dice
   equal to that level (before the template), Intelligence 6 + ½ that level, and only one can be up. c.rean.int gives any
   templated undead an Intelligence (a number or formula; blank = mindless): it then gets feats for its Hit Dice. */
var CAP_KINDS={undead:'undead',cohort:'cohort',tamed:'tamed animal'};
function housedOn(c){ return !!(c&&c.kind==='undead'&&c.rean&&c.rean.housed&&reanOn(c)); }
function compFree(c){ return !!c&&!!CAP_KINDS[c.kind]&&(!!c.free||housedOn(c)); }
/* the level a housed soul uses: soul weaver level with Shepherd of the Lost, else incanter level with Guide of the Dead (0: neither) */
function housedSrc(){ if(!ch) return null; var lv=function(id){ return (ch.levels||[]).filter(function(l){ return l.cls===id; }).length; }, best=null;
  clsList().forEach(function(x){ if((x[1].arch||[]).some(function(a){ return /shepherd of the lost/i.test(String(a)); })){ var n=lv(x[0]); if(!best||n>best.n) best={n:n,by:'Shepherd of the Lost',cls:x[1].name||'soul weaver'}; } });
  if(!best&&allPicks(ch).some(function(p){ return /guide (of|to) the (dead|lost)/i.test(String(p.name||'')); })){ var inc=clsList().filter(function(x){ return /incanter/i.test(x[1].name||''); }), n=inc.length?Math.max.apply(null,inc.map(function(x){ return lv(x[0]); })):(ch.levels||[]).length; best={n:n,by:'Guide of the Dead',cls:inc.length?'incanter':'character'}; }
  return best; }
function housedLvl(){ var h=housedSrc(); return h?Math.max(1,h.n):1; }
/* a templated undead's Intelligence: rean.int when filled in, else 6 + ½ level for a housed soul, else null (mindless) */
function reanInt(c){ var t=String((c.rean||{}).int||'').trim(); if(t){ var v=evalF(t,D&&D.V||{}); if(!isNaN(v)) return Math.max(1,Math.floor(v)); }
  return housedOn(c)?6+Math.floor(housedLvl()/2):null; }
function reanOn(c){ return !!(c&&c.kind==='undead'&&c.rean&&typeof c.rean==='object'&&c.rean.tmpl!=='none'); }
/* the sheet's first version copied template results into a companion's own rows ("Stop using the template"); switching back then
   counted them twice. Remove those copies once (rean.v2 marks it done); the template never stores rows itself. */
var RN_SRC={'Empowered Reanimate':1,'Superior Reanimation':1,'Improved Initiative':1,'Toughness':1,'Revenant Militia':1};
var RN_TRAIT=/^(Darkvision 60 ft\.|DR \d+\/(bludgeoning|slashing|good)|Immune (cold|fire|undead)|Vulnerable to cold|Staggered:|Quick strikes:|Fast healing \d|Channel resistance \+4|Deathless:|Fiery aura:|Fiery death:|Zombie rot on|Death burst:|Brutal combatant:|Feat: (Toughness|Improved Initiative)$|Undead Whisperer:|Reanimated Warriors \(|Its wings no longer)/;
function reanClean(c){ if(!c.rean||c.rean.v2) return; c.mods=(c.mods||[]).filter(function(m){ return !(m&&RN_SRC[m.src]&&['str','dex','init','hp','atk'].indexOf(m.target)>=0); });
  c.traits=(c.traits||[]).filter(function(t){ return !(t&&RN_TRAIT.test(String(t.name||''))); }); c.attacks=(c.attacks||[]).filter(function(a){ return !(a&&/^(slam|claws?)$/i.test(String(a.name||'').trim())&&/ plus /.test(String(a.dice||''))); }); c.rean.v2=true; }
/* Death sphere talents and feats, read from your picks by name; an explicit tick or untick in ch.deathOpt.tal wins.
   Counts: Greater Reanimate (2), Ranged Death (3), Reanimated Warriors (any) can be taken more than once. */
var DEATH_TAL=[['expanded','Expanded Necromancy','Variants (each one adds the creature’s Hit Dice again when casting)'],['sustained','Sustained Necromancy','1 hour per caster level; one sustained undead on concentration for 0 spell points, counting half'],
  ['permanent','Permanent Undead','+2 spell points: instantaneous, no duration (needs Sustained Necromancy, caster level 5)'],['mass','Mass Death Magic','+1 spell point to raise several at once'],
  ['empowered','Empowered Reanimate','+4 enhancement to Str and Dex'],['superior','Superior Reanimation','+6 to Str and Dex, or +8 to one (replaces Empowered Reanimate)'],
  ['whisperer','Undead Whisperer','1 skill rank per caster level'],['fortified','Fortified Corpsecraft','+2 enhancement to natural armor, DR/good = ½ caster level'],['militia','Revenant Militia','+1 on attacks per 4 racial Hit Dice']];
var DEATH_NAMES={expanded:['expanded-necromancy'],sustained:['sustained-necromancy','lingering-necromancy','sustained-reanimation'],permanent:['permanent-undead'],mass:['mass-death-magic','mass-reanimate'],
  empowered:['empowered-reanimate'],superior:['superior-reanimation'],whisperer:['undead-whisperer'],fortified:['fortified-corpsecraft'],militia:['revenant-militia'],
  greater:['greater-reanimate'],ranged:['ranged-death'],warriors:['reanimated-warriors']};
function deathAuto(){ var n={}; if(!ch) return n; allPicks(ch).forEach(function(p){ var k=talNorm(p.name); Object.keys(DEATH_NAMES).forEach(function(t){ if(DEATH_NAMES[t].indexOf(k)>=0) n[t]=(n[t]||0)+pN(p); }); }); return n; }
function deathTal(){ var O=ch.deathOpt||{}, T=O.tal||{}, a=deathAuto(), o={auto:a};
  DEATH_TAL.forEach(function(t){ var k=t[0]; o[k]=own(T,k)?!!T[k]:!!a[k]; });
  ['greater','ranged','warriors'].forEach(function(k){ var v=String(O[k]==null?'':O[k]).trim(); o[k]=v===''?(a[k]||0):Math.max(0,parseInt(v,10)||0); });
  o.greater=Math.min(2,o.greater); o.ranged=Math.min(3,o.ranged); o.sup=['66','8str','8dex'].indexOf(O.sup)>=0?O.sup:'66'; return o; }
/* Death sphere caster level: your caster level plus Death sphere modifiers (cl.sphere.death); a formula in deathOpt.cl overrides it.
   Temporary boosts (implements, forbidden lore) don't count for undead, per Reanimate: leave them out of these modifiers. */
function deathCL(){ if(!D||!D.V) return 1; var o=String((ch.deathOpt||{}).cl||'').trim(); if(o){ var v=evalF(o,D.V); if(!isNaN(v)) return Math.max(1,Math.floor(v)); }
  return Math.max(1,D.clEff+stackLines(modsFor(ch,['cl.sphere.death'],D.V))); }
function reanVars(c){ var R=c.rean, ok=(RN_VARS[R.tmpl==='skeleton'?'skeleton':'zombie']).map(function(v){ return v[0]; }), o={}; (R.vars||[]).forEach(function(v){ if(ok.indexOf(v)>=0) o[v]=true; }); return o; }
function reanCR(T,hd){ var t=RN_CR[T]; for(var i=0;i<t.length;i++) if(hd<=t[i][0]) return t[i][1]; var L=t[t.length-1]; return L[1]+Math.ceil((hd-L[0])/(T==='skeleton'?3:4)); }
function crTxtN(c){ return c===1/3?'1/3':c===1/4?'1/4':c===1/2?'1/2':c===1/6?'1/6':c===1/8?'1/8':String(c); }
/* the companion as the template makes it: a stand-in compStats reads instead of the stored one */
function reanView(c){
  var R=c.rean, T=R.tmpl==='skeleton'?'skeleton':'zombie', skel=T==='skeleton', zi=Math.max(0,SIZEK.indexOf(SIZES[c.size]?c.size:'M')), dt=deathTal(), v=reanVars(c), dcl=deathCL();
  /* the base creature is this companion's own stat block: its Hit Dice (racial; class levels count as 1), ability scores, size, speed and attacks */
  var hs=housedOn(c), iv=reanInt(c), h0=hs?housedLvl():evalF(String(c.hd==null||c.hd===''?'1':c.hd),D&&D.V||{}), rhd=Math.max(1,Math.floor(isNaN(h0)?1:h0)), hd=rhd+(skel?0:RN_ZHD[zi]), A=c.abil||{};
  var en=RN_EN[R.energy]||'acid', str=n0(A.str,10)+(skel?0:2), dex=n0(A.dex,10)+(skel?(v.mudra?4:2):(v.fast?2:-2)), wis=10, cha=v.bloody?14:v.burning||v.energy?12:10;
  if(v.brutal){ wis+=2; cha+=2; }
  var mods=[];
  if(dt.superior){ var sS=dt.sup==='8dex'?0:dt.sup==='8str'?8:6, sD=dt.sup==='8str'?0:dt.sup==='8dex'?8:6; if(sS) mods.push({src:'Superior Reanimation',target:'str',val:String(sS),type:'enhancement'}); if(sD) mods.push({src:'Superior Reanimation',target:'dex',val:String(sD),type:'enhancement'}); }
  else if(dt.empowered){ mods.push({src:'Empowered Reanimate',target:'str',val:'4',type:'enhancement'},{src:'Empowered Reanimate',target:'dex',val:'4',type:'enhancement'}); }
  if(skel) mods.push({src:'Improved Initiative',target:'init',val:'4',type:'untyped'});
  else mods.push({src:'Toughness',target:'hp',val:String(Math.max(3,hd)),type:'untyped'});
  if(dt.militia&&Math.floor(rhd/4)) mods.push({src:'Revenant Militia',target:'atk',val:String(Math.floor(rhd/4)),type:'untyped'});
  mods=mods.map(function(m){ return Object.assign({on:true,tmpl:true},m); });
  var extra=[v.burning?'1d6 fire':'',v.energy?'1d6 '+en:'',v.plague?'zombie rot':''].filter(Boolean).join(' plus '), mext=[v.burning?'1d6 fire':'',v.energy?'1d6 '+en:''].filter(Boolean).join(' plus ');
  var tA=[]; if(skel){ if(R.hands&&RN_CLAW[zi]) for(var ci=0;ci<(v.mudra?4:2);ci++) tA.push({name:'Claw',kind:'primary',dice:RN_CLAW[zi],ab:'str',tmpl:true}); } /* one claw per hand; a mudra skeleton has four or more arms */
  else tA.push({name:'Slam',kind:'primary',dice:RN_SLAM[zi],ab:'str',tmpl:true});
  var anmT=function(n){ return String(n||'').toLowerCase().replace(/^\d+\s*/,'').replace(/s$/,'').trim(); }, tN={}; tA.forEach(function(a){ tN[anmT(a.name)]=1; });
  var att=tA.concat((c.attacks||[]).filter(function(a){ return !tN[anmT(a.name)]; }).map(function(a){ return Object.assign({},a); })).map(function(a){ return extra&&(a.kind==='primary'||a.kind==='secondary'||a.kind==='melee'&&mext)?Object.assign(a,{extra:a.kind==='melee'?mext:extra}):a; });
  var ps=parseSpeeds(c.speed), spd=[Math.max(0,ps.land+(v.fast?10:0))+' ft.'], fly=n0(ps.move.fly), flyNote='';
  ['climb','swim','burrow'].forEach(function(m){ if(n0(ps.move[m])>0) spd.push(m+' '+ps.move[m]+' ft.'); });
  if(fly>0){ if(skel){ if(R.flysrc==='magic') spd.push('fly '+fly+' ft.'+(ps.man?' ('+ps.man+')':'')); else flyNote='Its wings no longer let it fly (a skeleton flies only if the creature flew by magic).'; }
    else spd.push('fly '+fly+' ft. ('+(R.flysrc==='magic'?ps.man||'average':'clumsy')+')'); }
  var x=Object.assign({},c,{hd:String(hd),die:8,bab:'3/4',good:['will'],hpAb:'cha',hpF:'',na:String(RN_NA[T][zi]+(dt.fortified?2:0)),
    abil:{str:str,dex:dex,con:10,int:iv==null?10:iv,wis:wis,cha:cha},noAb:iv==null?{con:true,int:true}:{con:true},mods:mods.concat(c.mods||[]),attacks:att,speed:spd.join(', ').replace(/\s+$/,'')});
  x._rean={en:en,T:T,skel:skel,v:v,dt:dt,dcl:dcl,rhd:rhd,hd:hd,zi:zi,flyNote:flyNote,housed:hs,intel:iv!=null};
  return x; }
/* after compStats: CR, the casting check, specials (they need the final Cha modifier) */
function reanInfo(x,o){ var I=x._rean, R=x.rean, v=I.v, dt=I.dt, hd=I.hd, skel=I.skel, dcl=I.dcl, nV=Object.keys(v).length;
  var dc=10+Math.floor(hd/2)+o.mod.cha, sp=[], vn=RN_VARS[I.T].filter(function(z){ return v[z[0]]; });
  sp.push('Darkvision 60 ft.');
  var dr=skel?'5/bludgeoning':(!v.fast&&!v.plague?'5/slashing':''), fg=dt.fortified?Math.floor(dcl/2):0;
  if(dr) sp.push('DR '+dr+(fg&&fg<=5?' (Fortified Corpsecraft: can be 5/good instead)':''));
  if(fg&&(!dr||fg>5)) sp.push('DR '+fg+'/good (Fortified Corpsecraft)');
  var imm=[]; if(skel&&!v.burning&&!v.energy) imm.push('cold'); if(v.burning) imm.push('fire'); if(v.energy&&imm.indexOf(I.en)<0) imm.push(I.en);
  sp.push('Immune '+imm.concat(['undead traits']).join(', ')); if(v.burning) sp.push('Vulnerable to cold');
  if(v.energy) sp.push('Anyone hitting it with an unarmed strike or natural attack takes 1d6 '+I.en);
  if(v.exploding) sp.push('Exploding: when destroyed, '+Math.max(1,hd)+'d6 to everyone within 10 ft. (Reflex DC '+dc+' half)');
  if(v.host) sp.push('Host corpse: releases the swarm it carries (a separate creature with its own CR)');
  if(v.mudra) sp.push('Mudra: four or more arms, each able to wield a weapon; bonus feats Multiweapon Fighting and Weapon Finesse');
  if(v.multiplying) sp.push('Multiplying: 1d4 rounds after it’s destroyed, it reforms as two skeletons one size smaller with half its Hit Dice, until the Hit Dice can’t be halved or they’d be Diminutive');
  if(v.archer) sp.push('Skeletal archer: bonus feats Point-Blank Shot and Precise Shot');
  if(!skel&&!v.fast) sp.push('Staggered: a single move or standard action each round (it can still charge)');
  if(v.fast) sp.push('Quick strikes: one extra slam at its highest attack bonus on a full attack');
  if(v.bloody) sp.push('Fast healing '+Math.max(1,Math.floor(hd/2)),'Channel resistance +4','Deathless: returns 1 hour after destruction at 1 hp (ends for good to positive energy, bless or hallow, or holy water on its remains)');
  if(v.burning) sp.push('Fiery aura: adjacent creatures take 1d6 fire at the start of their turn, and so does anyone hitting it unarmed or with a natural attack','Fiery death: '+Math.max(1,Math.floor(hd/2))+'d6 fire to adjacent creatures when destroyed (Reflex DC '+dc+' half)');
  if(v.plague) sp.push('Zombie rot on its natural attacks (Fort DC '+dc+'; onset 1d4 days; 1d2 Con a day; 2 saves in a row cure)','Death burst: adjacent creatures are exposed to zombie rot when it’s destroyed');
  if(v.brutal){ var nb=1+Math.floor(hd/4); sp.push('Brutal combatant: '+plural(nb,'bonus combat talent')+', Wis practitioner (not Alchemy, Beastmastery, Leadership, Tech or Trap)'); }
  sp.push('Feat: '+(skel?'Improved Initiative':'Toughness'));
  if(dt.whisperer) sp.push('Undead Whisperer: '+dcl+' skill ranks (no Knowledge; up to your ranks or its ranks in life, whichever is higher)');
  var wt=String((ch.deathOpt||{}).wtxt||'').trim(); if(dt.warriors) sp.push('Reanimated Warriors (in your dominion range): '+(wt||plural(dt.warriors,'combat talent or feat')+' of yours'));
  if(String(R.ex||'').trim()) sp.push(String(R.ex).trim());
  if(I.flyNote) sp.push(I.flyNote);
  var HS=I.housed?housedSrc():null;
  if(I.intel) sp.push('Not mindless: Int '+o.score.int+'; it gets skill ranks and feats for its Hit Dice');
  if(I.housed){ sp.push('Housed soul: follows your commands without being controlled; speaks and understands one language you know; Hit Dice = your '+(HS?HS.cls.toLowerCase():'incanter')+' level ('+I.rhd+'), whatever the corpse');
    sp.push('Weakness: effects that protect from possession (such as Hallow) can expel it, destroying the body (the caster needs a magic skill check against your MSD)','Of pure body: your own effects can’t destroy or sacrifice it (Dark Sacrifice), and corpse-merging effects (Corpse Manipulation, Corpse Forge) can’t target it');
    if(HS&&HS.by==='Shepherd of the Lost') sp.push('Shepherd of the Lost: your positive energy abilities and sphere effects can heal it'); }
  var cr=reanCR(I.T,hd), add=vn.reduce(function(s,z){ return s+z[3]; },0); if(add) cr=cr<1?add:cr+add;
  var mult=[2,4,5][dt.greater], castHD=hd*(1+nV), maxCast=2*dcl, counts=R.dur==='conc'?Math.max(1,Math.ceil(hd/2)):hd;
  var spc=I.housed?0:(R.dur==='conc'?0:1)+(R.dur==='perm'?2:0), dur=I.housed?'Permanent (housed soul: an 8-hour ritual'+(HS&&HS.n>=8?'; 1 hour, or 1 minute for 1 spell point':'')+')':R.dur==='perm'?'Permanent (instantaneous)':R.dur==='conc'?'Concentration (your sustained undead)':plural(dcl,dt.sustained?'hour':'minute');
  var warn=[]; if(nV&&!dt.expanded) warn.push('Variants need the Expanded Necromancy talent.');
  RN_EXCL.forEach(function(e){ if(v[e[0]]) e[1].forEach(function(o){ if(v[o]) warn.push(RN_VARS[I.T].filter(function(z){ return z[0]===e[0]; })[0][1]+' and '+((RN_VARS[I.T].filter(function(z){ return z[0]===o; })[0]||[0,o])[1]).toLowerCase()+' can’t be combined.'); }); });
  if(R.dur==='conc'&&!dt.sustained) warn.push('A sustained undead needs Sustained Necromancy.');
  if(R.dur==='perm'&&!dt.permanent&&!I.housed) warn.push('Permanent undead need the Permanent Undead talent.');
  if(I.housed){ if(!HS) warn.push('A housed soul needs Guide of the Dead (Death sub-specialization) or the Shepherd of the Lost archetype.'); else if(HS.n<3) warn.push('House Soul comes at 3rd level ('+HS.by+': level '+HS.n+').');
    if(nV&&HS&&HS.n<8) warn.push('A housed soul can’t have a template (variant) until 8th level.'); else if(nV>1) warn.push('A housed soul can have only a single template (variant).');
    var nH=(ch.companions||[]).filter(function(z){ return housedOn(z)&&z.on!==false; }).length; if(nH>1) warn.push('Only one housed soul can be raised at a time ('+nH+' are up).'); }
  if(castHD>maxCast) warn.push('Too many Hit Dice to raise: it counts as '+castHD+' when casting, over your '+maxCast+' maximum (2 × caster level '+dcl+').');
  return {title:(R.what?String(R.what).trim()+' ':'')+(vn.length?vn.map(function(z){ return z[1].toLowerCase(); }).join(' ')+' ':'')+I.T,cr:cr,crTxt:crTxtN(cr),hd:hd,rhd:I.rhd,castHD:castHD,maxCast:maxCast,counts:counts,pool:mult*dcl,mult:mult,
    sp:spc,dur:dur,range:['Touch','Close','Medium','Long'][dt.ranged],dc:dc,special:sp,warn:warn,dcl:dcl,mass:dt.mass}; }
/* what your raised undead use of the Hit Dice pool: reanimated ones by the rules (a sustained undead counts half), others by their Hit Dice */
function reanPool(skip){ var act=(ch.companions||[]).filter(function(c){ return c.kind==='undead'&&c.on!==false&&c.id!==skip; }), used=0, sust=0, free=0, freeN=0;
  act.forEach(function(c){ var o=compStats(c), n=o.rean?o.rean.counts:o.hd; if(compFree(c)){ free+=o.hd; freeN++; return; } used+=n; if(o.rean&&c.rean.dur==='conc') sust++; });
  var dt=deathTal(), dcl=deathCL(); return {used:used,pool:[2,4,5][dt.greater]*dcl,sust:sust,n:act.length,free:free,freeN:freeN}; }
function freeNote(n,hd){ return n?' (+'+plural(n,'companion')+', '+hd+' HD, that don’t count)':''; }
/* ---------- mounts ----------
   ch.mount = {id: a companion's id, on: riding it now, frenzy: Frenzy Rider in use this round}.
   Ride talents with numbers (Beastmastery sphere): Armored Mount (the mount: competence to AC and CMD = ½ your Ride ranks,
   min 1; a temporary hp pool up to your Ride ranks) and Frenzy Rider (you −N on attacks and CMB, the mount +N competence on
   natural attacks; N = 1 + 1 per 4 Ride ranks). The other Ride talents are listed as reminders. */
var RIDE_TALS=['Acrobatic Mount','Armored Charge','Armored Mount','Barding Expertise','Bronco Buster','Frenzy Rider','Guided Maneuvers','Knock Down','Leaping Rider','Meat Shield','Run Down','Skirmish Rider','Steady Handler','Vaulting Flank','Wild Rider'];
function hasPickNamed(c,name){ var n=name.toLowerCase(); return allPicks(c).some(function(p){ return String(p.name||'').trim().toLowerCase()===n; }); }
/* Ride ranks the way the Skills tab counts them (bought + sphere ranks, never above your level), without needing a finished derive */
function rideRanksOf(c){ var L=(c.levels||[]).length, src=(sphRanks(c)||{}).ride||[], sp=Math.min(src.reduce(function(a,x){ return Math.max(a,x.v); },0),L), b=n0((c.skillRanks||{}).ride); return Math.min(b,Math.max(0,L-sp))+sp; }
function mountOf(c){ c=c||ch; if(!c||!c.mount) return null; var m=(c.companions||[]).filter(function(x){ return x.id===c.mount.id; })[0]; return m||null; }
function frenzyN(c){ return 1+Math.floor(rideRanksOf(c)/4); }
/* your side of Frenzy Rider, as modifier rows (for modsFor) */
function mountRiderMods(c){ if(!c||!c.mount||!c.mount.on||!c.mount.frenzy||!mountOf(c)||!hasPickNamed(c,'Frenzy Rider')) return []; var n=frenzyN(c), src='Frenzy Rider (your mount +'+n+')';
  /* attack rolls only: the sheet's CMB already picks up attack-roll bonuses and penalties */
  return [{src:src,target:'atk',val:String(-n),type:'untyped',when:'always'}]; }
/* the mount's side, as companion modifier rows (for compStats); natural-attack bonus kept apart */
function mountCompMods(id){ if(!ch||!ch.mount||!ch.mount.on||ch.mount.id!==id) return {rows:[],nat:0}; var R=rideRanksOf(ch), rows=[], nat=0;
  if(hasPickNamed(ch,'Armored Mount')){ var v=Math.max(1,Math.floor(R/2)); rows.push({src:'Armored Mount (½ your Ride ranks)',v:v,type:'competence',target:'ac'},{src:'Armored Mount (½ your Ride ranks)',v:v,type:'competence',target:'cmd'}); }
  if(ch.mount.frenzy&&hasPickNamed(ch,'Frenzy Rider')) nat=frenzyN(ch);
  return {rows:rows,nat:nat}; }
/* ---------- house rule: companion limits (and packs) ----------
   c.talents: 'auto' (from the kind) | 'yes' | 'no'.  c.pack: '' or a pack id ('p1', 'p2'…), for companions that don't gain talents.
   "Active" is the companion's Present button. A mount you're riding (ch.mount) counts only if it gains talents. */
var COMP_TAL={conj:1,cohort:1};
function compTalented(c){ return c.talents==='yes'?true:c.talents==='no'?false:!!COMP_TAL[c.kind]; }
function compInPlay(c){ return !!c&&c.kind!=='host'&&c.on!==false&&!(ch.possess&&ch.possess.host===c.id); }
function riddenMount(c){ return !!(c&&ch.mount&&ch.mount.on&&ch.mount.id===c.id); }
function packIds(){ var o=[]; (ch.companions||[]).forEach(function(c){ if(c.pack&&o.indexOf(c.pack)<0) o.push(c.pack); }); return o.sort(function(a,b){ return parseInt(a.slice(1),10)-parseInt(b.slice(1),10); }); }
function packName(pid){ return 'Pack '+String(pid).slice(1); }
function packMembers(pid){ return (ch.companions||[]).filter(function(c){ return c.pack===pid; }); }
/* "the same creature with the same statistics": everything that makes its numbers, not its name, hit points taken or notes */
function compSig(c){ var o={}; ['kind','form','size','hd','die','bab','good','abil','inc','noAb','hpAb','hpF','na','armor','shield','speed','attacks','mods','traits','coh'].forEach(function(k){ o[k]=c[k]; });
  if(c.rean) o.rean={tmpl:c.rean.tmpl,vars:c.rean.vars,what:c.rean.what,flysrc:c.rean.flysrc,energy:c.rean.energy,hands:c.rean.hands}; return JSON.stringify(o); }
function packProblems(pid){ var M=packMembers(pid), out=[]; if(M.length>4) out.push(M.length+' members (at most 4)');
  if(M.some(compTalented)) out.push('a member that gains talents can’t be in a pack');
  if(M.length>1&&M.some(function(c){ return compSig(c)!==compSig(M[0]); })) out.push('members aren’t identical (same creature, same statistics)');
  return out; }
function compLimits(){ if(!ch||!ch.rules||!ch.rules.compLimit) return null; var L=Math.max(1,(ch.levels||[]).length);
  var R={L:L,cap:2+Math.floor(L/3),talCap:1+Math.floor(L/4),packCap:L>=10?2:1,active:0,tal:0,packs:[]};
  (ch.companions||[]).forEach(function(c){ if(!compInPlay(c)) return; var t=compTalented(c); if(riddenMount(c)&&!t) return;
    if(t){ R.tal++; R.active++; return; } if(c.pack){ if(R.packs.indexOf(c.pack)<0) R.packs.push(c.pack); return; } R.active++; });
  R.active+=R.packs.length; R.over=R.active>R.cap||R.tal>R.talCap||R.packs.length>R.packCap; return R; }
function compLimitWarn(){ var R=compLimits(); if(!R||!R.over) return ''; return 'Over the companion limits: '+[R.active>R.cap?R.active+' active of '+R.cap:'',R.tal>R.talCap?R.tal+' that gain talents of '+R.talCap:'',R.packs.length>R.packCap?R.packs.length+' packs of '+R.packCap:''].filter(Boolean).join(', ')+'.'; }
function compCaps(){
  var out=[], und=(ch.companions||[]).filter(function(c){ return c.kind==='undead'; });
  if(und.length){ var P=reanPool(); out.push(['Raised undead (Hit Dice in use, cap = '+[2,4,5][deathTal().greater]+' × Death caster level '+deathCL()+')'+freeNote(P.freeN,P.free)+(P.sust>1?': only one sustained undead is allowed':''),P.used,P.pool,P.sust>1]); }
  /* Leadership sphere, Recruit: "their total Hit Dice cannot exceed your ranks in Diplomacy" */
  var coh=(ch.companions||[]).filter(function(c){ return c.kind==='cohort'; }); if(coh.length&&leadOn()){ var LP=leadPool(); out.push(['Recruited cohorts (Hit Dice, cap = Diplomacy ranks'+(LP.lt.greater?' × '+(1+LP.lt.greater)+' with Greater Recruitment':'')+')'+freeNote(LP.freeN,LP.free),LP.used,LP.cap]); }
  var tam=(ch.companions||[]).filter(function(c){ return c.kind==='tamed'; }), tamF=tam.filter(compFree); if(tam.length) out.push(['Tamed animals (Hit Dice, cap = Handle Animal ranks)'+freeNote(tamF.length,tamF.reduce(function(s2,c){ return s2+compStats(c).hd; },0)),tam.filter(function(c){ return !compFree(c); }).reduce(function(s2,c){ return s2+compStats(c).hd; },0),(D.skills.handle||{}).ranks||0]);
  var R=compLimits(); if(R){ out.push(['Active companions (2 + 1 per 3 levels; a pack counts as 1'+(ch.mount&&ch.mount.on?'; a ridden mount only if it gains talents':'')+')',R.active,R.cap]);
    out.push(['Active companions that gain talents (1 + 1 per 4 levels)',R.tal,R.talCap]); if(packIds().length||R.packs.length) out.push(['Packs active (1; 2 from 10th level)',R.packs.length,R.packCap]);
    packIds().forEach(function(pid){ var pr=packProblems(pid); if(pr.length) out.push([packName(pid)+': '+pr.join('; '),packMembers(pid).length,4,true]); }); }
  return out;
}
/* the reanimation strip on an undead card: what it is, the casting check, its time left, and Raise / Collapse */
function reanStrip(c,i,o){ var I=o.rean, R=c.rean, cur=o.hpMax-n0(c.dmg), dead=cur<=0&&!reanVars(c).bloody, P=reanPool(c.id), fr=compFree(c), after=P.used+(fr?0:I.counts), up=c.on!==false;
  var st=I.castHD>I.maxCast?'bad':after>P.pool?'warn':'';
  var h='<div style="border:1px solid var(--soft);border-radius:var(--r);padding:8px 10px;margin:6px 0">'+
    '<div class="row" style="margin:0;justify-content:space-between"><span><b>'+esc(I.title.charAt(0).toUpperCase()+I.title.slice(1))+'</b> <span class="tag">CR '+esc(I.crTxt)+'</span> '+(dead?'<span class="tag bad">destroyed</span>':up?(R.left!=null?'<span class="tag gold">'+esc(shapeLeft(R))+' left</span>':R.dur==='perm'?'<span class="tag gold">permanent</span>':R.dur==='conc'?'<span class="tag gold">concentrating</span>':'<span class="tag gold">raised</span>'):'<span class="tag">collapsed</span>')+'</span>'+
    '<span class="row" style="margin:0">'+(up&&R.left!=null?'<button class="mini" data-a="reanTick" data-i="'+i+'" data-n="1">−1 rd</button><button class="mini" data-a="reanTick" data-i="'+i+'" data-n="10">−1 min</button>'+(n0(R.total)>=600?'<button class="mini" data-a="reanTick" data-i="'+i+'" data-n="600">−1 h</button>':''):'')+
      (dead?'':'<button class="mini'+(up?'':' primary')+'" data-a="reanRaise" data-i="'+i+'">'+(up?'Raise again':'Reanimate')+(I.sp?' (−'+plural(I.sp,'spell point')+')':'')+'</button>')+(up?'<button class="mini" data-a="reanEnd" data-i="'+i+'">Collapse</button>':'')+'</span></div>'+
    '<p class="note" style="margin:4px 0 0">Counts as <b>'+I.castHD+'</b> HD when casting (max '+I.maxCast+') · '+(fr?'<b>doesn’t count</b> against your undead Hit Dice ('+esc(housedOn(c)?'housed soul':String(c.freeWhy||'').trim()||'marked')+')':'<b>'+I.counts+'</b> HD of your pool once controlled ('+(up?P.used+I.counts:after)+' of '+P.pool+(up?' in use':' if you raise it')+')')+' · '+I.range+' · '+esc(I.dur)+(I.mass?' · Mass Death Magic: +1 spell point to raise several at once':'')+'</p>';
  var w=I.warn.slice(); if(!up&&!fr&&after>P.pool&&!dead) w.push('Raising it puts you at '+after+' of '+P.pool+' Hit Dice: collapse or release '+(after-P.pool)+' HD of undead first.');
  if(dead) w.push('It was destroyed at 0 hit points, so it can’t be reanimated again.');
  if(w.length) h+='<p class="'+(dead||st==='bad'?'bad':'warn')+'" style="margin:4px 0 0;font-size:13.5px">'+w.map(esc).join(' ')+'</p>';
  return h+'</div>'; }
function reanEditor(c,i,p){ var R=c.rean, r=p+'rean.', T=R.tmpl==='skeleton'?'skeleton':'zombie', dt=deathTal(), vs=R.vars||[];
  return '<div class="fields">'+fS(p+'kind','Kind',CKINDS)+reanPresetSel(i)+fS(r+'tmpl','Template',RN_TMPLS)+fS(r+'dur','Raised as',[['timed','Normal ('+(dt.sustained?'1 hour':'1 minute')+' per caster level, 1 spell point)'],['conc','Your sustained undead (concentration, 0 spell points, counts half)'],['perm','Permanent undead (+2 spell points)']])+
    fT(r+'int','Intelligence',' style="width:7rem" placeholder="'+(R.housed?String(6+Math.floor(housedLvl()/2))+' (housed)':'mindless')+'" title="A number or formula; blank = mindless'+(R.housed?' (a housed soul: 6 + ½ level)':'')+'"')+'</div>'+
    (R.housed||housedSrc()?'<div class="row" style="margin:4px 0">'+fC(r+'housed','Housed soul'+(housedSrc()?' ('+esc(housedSrc().by)+', level '+housedSrc().n+')':''))+'<span class="note">Permanent, Hit Dice = that level, Int 6 + ½ level, doesn’t count against your undead Hit Dice; one at a time.</span></div>':'')+
    '<div style="margin:6px 0"><span class="note">Variants'+(dt.expanded?'':' (need Expanded Necromancy)')+':</span>'+RN_VARS[T].map(function(v){ return (v[4]==='p'&&!(RN_VARS[T][RN_VARS[T].indexOf(v)-1]||[])[4]?'<div class="note" style="margin-top:6px">Faces of Death (Paizo, Classic Horrors Revisited; check with your GM):</div>':'')+'<div><label class="ck"><input type="checkbox" data-in="'+r+'vars" data-v="'+v[0]+'"'+(vs.indexOf(v[0])>=0?' checked':'')+'> <span><b>'+v[1]+'</b> <span class="note">'+esc(v[2])+'</span></span></label>'+(v[0]==='energy'&&vs.indexOf('energy')>=0?' '+selF(r+'energy','Energy',Object.keys(RN_EN).map(function(k){ return [k,RN_EN[k]]; }),R.energy||'acid'):'')+'</div>'; }).join('')+'</div>'+
    '<p class="note" style="margin:8px 0 2px"><b>The creature before the template.</b> Pick one above or type in your GM’s creature (all its ability scores too); the template is applied on top, and setting Template to None shows these numbers as they are. Class levels count as 1 racial Hit Die.</p>'+
    '<div class="fields">'+fT(r+'what','Creature')+fS(p+'size','Size',Object.keys(SIZES).map(function(z){ return [z,SIZES[z][0]]; }))+fF(p+'hd','Racial Hit Dice')+fT(p+'speed','Speed',' placeholder="30 ft., fly 60 ft. (average)"',' wide')+
      fS(r+'flysrc','It flew with',[['wings','Wings'],['magic','Magic']])+fT(r+'ex','Ex qualities it keeps',' placeholder="powerful charge"',' wide')+'</div>'+
    '<div class="row">'+fC(r+'hands','Has hands (a skeleton gets one claw per hand)')+'</div>'+
    '<div class="fields">'+fN(p+'armor','Armor bonus',' min="0"')+fN(p+'shield','Shield bonus',' min="0"')+'</div>'+
    '<p class="note">For a creature your GM made that you don’t raise with a template, set Template to None.</p>'; }
function reanPresetSel(i){ return '<label class="fld"><span>Start from</span><select data-rnpreset="'+i+'" aria-label="Start from a creature"><option value="">Pick a creature…</option>'+RN_PRESETS.map(function(x,j){ return '<option value="'+j+'">'+esc(x[0])+' ('+SIZES[x[1]][0]+', '+x[2]+' HD)</option>'; }).join('')+'</select></label>'; }
function reanAbil(c,p,o){ var R=c.rean, T=R.tmpl==='skeleton'?'skeleton':'zombie', v=reanVars(c), cha=v.bloody?14:v.burning||v.energy?12:10;
  var how={str:T==='zombie'?'+2 (zombie)':'',dex:T==='skeleton'?(v.mudra?'+4 (mudra skeleton)':'+2 (skeleton)'):v.fast?'+2 (fast zombie)':'−2 (zombie)',con:'none (undead)',int:o.score.int==='—'?'none (mindless)':'becomes '+o.score.int+(housedOn(c)&&!String(R.int||'').trim()?' (housed soul)':' (intelligent)'),wis:'becomes 10'+(v.brutal?', +2 brutal':''),cha:'becomes '+cha+(v.brutal?', +2 brutal':'')};
  return '<div class="table-wrap"><table><tr><th>Ability</th><th class="num">Base</th><th>Template</th><th class="num">Bonus</th><th class="num">Score</th><th class="num">Mod</th></tr>'+
    AB.map(function(a){ var no=o.score[a]==='—'; return '<tr><td>'+ABN[a]+'</td><td class="num"><input type="number" data-f="'+p+'abil.'+a+'" data-num="1" value="'+n0((c.abil||{})[a],10)+'" aria-label="'+ABN[a]+' (base creature)"></td><td class="note">'+esc(how[a])+'</td><td class="num"><input type="number" data-f="'+p+'inc.'+a+'" data-num="1" value="'+n0((c.inc||{})[a])+'" aria-label="'+ABN[a]+' bonus"'+(no?' disabled':'')+'></td><td class="num big">'+o.score[a]+'</td><td class="num">'+(no?'—':sgn(o.mod[a]))+'</td></tr>'; }).join('')+'</table></div>'+
    '<p class="note">Base: the creature’s own scores (kept if you set Template to None). Bonus: anything on top, after the template.</p>'; }
function deathCard(){ var dt=deathTal(), a=dt.auto, P=reanPool(), on=DEATH_TAL.filter(function(t){ return dt[t[0]]; }).map(function(t){ return t[1]; });
  if(dt.greater) on.push('Greater Reanimate'+(dt.greater>1?' ×2':'')); if(dt.ranged) on.push('Ranged Death'+(dt.ranged>1?' ×'+dt.ranged:'')); if(dt.warriors) on.push('Reanimated Warriors'+(dt.warriors>1?' ×'+dt.warriors:''));
  var cnt=function(k,lbl,opts){ return fS('deathOpt.'+k,lbl,[['','From your talents ('+(a[k]||0)+')']].concat(opts)); };
  return (dt.mass?'<div class="row" style="margin-top:var(--gap)"><button class="mini" data-a="reanMass">Raise several at once (Mass Death Magic)…</button></div>':'')+'<details class="card" data-keep="deathopt" style="margin-top:var(--gap)"><summary><b>Death sphere</b> <span class="note">caster level '+deathCL()+' · '+P.used+' of '+P.pool+' HD raised'+(on.length?' · '+esc(on.join(', ')):'')+'</span></summary>'+
    '<p class="note">Talents and feats are read from your picks by name. Tick or untick one here if the sheet got it wrong.</p>'+
    DEATH_TAL.map(function(t){ return '<div><label class="ck"><input type="checkbox" data-death="'+t[0]+'"'+(dt[t[0]]?' checked':'')+'> <span><b>'+t[1]+'</b>'+(a[t[0]]?' <span class="tag">from your picks</span>':'')+' <span class="note">'+esc(t[2])+'</span></span></label></div>'; }).join('')+
    '<div class="fields" style="margin-top:8px">'+cnt('greater','Greater Reanimate',[['0','Not taken (2 × caster level)'],['1','Once (4 × caster level)'],['2','Twice (5 × caster level)']])+
      cnt('ranged','Ranged Death',[['0','Not taken (touch)'],['1','×1 (close)'],['2','×2 (medium)'],['3','×3 (long)']])+
      (dt.superior?fS('deathOpt.sup','Superior Reanimation',[['66','+6 Str and Dex'],['8str','+8 Str'],['8dex','+8 Dex']]):'')+
      cnt('warriors','Reanimated Warriors',[['0','Not taken'],['1','×1'],['2','×2'],['3','×3']])+(dt.warriors?fT('deathOpt.wtxt','Talents or feats shared','  placeholder="Outflank, Precise Strike"',' wide'):'')+
      fF('deathOpt.cl','Death caster level (blank = automatic)')+'</div>'+
    '<p class="note">Temporary boosts to caster level (implements, forbidden lore) don’t raise your undead or your limits, so leave them out of <i>cl.sphere.death</i> modifiers.</p></details>'; }
function compSummary(c,i,full){
  var o=compStats(c), cur=o.hpMax-n0(c.dmg), pct=Math.max(0,Math.min(100,cur/o.hpMax*100));
  if(o.form&&!full) c=Object.assign({},c,{speed:(o.view||{}).speed||c.speed});
  var h='<div class="row" style="margin:6px 0"><span><span class="big">'+cur+'</span> / '+o.hpMax+' hp'+(n0(c.temp)?' <span class="tag gold">+'+n0(c.temp)+' temp</span>':'')+'</span><span style="flex:1 1 120px"><span class="bar" style="display:block"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></span></span>'+
    (full?'<input type="number" id="camt-'+esc(c.id)+'" min="0" value="5" aria-label="Amount" style="width:4.4rem"><button class="mini" data-a="cHp" data-k="dmg" data-i="'+i+'">Damage</button><button class="mini" data-a="cHp" data-k="heal" data-i="'+i+'">Heal</button><button class="mini" data-a="cHp" data-k="temp" data-i="'+i+'">Temp hp</button>':'')+'</div>';
  h+='<div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(92px,1fr))">'+tile('AC',o.ac,'touch '+o.touch+' · flat-footed '+o.ff)+tile('Fort',sgn(o.fort))+tile('Ref',sgn(o.ref))+tile('Will',sgn(o.will))+tile('Init',sgn(o.init))+tile('CMB / CMD',sgn(o.cmb)+' / '+o.cmd)+(full?tile('HD · BAB',o.hd+' · '+sgn(o.bab),'feats '+o.feats):'')+'</div>';
  if(o.attacks.length) h+='<div style="margin-top:6px">'+o.attacks.map(function(a){ return '<div class="atk" style="margin-bottom:4px"><b class="nm">'+esc(a.name||'Attack')+'</b><span class="hit">'+a.its.map(sgn).join('/')+'</span><span>'+esc(a.dice||'')+(a.dmg?sgn(a.dmg):'')+(a.extra?' plus '+esc(a.extra):'')+'</span><span class="note">'+({primary:'primary natural',secondary:'secondary natural',melee:'melee weapon',ranged:'ranged'})[a.kind]+'</span></div>'; }).join('')+'</div>';
  var dfs=[o.dr>0?'DR '+o.dr+'/—':'',o.hard>0?'Hardness '+o.hard:'',o.sr>0?'SR '+o.sr:''].concat(Object.keys(o.res).map(function(r){ return 'resist '+{fire:'fire',cold:'cold',acid:'acid',elec:'electricity',sonic:'sonic'}[r]+' '+o.res[r]; })).filter(Boolean);
  if(dfs.length) h+='<p class="note" style="margin:6px 0 0">'+esc(dfs.join(' · '))+'</p>';
  if(o.form&&!full) h+='<p class="note" style="margin:4px 0 0"><span class="tag gold">In form: '+esc(o.form.name)+'</span> '+esc(compFormLine(o))+'</p>';
  if(full){ var bits=['Speed '+((o.view||c).speed||'—'),'Size '+(SIZES[(o.view||c).size]||SIZES.M)[0]].concat(o.rean||o.coh?[]:o.special); h+='<p class="note">'+esc(bits.join(' · '))+'</p>';
    if((o.rean||o.coh)&&o.special.length) h+='<p class="note" style="margin-top:-4px">'+o.special.map(esc).join('<br>')+'</p>'; }
  return h;
}
function compPossEd(c,p){ return (tabOn('poss')?'<details data-keep="cmp-poss-'+esc(c.id)+'"><summary style="font-size:13px">Possession'+(c.possFree?' · free':'')+'</summary><div class="fields">'+fT(p+'cr','CR (blank = HD − 2; 1/2 works)',' style="width:7rem"')+selF(p+'bodyType','Body type (which slots, hands)',BODIES.map(function(b){ return [b[0],b[1]]; }),compBody(c))+'</div>'+
      fC(p+'tempHost','Remove it when a possession of it ends')+fC(p+'freshHost','New body each time (its damage resets when you possess it, e.g. Anima elementals)')+fC(p+'possFree','Possessing it costs no spell point (e.g. Greater Path Possession, your Object Ride refuge)')+'</details>':''); }
/* the companion-limits choices on a card: does it gain talents; which pack it's in (only companions that don't gain talents) */
function compLimitRow(c,i,p){ var t=compTalented(c), pk=packIds(), cur=c.pack||'';
  var h='<div class="fields" style="margin:4px 0 2px">'+fS(p+'talents','Gains talents',[['auto','Auto ('+(COMP_TAL[c.kind]?'yes':'no')+' for '+(CKN[c.kind]||'this kind').toLowerCase()+')'],['yes','Yes'],['no','No']]);
  if(!t) h+='<label class="fld"><span>Pack</span><select data-cpack="'+i+'"><option value="">None</option>'+pk.map(function(pid){ return '<option value="'+esc(pid)+'"'+(cur===pid?' selected':'')+'>'+esc(packName(pid))+' ('+packMembers(pid).length+')</option>'; }).join('')+'<option value="new">New pack</option></select></label>';
  h+='</div>';
  if(c.pack&&t) h+='<p class="note warn" style="margin:0 0 4px">'+esc(packName(c.pack))+': a companion that gains talents can’t be in a pack. <button class="link" data-a="cPackOut" data-i="'+i+'">Take it out</button></p>';
  else if(c.pack){ var pr=packProblems(c.pack); h+='<p class="note'+(pr.length?' warn':'')+'" style="margin:0 0 4px">In '+esc(packName(c.pack))+' with '+(packMembers(c.pack).length-1)+' other'+(packMembers(c.pack).length===2?'':'s')+'. A pack counts as one companion and acts on one turn; members switch Active together.'+(pr.length?' '+esc(pr.join('; '))+'.':'')+'</p>'; }
  return h; }
/* the Sheet's mount card: ride or not, its numbers (with your Ride talents), and the mounted-combat rules at hand */
var RIDE_DC=[['Guide with knees (hands free)',5],['Stay in the saddle',5],['Fight with a combat-trained mount',10],['Cover (drop down beside it)',15],['Soft fall',15],['Leap (with it)',15],['Spur (+10 ft speed for 1 round, 1d3 damage to it)',15],['Control a mount that isn’t combat-trained',20],['Fast mount or dismount (free action)',20]];
function mountCard(m,i){ var on=!!ch.mount.on, R=rideRanksOf(ch), fr=hasPickNamed(ch,'Frenzy Rider'), am=hasPickNamed(ch,'Armored Mount'), o=compStats(m), mine=RIDE_TALS.filter(function(n){ return hasPickNamed(ch,n); });
  var h='<section class="card"><div class="cardhead"><h2>Mount: '+esc(m.name||'unnamed')+'</h2><span class="row" style="margin:0"><button class="mini'+(on?' primary':'')+'" data-a="mountOn" aria-pressed="'+on+'">'+(on?'Mounted':'Not mounted')+'</button>'+
    (on&&fr?'<button class="mini" data-a="mountFrenzy" aria-pressed="'+!!ch.mount.frenzy+'" title="Free action at the start of your turn; lasts until your next turn">Frenzy Rider '+(ch.mount.frenzy?'on':'off')+'</button>':'')+'</span></div>';
  if(m.on===false) h+='<p class="note warn">It isn’t present: mount up to bring it in.</p>';
  if(on) h+='<p class="note" style="margin:0 0 6px">Riding: you move at its speed (<b>'+esc((o.view||m).speed||'—')+'</b>) and it acts on your initiative. Ride ranks '+R+'.'+(ch.rules.compLimit?' '+(compTalented(m)?'It gains talents, so it counts toward your companion limits.':'It doesn’t gain talents, so it doesn’t count toward your companion limits while you ride it.'):'')+'</p>';
  if(on&&ch.mount.frenzy&&fr) h+='<p class="note"><span class="tag gold">Frenzy Rider</span> you −'+frenzyN(ch)+' on attacks and CMB; it +'+frenzyN(ch)+' on natural attacks (shown).</p>';
  h+=compSummary(m,i,true);
  if(on&&am) h+='<p class="note">Armored Mount: +'+Math.max(1,Math.floor(R/2))+' competence to its AC and CMD (shown). Temporary hit points: up to '+R+', 1 more per minute, starting at 1 when you mount; gone if you start your turn not mounted on it.</p>';
  h+='<details data-keep="mount-rules"><summary>Mounted Combat</summary><div class="list" style="margin:6px 0">'+RIDE_DC.map(function(r){ return '<div class="li" style="padding:2px 0"><span style="flex:1">'+esc(r[0])+'</span><b>Ride DC '+r[1]+'</b></div>'; }).join('')+'</div>'+
    '<p class="note">Ranged attacks while your mount moves: −4 if it takes a double move, −8 if it runs. A mounted charge gets the usual +2 to hit and −2 AC (a lance deals double damage). Casting while it moves: concentration DC 10 + spell level (violent motion: 15 + spell level). If it falls, Ride DC 15 or take 1d6. Your mount acts on your initiative as you direct it.</p>'+
    (mine.length?'<p class="note"><b>Your Ride talents:</b> '+esc(mine.join(', '))+'.</p>':'')+'</details></section>';
  return h; }
/* a pack on the Sheet: each member's hit points, the shared numbers and attacks once (one attack roll for the pack) */
function packBlock(pid){ var M=(ch.companions||[]).map(function(c,i){ return {c:c,i:i}; }).filter(function(x){ return x.c.pack===pid&&compInPlay(x.c); }); if(!M.length) return '';
  var f=M[0], o=compStats(f.c), pr=packProblems(pid), n=M.length, bonus=!!ch.rules.packBonus;
  var h='<div style="padding:6px 0;border-bottom:1px solid var(--soft)"><b>'+esc(packName(pid))+'</b> <span class="note">'+n+' × '+esc(f.c.name||CKN[f.c.kind]||'creature')+' · one turn, counts as one companion</span>'+(pr.length?'<p class="note warn" style="margin:2px 0">'+esc(pr.join('; '))+'</p>':'');
  h+='<div class="list" style="margin:4px 0">'+M.map(function(x){ var ox=compStats(x.c), cur=ox.hpMax-n0(x.c.dmg), pct=Math.max(0,Math.min(100,cur/ox.hpMax*100));
    return '<div class="li" style="padding:3px 0;flex-wrap:wrap;gap:4px 8px"><span style="flex:1 1 120px">'+esc(x.c.name||'Member')+'</span><span><b>'+cur+'</b> / '+ox.hpMax+' hp'+(n0(x.c.temp)?' <span class="tag gold">+'+n0(x.c.temp)+'</span>':'')+'</span><span style="flex:1 1 80px"><span class="bar" style="display:block"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></span></span>'+
      '<input type="number" id="camt-'+esc(x.c.id)+'" min="0" value="5" aria-label="Amount for '+esc(x.c.name||'member')+'" style="width:4rem"><button class="mini" data-a="cHp" data-k="dmg" data-i="'+x.i+'">Damage</button><button class="mini" data-a="cHp" data-k="heal" data-i="'+x.i+'">Heal</button></div>'; }).join('')+'</div>';
  h+='<div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(92px,1fr))">'+tile('AC',o.ac,'touch '+o.touch+' · flat-footed '+o.ff)+tile('Fort',sgn(o.fort))+tile('Ref',sgn(o.ref))+tile('Will',sgn(o.will))+tile('Init',sgn(o.init))+tile('CMB / CMD',sgn(o.cmb)+' / '+o.cmd)+'</div>';
  if(o.attacks.length) h+='<div style="margin-top:6px">'+o.attacks.map(function(a){ return '<div class="atk" style="margin-bottom:4px"><b class="nm">'+esc(a.name||'Attack')+' × '+n+'</b><span class="hit">'+a.its.map(sgn).join('/')+(bonus?' <span class="note">('+a.its.map(function(v){ return sgn(v+2); }).join('/')+' if 2+ attack one target)</span>':'')+'</span><span>'+esc(a.dice||'')+(a.dmg?sgn(a.dmg):'')+(a.extra?' plus '+esc(a.extra):'')+'</span></div>'; }).join('')+'</div>';
  h+='<p class="note" style="margin:4px 0 0">Members attacking the same target: roll one attack and apply it to each; roll damage once and apply it for each that hits. Members can’t aid or buff each other. Forming or breaking a pack: free out of combat, a standard action in combat.</p></div>';
  return h; }
/* ---------- organizing the Companions tab (2026-11-19, owner) ----------
   c.grp: optional group name (trimmed, up to 40 characters), only for sorting this tab: groups are shown as folding
   sections in the order of their first member, "Ungrouped" last. It is not c.pack (Companion limits). The order is the
   order of ch.companions (↑/↓, or drag). Folded cards (UI.cmpFold, kept per browser and character under
   spheres-cmp-fold:<id>) and the filters (UI.cmpQ name, UI.cmpKind, UI.cmpAct) are never saved in the character. */
function cgrp(c){ return String(c&&c.grp||'').trim(); }
function cmpGroups(){ var o=[]; (ch.companions||[]).forEach(function(c){ var g=cgrp(c); if(g&&o.indexOf(g)<0) o.push(g); }); return o; }
function cmpFoldMap(){ if(!UI.cmpFold||UI.cmpFold.id!==ch.id){ var m=lsGet('spheres-cmp-fold:'+ch.id); UI.cmpFold={id:ch.id,m:m&&typeof m==='object'&&!Array.isArray(m)?m:{}}; } return UI.cmpFold.m; }
function cmpFolded(c){ return !!own(cmpFoldMap(),c.id); }
function cmpSetFold(ids,on){ var m=cmpFoldMap(); ids.forEach(function(id){ if(on) m[id]=1; else delete m[id]; });
  Object.keys(m).forEach(function(id){ if(!(ch.companions||[]).some(function(c){ return c.id===id; })) delete m[id]; }); lsSet('spheres-cmp-fold:'+ch.id,m); }
function cmpShown(c){ return (!UI.cmpKind||c.kind===UI.cmpKind||!(ch.companions||[]).some(function(x){ return x.kind===UI.cmpKind; }))&&(!UI.cmpAct||c.on!==false); }
function cmpFind(c){ return (String(c.name||'')+' '+(CKN[c.kind]||'')+' '+cgrp(c)).toLowerCase(); }
function cmpMatch(c){ var q=String(UI.cmpQ||'').trim().toLowerCase(); return !q||cmpFind(c).indexOf(q)>=0; }
/* the index of the nearest companion before (d −1) or after (d 1) companion i in the same group that the filters show; −1 if none */
function cmpNeighbour(i,d){ var L=ch.companions||[], c=L[i]; if(!c) return -1; for(var j=i+d;j>=0&&j<L.length;j+=d){ if(cgrp(L[j])===cgrp(c)&&cmpShown(L[j])&&cmpMatch(L[j])) return j; } return -1; }
/* name search without redrawing (so typing keeps the caret) */
function cmpFilter(){ var m=$('main'); if(!m||!ch) return; var any=false;
  m.querySelectorAll('.cmpcard[data-cfind]').forEach(function(s){ var q=String(UI.cmpQ||'').trim().toLowerCase(), hit=!q||s.dataset.cfind.indexOf(q)>=0; s.hidden=!hit; if(hit) any=true; });
  m.querySelectorAll('.cmpgrp').forEach(function(g){ g.hidden=!g.querySelector('.cmpcard:not([hidden])'); });
  var no=$('cmpNone'); if(no) no.hidden=any; }
/* a folded card: HP, AC and what's going on, on one line */
function cmpMini(c){ var o=compStats(c), cur=o.hpMax-n0(c.dmg), pct=Math.max(0,Math.min(100,cur/o.hpMax*100));
  return '<div class="row" style="margin:6px 0 0;gap:6px 12px;flex-wrap:wrap"><span><b>'+cur+'</b> / '+o.hpMax+' hp'+(n0(c.temp)?' <span class="tag gold">+'+n0(c.temp)+' temp</span>':'')+'</span><span style="flex:1 1 90px;max-width:220px"><span class="bar" style="display:block"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></span></span>'+
    '<span>AC <b>'+o.ac+'</b></span>'+(o.form?'<span class="tag gold">In form: '+esc(o.form.name)+'</span>':'')+(reanOn(c)&&c.rean.left!=null?'<span class="tag">'+esc(shapeLeft(c.rean))+' left</span>':'')+'</div>'; }
/* "Skeleton" → "Skeleton 2", "Bones 3" → the next free number after the highest "Bones n" */
function cmpCopyName(nm,taken){ nm=String(nm||'').trim(); if(!nm) return ''; var m=/^(.*?)\s+(\d+)$/.exec(nm), base=m?m[1]:nm, hi=m?+m[2]:1;
  taken.forEach(function(t){ var x=/^(.*?)\s+(\d+)$/.exec(String(t||'').trim()); if(x&&x[1]===base) hi=Math.max(hi,+x[2]); });
  return base+' '+(hi+1); }
/* a copy of a companion: a new id, unhurt, not in a shapeshift form; a raised undead copy starts not raised. Mount, possession and carried gear stay with the original (they're kept on the character, not the companion). */
function cmpCopy(c,taken){ var k=JSON.parse(JSON.stringify(c)); k.id='k'+uidG().slice(1); k.name=cmpCopyName(c.name,taken); k.dmg=0; k.temp=0; delete k.stable; k.shape=null;
  if(k.rean&&typeof k.rean==='object'){ k.on=false; k.rean.left=null; if(k.rean.total!=null) k.rean.total=null; }
  return k; }
/* ---------- companion files (2026-11-19, owner) ----------
   Export: {app:'spheres-sheet-companion', v:1, savedAt, from (the character's name), companions:[…], gear:[…], containers:[…]}.
   Companions go out fresh (cmpFresh) with their own ids (only to tie the gear to them); gear = items and containers they carry,
   and items in those containers. Import takes a companion file, a character file or saved sheet, or a backup; every
   companion and item goes through sanitizeChar (as part of an empty character), then gets a new id, and the gear is tied
   to the new ids; anything else in the file is ignored. Formulas then use the importing character's numbers. */
function cmpFresh(k){ k.dmg=0; k.temp=0; delete k.stable; k.shape=null; if(k.rean&&typeof k.rean==='object'){ k.on=false; k.rean.left=null; if(k.rean.total!=null) k.rean.total=null; } return k; }
/* what a set of companions carries: items and containers with where c:<id>, and items in those containers */
function cmpCarried(src,ids){ var on={}; ids.forEach(function(id){ on['c:'+id]=1; });
  var K=(Array.isArray(src.containers)?src.containers:[]).filter(function(k){ return k&&typeof k==='object'&&own(on,String(k.where||'')); }), kin={};
  K.forEach(function(k){ kin['k:'+k.id]=1; });
  var G=(Array.isArray(src.gear)?src.gear:[]).filter(function(g){ var w=g&&typeof g==='object'?String(g.where||''):''; return own(on,w)||own(kin,w); });
  return {gear:G,containers:K}; }
function cmpExportData(list,withGear){ var cs=list.map(function(c){ var k=cmpFresh(JSON.parse(JSON.stringify(c))); delete k.pack; return k; }), G=withGear?cmpCarried(ch,list.map(function(c){ return c.id; })):{gear:[],containers:[]};
  return {app:'spheres-sheet-companion',v:1,savedAt:Date.now(),from:String(ch.name||''),companions:cs,gear:JSON.parse(JSON.stringify(G.gear)),containers:JSON.parse(JSON.stringify(G.containers))}; }
/* the companions a parsed file offers: [{c, from, src}] (src = the file part holding its gear) */
function cmpFromFile(o){ var out=[], add=function(src,from){ (Array.isArray(src.companions)?src.companions:[]).forEach(function(c){ if(c&&typeof c==='object'&&!Array.isArray(c)) out.push({c:c,from:from,src:src}); }); };
  if(o.app==='spheres-sheet-companion') add(o,String(o.from||''));
  else if(o.app==='spheres-sheet-backup') (Array.isArray(o.chars)?o.chars:[]).forEach(function(x){ if(x&&typeof x==='object') add(x,String(x.name||'')); });
  else if(o.app==='spheres-sheet') add(o,String(o.name||''));
  return out.slice(0,500); }
/* bring picked companions (and what they carry) into the open character: cleaned, new ids, gear tied to them */
function cmpBring(picks,withGear,grp){ var C=[], G=[], K=[];
  picks.forEach(function(x){ var c=JSON.parse(JSON.stringify(x.c)), old=typeof c.id==='string'?c.id:'', nid='k'+uidG().slice(1)+C.length; c.id=nid;
    if(withGear&&old){ var cr=cmpCarried(x.src,[old]), kmap={};
      cr.containers.forEach(function(k){ k=JSON.parse(JSON.stringify(k)); var kid='k'+uidG().slice(1)+'b'+K.length; kmap['k:'+k.id]=kid; k.id=kid; k.where='c:'+nid; K.push(k); });
      cr.gear.forEach(function(g){ g=JSON.parse(JSON.stringify(g)); var w=String(g.where||''); g.where=own(kmap,w)?'k:'+kmap[w]:'c:'+nid; g.id=newId(); G.push(g); }); }
    C.push(cmpFresh(c)); });
  var T=safeChar({app:'spheres-sheet',v:1,id:'cmpimport',companions:C,gear:G,containers:K}); if(!T) throw new Error('part of it is damaged'+(safeChar.err?' ('+safeChar.err+')':''));
  var ids={}, kids={}; T.companions.forEach(function(c){ ids['c:'+c.id]=1; cmpFresh(c); delete c.pack; if(grp) c.grp=grp; }); T.containers.forEach(function(k){ if(own(ids,String(k.where||''))) kids['k:'+k.id]=1; });
  T.containers=T.containers.filter(function(k){ return own(ids,String(k.where||'')); }); T.gear=T.gear.filter(function(g){ var w=String(g.where||''); return own(ids,w)||own(kids,w); });
  ch.companions=(ch.companions||[]).concat(T.companions); ch.containers=(ch.containers||[]).concat(T.containers); ch.gear=(ch.gear||[]).concat(T.gear);
  return T; }
/* a companion file (or a character, saved sheet or backup) was picked or dropped: choose which companions to bring */
function cmpImportFlow(o){ var L=cmpFromFile(o);
  if(!L.length){ alertBox(o.app==='spheres-sheet-companion'?'That companion file has no companions in it.':'There are no companions in that file.'); return Promise.resolve(null); }
  var many=o.app==='spheres-sheet-backup', nG=function(x){ var c=cmpCarried(x.src,[String(x.c.id||'')]); return c.gear.length+c.containers.length; }, tot=L.reduce(function(s0,x){ return s0+nG(x); },0);
  var html='<p class="note">'+(o.app==='spheres-sheet-companion'?'A companion file'+(o.from?' from '+esc(String(o.from).slice(0,80)):''):o.app==='spheres-sheet-backup'?'A backup of '+plural((o.chars||[]).length,'character'):'The character '+esc(String(o.name||'').slice(0,80)||'in the file'))+'. Tick the ones to bring in.</p>'+
    (L.length>1?'<p style="margin:4px 0"><button type="button" class="link" data-cmpall="1">All</button> · <button type="button" class="link" data-cmpall="0">None</button></p>':'')+
    '<div class="list" style="max-height:40vh;overflow:auto">'+L.map(function(x,j){ var n=nG(x); return '<label class="opt"><input type="checkbox" name="pick" value="'+j+'" checked><span>'+esc(String(x.c.name||'Unnamed').slice(0,80))+' <span class="note">'+esc(CKN[x.c.kind]||'Creature')+(x.c.grp&&typeof x.c.grp==='string'?' · '+esc(x.c.grp.slice(0,40)):'')+(many&&x.from?' · from '+esc(x.from.slice(0,60)):'')+(n?' · carries '+plural(n,'item'):'')+'</span></span></label>'; }).join('')+'</div>'+
    (tot?fCheck('gear','Bring what they carry ('+plural(tot,'item')+')',true):'')+
    '<label class="fld" style="margin-top:8px"><span>Put them in a group (blank = keep their own)</span><input type="text" name="grp" maxlength="40" list="cmpGrps"></label>'+
    '<p class="note">They come in unhurt, with new ids. Numbers that follow a master (a Conjuration companion’s Hit Dice, formulas with cl, lvl…) now use '+esc(ch.name||'this character')+'’s. Packs (Companion limits) aren’t kept.</p>';
  return modal({title:'Import Companions',html:html,buttons:[{label:'Cancel',value:null},{label:'Import',value:'ok',primary:true}],
    onOpen:function(root){ root.querySelectorAll('[data-cmpall]').forEach(function(b){ b.addEventListener('click',function(){ root.querySelectorAll('[name=pick]').forEach(function(x){ x.checked=b.dataset.cmpall==='1'; }); }); }); },
    check:function(root){ return root.querySelector('[name=pick]:checked')?'':'Tick at least one companion.'; },
    read:function(root){ return {pick:[].map.call(root.querySelectorAll('[name=pick]:checked'),function(x){ return +x.value; }),gear:rd(root).c('gear'),grp:rd(root).s('grp').replace(/\s+/g,' ').trim().slice(0,40)}; }})
  .then(function(r){ if(r.value!=='ok'||!r.data) return null; var P=r.data.pick.map(function(j){ return L[j]; }).filter(Boolean); if(!P.length) return null;
    return function(){ var T=cmpBring(P,r.data.gear,r.data.grp), n=T.companions.length, g=T.gear.length+T.containers.length;
      log('Imported '+(n===1?T.companions[0].name||'a companion':plural(n,'companion'))+(g?' with '+plural(g,'item')+' they carry':'')+'.'); UI.toast='Imported '+plural(n,'companion')+(g?' and '+plural(g,'item'):'')+'.'; goTab('comp'); }; }); }
function compCard(c,i){
  var p='companions.'+i+'.', o=compStats(c), conj=c.kind==='conj';
  var fold=cmpFolded(c), noUp=cmpNeighbour(i,-1)<0, noDn=cmpNeighbour(i,1)<0;
  var more=UI.cmpMore===c.id, isMount=!!(ch.mount&&ch.mount.id===c.id);
  var h='<section class="card cmpcard'+(fold?' folded':'')+(more?' more':'')+'" id="cmp-'+esc(c.id)+'" data-drop="cmp" data-id="'+esc(c.id)+'" data-cfind="'+esc(cmpFind(c))+'"'+(cmpMatch(c)?'':' hidden')+'><div class="cardhead cmphead"><span class="row cmpl" style="margin:0;flex:1 1 300px">'+dragH('cmp',c.id)+
    '<button class="mini cmpfold" data-a="cFold" data-id="'+esc(c.id)+'" aria-expanded="'+!fold+'" title="'+(fold?'Show the whole card':'Fold to a short line')+'" aria-label="'+(fold?'Unfold':'Fold')+' '+esc(c.name||'companion')+'">'+(fold?'▸':'▾')+'</button>'+
    '<button class="mini cmpx" data-a="cMove" data-i="'+i+'" data-d="-1" title="Move up" aria-label="Move up"'+(noUp?' disabled':'')+'>↑</button><button class="mini cmpx" data-a="cMove" data-i="'+i+'" data-d="1" title="Move down" aria-label="Move down"'+(noDn?' disabled':'')+'>↓</button>'+
    '<input type="text" data-f="'+p+'name" value="'+esc(c.name)+'" placeholder="Name" aria-label="Companion name" class="cmpname" style="font-family:var(--f-display);font-size:20px;font-weight:700;flex:1 1 180px"><span class="tag cmpkind">'+esc(CKN[c.kind]||'Creature')+'</span></span>'+
    '<span class="row cmpr" style="margin:0">'+(ch.possess&&ch.possess.host===c.id?'<span class="tag gold">Possessed</span>':tabOn('poss')&&(!ch.possess||ch.possessCollective)?'<button class="mini cmpx" data-a="possStart" data-i="'+i+'">Possess</button>':'')+(c.kind!=='host'?'<button class="mini'+(isMount?'':' cmpx')+'" data-a="cMount" data-i="'+i+'" aria-pressed="'+!!(ch.mount&&ch.mount.id===c.id)+'" title="Make it the creature you ride (one at a time)">'+(ch.mount&&ch.mount.id===c.id?'Your mount':'Use as mount')+'</button>':'')+'<button class="mini" data-a="cOn" data-i="'+i+'" aria-pressed="'+(c.on!==false)+'"'+(ch.rules.compLimit?' title="Active: taking part in this encounter (counts toward Companion limits)"':'')+'>'+(c.on!==false?(ch.rules.compLimit?'Active':'Present'):(ch.rules.compLimit?'Not active':'Not present'))+'</button><button class="mini cmpx" data-a="cCopy" data-i="'+i+'" title="Add copies of it (new ones start unhurt)">Copy</button><button class="mini danger cmpx" data-a="cDel" data-i="'+i+'">Remove</button>'+
    '<button class="mini cmpmore" data-a="cMore" data-id="'+esc(c.id)+'" aria-expanded="'+more+'" aria-label="'+(more?'Fewer':'More')+' buttons for '+esc(c.name||'this companion')+'" title="'+(more?'Fewer buttons':'Move, copy, mount, remove…')+'">'+(more?'✕':'⋯')+'</button></span></div>';
  if(fold) return h+cmpMini(c)+'</section>';
  if(ch.rules.compLimit&&c.kind!=='host') h+=compLimitRow(c,i,p);
  if(CAP_KINDS[c.kind]) h+=housedOn(c)?'':'<div class="row" style="margin:4px 0 2px;flex-wrap:wrap;gap:6px">'+fC(p+'free','Doesn’t count against the '+CAP_KINDS[c.kind]+' Hit Dice cap')+(c.free?fT(p+'freeWhy','Why',' placeholder="Hired, a possessed body, a yellow musk zombie…"',' wide'):'')+'</div>';
  if(o.form) h+='<div class="li" style="border:1px solid var(--gold);border-radius:var(--r);padding:8px 10px;margin:6px 0;flex-wrap:wrap;gap:6px 10px;display:flex"><span style="flex:1 1 220px"><b>In form: '+esc(o.form.name)+'</b> <span class="tag gold">'+esc(o.form.tf)+'</span><br><span class="note">'+esc(o.form.notes.join(' · '))+'</span></span>'+shapeTimerBtns(c.shape,c.id)+'<button class="mini" data-a="shapeEnd" data-id="'+esc(c.id)+'">Dismiss</button></div>';
  if(o.rean) h+=reanStrip(c,i,o);
  if(c.kind==='cohort') h+=cohortStrip(c,i);
  h+=compSummary(c,i,true);
  /* edit */
  h+='<details data-keep="cmp-ed-'+esc(c.id)+'"><summary>Edit stats</summary>';
  h+='<div class="fields">'+fT(p+'grp','Group (only for sorting this tab)',' list="cmpGrps" maxlength="40" placeholder="e.g. Skeleton horde"',' wide')+'</div>';
  if(reanOn(c)) h+=reanEditor(c,i,p)+compPossEd(c,p)+reanAbil(c,p,o);
  else {
  h+='<div class="fields">'+fS(p+'kind','Kind',CKINDS)+(conj?'<label class="fld"><span>Base form</span><select data-cform="'+i+'">'+Object.keys(CFORMS).map(function(f){ return '<option value="'+f+'"'+(c.form===f?' selected':'')+'>'+f.charAt(0).toUpperCase()+f.slice(1)+'</option>'; }).join('')+'</select></label>'+fS(p+'size','Size',[['M','Medium'],['S','Small (+2 Dex, −2 Str)']])
      :fS(p+'size','Size',Object.keys(SIZES).map(function(z){ return [z,SIZES[z][0]]; }))+fS(p+'bab','Base attack',[['full','Full'],['3/4','Three-quarters'],['1/2','Half']]))+
    fF(p+'hd','Hit Dice'+(conj?' (blank = from your CL)':''))+fN(p+'die','Hit die',' min="4" max="12" step="2"')+fS(p+'hpAb','HP ability',[['con','Con'],['cha','Cha (undead)'],['none','None']])+fF(p+'hpF','Max HP (blank = average)')+'</div>'+compPossEd(c,p);
  h+='<div class="fields">'+(conj?'':'<span class="row" style="margin:0"><span class="note">Good saves</span>'+['fort','ref','will'].map(function(s){ return '<label class="ck"><input type="checkbox" data-in="'+p+'good" data-v="'+s+'"'+((c.good||[]).indexOf(s)>=0?' checked':'')+'> '+({fort:'Fort',ref:'Ref',will:'Will'})[s]+'</label>'; }).join('')+'</span>')+
    fF(p+'na',conj?'Extra natural armor':'Natural armor')+fN(p+'armor','Armor bonus',' min="0"')+fN(p+'shield','Shield bonus',' min="0"')+fT(p+'speed','Speed','',' wide')+'</div>';
  h+='<div class="table-wrap"><table><tr><th>Ability</th><th class="num">Base</th><th class="num">'+(conj?'Increases ('+o.incUsed+' of '+o.incs+')':'Bonus')+'</th><th class="num" title="No score (—): undead and constructs have no Con, mindless creatures no Int">None</th><th class="num">Score</th><th class="num">Mod</th></tr>'+
    AB.map(function(a){ var no=!!(c.noAb||{})[a]; return '<tr><td>'+ABN[a]+'</td><td class="num"><input type="number" data-f="'+p+'abil.'+a+'" data-num="1" value="'+n0(c.abil[a],10)+'" aria-label="'+ABN[a]+'"'+(no?' disabled':'')+'></td><td class="num"><input type="number" data-f="'+p+'inc.'+a+'" data-num="1" value="'+n0((c.inc||{})[a])+'" aria-label="'+ABN[a]+' bonus"'+(no?' disabled':'')+'></td><td class="num"><input type="checkbox" data-f="'+p+'noAb.'+a+'"'+(no?' checked':'')+' aria-label="'+ABN[a]+': no score"></td><td class="num big">'+o.score[a]+'</td><td class="num">'+(o.score[a]==='—'?'—':sgn(o.mod[a]))+'</td></tr>'; }).join('')+'</table></div>';
  if(c.kind==='undead') h+=c.rean?'<div class="fields">'+reanPresetSel(i)+fS(p+'rean.tmpl','Template',RN_TMPLS)+'</div><p class="note">Pick Zombie or Skeleton to apply the template to these stats (Hit Dice, ability scores, size, speed, attacks).</p>':'<p class="note"><button class="link" data-a="reanStart" data-i="'+i+'">Build it from a corpse</button> (skeleton or zombie template, worked out from your Death sphere).</p>';
  }
  h+='<h3>'+(reanOn(c)?'Natural attacks it keeps <span class="note" style="font-weight:400">('+(c.rean.tmpl==='skeleton'?(c.rean.hands?'the template’s claws are added':'no claws: it had no hands'):'the template’s slam is added')+')</span>':'Attacks')+'</h3>'+(c.attacks||[]).map(function(a,j){ var b=p+'attacks.'+j+'.';
    return '<div class="edit"><div class="fields">'+fT(b+'name','Name','',' wide')+fS(b+'kind','Kind',[['primary','Primary natural'],['secondary','Secondary natural (−5, ½ Str)'],['melee','Melee weapon'],['ranged','Ranged']])+fS(b+'ab','Attack with',[['str','Str'],['dex','Dex']])+(a.kind==='primary'||a.kind==='secondary'?fC(b+'keepShape','Keeps in other forms'):'')+fT(b+'dice','Damage dice',' style="width:6rem"')+fF(b+'atk','Attack misc')+fF(b+'dmg','Damage misc')+
      '<button class="mini danger" data-a="cDelX" data-p="'+p+'attacks" data-j="'+j+'" style="align-self:flex-end">Remove</button></div></div>'; }).join('')+'<button class="mini" data-a="cAddX" data-p="'+p+'attacks">Add an attack</button>';
  h+='<h3>Bonuses and Penalties</h3><p class="note">Buffs, feats, items. Same-type bonuses don’t stack. Switch a row off when it doesn’t apply.</p>'+(c.mods||[]).map(function(m,j){ var b=p+'mods.'+j+'.';
    return '<div class="fields" style="margin:4px 0"><button class="mini" data-a="cModOn" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+(m.on!==false)+'" style="align-self:flex-end;min-width:46px">'+(m.on!==false?'On':'Off')+'</button>'+fT(b+'src','Source','',' wide')+fS(b+'target','Affects',CTARGETS)+fF(b+'val','Value')+fS(b+'type','Type',TYPES.map(function(t){return [t,t];}))+
      '<button class="mini danger" data-a="cDelX" data-p="'+p+'mods" data-j="'+j+'" style="align-self:flex-end">×</button></div>'; }).join('')+'<button class="mini" data-a="cAddX" data-p="'+p+'mods">Add a row</button>';
  h+='<h3>Talents, Feats and Special Abilities</h3>'+(c.traits||[]).map(function(t,j){ var b=p+'traits.'+j+'.';
    return '<div class="edit"><div class="fields">'+fT(b+'name','Name','',' wide')+selF(b+'use','While possessed',TRAIT_USE,t.use||'')+'<button class="mini danger" data-a="cDelX" data-p="'+p+'traits" data-j="'+j+'" style="align-self:flex-end">Remove</button></div>'+notesBox(b+'notes',t.notes)+'</div>'; }).join('')+
    '<button class="mini" data-a="cAddX" data-p="'+p+'traits">Add one</button>'+(conj?' <span class="note">Form and type talents, feats ('+o.feats+' at '+o.hd+' HD), equipment.</span>':'');
  h+='<label class="fld" style="margin-top:10px"><span>Skills</span><textarea data-f="'+p+'skills" rows="2">'+esc(c.skills||'')+'</textarea></label><label class="fld"><span>Notes</span><textarea data-f="'+p+'notes" rows="3">'+esc(c.notes||'')+'</textarea></label>';
  return h+'</details></section>';
}
function rComp(){
  var h='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Companions</h2><span class="row" style="margin:0"><select id="cmp-kind" aria-label="Kind of companion">'+CKINDS.map(function(k){ return '<option value="'+k[0]+'">'+k[1]+'</option>'; }).join('')+'</select><button class="mini primary" data-a="cAdd">Add a companion</button><button class="mini" data-a="cImport">Import…</button>'+((ch.companions||[]).length?'<button class="mini" data-a="cExport">Export…</button>':'')+'</span></div>'+
    '<p class="note">Summons, undead, pets, cohorts. Numbers update as you level: a Conjuration companion’s Hit Dice, BAB, saves and natural armor follow your caster level (Table: Companion). Formulas can use your stats (cl, lvl, castmod…) and <i>chd</i>, the companion’s Hit Dice. A cohort with its own class levels is easier as a separate character.</p>';
  var caps=compCaps(); if(caps.length) h+='<div class="list">'+caps.map(function(x){ return '<div class="li"><span style="flex:1">'+esc(x[0])+'</span><b class="'+(x[1]>x[2]||x[3]?'bad':'')+'">'+x[1]+' / '+x[2]+'</b></div>'; }).join('')+'</div>';
  h+='</section>';
  if((ch.companions||[]).some(function(c){ return c.kind==='undead'; })||Object.keys(deathAuto()).length||allPicks(ch).some(function(p){ return /^death( sphere)?$/i.test(String(p.sphere||p.name||'').trim()); })) h+=deathCard();
  if(leadOn()) h+=leadCard();
  var L=(ch.companions||[]).map(function(c,i){ return {c:c,i:i}; });
  if(!L.length){ h+='<section class="card" style="margin-top:var(--gap)"><p class="empty">No companions yet. Pick a kind above and press Add.</p></section>'; return h; }
  var G=cmpGroups(), kinds=CKINDS.filter(function(k){ return L.some(function(x){ return x.c.kind===k[0]; }); }), kf=UI.cmpKind&&kinds.some(function(k){ return k[0]===UI.cmpKind; })?UI.cmpKind:'';
  if(L.length>1) h+='<div class="row cmpbar" style="margin:var(--gap) 0 0;flex-wrap:wrap;gap:6px 10px"><input type="search" id="cmpQ" value="'+esc(UI.cmpQ||'')+'" placeholder="Find a companion" aria-label="Find a companion by name" style="flex:1 1 180px;max-width:280px">'+
    (kinds.length>1?'<select id="cmpKind" aria-label="Show one kind"><option value="">All kinds</option>'+kinds.map(function(k){ return '<option value="'+k[0]+'"'+(k[0]===kf?' selected':'')+'>'+esc(k[1])+'</option>'; }).join('')+'</select>':'')+
    '<label class="ck"><input type="checkbox" id="cmpAct"'+(UI.cmpAct?' checked':'')+'> <span>'+(ch.rules.compLimit?'Active only':'Present only')+'</span></label>'+
    '<span style="flex:1"></span><button class="mini" data-a="cFoldAll" data-v="1">Fold all</button><button class="mini" data-a="cFoldAll" data-v="0">Unfold all</button></div>';
  h+='<datalist id="cmpGrps">'+G.map(function(g){ return '<option value="'+esc(g)+'">'; }).join('')+'</datalist>';
  var cols=function(X){ return '<div class="cols">'+[0,1].map(function(col){ return '<div class="col">'+X.map(function(x,j){ return j%2===col?compCard(x.c,x.i):''; }).join('')+'</div>'; }).join('')+'</div>'; };
  var shown=L.filter(function(x){ return cmpShown(x.c); });
  if(!G.length) h+=cols(shown);
  else G.concat(['']).forEach(function(g){ var X=shown.filter(function(x){ return cgrp(x.c)===g; }), all=L.filter(function(x){ return cgrp(x.c)===g; }); if(!X.length) return;
    h+='<details class="campgrp cmpgrp" data-keep="cmpg-'+esc(g?slug(g):'-none')+'" data-grp="'+esc(g)+'" open'+(X.some(function(x){ return cmpMatch(x.c); })?'':' hidden')+'><summary class="camph"><span>'+esc(g||'Ungrouped')+'</span> <span class="tag">'+all.length+'</span>'+
      (g?' <button class="link" data-a="cGrpRen" data-g="'+esc(g)+'">Rename</button> <button class="link" data-a="cGrpOff" data-g="'+esc(g)+'">Ungroup</button> <button class="link" data-a="cExport" data-g="'+esc(g)+'">Export</button>':'')+'</summary>'+cols(X)+'</details>'; });
  h+='<p class="empty" id="cmpNone"'+(shown.some(function(x){ return cmpMatch(x.c); })?' hidden':'')+'>No companions match. <button class="link" data-a="cFilterOff">Show them all</button></p>';
  return h;
}

