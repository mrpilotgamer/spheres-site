/* Spheres Character Sheet: js/talents.js. Skills, Feats & Talents, the base ability library, wiki descriptions of talents and drawbacks, class features and
   archetypes, adding talents from the wiki, Modifiers, Actions & Resources.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ---------- SKILLS ---------- */
function xsRow(e,i){ var x=D.skills[e.id]||{ranks:0,total:0,usable:true}, p='extraSkills.'+i+'.', cust=e.base==='custom', fromCls=!cust&&D.cls[e.base];
  return '<tr class="'+(x.usable?'':'untrained')+'"><td style="padding-left:'+(cust?8:22)+'px">'+(cust?'<input type="text" data-f="'+p+'label" value="'+esc(e.label||'')+'" placeholder="Skill name" style="width:10rem" aria-label="Custom skill name"> '+
      '<select data-f="'+p+'abil" aria-label="Ability">'+AB.map(function(a){ return '<option value="'+a+'"'+((e.abil||'int')===a?' selected':'')+'>'+ABS[a]+'</option>'; }).join('')+'</select> <label class="ck" style="font-size:12.5px"><input type="checkbox" data-f="'+p+'trained"'+(e.trained?' checked':'')+'> trained only</label> <label class="ck" style="font-size:12.5px"><input type="checkbox" data-f="'+p+'acp"'+(e.acp?' checked':'')+'> armor penalty</label>'
      :esc(SKN[e.base][1])+' <input type="text" data-f="'+p+'label" value="'+esc(e.label||'')+'" placeholder="which?" style="width:7rem" aria-label="Which '+esc(SKN[e.base][1])+'">')+
    ' <button class="link" data-a="xsDel" data-i="'+i+'" style="color:var(--muted)" aria-label="Remove">×</button></td>'+
    '<td>'+(fromCls?'<span title="Class skill (as '+esc(SKN[e.base][1])+')">●</span>':'<label class="ck"><input type="checkbox" data-f="skillClass.'+e.id+'"'+((ch.skillClass||{})[e.id]?' checked':'')+' aria-label="Class skill"></label>')+'</td>'+
    '<td class="num"><input type="number" min="0" max="'+Math.max(1,D.lvl)+'" data-f="skillRanks.'+e.id+'" data-num="1" value="'+(x.bought||'')+'" placeholder="0" aria-label="Ranks">'+skSph(x)+'</td><td>'+(cust?ABS[x.abil||'int']+' '+sgn(D.mod[x.abil||'int']):skAbCell(e.id,xsName(e),SKN[e.base][2],x))+'</td><td></td>'+
    '<td class="num"><button class="link" data-a="why" data-k="skill.'+e.id+'" style="font-size:17px;font-weight:700;text-decoration:none;color:var(--ink)">'+(x.usable?sgn(x.total):'—')+'</button></td></tr>'; }
/* the Ability cell: the ability the skill uses now (changed ones marked), opening the "use another ability" dialog */
function skAbCell(id,name,std,x){ var AO=skAbOf(ch,id), ab=x.abil||std, ro=!!UI.ro;
  var txt=ABS[ab]+' '+sgn(D.mod[ab])+(ab!==std?' <span class="tag gold" title="'+esc('Instead of '+ABN[std]+(AO&&AO.why?': '+AO.why:''))+'">*</span>':'')+(AO&&AO.sit&&AO.a!==std?'<div class="note" style="white-space:nowrap">or '+ABS[AO.a]+' '+sgn(D.mod[AO.a])+'</div>':'');
  return ro?txt:'<button class="link" data-a="skAbil" data-k="'+esc(id)+'" data-n="'+esc(name)+'" data-std="'+std+'" style="text-decoration:none;color:inherit;text-align:left" title="Change the ability '+esc(name)+' uses" aria-label="'+esc(name)+': ability '+ABN[ab]+'. Change it">'+txt+'</button>'; }
/* free ranks from a sphere, and bought ranks the sphere has made redundant */
function skSph(x){ return (x.sph?'<div class="note" style="white-space:nowrap" title="Free ranks from a sphere (no skill points)">+'+x.sph+' sphere</div>':'')+(x.retrain>0?'<div class="bad" style="white-space:nowrap;font-size:12.5px">must retrain '+x.retrain+'</div>':''); }
function retrainNote(){ var r=D.skRetrain||[]; if(!r.length) return '';
  return '<p class="warn" style="margin:8px 0 0"><b>Must retrain:</b> '+r.map(function(x){ return esc(x.name)+' ('+plural(x.n,'rank')+')'; }).join(', ')+'. '+
    (r.some(function(x){ return x.sp; })?'A sphere now gives free ranks in '+(r.length>1?'these skills':'this skill')+', and a skill can’t have more ranks than your Hit Dice ('+D.lvl+'). Lower the bought ranks and spend them on other skills.':'A skill can’t have more ranks than your Hit Dice ('+D.lvl+'). Lower the bought ranks.')+'</p>'; }
function rSkills(){
  var over=D.skSpent>D.skBudget, h='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Skills</h2><span class="row" style="margin:0"><span class="'+(over?'bad':'note')+'">Ranks '+D.skSpent+' of '+D.skBudget+'</span><button class="mini" data-a="allSk">'+(UI.allSk?'Hide untrained':'Show all')+'</button></span></div>'+retrainNote();
  h+='<div class="table-wrap"><table class="stick"><tr><th>Skill</th><th>Class</th><th class="num">Ranks</th><th>Ability</th><th class="num">Mods</th><th class="num">Total</th></tr>';
  SKILLS.forEach(function(s){ var id=s[0], x=D.skills[id], b=D.bd['skill.'+id], fromCls=D.csFrom[id]&&D.csFrom[id]!=='Trait or feat'?D.csFrom[id]:'';
    if(!UI.allSk&&s[3]&&!x.ranks&&!x.cls) return;
    var mt=b.lines.filter(function(l){return l.type!=='base'&&l.counts;}).reduce(function(a,l){return a+l.v;},0)+(s[4]&&D.acp?D.acp:0);
    var xb=XBASE.some(function(x){return x[0]===id;}), lab=xb?' <input type="text" data-f="skillLabel.'+id+'" value="'+esc(ch.skillLabel[id]||'')+'" placeholder="which?" style="width:7rem" aria-label="'+s[1]+' type"> <button class="link" data-a="xsAdd" data-k="'+id+'" style="font-size:12.5px" title="Track another '+s[1]+' with its own ranks">+ another</button>':'';
    h+='<tr class="'+(x.usable?'':'untrained')+'"><td>'+s[1]+lab+(D.sit['skill.'+id]?'<div>'+sitNote('skill.'+id)+'</div>':'')+'</td><td>'+(fromCls?'<span title="Class skill: '+esc(fromCls)+'">●</span>':'<label class="ck" title="Class skill from a trait or feat"><input type="checkbox" data-f="skillClass.'+id+'"'+(ch.skillClass[id]?' checked':'')+' aria-label="'+s[1]+' is a class skill"></label>')+'</td>'+
      '<td class="num"><input type="number" min="0" max="'+Math.max(1,D.lvl)+'" data-f="skillRanks.'+id+'" data-num="1" value="'+(x.bought||'')+'" placeholder="0" aria-label="'+s[1]+' bought ranks">'+skSph(x)+'</td><td>'+skAbCell(id,s[1],s[2],x)+'</td><td class="num">'+(mt?sgn(mt):'')+'</td>'+
      '<td class="num"><button class="link" data-a="why" data-k="skill.'+id+'" style="font-size:17px;font-weight:700;text-decoration:none;color:'+(trend('skill.'+id)==='up'?'var(--gold)':trend('skill.'+id)==='down'?'var(--bad)':'var(--ink)')+'">'+(x.usable?sgn(x.total):'—')+'</button></td></tr>';
    if(xb) (ch.extraSkills||[]).forEach(function(e,i){ if(e.base===id) h+=xsRow(e,i); });
  });
  (ch.extraSkills||[]).forEach(function(e,i){ if(e.base==='custom') h+=xsRow(e,i); });
  h+='</table></div><div class="row"><button class="mini" data-a="xsAdd" data-k="custom">Add a custom skill</button></div><p class="note"><b>Ranks from spheres:</b> skill spheres (and Alchemy, Athletics, Beastmastery, Fencing, Gladiator, Leadership, Scoundrel, Scout, Tech, Tinker and Trap) give 5 free ranks in their associated skill, +5 per further talent in that sphere, up to your Hit Dice. They cost no skill points. Choose the skill on the sphere’s card on the Talents tab.</p><p class="note"><b>Class column:</b> ● means your class or trade tradition makes it a class skill (hover to see which); a box lets you mark it yourself (a trait or feat).</p><p class="note">Budget = each level’s class ranks'+(ch.rules.min4?' (at least 4, house rule)':'')+' + Int (min 1) + racial ranks + favored-class picks + bonus ranks (Build tab). Class skills add +3 once they have a rank. Armor check penalty ('+D.acp+') hits Str and Dex skills. Click a skill’s <b>Ability</b> to use another ability score for it (Vocation talents and others); “only sometimes” keeps the normal total and shows the other one under the skill.</p></section>';
  return h;
}

/* ---------- FEATS & TALENTS ---------- */
var KINDS=[['feat','Feat'],['bonus','Bonus feat'],['talent','Talent'],['feature','Class feature'],['racial','Racial trait'],['trait','Trait / drawback / other']];
var TKINDS=[['magic','Magic talent'],['combat','Combat talent'],['skill','Skill talent'],['utility','Utility talent'],['other','Other']];
/* every pick with where it lives, so rows can edit it in place */
function pickRefs(){ var out=[]; (ch.levels||[]).forEach(function(l,li){ (l.picks||[]).forEach(function(p,i){ out.push({p:p,where:'levels.'+li+'.picks',i:i,lvl:li+1}); }); }); (ch.extraPicks||[]).forEach(function(p,i){ out.push({p:p,where:'extraPicks',i:i,lvl:0}); });
  ['casting','martial','trade'].forEach(function(k){ var act=tradGrants(ch,k); ((ch.traditions[k]||{}).grants||[]).forEach(function(g,i){ if(act.indexOf(g)>=0) out.push({p:g,where:'traditions.'+k+'.grants',i:i,lvl:0,trad:k}); }); }); return out; }
function lvlOpts(cur){ return '<option value="0"'+(cur===0?' selected':'')+'>Not tied to a level</option>'+ch.levels.map(function(l,i){ return '<option value="'+(i+1)+'"'+(cur===i+1?' selected':'')+'>Level '+(i+1)+'</option>'; }).join(''); }
function linkedMods(name){ return name?(ch.mods||[]).filter(function(m){ return m.src&&m.src.toLowerCase().indexOf(String(name).toLowerCase())===0; }).length:0; }
/* class features can hold the choices made under them (scholar's knacks, arsenal tricks…): p.subs=[{name,lvl,notes}] */
function subsBlock(r){
  var p=r.p, subs=(p.subs||[]).map(function(x,j){ return {x:x,j:j}; }).sort(function(a,b){ return (a.x.lvl||0)-(b.x.lvl||0); }), key='sf-'+r.where.replace(/\W/g,'')+'-'+r.i;
  var h='<div style="margin-top:8px"><span class="note">Choices under this feature'+(subs.length?' ('+subs.length+')':'')+'</span>';
  h+=subs.map(function(o){ var x=o.x, j=o.j; return '<details data-keep="'+key+'-'+j+'" style="background:var(--sunken);border:1px solid var(--soft);border-radius:var(--r);padding:2px 10px;margin:4px 0">'+
      '<summary style="color:var(--ink);font-weight:600;display:flex;align-items:center;gap:8px;min-height:34px"><span style="flex:1">'+esc(x.name)+(x.notes?'':(function(){ var W3=cwLookup(r.lvl,x.name,p.name); return W3&&!W3.need?' <span class="note" style="font-weight:400">· wiki text</span>':' <span class="note" style="font-weight:400">· no notes</span>'; })())+'</span>'+(x.lvl?'<span class="tag">Level '+x.lvl+'</span>':'')+
      '<button class="link" data-a="subEdit" data-w="'+r.where+'" data-i="'+r.i+'" data-j="'+j+'" style="font-size:13px;font-weight:400">Edit</button>'+
      '<button class="link" data-a="subDel" data-w="'+r.where+'" data-i="'+r.i+'" data-j="'+j+'" aria-label="Remove '+esc(x.name)+'" style="color:var(--muted);font-size:16px;text-decoration:none">×</button></summary>'+
      '<div style="font-size:14px;line-height:1.5;padding-bottom:6px">'+(function(){ var W2=cwLookup(r.lvl,x.name,p.name), wt=W2&&!W2.need?(W2.pt?W2.pt.t:cwOpts(W2.d,W2.k,W2.f)[W2.o][1]):'';
        var wk=W2&&W2.need?'<p class="note" data-cwneed="'+esc(W2.need.join(' '))+'">Loading the wiki text…</p>':wt?'<p class="note" style="margin:0 0 2px">From the wiki ('+esc(W2.d.n)+'):</p>'+mdLite(wt):'';
        return x.notes?mdLite(x.notes)+(wt?'<details style="margin-top:4px"><summary class="note">Wiki Text</summary>'+wk+'</details>':wk&&W2.need?wk:''):(wk||'<p class="note">Edit to add what it does.</p>'); })()+'</div></details>'; }).join('');
  h+='<div class="row" style="margin:6px 0 0"><input type="text" id="'+key+'" data-enter="'+key+'-go" placeholder="Add a choice (e.g. a knack or trick)" style="width:15rem" aria-label="New choice under '+esc(p.name)+'">'+
    '<select id="'+key+'-lv" aria-label="Taken at level">'+lvlOpts(ch.levels.length).replace('Not tied to a level','No level')+'</select>'+
    '<button class="mini" id="'+key+'-go" data-a="subAdd" data-w="'+r.where+'" data-i="'+r.i+'" data-in="'+key+'">Add</button></div></div>';
  return h;
}
/* every class feature, for "put under" and level-up matching */
function featureRefs(){ return pickRefs().filter(function(r){ return r.p.kind==='feature'&&!r.trad; }); }
function notesBox(path,v){ v=v||''; var rows=Math.min(12,Math.max(2,Math.ceil(v.length/80)+(v.match(/\n/g)||[]).length)); return '<label class="fld"><span>Notes</span><textarea data-f="'+path+'" rows="'+rows+'" style="min-height:2.4rem" placeholder="Add notes: what it does, rulings, reminders…">'+esc(v)+'</textarea></label>'; }
function pickRow(r,talent){ var mv=!r.trad&&!(talent&&isBase(r.p)), d=itemD(pkKey(r.p),(mv?dragH('pk',r.p.id):'')+pickSum(r,talent)+(mv?'<span class="mvb"><button class="mini mv" data-a="pkMv" data-id="'+esc(r.p.id)+'" data-n="-1" aria-label="Move up">↑</button><button class="mini mv" data-a="pkMv" data-id="'+esc(r.p.id)+'" data-n="1" aria-label="Move down">↓</button></span>':''),pickForm(r,talent));
  return mv?d.replace('<details class="item"','<details class="item" data-drop="pk" data-id="'+esc(r.p.id)+'"'):d; }
/* the spheres as the Talents tab shows them now (your order, then alphabetical) */
function sphCur(){ var m={}; pickRefs().forEach(function(r){ if(r.p.kind==='talent'){ var k=String(r.p.sphere||'').trim(); if(k) m[k]=1; } }); var SO=ch.sphOrder||[], so=function(k){ var i=SO.indexOf(k); return i<0?1e6:i; };
  return Object.keys(m).sort(function(a,b){ return (so(a)-so(b))||a.localeCompare(b); }); }
/* feats, traits and features: your own order (p.ord) and headings (p.grp) within each kind */
function pkHeads(){ var o={}; pickRefs().forEach(function(r){ if(r.p.kind!=='talent'&&r.p.grp) o[r.p.grp]=1; }); return Object.keys(o).sort(); }
function pkSorted(list){ return list.map(function(r,i){ return {r:r,k:r.p.ord!=null?+r.p.ord:100000+i}; }).sort(function(a,b){ return a.k-b.k; }).map(function(x){ return x.r; }); }
function pkSiblings(p){ if(p.kind==='talent') return pkSorted(pickRefs().filter(function(r){ return !r.trad&&r.p.kind==='talent'&&!isBase(r.p)&&String(r.p.sphere||'').trim()===String(p.sphere||'').trim(); }));
  return pkSorted(pickRefs().filter(function(r){ return !r.trad&&r.p.kind!=='talent'&&(r.p.kind||'feat')===(p.kind||'feat')&&String(r.p.grp||'')===String(p.grp||''); })); }
function pickSum(r,talent){ var p=r.p, n=linkedMods(p.name), tags=[];
  if(r.trad) tags.push('<span class="tag gold">'+esc(TRADK[r.trad])+' tradition · '+(talent&&tradPays(ch,r.trad)&&roleOf(p)!=='bonus'?'bonus magic talent':'free')+'</span>');
  else { if(talent&&roleOf(p)!=='talent') tags.push('<span class="tag gold">'+esc((ROLES.filter(function(o){ return o[0]===roleOf(p); })[0]||['',''])[1])+'</span>'); if(r.lvl) tags.push('<span class="tag">Level '+r.lvl+'</span>'); }
  if(talent&&isTemp(ch,p)){ var ts=tempSrc(ch,p.temp); tags.push('<span class="tag'+(ts.on===false?'':' gold')+'">Temporary: '+esc(ts.name||'source')+(ts.on===false?' (off)':'')+'</span>'); }
  if(talent&&p.tkind) tags.push('<span class="tag">'+esc((TKINDS.filter(function(k){ return k[0]===p.tkind; })[0]||['',p.tkind])[1])+'</span>');
  if(talent&&ch.rules.advLimit&&!isBase(p)&&advOf(p)) tags.push('<span class="tag gold" title="'+(advOf(p)==='marked'?'Marked advanced in its editor':'Listed as '+wkKindName(advWikiKind(p))+' on the wiki')+' (counts toward the advanced talent limit)">'+(advOf(p)==='marked'?'Advanced':wkKindName(advWikiKind(p)))+'</span>');
  if((p.subs||[]).length) tags.push('<span class="tag">'+plural(p.subs.length,'choice')+'</span>');
  if(n) tags.push('<span class="tag">'+plural(n,'modifier')+'</span>');
  return '<span class="nm"'+(tempOn(ch,p)?'':' style="opacity:.55"')+'>'+esc(p.name||'(unnamed)')+(pN(p)>1?' <b>×'+pN(p)+'</b>':'')+'</span>'+tags.join('')+'<span class="snip">'+esc(snip(p.notes))+'</span>'; }
function pickForm(r,talent){
  var p=r.p, base=r.where+'.'+r.i+'.', n=linkedMods(p.name);
  if(r.trad){ var tl=TRADK[r.trad]+' tradition'+(tradName(ch,r.trad)?': '+tradName(ch,r.trad):'');
    return '<div class="edit"><div class="row" style="margin:0 0 4px"><span class="tag gold">'+esc(tl)+' · free</span><span class="spacer"></span><button class="link" data-tab="trad">Open Traditions</button></div>'+(talent?wkBox(p,r.where+'.'+r.i,'talent'):'')+'<div class="fields">'+
      '<label class="fld wide"><span>Name</span><input type="text" data-f="'+base+'name" value="'+esc(p.name)+'"></label>'+
      (talent?'<label class="fld"><span>Sphere</span><input type="text" data-f="'+base+'sphere" value="'+esc(p.sphere||'')+'" list="spheresList" style="width:10rem"></label>'+fS(base+'tkind','Type',TKINDS)
       :fS(base+'kind','Kind',GKINDS))+(isBase(p)?'':fN(base+'n','Times taken',' min="1" max="50" placeholder="1" style="width:5rem"'))+'</div>'+notesBox(base+'notes',p.notes)+
      '<div class="row" style="margin-bottom:0"><span class="note">'+(n?plural(n,'modifier')+' named after it':'No modifiers: text only')+'</span><span class="spacer"></span><button class="mini" data-a="pickMod" data-name="'+esc(p.name)+'">+ Modifier</button><button class="mini danger" data-a="delPick" data-w="'+r.where+'" data-i="'+r.i+'" aria-label="Remove '+esc(p.name)+'">Remove</button></div></div>'; }
  return '<div class="edit">'+(talent&&!isBase(p)?wkBox(p,r.where+'.'+r.i,'talent'):'')+(!talent&&p.kind==='feature'?cwBox(p,r.lvl,r.where+'.'+r.i):'')+'<div class="fields">'+
    '<label class="fld wide"><span>Name</span><input type="text" data-f="'+base+'name" value="'+esc(p.name)+'"></label>'+
    (talent?'<label class="fld"><span>Sphere</span><input type="text" data-f="'+base+'sphere" value="'+esc(p.sphere||'')+'" list="spheresList" style="width:10rem"></label>'+
      '<label class="fld"><span>Type</span><select data-f="'+base+'tkind">'+TKINDS.map(function(k){return '<option value="'+k[0]+'"'+((p.tkind||'')===k[0]?' selected':'')+'>'+k[1]+'</option>';}).join('')+(p.tkind?'':'<option value="" selected>—</option>')+'</select></label>'+
      '<label class="fld"><span>Counts as</span><select data-f="'+base+'role">'+ROLES.map(function(o){return '<option value="'+o[0]+'"'+(roleOf(p)===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+tempSel(base,p)
     :'<label class="fld"><span>Kind</span><select data-f="'+base+'kind">'+KINDS.map(function(k){return '<option value="'+k[0]+'"'+((p.kind||'feat')===k[0]?' selected':'')+'>'+k[1]+'</option>';}).join('')+'</select></label>')+
    '<label class="fld"><span>Taken at</span><select data-pmove="'+r.where+'|'+r.i+'">'+lvlOpts(r.lvl)+'</select></label>'+(talent&&isBase(p)?'':fN(base+'n','Times taken',' min="1" max="50" placeholder="1" style="width:5rem"'))+
    (talent&&!isBase(p)&&ch.rules.advLimit?'<label class="fld"><span>Advanced talent</span><select data-f="'+base+'adv">'+[['','Auto (wiki: '+(advWikiKind(p)===null?'checking…':advKind(advWikiKind(p))?wkKindName(advWikiKind(p)).toLowerCase():'no')+')'],['yes','Yes'],['no','No']].map(function(o){ return '<option value="'+o[0]+'"'+((p.adv||'')===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></label>':'')+(talent?'':'<label class="fld"><span>Heading (your own grouping)</span><input type="text" data-f="'+base+'grp" value="'+esc(p.grp||'')+'" list="pkHeads" placeholder="e.g. Campaign boons" style="width:12rem"></label>')+'</div>'+
    notesBox(base+'notes',p.notes)+
    ((p.kind==='feature'||p.kind==='racial')&&!talent?subsBlock(r)+(function(){ var others=featureRefs().filter(function(o){ return !(o.where===r.where&&o.i===r.i); }); return others.length?'<div class="row" style="margin:8px 0 0"><label class="fld"><span>Put this under another feature</span><select data-fmove="'+r.where+'|'+r.i+'"><option value="">—</option>'+others.map(function(o){ return '<option value="'+esc(o.where+'|'+o.i)+'">'+esc(o.p.name||'(unnamed)')+'</option>'; }).join('')+'</select></label></div>':''; })():'')+
    '<div class="row" style="margin-bottom:0"><span class="note">'+(n?plural(n,'modifier')+' named after it':'No modifiers: text only')+'</span><span class="spacer"></span><button class="mini" data-a="pickMod" data-name="'+esc(p.name)+'">+ Modifier</button><button class="mini danger" data-a="delPick" data-w="'+r.where+'" data-i="'+r.i+'" aria-label="Remove '+esc(p.name)+'">Remove</button></div></div>';
}
/* ---------- base ability library (wiki text) ---------- */
var BASELIB=libData('baseLib',{});
function libFor(sphere){ var k=String(sphere||'').trim().toLowerCase().replace(/\s+sphere$/,''); return BASELIB[k]||null; }
function libText(sphere,name){ var L=libFor(sphere); if(!L) return ''; var n=String(name||'').trim().toLowerCase(), m=L.a.filter(function(a){ var x=a[0].toLowerCase(); return x===n||x.replace(/\s*\(package\)$/,'')===n.replace(/\s*\(package\)$/,''); })[0]; return m?m[1]:''; }
function abilList(p){ return (p.abilities||[]).map(function(a){ return typeof a==='string'?{name:a,text:''}:a; }); }
/* just enough markdown for wiki text: paragraphs, lists, tables, bold, italics */
function mdLite(t){
  var inl=function(x){ return esc(x).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])_([^_]+)_/g,'$1<i>$2</i>'); };
  return String(t||'').split(/\n{2,}/).map(function(b){ var ls=b.split('\n').filter(function(l){return l.trim();}); if(!ls.length) return '';
    if(ls.every(function(l){return /^\s*\|/.test(l);})){ var rows=ls.filter(function(l){ return !/^\s*\|[\s|:-]+\|\s*$/.test(l); }).map(function(l){ return l.trim().replace(/^\||\|$/g,'').split('|'); });
      return '<div class="table-wrap"><table>'+rows.map(function(r,i){ return '<tr>'+r.map(function(c){ return (i?'<td>':'<th>')+inl(c.trim())+(i?'</td>':'</th>'); }).join('')+'</tr>'; }).join('')+'</table></div>'; }
    if(ls.every(function(l){return /^\s*\d+[.)]\s+/.test(l);})) return '<ol style="margin:6px 0;padding-left:22px">'+ls.map(function(l){ return '<li>'+inl(l.replace(/^\s*\d+[.)]\s+/,''))+'</li>'; }).join('')+'</ol>';
    if(ls.every(function(l){return /^\s*[-*]\s+/.test(l);})) return '<ul style="margin:6px 0;padding-left:20px">'+ls.map(function(l){ return '<li>'+inl(l.replace(/^\s*[-*]\s+/,''))+'</li>'; }).join('')+'</ul>';
    if(/^#{1,6}\s/.test(ls[0])) return '<p><b>'+inl(ls[0].replace(/^#+\s*/,''))+'</b></p>'+(ls.length>1?'<p>'+inl(ls.slice(1).join(' '))+'</p>':'');
    return '<p>'+inl(ls.join(' '))+'</p>'; }).join('');
}
/* ---------- talent and drawback descriptions from the wiki (2026-11-06) ----------
   tools/build-talents.py writes talents/<sphere>.json, talents/drawbacks.json and talents/index.json from the wiki bundle.
   Nothing loads until a row with a description opens; each file is fetched once per visit. A downloaded copy (file://)
   fetches them from the website (firebase.json sends a CORS header for talents/); offline it shows a wiki link.
   A pick can be linked by hand to another entry: p.ref = {s: file, n: normalized name, k: sphere (drawbacks only)}. */
var WK_SITE='https://spheres-character-sheet.web.app/talents/', WK_WIKI='https://spheresofpower.wikidot.com/';
var WK={f:{},cb:{}};
function wkBase(){ return /^https?:$/.test(location.protocol)?'talents/':WK_SITE; }
/* the same as norm() and slug() in tools/build-talents.py */
function wkNorm(s){ return String(s||'').normalize('NFKD').replace(/’/g,"'").toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/[^a-z0-9]/g,''); }
function wkSlug(s){ return String(s||'').toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/\bsphere\b/g,' ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''); }
function wkState(file){ var v=WK.f[file]; return v===undefined?'none':v==='loading'||v==='err'?v:'ok'; }
function wkGet(file,cb){ var st=wkState(file); if(st==='ok'||st==='err'){ if(cb) cb(st); return; } if(cb) (WK.cb[file]=WK.cb[file]||[]).push(cb); if(st==='loading') return; WK.f[file]='loading';
  var done=function(v){ WK.f[file]=v; var cs=WK.cb[file]||[]; delete WK.cb[file]; cs.forEach(function(f){ try{ f(wkState(file)); }catch(e){} }); if(ch) paintSoon(); };
  try{ fetch(wkBase()+encodeURIComponent(file)+'.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||typeof d!=='object') throw new Error('bad file');
      if(file==='index'){ d._n=(d.names||[]).map(function(x){ return wkNorm(x[0]); }); }
      else if(file==='drawbacks'){ d._n=(d.d||[]).map(function(x){ return wkNorm(x[0]); }); }
      else d._n=(d.t||[]).map(function(x){ return wkNorm(x[0]); });
      done(d); },function(){ done('err'); }); }catch(e){ WK.f[file]='err'; } }
/* class features from the wiki (2026-11-12): tools/build-classes.py writes classes/<slug>.json, one per Spheres class:
   {n, p: wiki page, f: [[feature, text, [[choice, text, group]...]]...], lv: {"1": [[table entry, feature index or -1, choice index?]...]}}.
   A class links to its file by k.wiki: '' = by its name (a renamed archetype "Striker (Brawler)" still finds Striker), '-' = none. */
var CW_SITE='https://spheres-character-sheet.web.app/classes/', CW={f:{},cb:{}};
function clsSlug(n){ return String(n||'').toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''); }
/* classes that aren't Spheres classes but have a file for their "Sphere X" conversion archetypes (tools/build-classes.py, "pz"; tests/talents-check.js keeps this list in step) */
var CW_PZ=['alchemist','antipaladin','arcanist','bard','bloodrager','cleric','demoniac','diabolist','druid','exalted','hunter','inquisitor','investigator','magus','medium','mesmerist','mystery-cultist','oracle','paladin','psion','ranger','shaman','skald','sorcerer','summoner','warpriest','wilder','witch','wizard'];
/* class presets (2026-11-12, owner): spheres a class uses its class level as caster level for (scl), spheres it gets free at
   1st level as a base sphere (bs), and a sphere it must take as its 1st-level talent (rs, Necros). On the class: null = from
   the class list by name (classes made before), '' = none, else sphere names separated by commas (editable on the Build tab). */
function clsPre(k,f){ var v=k?k[f]:null; if(typeof v!=='string'){ var s0=clsSlug(k&&k.name), e=CLASSLIB.filter(function(x){ return x.c==='Spheres'&&clsSlug(x.n)===s0; })[0]; v=e&&e[f]||''; }
  return v.split(',').map(function(x){ return x.trim(); }).filter(Boolean); }
/* "uses his class level as his caster level with the X sphere; this stacks normally with caster levels from other sources":
   that sphere gets the rest of the class level on top of the class's usual share (a mid-caster 8: +2) */
function presetMods(c0){ var out=[], cc=classCounts(c0);
  /* a caster level of 0 counts as 1 for casters (clEff): the class level stacks on the 0, not on that 1 (a Wraith 1's path sphere is CL 1) */
  var raw=0; Object.keys(cc).forEach(function(id){ var k=(c0.classes||{})[id]; if(k&&/^(high|mid|low)$/.test(k.cast)) raw+=clFor(k.cast,cc[id]); });
  Object.keys(cc).forEach(function(id){ var k=(c0.classes||{})[id], n=cc[id]; if(!k||!n) return; var add=n-(/^(high|mid|low)$/.test(k.cast)?clFor(k.cast,n):0)-(raw===0&&/^(high|mid|low)$/.test(k.cast)?1:0); if(add<=0) return;
    clsPre(k,'scl').forEach(function(sp){ out.push({id:'pre-'+id+'-'+slug(sp),src:(k.name||'Class')+': class level as '+sp+' caster level',target:'cl.sphere.'+slug(sp),val:String(add),type:'untyped',when:'always',group:''}); }); });
  return out; }
function clsWiki(k){ if(!k||k.wiki==='-') return ''; if(k.wiki) return k.wiki; var s=clsSlug(k.name); return CW_PZ.indexOf(s)>=0||CLASSLIB.some(function(e){ return e.c==='Spheres'&&clsSlug(e.n)===s; })?s:''; }
/* the archetypes chosen for class k that its file has: [[name, page, features]...] */
function cwArchs(d,k){ var on=((k&&k.arch)||[]).map(wkNorm); return d&&d.a?d.a.filter(function(a){ return on.indexOf(wkNorm(a[0]))>=0; }):[]; }
/* an archetype feature by name (chosen archetypes first, then any of the file's): {a: archetype, x: feature} */
function cwArchFind(d,k,name){ if(!d||!d.a) return null; var n=wkNorm(name), pick=function(list){ for(var i=0;i<list.length;i++){ for(var j=0;j<list[i][2].length;j++){ if(wkNorm(list[i][2][j][0])===n) return {a:list[i],x:list[i][2][j]}; } } return null; };
  return pick(cwArchs(d,k))||pick(d.a); }
/* features from the class table at class level n, as rows (level up, mass level-up, the retrain preview): new features, a
   choice row for a feature with a list, an empty Bonus feat row; features you have already only "improve" (listed, no row).
   Archetypes (2026-11-12): a feature they replace is left out; one they alter is swapped for the archetype's version at that
   level (owner's call), keeping its choice row if it has a list; the archetypes' own features come at their levels. */
function cwPrefill(d,n,have,k){ var out={xr:[],fr:[],info:[]}, hv=have.map(wkNorm), cap=function(t){ return t.charAt(0).toUpperCase()+t.slice(1); };
  var had=function(nm){ return hv.indexOf(wkNorm(nm))>=0||out.xr.some(function(r){ return !r.under&&wkNorm(r.name)===wkNorm(nm); }); };
  ((d.lv||{})[String(n)]||[]).forEach(function(e){ var t=String(e[0]||''), f=e[1]>=0?d.f[e[1]]:null, nm=f?cwName(f[0]):'', ah=f?cwArchHit(d,k,e[1],n):null;
    if(ah&&ah.how==='r'){ out.info.push([t,'replaced by '+ah.by[0]+': '+cwName(ah.x[0])]); return; }
    if(f&&!ah) cwArchParts(d,k,e[1]).forEach(function(q){ out.info.push([t,'part changed by '+q.by[0]+': '+q.w+' → '+cwName(q.x[0])]); });
    if(ah){ var an=cwName(ah.x[0]);
      if(had(an)) out.info.push([t,'altered by '+ah.by[0]+': now part of '+an]);
      else { out.xr.push({name:an,under:'',notes:'',mods:[],auto:1}); out.info.push([t,'altered by '+ah.by[0]+': now '+an]); }
      if((f[2]||[]).length) out.xr.push({name:'',under:nm,notes:'',mods:[],auto:1});
      return; }
    if(f&&d.paths&&e[1]===d.paths.f){ var chP=(k&&k.paths)||[];
      if(had(nm)&&chP.length>=d.paths.n){ out.info.push([t,'your '+(d.paths.n>1?'paths':'path')+': '+chP.join(', ')]); return; }
      if(!had(nm)) out.xr.push({name:nm,under:'',notes:'',mods:[],auto:1});
      for(var q=0;q<d.paths.n;q++) out.xr.push({name:chP[q]||'',under:nm,notes:'',mods:[],auto:1}); out.info.push([t,'choose '+(d.paths.n>1?d.paths.n+' paths':'a path')+' from its list']); return; }
    /* a table entry for a path's part ("path benefit", "path mastery", "path secrets"): it's filed under each path, not its own row */
    if(d.paths&&!f&&(/^path\s+(grand\s+)?secrets?$/i.test(t)||d.paths.p.some(function(x){ return (x.parts||[]).some(function(q){ return wkNorm(q[0])===wkNorm(t); }); }))){ out.info.push([t,/secret/i.test(t)?'your paths’ secrets join the Secret choices':'filed under each of your paths']); return; }
    if(/^bonus\s+(\w+\s+)?talents?\b/i.test(t)){ out.info.push([t,'counted with your talents']); return; }
    if(/^bonus\s+(\w+\s+)?feats?\b/i.test(t)){ out.fr.push({name:'',kind:'bonus',notes:'',mods:[],ph:cap(t)+' ('+d.n+')'}); out.info.push([t,'a Bonus feat row']); return; }
    if(!f){ if(!had(t)) out.xr.push({name:cap(t),under:'',notes:'',mods:[],auto:1}); out.info.push([t,'not on the wiki page as its own feature']); return; }
    if(e.length>2&&f[2][e[2]]){ if(!had(nm)) out.xr.push({name:nm,under:'',notes:'',mods:[],auto:1}); out.xr.push({name:cwName(f[2][e[2]][0]),under:nm,notes:'',mods:[],auto:1}); out.info.push([t,'']); return; }
    if((f[2]||[]).length){ if(!had(nm)) out.xr.push({name:nm,under:'',notes:'',mods:[],auto:1}); out.xr.push({name:'',under:nm,notes:'',mods:[],auto:1}); out.info.push([t,'pick one from its list']); return; }
    if(had(nm)){ out.info.push([t,'you have it: it improves']); return; }
    out.xr.push({name:nm,under:'',notes:'',mods:[],auto:1}); out.info.push([t,'']); });
  cwPathsOf(d,k).forEach(function(x){ var pts=(x.parts||[]).filter(function(q){ return q[2]===n; }); if(!pts.length) return;
    if(!had(x.n)) out.xr.push({name:x.n,under:'',notes:'',mods:[],auto:1});
    pts.forEach(function(q){ out.xr.push({name:q[0],under:x.n,notes:'',mods:[],auto:1}); out.info.push([x.n+': '+q[0],'from your path']); }); });
  cwArchs(d,k).forEach(function(a){ a[2].forEach(function(x){ if(x[2]!==n||cwStatFeat(a,x)) return; var nm=cwName(x[0]);
    if(had(nm)) return; out.xr.push({name:nm,under:'',notes:'',mods:[],auto:1}); out.info.push([nm,'from '+a[0]]); }); });
  return out; }
/* retraining an archetype at a higher level (2026-11-12, owner): the class's features as the old and the new archetypes give
   them, level by level (cwPrefill), and what that changes on the character: features to remove (and where their choices go),
   features to add at the level they come, modifiers named after removed features, and "replaces" lines that couldn't be
   matched. null when there is nothing to work out (no levels in the class, or its wiki file isn't loaded). */
/* what archetypes change in a class's numbers (2026-11-12, owner): a[3] = {g: good saves, bab, hd, sk: ranks, ca/cr: class skills
   added/removed, cs: the whole list, trade: a trade tradition replaces the class skills}. The class keeps its values from
   before (k.archBase) so unticking puts them back. */
/* an archetype feature that only states a number the sheet applies itself ("Saving Throws", "Hit Dice", "Class Skills"…):
   not a feature row, not a "check by hand" line, when the build script read its value */
function cwStatFeat(a,x){ var st=a[3]||{}, n=String(x[0]||'').toLowerCase().trim();
  return /^saving throws?$/.test(n)&&!!st.g||/^base attack/.test(n)&&!!st.bab||/^hit di/.test(n)&&!!st.hd||/^skill ranks/.test(n)&&!!st.sk||/^class skills?$/.test(n)&&!!(st.cs||st.ca||st.cr)||/^trade tradition$/.test(n)&&!!st.trade&&false; }
function archBaseOf(k){ var b=k.archBase?JSON.parse(JSON.stringify(k.archBase)):{good:(k.good||[]).slice(),bab:k.bab,hd:n0(k.hd,8),skills:n0(k.skills),classSkills:(k.classSkills||[]).slice()}; if(!own(CASTP,b.cast)) b.cast=own(CASTP,k.cast)?k.cast:'none'; return b; }
function archEff(base,archs){ var e=JSON.parse(JSON.stringify(base)); e.trade=[];
  archs.forEach(function(a){ var st=a[3]||{}, tc=sphCastOf(a[0]); if(tc&&e.cast==='none') e.cast=tc; /* a "Sphere X" conversion on a class with no casting */ if(st.g) e.good=st.g.slice(); if(st.bab) e.bab=st.bab; if(st.hd) e.hd=st.hd; if(st.sk) e.skills=st.sk; if(st.cs) e.classSkills=st.cs.slice();
    (st.ca||[]).forEach(function(x){ if(e.classSkills.indexOf(x)<0) e.classSkills.push(x); }); e.classSkills=e.classSkills.filter(function(x){ return (st.cr||[]).indexOf(x)<0; }); if(st.trade) e.trade.push(a[0]); });
  return e; }
/* the lines that change: the class as it is now against what the archetypes make it */
function archStatLines(k,e){ var L0=[], sv=function(g){ return g.length?g.map(function(x){ return ({fort:'Fort',ref:'Ref',will:'Will'})[x]; }).join(', '):'none'; }, skn=function(x){ return ((SKN[x]||[])[1])||x; };
  var g0=(k.good||[]).slice().sort().join(), g1=e.good.slice().sort().join(); if(g0!==g1) L0.push(['Good saves',sv(k.good||[]),sv(e.good)]);
  if(k.bab!==e.bab) L0.push(['Base attack',BABP[k.bab]?BABP[k.bab][1]:k.bab,BABP[e.bab]?BABP[e.bab][1]:e.bab]);
  if(n0(k.hd,8)!==n0(e.hd,8)) L0.push(['Hit die','d'+n0(k.hd,8),'d'+n0(e.hd,8)]);
  if(own(CASTP,e.cast)&&(k.cast||'none')!==e.cast) L0.push(['Casting',CASTP[k.cast]||CASTP.none,CASTP[e.cast]]);
  if(n0(k.skills)!==n0(e.skills)) L0.push(['Skill ranks per level',n0(k.skills)+' + Int',n0(e.skills)+' + Int']);
  var cs0=k.classSkills||[], plus=e.classSkills.filter(function(x){ return cs0.indexOf(x)<0; }), minus=cs0.filter(function(x){ return e.classSkills.indexOf(x)<0; });
  if(plus.length||minus.length) L0.push(['Class skills','',(plus.length?'+ '+plus.map(skn).join(', '):'')+(plus.length&&minus.length?'; ':'')+(minus.length?'− '+minus.map(skn).join(', '):'')]);
  return L0; }
function archSwapPlan(id,newArch){ var k=ch.classes[id], d=k?cwOf(k):null; if(!d) return null;
  var lvIdx=[]; ch.levels.forEach(function(l,i){ if(l.cls===id) lvIdx.push(i); });
  var kN=Object.assign({},k,{arch:newArch.slice()}), base=archBaseOf(k), eff=archEff(base,cwArchs(d,kN)), stat=archStatLines(k,eff);
  if(!lvIdx.length&&!stat.length&&!eff.trade.length) return null;
  var kOld=JSON.parse(JSON.stringify(k)), kNew=Object.assign({},kOld,{arch:newArch.slice()});
  var exp=function(kk){ var have=[], out={}; lvIdx.forEach(function(li,j){ cwPrefill(d,j+1,have,kk).xr.forEach(function(r){ if(r.under||!r.name) return; var key=wkNorm(r.name); if(!out[key]){ out[key]={name:r.name,n:j+1,li:li}; have.push(r.name); } }); }); return out; };
  var A=exp(kOld), B=exp(kNew);
  var findPick=function(nm){ var w=wkNorm(nm); for(var j=0;j<lvIdx.length;j++){ var ps=ch.levels[lvIdx[j]].picks||[]; for(var q=0;q<ps.length;q++){ if(ps[q].kind==='feature'&&wkNorm(ps[q].name)===w) return {li:lvIdx[j],p:ps[q]}; } }
    var ex=(ch.extraPicks||[]).filter(function(q){ return q.kind==='feature'&&wkNorm(q.name)===w; })[0]; return ex?{li:-1,p:ex}:null; };
  var rem=[], add=[];
  Object.keys(A).forEach(function(key){ if(B[key]) return; var h=findPick(A[key].name); if(h) rem.push({name:h.p.name,li:h.li,p:h.p,n:A[key].n}); });
  Object.keys(B).forEach(function(key){ if(A[key]||findPick(B[key].name)) return; add.push(B[key]); });
  /* a removed feature's choices go to what takes its place: the new archetype's version, or (unticking) the base feature back */
  var bi=function(nm){ var w=wkNorm(nm); for(var i=0;i<d._n.length;i++){ if(d._n[i]===w) return i; } return -1; };
  rem.forEach(function(r){ r.to=''; var b0=bi(r.name);
    if(b0>=0) cwArchs(d,kNew).forEach(function(a){ a[2].forEach(function(x){ if(!r.to&&(x[3]||[]).some(function(z){ return z[0]===b0; })) r.to=cwName(x[0]); }); });
    else cwArchs(d,kOld).forEach(function(a){ a[2].forEach(function(x){ if(!r.to&&wkNorm(x[0])===wkNorm(r.name)&&(x[3]||[]).length) r.to=cwName(d.f[x[3][0][0]][0]); }); }); });
  var mods=(ch.mods||[]).map(function(m,i){ return {m:m,i:i}; }).filter(function(o){ return rem.some(function(r){ return o.m.src&&wkNorm(o.m.src)===wkNorm(r.name); }); });
  var onNew=cwArchs(d,kNew).filter(function(a){ return !cwArchs(d,kOld).some(function(b){ return b[0]===a[0]; }); });
  var unmatched=[]; onNew.forEach(function(a){ a[2].forEach(function(x){ if(x[6]?x[6].length:(x[4]&&!(x[3]||[]).length&&!cwStatFeat(a,x))) unmatched.push(a[0]+', '+cwName(x[0])+': '+(x[6]?'couldn’t match '+x[6].join(', '):x[4])); (x[7]||[]).forEach(function(c){ var f0=d.f[c[0]]; if(f0) unmatched.push(a[0]+', '+cwName(x[0])+': '+(c[2]==='r'?'replaces':'changes')+' “'+c[1]+'”, part of '+cwName(f0[0])+' (the feature stays; read what changes)'); }); }); });
  /* stat lines the build script couldn't read, for the new archetypes */
  onNew.forEach(function(a){ ((a[3]||{}).chk||[]).forEach(function(x){ unmatched.push(a[0]+', '+x); }); });
  return {d:d,k:k,rem:rem,add:add,mods:mods,unmatched:unmatched,oldA:(k.arch||[]).slice(),newA:newArch.slice(),levels:lvIdx.length,base:base,eff:eff,stat:stat}; }
function archSwapFlow(id,newArch){ var P=archSwapPlan(id,newArch); if(!P) return null;
  var cn=P.k.name, chg=P.rem.length||P.add.length||P.stat.length, lvOf=function(li){ return li<0?'no level':'level '+(li+1); };
  var html='<p><b>'+esc(cn)+'</b>: '+(P.oldA.length?esc(P.oldA.join(', ')):'no archetype')+' → <b>'+(P.newA.length?esc(P.newA.join(', ')):'no archetype')+'</b>.</p>'+
    (chg?'<p class="note">'+(P.levels?'What the class gives at the levels you have, with the new archetypes, compared with what you have now. ':'What the archetypes change in the class. ')+'Untick anything you want to keep as it is.</p>':'<p class="note">Your class features don’t change at the levels you have; the new archetypes apply from your next level up.</p>')+
    (P.stat.length?'<div class="opt" style="display:block"><span>Class changes</span><label class="ck" style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" name="st" checked><span>'+P.stat.map(function(x){ return '<b>'+esc(x[0])+':</b> '+(x[1]?esc(x[1])+' → ':'')+esc(x[2]); }).join('<br>')+'</span></label>'+
      (P.stat.some(function(x){ return x[0]==='Hit die'; })&&ch.levels.some(function(l){ return l.cls===id&&n0(l.hp); })?'<p class="note" style="margin:2px 0">Hit points you rolled stay as rolled; the ones worked out from the die change with it.</p>':'')+
      '<p class="note" style="margin:2px 0">Unticking the archetype later puts the class’s own values back (edits you make to these fields in between are replaced).</p></div>':'')+
    (P.eff.trade.length?'<p class="note">'+esc(P.eff.trade.join(', '))+': a trade tradition replaces the class skills. Choose it on the Traditions tab: it sets your class skills there.</p>':'')+
    (P.rem.length?'<div class="opt" style="display:block"><span>Remove</span>'+P.rem.map(function(r,i){ var ns=(r.p.subs||[]).length; return '<label class="ck" style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" name="rm'+i+'" checked><span>'+esc(r.name)+' <span class="note">('+lvOf(r.li)+')'+
      (ns?' · its '+plural(ns,'choice')+(r.to?' move to '+esc(r.to):' are removed with it'):'')+'</span></span></label>'; }).join('')+'</div>':'')+
    (P.add.length?'<div class="opt" style="display:block"><span>Add</span>'+P.add.map(function(a,i){ return '<label class="ck" style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" name="ad'+i+'" checked><span>'+esc(a.name)+' <span class="note">('+lvOf(a.li)+', '+esc(cn)+' '+a.n+')</span></span></label>'; }).join('')+'</div>':'')+
    (P.mods.length?'<div class="opt" style="display:block"><span>Modifiers named after a removed feature</span>'+P.mods.map(function(o,i){ return '<label class="ck" style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" name="md'+i+'" checked><span>Remove '+esc(o.m.src)+' <span class="note">('+esc(TNAME[o.m.target]||o.m.target)+' '+esc(String(o.m.val))+')</span></span></label>'; }).join('')+'</div>':'')+
    (P.unmatched.length?'<p class="note warn">Check these by hand (the sheet couldn’t match what they replace): '+esc(P.unmatched.join(' · '))+'</p>':'')+
    '<p class="note">Resources, toggles and notes you made yourself aren’t touched; look them over afterwards.</p>';
  return modal({title:P.levels?'Retrain Archetype':'Archetype',html:html,buttons:[{label:'Cancel',value:null},{label:'Only change the archetype',value:'only'},{label:chg?(P.levels?'Swap features':'Apply'):'Change the archetype',value:'ok',primary:true}],
    read:function(root){ var f=rd(root); P.stOn=f.c('st'); P.rmOn=P.rem.map(function(r,i){ return f.c('rm'+i); }); P.adOn=P.add.map(function(a,i){ return f.c('ad'+i); }); P.mdOn=P.mods.map(function(o,i){ return f.c('md'+i); }); return 1; }})
    .then(function(r){ if(!r||!r.value) return null;
      return function(){ var k=ch.classes[id]; k.arch=P.newA.slice();
        /* the class's numbers: the archetypes' values, the class's own kept to put back (or put back when no archetype is left) */
        var statTxt='';
        if(r.value!=='only'&&P.stat.length&&P.stOn){ k.good=P.eff.good.slice(); k.bab=P.eff.bab; k.hd=P.eff.hd; k.skills=P.eff.skills; k.classSkills=P.eff.classSkills.slice();
          if(own(CASTP,P.eff.cast)){ k.cast=P.eff.cast; if(k.cast!=='none'&&!ch.resources.some(function(r){return r.max==='spmax';})) ch.resources.push({id:'r'+uidG().slice(1),name:'Spell points',max:'spmax',cur:0,reset:'long'}); }
          if(P.newA.length) k.archBase=P.base; else delete k.archBase; statTxt=' · '+P.stat.map(function(x){ return x[0].toLowerCase()+' '+x[2]; }).join(', '); }
        if(r.value==='only'){ log('Archetype changed: '+cn+' → '+(P.newA.join(', ')||'none')+' (features left as they were).'); return; }
        ensureIds(ch); if(histT){ clearTimeout(histT); histT=null; } if(!ch.histSnap) histSync(ch);
        var gone=[], came=[], moved={};
        P.rem.forEach(function(x,i){ if(!P.rmOn[i]) return; var list=x.li<0?ch.extraPicks:ch.levels[x.li].picks, at=list.indexOf(x.p); if(at<0) return; list.splice(at,1); gone.push(x.name);
          if((x.p.subs||[]).length&&x.to) moved[wkNorm(x.to)]=(moved[wkNorm(x.to)]||[]).concat(x.p.subs); });
        P.add.forEach(function(a,i){ if(!P.adOn[i]) return; var p={id:newId(),kind:'feature',name:a.name}; ch.levels[a.li].picks.push(p); came.push(a.name); });
        /* choices to their new feature (found on any level, else a new pick at the level the old one was) */
        Object.keys(moved).forEach(function(w){ var tgt=null; ch.levels.forEach(function(l){ (l.picks||[]).forEach(function(q){ if(!tgt&&q.kind==='feature'&&wkNorm(q.name)===w) tgt=q; }); });
          if(!tgt){ var src=P.rem.filter(function(x){ return wkNorm(x.to)===w; })[0]; tgt={id:newId(),kind:'feature',name:src.to}; (src.li<0?ch.extraPicks:ch.levels[src.li].picks).push(tgt); came.push(src.to); }
          tgt.subs=(tgt.subs||[]).concat(moved[w]); });
        var dropM=P.mods.filter(function(o,i){ return P.mdOn[i]; }).map(function(o){ return o.m; }); ch.mods=(ch.mods||[]).filter(function(m){ return dropM.indexOf(m)<0; });
        /* one history line for the retrain, not an added/removed line per feature */
        var nowK=histKeys(ch), snap=ch.histSnap; Object.keys(nowK).forEach(function(k2){ if(!snap[k2]&&/^p:/.test(k2)) snap[k2]=nowK[k2]; }); Object.keys(snap).forEach(function(k2){ if(!nowK[k2]&&(/^p:/.test(k2)||/^m:/.test(k2))) delete snap[k2]; }); histSync(ch);
        histPush(ch,{t:'retrain',text:cn+': '+(P.oldA.join(', ')||'no archetype')+' → '+(P.newA.join(', ')||'no archetype')+(gone.length?' · removed '+gone.join(', '):'')+(came.length?' · added '+came.join(', '):'')+statTxt});
        log('Retrained '+cn+': '+(P.newA.join(', ')||'no archetype')+'.'); UI.toast='Retrained '+cn+(gone.length||came.length?': '+[gone.length?plural(gone.length,'feature')+' removed':'',came.length?plural(came.length,'feature')+' added':''].filter(Boolean).join(', '):'')+'.'; }; }); }
/* two archetypes of one class can't both replace or alter the same base feature (2026-11-12, owner's rule). Levels count:
   "the striker art gained at 2nd level" and "… at 5th level" are different instances; a whole feature (level 0) overlaps any.
   Returns the base feature they both touch, or ''. Only what was matched by name can be checked (the rest of a page's
   "replaces …" sentences are shown, not checked). */
function cwArchClash(d,a,b){ var t=function(x){ var o=[]; x[2].forEach(function(f){ (f[3]||[]).forEach(function(r){ o.push(r); }); }); return o; }, A=t(a), B=t(b);
  for(var i=0;i<A.length;i++){ for(var j=0;j<B.length;j++){ if(A[i][0]===B[j][0]&&(!A[i][1]||!B[j][1]||A[i][1]===B[j][1])) return cwName(d.f[A[i][0]][0]).replace(/\s*\((Ex|Su|Sp)\)$/,'')+(A[i][1]&&A[i][1]===B[j][1]?' at '+A[i][1]:''); } }
  var CA=[], CB=[]; a[2].forEach(function(x){ (x[5]||[]).forEach(function(c){ CA.push(c); }); }); b[2].forEach(function(x){ (x[5]||[]).forEach(function(c){ CB.push(c); }); });
  for(i=0;i<CA.length;i++){ for(j=0;j<CB.length;j++){ if(CA[i][0]===CB[j][0]&&CA[i][1]===CB[j][1]) return cwName((d.f[CA[i][0]][2][CA[i][1]]||[''])[0]); } }
  var PA=[], PB=[]; a[2].forEach(function(x){ (x[7]||[]).forEach(function(c){ PA.push(c); }); }); b[2].forEach(function(x){ (x[7]||[]).forEach(function(c){ PB.push(c); }); });
  for(i=0;i<PA.length;i++){ for(j=0;j<PB.length;j++){ if(PA[i][0]===PB[j][0]&&wkNorm(PA[i][1])===wkNorm(PB[j][1])) return PA[i][1]+' ('+cwName(d.f[PA[i][0]][0]).replace(/\s*\((Ex|Su|Sp)\)$/,'')+')'; } }
  /* both rewrite the same number (adding or removing different class skills still combines) */
  var sa=a[3]||{}, sb=b[3]||{}, nm={g:'saving throws',bab:'base attack',hd:'hit die',sk:'skill ranks',cs:'class skills',trade:'class skills'};
  for(var key in nm){ if(sa[key]&&sb[key]) return nm[key]; }
  if((sa.cs&&(sb.ca||sb.cr))||(sb.cs&&(sa.ca||sa.cr))) return 'class skills';
  return ''; }
/* parts of base feature fi that the chosen archetypes change (named inside its text): [{by: archetype, x: its feature, w: words, how}] */
function cwArchParts(d,k,fi){ var out=[]; cwArchs(d,k).forEach(function(a){ a[2].forEach(function(x){ (x[7]||[]).forEach(function(r){ if(r[0]===fi) out.push({by:a,x:x,w:r[1],how:r[2]}); }); }); }); return out; }
/* what the chosen archetypes do to base feature fi at class level n (n 0 = at any level): {how: 'r'|'m', by: archetype, x: its feature} */
function cwArchHit(d,k,fi,n){ var out=null; cwArchs(d,k).forEach(function(a){ a[2].forEach(function(x){ (x[3]||[]).forEach(function(r){ if(r[0]===fi&&(!r[1]||!n||r[1]===n)&&(!out||r[2]==='r')) out={how:r[2],by:a,x:x}; }); }); }); return out; }
function cwState(sl){ var v=CW.f[sl]; return v===undefined?'none':v==='loading'||v==='err'?v:'ok'; }
function cwGet(sl,cb){ var st=cwState(sl); if(st==='ok'||st==='err'){ if(cb) cb(st); return; } if(cb) (CW.cb[sl]=CW.cb[sl]||[]).push(cb); if(st==='loading') return; CW.f[sl]='loading';
  var done=function(v){ CW.f[sl]=v; var cs=CW.cb[sl]||[]; delete CW.cb[sl]; cs.forEach(function(f){ try{ f(cwState(sl)); }catch(e){} }); };
  try{ fetch((/^https?:$/.test(location.protocol)?'classes/':CW_SITE)+encodeURIComponent(sl)+'.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(d){ if(!d||typeof d!=='object'||!Array.isArray(d.f)) throw new Error('bad file'); d._n=d.f.map(function(x){ return wkNorm(x[0]); }); done(d); },function(){ done('err'); }); }catch(e){ done('err'); } }
/* the loaded file of class k, or null; a promise that waits for it (or for its failure: then null) */
function cwOf(k){ var sl=clsWiki(k); return sl&&cwState(sl)==='ok'?CW.f[sl]:null; }
function cwLoad(k){ var sl=clsWiki(k); return sl?new Promise(function(res){ cwGet(sl,function(){ res(cwOf(k)); }); }):Promise.resolve(null); }
function cwName(f){ return String(f||'').replace(/\s*\[[^\]]*\]/g,'').trim(); }
/* the feature (and choice) of a class file by name: {f: index, o: choice index or -1} or null */
/* paths (2026-11-12, owner): Hedgewitch's two paths, Wraith's haunt path. d.paths = {f: the feature they're chosen under,
   n: how many, p: [{n, t, cs: class skills, sph: path sphere options, bs: bonus spheres, sec/gsec: extra secrets}]};
   k.paths = the chosen names, k.pathSph = {path: sphere} where a path offers a choice (Path of the Anima: Nature or Weather) */
function cwPathsOf(d,k){ var P=d&&d.paths; if(!P) return []; var on=((k&&k.paths)||[]).map(wkNorm); return P.p.filter(function(x){ return on.indexOf(wkNorm(x.n))>=0; }); }
/* a feature's choice list: the wiki's own, plus the paths under the path feature and the chosen paths' (grand) secrets */
function cwOpts(d,k,fi){ if(!d||fi==null||fi<0||!d.f[fi]) return []; var o=(d.f[fi][2]||[]).slice(), P=d.paths, nm=cwName(d.f[fi][0]).toLowerCase();
  if(P&&P.f===fi) o=o.concat(P.p.map(function(x){ return [x.n,x.t,'Path']; }));
  if(P&&k&&/secrets?$/.test(nm)){ var g=/grand/.test(nm); cwPathsOf(d,k).forEach(function(x){ (g?x.gsec:x.sec).forEach(function(q){ o.push([q[0],q[1],x.n]); }); }); }
  /* a choice your archetype replaces ("replaces the aid the dead option") is no longer offered */
  if(k&&(d.f[fi][2]||[]).length){ var gone={}; cwArchs(d,k).forEach(function(a){ a[2].forEach(function(x){ (x[5]||[]).forEach(function(c){ if(c[0]===fi&&c[2]==='r') gone[c[1]]=1; }); }); });
    if(Object.keys(gone).length){ var own=d.f[fi][2].length; o=o.filter(function(c,i){ return i>=own||!gone[i]; }); } }
  return o; }
/* a path by name ({n, t}), or one of its parts when "under" is the path ({n, t, lv}) */
function cwPathText(d,name,under){ var P=d&&d.paths; if(!P) return null; var find=function(nm){ return P.p.filter(function(x){ return wkNorm(x.n)===wkNorm(nm); })[0]; };
  if(!under){ var x=find(name); return x?{n:x.n,t:x.t}:null; }
  var y=find(under); if(!y) return null; var pt=(y.parts||[]).filter(function(q){ return wkNorm(q[0])===wkNorm(name); })[0]; return pt?{n:pt[0]+' ('+y.n+')',t:pt[1],lv:pt[2]}:null; }
/* what the chosen paths add to the class: class skills; a path sphere (Wraith: class level as its caster level, and a free
   base sphere); a bonus sphere from the path benefit (Hedgewitch's Astrology: Light) */
function pathEff(d,k,names,psph){ var kk=Object.assign({},k,{paths:names}), e={cs:[],scl:[],bs:[]};
  cwPathsOf(d,kk).forEach(function(x){ x.cs.forEach(function(c){ if(e.cs.indexOf(c)<0) e.cs.push(c); });
    var sp=x.sph.length?((psph||{})[x.n]&&x.sph.indexOf(psph[x.n])>=0?psph[x.n]:x.sph[0]):''; if(sp){ e.scl.push(sp); e.bs.push(sp); }
    x.bs.forEach(function(b){ if(e.bs.indexOf(b)<0) e.bs.push(b); }); });
  return e; }
/* change a class's paths on character c (also the future copy in the level-up dialog): undo what the old paths added, add the
   new paths' class skills and spheres, and the free base sphere picks at the class's first level. k.pathAdd remembers what was
   added: {cs, scl0, bs0 (the class's values before), pk (pick ids)} */
function applyPaths(c,id,names,psph,d){ var k=c.classes[id]; if(!k||!d||!d.paths) return [];
  var A=k.pathAdd||{cs:[],scl0:null,bs0:null,pk:[],fk:[]}, said=[];
  c.levels.forEach(function(l){ l.picks=(l.picks||[]).filter(function(p0){ var g=(A.fk||[]).indexOf(p0.id)>=0; if(g) said.push('− '+p0.name); return !g; }); });
  k.classSkills=(k.classSkills||[]).filter(function(x){ return A.cs.indexOf(x)<0; });
  if(k.pathAdd){ k.scl=A.scl0; k.bs=A.bs0; }
  c.levels.forEach(function(l){ l.picks=(l.picks||[]).filter(function(p0){ var gone=A.pk.indexOf(p0.id)>=0&&!c.levels.some(function(l2){ return (l2.picks||[]).some(function(q){ return q!==p0&&q.kind==='talent'&&String(q.sphere||'').toLowerCase()===String(p0.sphere||'').toLowerCase(); }); }); if(gone) said.push('− '+p0.name); return !gone; }); });
  k.paths=names.slice(); k.pathSph=Object.assign({},psph||{}); if(!names.length){ delete k.pathAdd; return said; }
  var e=pathEff(d,k,names,psph), nA={cs:[],scl0:typeof k.scl==='string'?k.scl:null,bs0:typeof k.bs==='string'?k.bs:null,pk:[],fk:[]};
  e.cs.forEach(function(x){ if(k.classSkills.indexOf(x)<0){ k.classSkills.push(x); nA.cs.push(x); } });
  var base=function(f){ return clsPre((function(){ var o=Object.assign({},k); o[f]=nA[f+'0']; return o; })(),f); };
  var scl=base('scl'), bs=base('bs'); e.scl.forEach(function(x){ if(scl.indexOf(x)<0) scl.push(x); }); e.bs.forEach(function(x){ if(bs.indexOf(x)<0) bs.push(x); });
  k.scl=scl.join(', '); k.bs=bs.join(', ');
  var first=-1; c.levels.forEach(function(l,i){ if(first<0&&l.cls===id) first=i; });
  if(first>=0){ var have=pickRefsOf(c).filter(function(q){ return q.kind==='talent'; }).map(function(q){ return String(q.sphere||'').toLowerCase(); });
    e.bs.forEach(function(sp){ if(have.indexOf(sp.toLowerCase())>=0) return; var pk={id:newId(),kind:'talent',name:sp+' sphere',sphere:sp,role:'basefree',abilities:[],tkind:sphereKind(sp)}; c.levels[first].picks.push(pk); nA.pk.push(pk.id); said.push('+ '+pk.name+' (free)'); }); }
  /* each chosen path is its own class feature at the class's first level, its parts (benefit, power, possessions…) filed
     under it at the levels they come, up to the class's level now */
  var lvIdx=[]; c.levels.forEach(function(l,i){ if(l.cls===id) lvIdx.push(i); });
  if(lvIdx.length) cwPathsOf(d,k).forEach(function(x){ var subs=(x.parts||[]).filter(function(q){ return q[2]<=lvIdx.length; }).map(function(q){ return {name:q[0],lvl:lvIdx[q[2]-1]+1,notes:''}; });
    var mine=pickRefsOf(c).filter(function(q){ return q.kind==='feature'&&wkNorm(q.name)===wkNorm(x.n); })[0];
    if(mine){ subs.forEach(function(sb){ if(!(mine.subs||[]).some(function(q){ return wkNorm(q.name)===wkNorm(sb.name); })) mine.subs=(mine.subs||[]).concat([sb]); }); return; }
    var fp={id:newId(),kind:'feature',name:x.n,subs:subs}; c.levels[lvIdx[0]].picks.push(fp); nA.fk.push(fp.id); said.push('+ '+x.n+(subs.length?' ('+subs.map(function(q){ return q.name; }).join(', ')+')':'')); });
  if(nA.cs.length) said.push('class skills + '+nA.cs.map(function(x){ return ((SKN[x]||[])[1])||x; }).join(', '));
  k.pathAdd=nA; return said; }
function cwFind(d,name,under,k){ if(!d) return null; var n=wkNorm(name), u=wkNorm(under), bare=function(x){ return x.replace(/(ex|su|sp)$/,''); };
  var fi=function(x){ x=bare(x); for(var i=0;i<d._n.length;i++){ if(d._n[i]===x||bare(d._n[i])===x) return i; } return -1; };
  if(u){ var j=fi(u); if(j<0) return null; var o=cwOpts(d,k,j).map(function(c){ return wkNorm(c[0]); }).indexOf(n); return {f:j,o:o}; }
  var i=fi(n); return i<0?null:{f:i,o:-1}; }
/* the wiki class files a feature pick could come from: the class of the level it was taken at, else every class you have */
function cwClassesFor(lvl){ var L0=lvl>0?ch.levels[lvl-1]:null, ids=L0?[L0.cls]:Object.keys(ch.classes||{});
  return ids.map(function(id){ return ch.classes[id]; }).filter(function(k){ return k&&clsWiki(k); }); }
/* a feature (or a choice under one) in those files: {d, f, o} once they're loaded; {need: [slugs]} while some are loading */
function cwLookup(lvl,name,under){ var ks=cwClassesFor(lvl), need=[];
  for(var i=0;i<ks.length;i++){ var sl=clsWiki(ks[i]), st=cwState(sl); if(st==='none'||st==='loading'){ need.push(sl); continue; } if(st!=='ok') continue;
    var h=cwFind(CW.f[sl],name,under,ks[i]); if(h&&(!under||h.o>=0)) return {d:CW.f[sl],f:h.f,o:h.o,k:ks[i]};
    if(!under){ var ah=cwArchFind(CW.f[sl],ks[i],name); if(ah) return {d:CW.f[sl],ax:ah,k:ks[i]}; }
    var pt=cwPathText(CW.f[sl],name,under); if(pt) return {d:CW.f[sl],pt:pt,k:ks[i]}; }
  return need.length?{need:need}:null; }
/* the wiki text of a class feature pick, in the same box as a talent's (Feats & Features tab) */
function cwBox(p,lvl,path){ if(!String(p.name||'').trim()) return ''; var R=cwLookup(lvl,p.name);
  if(!R) return ''; if(R.need) return '<div class="wk" data-cwneed="'+esc(R.need.join(' '))+'"><p class="note">Loading the wiki text…</p></div>';
  if(R.pt){ var pk0='cw-'+path, pmore=!!(UI.wkMore||{})[pk0], plong=R.pt.t.length>900;
    return '<div class="wk"><div class="wkh"><b>'+esc(R.pt.n)+'</b><span class="spacer"></span><a class="note" href="'+esc(WK_WIKI+R.d.p)+'" target="_blank" rel="noopener">Wiki ↗</a></div><div class="note" style="margin:0 0 4px">'+esc(R.d.n)+' path · its parts are the choices under it</div>'+
      '<div class="wkt'+(plong&&!pmore?' clip':'')+'">'+mdLite(R.pt.t)+'</div>'+(plong?'<button class="link" data-a="wkMore" data-k="'+esc(pk0)+'">'+(pmore?'Show less':'Show all')+'</button>':'')+'</div>'; }
  var AX=R.ax, f=AX?[AX.x[0],AX.x[1],[]]:R.d.f[R.f], md=f[1]||'', key='cw-'+path, more=!!(UI.wkMore||{})[key], long=md.length>900, nopt=(f[2]||[]).length, hit=AX?null:cwArchHit(R.d,R.k,R.f,lvl>0?ch.levels.slice(0,lvl).filter(function(l){ return l.cls===ch.levels[lvl-1].cls; }).length:0);
  var h='<div class="wk"><div class="wkh"><b>'+esc(cwName(f[0]))+'</b><span class="spacer"></span><a class="note" href="'+esc(WK_WIKI+(AX?AX.a[1]:R.d.p))+'" target="_blank" rel="noopener">Wiki ↗</a></div><div class="note" style="margin:0 0 4px">'+
    (AX?esc(AX.a[0])+' ('+esc(R.d.n)+' archetype)'+(AX.x[4]?' · '+esc(AX.x[4]):''):esc(R.d.n)+' class feature'+(nopt?' · '+plural(nopt,'choice')+' in its list':''))+'</div>'+
    (!AX?cwArchParts(R.d,R.k,R.f).map(function(q){ return '<p class="note warn" style="margin:0 0 6px">Part of this is '+(q.how==='r'?'replaced':'changed')+' by your archetype '+esc(q.by[0])+': '+esc(q.w)+' → '+esc(cwName(q.x[0]))+'.</p>'; }).join(''):'')+
    (hit?'<p class="note warn" style="margin:0 0 6px">'+(hit.how==='r'?'Replaced':'Altered')+' by your archetype '+esc(hit.by[0])+': '+esc(cwName(hit.x[0]))+(hit.how==='r'?'. You may not have this feature any more.':'. The archetype’s version takes its place.')+'</p>':'')+
    /* an archetype feature: what it alters or replaces, with the base feature's text folded (the archetype's text often only says what changes) */
    (AX&&(AX.x[3]||[]).length?'<div style="margin:0 0 6px">'+(AX.x[3]).map(function(r){ var bf=R.d.f[r[0]]; return '<details><summary class="note">'+(r[2]==='r'?'Replaces':'Alters')+': '+esc(cwName(bf[0]))+(r[1]?' (the one at '+r[1]+')':'')+'</summary><div class="wkt" style="font-size:14px">'+mdLite(bf[1]||'')+'</div></details>'; }).join('')+'</div>':'');
  if(md) h+='<div class="wkt'+(long&&!more?' clip':'')+'">'+mdLite(md)+'</div>'+(long?'<button class="link" data-a="wkMore" data-k="'+esc(key)+'">'+(more?'Show less':'Show all')+'</button>':'');
  else h+='<p class="note" style="margin:0">The wiki lists its choices; add the ones you take below.</p>';
  return h+'</div>'; }
/* rows that are open and still waiting for a file start loading it (runs after each paint and when a row opens) */
function wkScan(){ var m=$('main'); if(!m) return; m.querySelectorAll('[data-cwneed]').forEach(function(el){ var d=el.closest('details'); if(d&&!d.open) return; el.dataset.cwneed.split(' ').forEach(function(f){ if(f) cwGet(f,function(){ if(ch) paintSoon(); }); }); });
  m.querySelectorAll('[data-wkneed]').forEach(function(el){ var d=el.closest('details'); if(d&&!d.open) return; el.dataset.wkneed.split(' ').forEach(function(f){ if(f) wkGet(f); }); });
  m.querySelectorAll('input[data-wkq]').forEach(function(i){ if(i.value) wkSearch(i); });
  m.querySelectorAll('input[data-wkpick]').forEach(function(i){ if(i.value&&document.activeElement===i) wkPickSearch(i); });
  wkBrowseFill(); }
document.addEventListener('toggle',function(e){ if(e.target&&e.target.tagName==='DETAILS'&&e.target.open) wkScan(); },true);
/* letter-pair likeness, 0..1 (for suggestions) */
function wkSim(a,b){ if(a===b) return 1; if(a.length<2||b.length<2) return 0; var m={},i,c=0,g;
  for(i=0;i<a.length-1;i++){ g=a.substr(i,2); m[g]=(m[g]||0)+1; } for(i=0;i<b.length-1;i++){ g=b.substr(i,2); if(m[g]>0){ m[g]--; c++; } } return 2*c/(a.length+b.length-2); }
function wkNeed(files){ return {need:files}; }
/* a talent pick -> {hit:{e,S,file,how}} | {miss:{sugg,sl}} | {need:[files]} | {err:[files]} */
function wkTalent(p){
  var I=WK.f.index; if(wkState('index')!=='ok') return wkState('index')==='err'?{err:['index']}:wkNeed(['index']);
  var n=wkNorm(p.name), sl=wkSlug(p.sphere), ref=p.ref&&typeof p.ref==='object'?p.ref:null;
  var look=function(file,nn,how){ var st=wkState(file); if(st==='none'||st==='loading') return wkNeed([file]); if(st==='err') return {err:[file]};
    var S=WK.f[file], i=S._n.indexOf(nn); return i<0?null:{hit:{e:S.t[i],S:S,file:file,how:how}}; };
  var r;
  if(ref&&I.spheres[ref.s]&&(r=look(ref.s,String(ref.n||''),'ref'))) return r;
  if(sl&&I.spheres[sl]&&(r=look(sl,n,''))) return r;
  if(n){ var els=[]; I._n.forEach(function(x,i){ if(x===n) els.push(I.names[i][1]); }); els=els.filter(function(x,i,a){ return a.indexOf(x)===i; });
    if(els.length===1&&(r=look(els[0],n,'elsewhere'))) return r; }
  var sugg=[]; if(n) I._n.forEach(function(x,i){ var s=wkSim(n,x)+(I.names[i][1]===sl?0.12:0)+(x.indexOf(n)===0||n.indexOf(x)===0?0.1:0); if(s>=0.55) sugg.push([s,i]); });
  sugg.sort(function(a,b){ return b[0]-a[0]; });
  return {miss:{sl:sl,known:!!I.spheres[sl],sugg:sugg.slice(0,4).map(function(x){ var nm=I.names[x[1]]; return {name:nm[0],s:nm[1],n:I._n[x[1]],sph:(I.spheres[nm[1]]||{}).n||nm[1]}; })}};
}
/* a drawback or boon -> the same shapes; file 'drawbacks' (rows: name, heading, group, md, page, sphere) */
function wkDrawback(d,boon){
  var st=wkState('drawbacks'); if(st!=='ok') return st==='err'?{err:['drawbacks']}:wkNeed(['drawbacks']);
  var D=WK.f.drawbacks, ref=d.ref&&typeof d.ref==='object'?d.ref:null, n=ref?String(ref.n||''):wkNorm(d.name), sk=ref?String(ref.k||''):sphKey(d.sphere), c=[];
  D._n.forEach(function(x,i){ if(x===n) c.push(i); });
  if(!c.length&&!ref){ var n2=n.replace(/(boon|drawback)$/,''); if(n2!==n&&n2) D._n.forEach(function(x,i){ if(x===n2) c.push(i); }); }   /* "Drawback Feat boon" */
  var isB=function(i){ return /boon/i.test(D.d[i][2]); };
  if(c.length){ var best=c.slice().sort(function(a,b){ var sa=(sphKey(D.d[a][5])===sk?4:0)+(!D.d[a][5]&&!sk?2:0)+(isB(a)===!!boon?1:0), sb=(sphKey(D.d[b][5])===sk?4:0)+(!D.d[b][5]&&!sk?2:0)+(isB(b)===!!boon?1:0); return sb-sa; })[0];
    return {hit:{e:D.d[best],S:D,file:'drawbacks',how:ref?'ref':''}}; }
  var sugg=[]; if(n) D._n.forEach(function(x,i){ var s=wkSim(n,x)+(sk&&sphKey(D.d[i][5])===sk?0.12:0); if(s>=0.55) sugg.push([s,i]); });
  sugg.sort(function(a,b){ return b[0]-a[0]; });
  return {miss:{sugg:sugg.slice(0,4).map(function(x){ var e=D.d[x[1]]; return {name:e[0],s:'drawbacks',n:D._n[x[1]],k:sphKey(e[5]),sph:e[5]||e[2]}; })}};
}
/* the box shown in a talent's row (kind 'talent') or under a drawback/boon (kind 'drawback' / 'boon'); path = where the pick is */
function wkBox(o,path,kind){
  if(!o||!String(o.name||'').trim()&&!o.ref) return '';
  var R=kind==='talent'?wkTalent(o):wkDrawback(o,kind==='boon'), ro=!!UI.ro, pa=' data-p="'+esc(path)+'"';
  var wikiPage=function(){ var I=wkState('index')==='ok'?WK.f.index:null, sl=wkSlug(o.sphere);
    if(kind!=='talent') return WK_WIKI+'casting-traditions'; return WK_WIKI+(I&&I.spheres[sl]?I.spheres[sl].p:sl||''); };
  if(R.need) return '<div class="wk" data-wkneed="'+esc(R.need.join(' '))+'"><p class="note">Loading the wiki text…</p></div>';
  if(R.err) return '<div class="wk"><p class="note">Couldn’t load the wiki text'+(location.protocol==='file:'?' (this copy is opened from a file, so it needs the internet)':' (offline?)')+'. '+
    '<button class="link" data-a="wkRetry" data-k="'+esc(R.err.join(' '))+'">Try again</button> · <a href="'+esc(wikiPage())+'" target="_blank" rel="noopener">Open the wiki</a></p></div>';
  if(R.miss){ var M=R.miss, what=kind==='talent'?(M.known?'in the '+(WK.f.index.spheres[M.sl]||{}).n+' sphere':o.sphere?'on the wiki (it has no “'+o.sphere+'” sphere)':'on the wiki'):'among the wiki’s drawbacks and boons';
    var h='<div class="wk miss"><p class="note" style="margin:0 0 6px">Couldn’t find “'+esc(o.name||'(no name)')+'” '+esc(what)+'.'+(ro?'':' Link it to the right entry:')+'</p>';
    if(!ro){ if(M.sugg.length) h+='<div class="row" style="margin:0 0 6px;gap:6px">'+M.sugg.map(function(s){ return '<button class="mini" data-a="wkLink"'+pa+' data-s="'+esc(s.s)+'" data-n="'+esc(s.n)+'" data-k="'+esc(s.k||'')+'">'+esc(s.name)+' <span class="note">· '+esc(s.sph)+'</span></button>'; }).join('')+'</div>';
      h+=wkSearchBox(path,kind); }
    return h+'<p class="note" style="margin:6px 0 0"><a href="'+esc(wikiPage())+'" target="_blank" rel="noopener">Open the wiki</a></p></div>'; }
  var H=R.hit, e=H.e, isT=kind==='talent', md=isT?e[4]:e[3], url=WK_WIKI+(isT?e[5]:e[4]), extra=String(e[1]).replace(/\*\*/g,'');
  var nm=e[0], rest=extra.indexOf(nm)===0?extra.slice(nm.length).trim():'';
  var where=isT?(H.S.n+' sphere · '+e[2]):(e[2]+(e[5]?' · '+e[5]:'')), key='wk-'+path, more=!!(UI.wkMore||{})[key], long=md.length>900;
  var h='<div class="wk"><div class="wkh"><b>'+esc(nm)+'</b>'+(rest?' <span class="note">'+esc(rest)+'</span>':'')+(isT&&e[3]?' <span class="tag gold">'+wkKindName(e[3])+'</span>':'')+
    '<span class="spacer"></span><a class="note" href="'+esc(url)+'" target="_blank" rel="noopener">Wiki ↗</a></div><div class="note" style="margin:0 0 4px">'+esc(where)+'</div>';
  if(H.how==='elsewhere') h+='<p class="note warn" style="margin:0 0 6px">Found in the '+esc(H.S.n)+' sphere'+(o.sphere?', not '+esc(o.sphere):'')+'.</p>';
  if(H.how==='ref'&&!ro) h+='<p class="note" style="margin:0 0 6px">Linked by hand.'+(wkNorm(o.name)!==wkNorm(nm)?' <button class="link" data-a="wkRename"'+pa+' data-v="'+esc(nm)+'">Rename to '+esc(nm)+'</button> ·':'')+' <button class="link" data-a="wkUnlink"'+pa+'>Unlink</button></p>';
  h+='<div class="wkt'+(long&&!more?' clip':'')+'">'+mdLite(md)+'</div>'+(long?'<button class="link" data-a="wkMore" data-k="'+esc(key)+'">'+(more?'Show less':'Show all')+'</button>':'');
  var nt=String(o.notes||'').toLowerCase().replace(/[^a-z0-9]/g,''), mt=String(md).toLowerCase().replace(/[^a-z0-9]/g,'');
  if(!ro&&nt.length>40&&(mt.indexOf(nt)>=0||(nt.indexOf(mt)>=0&&nt.length<mt.length*1.15))) h+='<p class="note" style="margin:6px 0 0">Your notes are the same as this text. <button class="link" data-a="wkClearNotes"'+pa+'>Clear my notes</button></p>';
  if(!ro&&H.how!=='ref') h+=(UI.wkPick||{})[path]?'<div style="margin-top:6px">'+wkSearchBox(path,kind)+'</div>':'<p class="note" style="margin:6px 0 0"><button class="link" data-a="wkPick"'+pa+'>Not the right text?</button></p>';
  return h+'</div>';
}
function wkSearchBox(path,kind){ var id='wkq-'+path.replace(/[^A-Za-z0-9]/g,'-');
  return '<label class="fld wide" style="margin:0"><span>Search the wiki '+(kind==='talent'?'talents':'drawbacks and boons')+'</span><input type="search" id="'+id+'" data-wkq="'+esc(kind+'|'+path)+'" placeholder="Type part of a name" autocomplete="off"></label><div class="wkres" data-for="'+id+'"></div>'; }
/* fills the result list under a search box, without repainting the page */
function wkSearch(inp){ var kp=inp.dataset.wkq.split('|'), kind=kp[0], path=kp.slice(1).join('|'), out=inp.closest('.wk').querySelector('.wkres[data-for="'+inp.id+'"]'); if(!out) return;
  var q=String(inp.value||'').toLowerCase().trim(), words=q.split(/\s+/).filter(Boolean).map(wkNorm).filter(Boolean); if(!words.length){ out.innerHTML=''; return; }
  var file=kind==='talent'?'index':'drawbacks', F=WK.f[file]; if(wkState(file)!=='ok'){ out.innerHTML='<p class="note">Loading…</p>'; wkGet(file); return; }
  var rows=kind==='talent'?F.names:F.d, hits=[];
  F._n.forEach(function(x,i){ if(words.every(function(w){ return x.indexOf(w)>=0; })) hits.push([x.indexOf(words[0])===0?0:1,x.length,i]); });
  hits.sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; });
  out.innerHTML=hits.slice(0,8).map(function(hh){ var r=rows[hh[2]], s=kind==='talent'?r[1]:'drawbacks', lab=kind==='talent'?((F.spheres[r[1]]||{}).n||r[1]):(r[5]||r[2]);
    return '<button class="mini" data-a="wkLink" data-p="'+esc(path)+'" data-s="'+esc(s)+'" data-n="'+esc(F._n[hh[2]])+'" data-k="'+esc(kind==='talent'?'':sphKey(r[5]))+'">'+esc(r[0])+' <span class="note">· '+esc(lab)+'</span></button>'; }).join('')+
    (hits.length>8?'<p class="note" style="margin:4px 0 0">'+(hits.length-8)+' more: type more of the name.</p>':'')+(hits.length?'':'<p class="note" style="margin:4px 0 0">Nothing matches.</p>'); }
document.addEventListener('input',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.wkq!=null) wkSearch(t); });
/* a row with a description, or a collapsed one for drawbacks and boons (their rows are always open) */
function wkFold(o,path,kind){ if(!o||!String(o.name||'').trim()&&!o.ref) return ''; var key='wkd-'+path; return '<details class="wkfold" data-keep="'+esc(key)+'"><summary>Wiki Text</summary>'+wkBox(o,path,kind)+'</details>'; }
/* ---------- house rule: advanced talents limited to 1 + 1 per 5 character levels (2026-11-08) ----------
   Advanced, legendary and exceptional talents are one track (owner's table). A talent counts when the wiki lists it in an
   "Advanced / Legendary / Exceptional … Talents" section (index.json kind), or when its editor says so: p.adv = 'yes' | 'no' ('' or missing = from the wiki). Temporary talents
   don't count; tradition grants do. */
/* the wiki's three kinds of higher-tier talents; the house rule treats them as one track */
function advKind(k){ return k==='advanced'||k==='legendary'||k==='exceptional'; }
function wkKindName(k){ return {advanced:'Advanced',legendary:'Legendary',exceptional:'Exceptional'}[k]||'Advanced'; }
function advCap(lvl){ return 1+Math.floor(Math.max(0,lvl)/5); }
function advWikiKind(p){ if(wkState('index')!=='ok') return null; var I=WK.f.index;
  if(!I._m){ I._m={}; I._one={}; I.names.forEach(function(x,i){ I._m[x[1]+'|'+I._n[i]]=x[2]; I._one[I._n[i]]=I._one[I._n[i]]===undefined?x[2]:'?'; }); }
  var k=p.ref&&p.ref.s?I._m[p.ref.s+'|'+p.ref.n]:I._m[wkSlug(p.sphere)+'|'+wkNorm(p.name)];
  if(k===undefined){ var o=I._one[wkNorm(p.name)]; k=o==='?'?'':o; } return k||''; }
function advOf(p){ if(p.adv==='yes') return 'marked'; if(p.adv==='no') return ''; var k=advWikiKind(p); return k===null?null:advKind(k)?'wiki':''; }
function advState(){ var n=0, list=[], unknown=false; pickRefs().forEach(function(r){ var p=r.p; if(p.kind!=='talent'||isBase(p)||isTemp(ch,p)) return; var a=advOf(p); if(a===null){ unknown=true; return; } if(a){ list.push(r); n+=pN(p); } });
  return {n:n,list:list,unknown:unknown,cap:advCap(D.lvl)}; }
function advTile(){ if(!ch.rules.advLimit) return ''; var A=advState();
  return tile('Advanced talents',(A.unknown?'… / ':A.n+' / ')+A.cap,'house rule: 1 + 1 per 5 levels'+(A.unknown?'<span data-wkneed="index"></span>':'')); }
function advWarn(){ if(!ch.rules.advLimit) return ''; var A=advState(); if(A.unknown) return '<p class="note" data-wkneed="index">Checking which talents are advanced…</p>'; if(A.n<=A.cap) return '';
  return '<p class="warn" style="margin:8px 0 0"><b>Too many advanced talents:</b> '+A.n+' ('+esc(A.list.map(function(r){ return r.p.name+(pN(r.p)>1?' ×'+pN(r.p):''); }).join(', '))+'); the house rule allows '+A.cap+' at level '+D.lvl+' (1, +1 per 5 levels; advanced, legendary and exceptional together).</p>'; }
/* one line for the add-talent preview and level-up rows: how many advanced talents you'd have */
function advNote(lvl,adding){ if(!ch.rules.advLimit) return ''; var A=advState(), cap=advCap(lvl); if(A.unknown) return '';
  var after=A.n+(adding||0); return '<span class="'+(after>cap?'bad':'note')+'">House rule: '+after+' of '+cap+' advanced talents at level '+lvl+(after>cap?' (over the limit)':'')+'.</span>'; }
/* ---------- adding talents from the wiki list (phase 2, 2026-11-06) ----------
   The name box on Talents ("Add a talent", data-wkpick="tk") and each level-up talent row (data-wkpick="lu") search
   index.json as you type; picking a result fills in the name, sphere, type and (from the sphere file) the [utility] role.
   Each sphere card has "Browse the wiki's X talents" (wkBrowse) with a filter, the text of each talent and an Add button. */
function wkKind(k){ return {magic:'magic',combat:'combat',skill:'skill'}[k]||'other'; }
/* talents the character has, as "slug|name" (by their own sphere and name, and by a hand-made link) */
function wkHave(){ var m={}; pickRefs().forEach(function(r){ var p=r.p; if(p.kind!=='talent'||isBase(p)) return; m[wkSlug(p.sphere)+'|'+wkNorm(p.name)]=1; if(p.ref&&p.ref.s) m[p.ref.s+'|'+p.ref.n]=1; }); return m; }
/* the character's own name for a wiki sphere (so a picked talent joins the card it belongs on) */
function wkOwnSph(slug){ var n=sphCur().filter(function(x){ return wkSlug(x)===slug; })[0]; return n||((WK.f.index&&WK.f.index.spheres&&WK.f.index.spheres[slug])||{}).n||slug; }
function wkHasSphere(slug){ return Object.keys(talBySphere(ch)).some(function(x){ return wkSlug(x)===slug; }); }
function wkEntry(s,n){ if(wkState(s)!=='ok') return null; var S=WK.f[s], i=S._n.indexOf(n); return i<0?null:S.t[i]; }
function wkRoleOf(e){ return e&&/\[utility\]/i.test(e[1])?'utility':'talent'; }
/* index search: every typed word inside the name; the given sphere first, then spheres you have, then shorter names */
function wkFind(q,prefer){ var I=WK.f.index, words=String(q||'').toLowerCase().split(/\s+/).map(wkNorm).filter(Boolean); if(!words.length) return [];
  var own={}, hits=[]; sphCur().forEach(function(x){ own[wkSlug(x)]=1; });
  I._n.forEach(function(x,i){ if(!words.every(function(w){ return x.indexOf(w)>=0; })) return; var s=I.names[i][1];
    hits.push([(x===words.join('')?0:x.indexOf(words[0])===0?1:2)+(prefer&&s===prefer?-3:own[s]?-1.5:0),x.length,i]); });
  return hits.sort(function(a,b){ return a[0]-b[0]||a[1]-b[1]; }).map(function(h){ return h[2]; }); }
function wkPickSearch(inp){ var ctx=inp.dataset.wkpick, row=ctx==='lu'?inp.closest('.talrow'):null, out=ctx==='lu'?row&&row.querySelector('.wkres'):$('tk-res'); if(!out) return;
  var q=String(inp.value||'').trim();
  if(ctx==='tk'&&UI.tkPick&&wkNorm(q)!==UI.tkPick.n){ UI.tkPick=null; var pb=$('tk-prevbox'); if(pb) pb.innerHTML=''; }
  if(row&&row.dataset.wkn&&wkNorm(q)!==row.dataset.wkn){ ['wkn','tk','role'].forEach(function(k){ delete row.dataset[k]; }); var ln=row.querySelector('.lu-note'); if(ln) ln.innerHTML=''; }
  if(q.length<2||(ctx==='tk'&&UI.tkPick)||(row&&row.dataset.wkn)){ out.innerHTML=''; return; }
  var st=wkState('index'); if(st==='err'){ out.innerHTML=''; return; }
  if(st!=='ok'){ out.innerHTML='<p class="note">Loading the wiki list…</p>'; wkGet('index',function(){ if(document.body.contains(inp)) wkPickSearch(inp); }); return; }
  var I=WK.f.index, sphIn=ctx==='lu'?row.querySelector('.tr-sph'):$('tk-sphere'), prefer=sphIn&&sphIn.value.trim()?wkSlug(sphIn.value):'', have=wkHave(), L=wkFind(q,prefer);
  out.innerHTML=L.slice(0,8).map(function(i){ var x=I.names[i], S=I.spheres[x[1]]||{};
    return '<button type="button" class="mini" data-wkchoose="'+ctx+'" data-s="'+esc(x[1])+'" data-n="'+esc(I._n[i])+'" data-name="'+esc(x[0])+'">'+esc(x[0])+' <span class="note">· '+esc(S.n||x[1])+'</span>'+
      (x[2]?' <span class="tag gold">'+wkKindName(x[2])+'</span>':'')+(have[x[1]+'|'+I._n[i]]?' <span class="tag">taken</span>':'')+'</button>'; }).join('')+
    (L.length>8?'<p class="note" style="margin:2px 0 0;flex-basis:100%">'+(L.length-8)+' more: type more of the name.</p>':'')+(L.length?'':'<p class="note" style="margin:2px 0 0">Not on the wiki: it will be added as you typed it.</p>'); }
document.addEventListener('focusin',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.wkpick!=null) wkGet('index'); });
document.addEventListener('input',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.wkpick!=null) wkPickSearch(t); });
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-wkchoose]'); if(!b||UI.ro) return; e.preventDefault();
  var ctx=b.dataset.wkchoose, s=b.dataset.s, n=b.dataset.n, nm=b.dataset.name, I=WK.f.index, S=I.spheres[s]||{}, sph=wkOwnSph(s), tk=wkKind(S.k);
  if(ctx==='tk'){ $('tk-name').value=nm; $('tk-sphere').value=sph; $('tk-kind').value=tk; UI.tkPick={s:s,n:n,name:nm,sph:sph}; UI.tkBaseOff=false; $('tk-res').innerHTML='';
    wkGet(s,function(st){ var r=$('tk-role'); if(st==='ok'&&r&&(r.value==='talent'||r.value==='utility')) r.value=wkRoleOf(wkEntry(s,n)); paint(); });
    paint(); return; }
  var row=b.closest('.talrow'); if(!row) return; row.querySelector('.tr-sph').value=sph; row.querySelector('.tr-nm').value=nm; row.querySelector('.tr-base').checked=false;
  row.dataset.wkn=n; row.dataset.tk=tk; row.querySelector('.wkres').innerHTML=''; var note=row.querySelector('.lu-note'); note.innerHTML='<p class="note">Loading…</p>';
  wkGet(s,function(st){ var e2=wkEntry(s,n); if(!document.body.contains(row)) return; if(e2) row.dataset.role=wkRoleOf(e2); note.innerHTML=wkLuNote(row,s,e2); }); });
/* under a level-up row: [utility], Advanced, a missing sphere (with a button for its base sphere row), the start of the text */
function wkLuNote(row,s,e){ if(!e) return ''; var I=WK.f.index, S=I.spheres[s]||{}, box=row.closest('#talRows'), bits=[];
  var inRows=box&&[].slice.call(box.querySelectorAll('.talrow')).some(function(r){ return r.querySelector('.tr-base').checked&&wkSlug(r.querySelector('.tr-sph').value)===s; });
  if(wkRoleOf(e)==='utility') bits.push('<span class="tag">[utility]</span>');
  if(e[3]) bits.push('<span class="tag gold">'+wkKindName(e[3])+'</span> <span class="warn">optional rule: only with GM permission.</span>'+(advKind(e[3])&&ch.rules.advLimit?' '+advNote(D.lvl+1,1+(box?[].slice.call(box.querySelectorAll('.talrow')).filter(function(r){ return r!==row&&r.dataset.adv==='1'; }).length:0)):''));
  if(advKind(e[3])) row.dataset.adv='1'; else delete row.dataset.adv;
  if(!wkHasSphere(s)&&!inRows) bits.push('<span class="warn">You don’t have the '+esc(S.n||s)+' sphere yet; the first talent spent on it buys the base sphere.</span> <button type="button" class="link lu-addbase" data-sph="'+esc(wkOwnSph(s))+'">Add a row for the base sphere</button>');
  var txt=String(e[4]).replace(/\*\*/g,'').replace(/\s+/g,' '); if(txt.length>260) txt=txt.slice(0,258)+'…';
  return '<p class="note" style="margin:2px 0 6px">'+(bits.length?bits.join(' ')+'<br>':'')+esc(txt)+' <a href="'+esc(WK_WIKI+e[5])+'" target="_blank" rel="noopener">Wiki ↗</a></p>'; }
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('.lu-addbase'); if(!b) return; var box=b.closest('#talRows'); if(box) box.dispatchEvent(new CustomEvent('wkaddbase',{detail:b.dataset.sph})); b.closest('p').querySelectorAll('.warn,.lu-addbase').forEach(function(x){ x.remove(); }); });
/* below the "Add a talent" fields: what was picked, with its text and warnings */
function tkPickBox(){ var c=UI.tkPick; if(!c) return ''; var st=wkState(c.s);
  if(st==='err') return ''; if(st!=='ok') return '<div class="wk" data-wkneed="'+esc(c.s)+'"><p class="note">Loading the wiki text…</p></div>';
  var S=WK.f[c.s], e=wkEntry(c.s,c.n); if(!e) return ''; var key='wk-tkprev', more=!!(UI.wkMore||{})[key], long=e[4].length>900, h='<div class="wk">';
  h+='<div class="wkh"><b>'+esc(e[0])+'</b> <span class="note">'+esc(String(e[1]).replace(/\*\*/g,'').slice(e[0].length).trim())+'</span>'+(e[3]?' <span class="tag gold">'+wkKindName(e[3])+'</span>':'')+'<span class="spacer"></span><a class="note" href="'+esc(WK_WIKI+e[5])+'" target="_blank" rel="noopener">Wiki ↗</a></div><div class="note" style="margin:0 0 4px">'+esc(S.n+' sphere · '+e[2])+'</div>';
  if(wkHave()[c.s+'|'+c.n]) h+='<p class="note" style="margin:0 0 6px">You already have this talent. Adding it again is fine: or raise its “Times taken” instead.</p>';
  if(e[3]) h+='<p class="note warn" style="margin:0 0 6px">'+wkKindName(e[3])+' talents are an optional rule: only with GM permission.'+(advKind(e[3])&&ch.rules.advLimit?' '+advNote(D.lvl,1):'')+'</p>';
  if(!wkHasSphere(c.s)) h+='<label class="ck" style="margin:0 0 6px;font-size:13.5px"><input type="checkbox" id="tk-base"'+(UI.tkBaseOff?'':' checked')+'> Also add the '+esc(S.n)+' base sphere (you don’t have it yet; the first talent spent on a sphere buys it)</label>';
  return h+'<div class="wkt'+(long&&!more?' clip':'')+'">'+mdLite(e[4])+'</div>'+(long?'<button class="link" data-a="wkMore" data-k="'+key+'">'+(more?'Show less':'Show all')+'</button>':'')+'</div>'; }
document.addEventListener('change',function(e){ var t=e.target; if(t&&t.id==='tk-base') UI.tkBaseOff=!t.checked; },true);
/* "Browse the wiki's X talents" on a sphere card */
function wkBrowse(k){ if(!k||k==='(no sphere)') return ''; var sl=wkSlug(k); if(!sl) return '';
  return '<details class="wkbrowse" data-keep="wkb-'+esc(sl)+'"><summary>Browse the wiki’s '+esc(k)+' talents</summary>'+wkBrowseBody(k,sl)+'</details>'; }
function wkBrowseBody(k,sl){ var si=wkState('index');
  if(si==='err'||wkState(sl)==='err') return '<p class="note">Couldn’t load the wiki list (offline?). <button class="link" data-a="wkRetry" data-k="index '+esc(sl)+'">Try again</button></p>';
  if(si!=='ok') return '<p class="note" data-wkneed="index">Loading the wiki list…</p>';
  if(!WK.f.index.spheres[sl]) return '<p class="note">The wiki has no sphere called “'+esc(k)+'”, so there’s nothing to browse.</p>';
  if(wkState(sl)!=='ok') return '<p class="note" data-wkneed="'+esc(sl)+'">Loading the '+esc(k)+' talents…</p>';
  var S=WK.f[sl], have=wkHave(), hide=!!(UI.wkbHide||{})[sl], ro=!!UI.ro, lv=ch.levels.length, secs=[], by={};
  S.t.forEach(function(e,i){ if(!by[e[2]]){ by[e[2]]=[]; secs.push(e[2]); } by[e[2]].push(i); });
  var nHave=S.t.filter(function(e,i){ return have[sl+'|'+S._n[i]]; }).length;
  var h='<div class="row" style="margin:6px 0;gap:8px"><input type="search" id="wkbq-'+esc(sl)+'" data-wkbq="'+esc(sl)+'" placeholder="Filter '+S.t.length+' talents" aria-label="Filter the '+esc(k)+' talents" style="flex:1 1 12rem">'+
    (nHave?'<button class="mini" data-a="wkbHide" data-k="'+esc(sl)+'" aria-pressed="'+hide+'">Hide the '+nHave+' I have</button>':'')+'</div>';
  secs.forEach(function(sec){ var items=by[sec].filter(function(i){ return !(hide&&have[sl+'|'+S._n[i]]); }); if(!items.length) return;
    h+='<div class="wkbsec"><h4>'+esc(sec)+'</h4>'+items.map(function(i){ var e=S.t[i], tk=have[sl+'|'+S._n[i]], rest=String(e[1]).replace(/\*\*/g,'').slice(e[0].length).trim();
      return '<details class="wkbi" data-keep="wkbi-'+esc(sl)+'-'+i+'" data-wkb="'+esc(sl)+'|'+i+'" data-n="'+esc(S._n[i])+'"><summary><b>'+esc(e[0])+'</b>'+(rest?' <span class="note">'+esc(rest)+'</span>':'')+(tk?' <span class="tag">taken</span>':'')+'</summary>'+
        '<div class="wkbt"></div><div class="row" style="margin:4px 0 8px;gap:8px">'+(ro?'':'<button class="mini" data-a="wkAddTal" data-k="'+esc(k)+'" data-s="'+esc(sl)+'" data-n="'+esc(S._n[i])+'">'+(tk?'Add again':'Add')+(lv?' at level '+lv:'')+'</button>')+
        '<a class="note" href="'+esc(WK_WIKI+e[5])+'" target="_blank" rel="noopener">Wiki ↗</a></div></details>'; }).join('')+'</div>'; });
  return h; }
/* fills an opened talent's text (drawn only when opened: a sphere can have 130 of them) and applies the filter */
function wkBrowseFill(){ var m=$('main'); if(!m) return;
  m.querySelectorAll('details.wkbi[open]').forEach(function(d){ var t=d.querySelector('.wkbt'); if(!t||t.innerHTML) return; var p=d.dataset.wkb.split('|'), S=WK.f[p[0]], e=S&&S.t&&S.t[+p[1]]; if(e) t.innerHTML=mdLite(e[4]); });
  m.querySelectorAll('input[data-wkbq]').forEach(wkBrowseFilter); }
function wkBrowseFilter(inp){ var box=inp.closest('.wkbrowse'); if(!box) return; var words=String(inp.value||'').toLowerCase().split(/\s+/).map(wkNorm).filter(Boolean);
  box.querySelectorAll('.wkbsec').forEach(function(sec){ var any=0; sec.querySelectorAll('details.wkbi').forEach(function(d){ var ok=words.every(function(w){ return d.dataset.n.indexOf(w)>=0; }); d.hidden=!ok; if(ok) any=1; }); sec.hidden=!any; }); }
document.addEventListener('input',function(e){ var t=e.target; if(t&&t.dataset&&t.dataset.wkbq!=null) wkBrowseFilter(t); });
document.addEventListener('toggle',function(e){ if(e.target&&e.target.classList&&e.target.classList.contains('wkbi')&&e.target.open) wkBrowseFill(); },true);
/* the base sphere of a card: its "Taken at" row, then its base abilities (free, with descriptions) */
/* sphere-specific drawbacks live in the casting tradition's list (they pay for bonus magic talents there),
   but are shown and edited on their sphere's card */
function sphDbs(k){ var key=String(k||'').trim().toLowerCase(), m=function(d){ return key&&String(d.sphere||'').trim().toLowerCase()===key; };
  return ((ch.traditions.casting||{}).drawbacks||[]).map(function(d,i){ return {d:d,i:i,p:'traditions.casting.drawbacks.'+i+'.',src:'cast'}; }).filter(function(x){ return x.d.kind==='sphere'&&m(x.d); })
    .concat((ch.sphDrawbacks||[]).map(function(d,i){ return {d:d,i:i,p:'sphDrawbacks.'+i+'.',src:'own'}; }).filter(function(x){ return m(x.d); })); }
function sphDbLines(k){ var L=sphDbs(k); return L.length?'<div class="sphdb">'+L.map(function(x){ return '<div><b>Drawback:</b> '+esc(x.d.name||'(unnamed)')+(n0(x.d.weight,1)>1?' <span class="tag">'+n0(x.d.weight,1)+' talents</span>':'')+(x.d.notes?' <span class="note">'+esc(x.d.notes)+'</span>':'')+'</div>'; }).join('')+'</div>':''; }
function sphDbEdit(k){ var L=sphDbs(k), kind=sphereKind(k), on=tradOn(ch,'casting');
  return '<div class="sphdbedit"><b style="font-size:13.5px">Drawbacks for this sphere</b>'+L.map(function(x){ var b=x.p;
      return '<div class="fields">'+fT(b+'name','Drawback','',' wide')+fN(b+'weight','Talents it gives',' min="1" max="9" style="width:5rem"')+fT(b+'notes','What it does','',' wide')+'<button class="mini danger" data-a="sphDbDel" data-src="'+x.src+'" data-i="'+x.i+'" style="align-self:flex-end">Remove</button></div>'+wkFold(x.d,x.p.replace(/\.$/,''),'drawback'); }).join('')+
    '<div class="row" style="margin:4px 0 0"><button class="mini" data-a="sphDbAdd" data-k="'+esc(k)+'">Add a drawback</button><span class="note" style="flex:1 1 220px">'+
    (kind==='magic'?'Each gives a bonus magic talent (a few give more: set “Talents it gives”). Usually part of your casting tradition; you can also take one when you gain the sphere.'
      :'Each gives a bonus '+(kind==='skill'?'skill':'combat')+' talent, usually in this sphere (a few give more: set “Talents it gives”).')+'</span></div></div>'; }
function baseBlock(r,k){
  var p=r.p, ab=p.abilities||[], key='ab-'+slug(k);
  var h='<div class="edit" style="border-color:var(--gold-deep)">';
  var top='<div class="fields">'+(r.trad?'<label class="fld wide"><span>Name</span><input type="text" data-f="'+r.where+'.'+r.i+'.name" value="'+esc(p.name)+'"></label>':'<label class="fld wide"><span>Name</span><input type="text" data-f="'+r.where+'.'+r.i+'.name" value="'+esc(p.name)+'"></label>'+
    '<label class="fld"><span>Taken at</span><select data-pmove="'+r.where+'|'+r.i+'">'+lvlOpts(r.lvl)+'</select></label>'+
    '<label class="fld"><span>Counts as</span><select data-f="'+r.where+'.'+r.i+'.role">'+ROLES.map(function(o){return '<option value="'+o[0]+'"'+(roleOf(p)===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+(r.trad?'':tempSel(r.where+'.'+r.i+'.',p)))+'</div>'+
    (r.trad?'<p class="note" style="margin:0">From your tradition. <button class="link" data-tab="trad">Edit on Traditions</button></p>':'')+sphDbEdit(k)+notesBox(r.where+'.'+r.i+'.notes',p.notes)+
    '<div class="row" style="margin-bottom:0;justify-content:flex-end"><button class="mini danger" data-a="delPick" data-w="'+r.where+'" data-i="'+r.i+'">Remove</button></div>';
  h+='<details class="basehead" data-keep="'+pkKey(p)+'"'+(UI.openNew===pkKey(p)?' open':'')+'><summary><span class="tag gold">Base sphere · '+(isTemp(ch,p)?'temporary':r.trad&&tradPays(ch,r.trad)?'bonus magic talent':r.trad||roleOf(p)==='basefree'?'free':'1 talent')+'</span>'+(isTemp(ch,p)?'<span class="tag'+(tempSrc(ch,p.temp).on===false?'':' gold')+'">Temporary: '+esc(tempSrc(ch,p.temp).name||'source')+(tempSrc(ch,p.temp).on===false?' (off)':'')+'</span>':'')+(r.trad?'<span class="tag">from your '+esc(TRADK[r.trad].toLowerCase())+' tradition</span>':r.lvl?'<span class="tag">Level '+r.lvl+'</span>':'')+
    (p.notes?'<span class="snip">'+esc(snip(p.notes))+'</span>':'<span class="spacer"></span>')+'<span class="ed" aria-hidden="true"></span></summary>'+top+'</details>'+sphDbLines(k);
  var L=libFor(k), have={}; ab=abilList(p); ab.forEach(function(a){ have[a.name.toLowerCase()]=1; });
  var missing=L?L.a.filter(function(a){ return !have[a[0].toLowerCase()]&&!/ \(?package\)?$/.test(a[0]); }):[], pkgs=L?L.a.filter(function(a){ return / \(?package\)?$/.test(a[0]); }):[];
  h+='<details data-keep="abs-'+esc(slug(k))+'" style="margin-top:6px"'+(ab.length?'':' open')+'><summary style="color:var(--ink)"><b>Base abilities</b> <span class="note">('+ab.length+', free with the sphere)'+(ab.length?': '+esc(ab.map(function(a){ return a.name; }).join(', ')):'')+'</span></summary><div class="row" style="margin:0 0 4px;justify-content:flex-end">'+
    (missing.length?'<button class="mini" data-a="abilLib" data-w="'+r.where+'" data-i="'+r.i+'" data-k="'+esc(k)+'">'+(missing.length===1?'Add '+esc(missing[0][0])+' from the wiki':'Add '+(ab.length?'the other '+missing.length:'all '+missing.length)+' from the wiki')+'</button>':'')+'</div>';
  h+=ab.map(function(a,j){ return '<details data-keep="abl-'+esc(slug(k))+'-'+j+'" style="background:var(--sunken);border:1px solid var(--soft);border-radius:var(--r);padding:2px 10px;margin:4px 0">'+
      '<summary style="color:var(--ink);font-weight:600;display:flex;align-items:center;gap:8px;min-height:34px"><span style="flex:1">'+esc(a.name)+(a.text?'':' <span class="note" style="font-weight:400">· no description</span>')+'</span>'+
      '<button class="link" data-a="abilEdit" data-w="'+r.where+'" data-i="'+r.i+'" data-j="'+j+'" data-k="'+esc(k)+'" style="font-size:13px;font-weight:400">Edit</button>'+
      '<button class="link" data-a="abilDel" data-w="'+r.where+'" data-i="'+r.i+'" data-j="'+j+'" aria-label="Remove '+esc(a.name)+'" style="color:var(--muted);font-size:16px;text-decoration:none">×</button></summary>'+
      '<div style="font-size:14px;line-height:1.5;padding-bottom:6px">'+(a.text?mdLite(a.text):'<p class="note">No description yet. Edit to write one'+(libText(k,a.name)?', or fill it from the wiki':'')+'.</p>')+'</div></details>'; }).join('');
  h+='<datalist id="'+key+'-list">'+(L?L.a.map(function(a){ return '<option value="'+esc(a[0])+'">'; }).join(''):'')+'</datalist>'+
    '<div class="row" style="margin:6px 0 0"><input type="text" id="'+key+'" list="'+key+'-list" data-enter="'+key+'-go" placeholder="Add one (Cure, Invigorate…)" style="width:15rem" aria-label="New base ability for '+esc(k)+'"><button class="mini" id="'+key+'-go" data-a="abilAdd" data-w="'+r.where+'" data-i="'+r.i+'" data-k="'+esc(k)+'" data-in="'+key+'">Add</button>'+
    (L?'<span class="note">Names from the wiki fill in their description.'+(pkgs.length?' Packages are added one at a time: pick yours from the list ('+esc(pkgs.map(function(x){ return x[0].replace(/^.*?: /,'').replace(/ \(?package\)?$/,''); }).join(', '))+').':'')+'</span>':'')+'</div></details>';
  return h+'</div>';
}
function rTalents(){
  var refs=pickRefs().filter(function(r){ return r.p.kind==='talent'; }), spheres={}, order=[];
  refs.forEach(function(r){ var k=(r.p.sphere||'').trim()||'(no sphere)'; if(!spheres[k]){ spheres[k]=[]; order.push(k); } spheres[k].push(r); });
  var SO=ch.sphOrder||[], so=function(k){ var i=SO.indexOf(k); return i<0?1e6:i; };
  order.sort(function(a,b){ return a==='(no sphere)'?1:b==='(no sphere)'?-1:(so(a)-so(b))||a.localeCompare(b); });
  var all=order.filter(function(k){return k!=='(no sphere)';});
  var cost=function(list){ return pSum(list.filter(function(r){ return (!r.trad||tradPays(ch,r.trad))&&talentCosts(r.p); }),function(r){ return r.p; }); };
  var h='<datalist id="spheresList">'+all.map(function(k){return '<option value="'+esc(k)+'">';}).join('')+'</datalist><div class="cols"><div class="col" style="flex:999 1 640px">';
  h+='<section class="card"><div class="tiles">'+tileB('talents','Talents used',D.talentsHave+' / '+D.talentsExpected,'any kind · tap for where they come from',D.talentsHave>D.talentsExpected?'down':'')+
    (D.utilExpected?tileB('util','Utility used',D.utilHave+' / '+D.utilExpected,'[utility] talents only; extra ones count above'):'')+advTile()+tile('Spheres',all.length,'')+TKINDS.slice(0,4).map(function(k){ var n=pSum(refs.filter(function(r){return r.p.tkind===k[0];}),function(r){ return r.p; }); return n?tile(k[1]+'s',n,'every pick of this type, free ones too'):''; }).join('')+'</div>'+advWarn()+
    (all.length?'<div class="row">'+order.map(function(k){ return '<a href="#sph-'+esc(slug(k))+'" class="tag" style="text-decoration:none;padding:4px 10px">'+esc(k)+' · '+cost(spheres[k])+'</a>'; }).join('')+'</div>':'')+
    bonusWarn()+(refs.length?'<div class="row" style="margin-bottom:0">'+openAllBtns()+'</div>':'')+'</section>';
  h+=tempCard();
  var orphan=(ch.sphDrawbacks||[]).map(function(d,i){ return {d:d,i:i}; }).filter(function(x){ return sphKey(x.d.sphere)&&!sphereNames().some(function(n){ return sphKey(n)===sphKey(x.d.sphere); }); });
  if(orphan.length) h+='<section class="card"><h3 style="margin-top:0">Drawbacks for spheres you don’t have</h3><p class="note">Not counted until you have a talent in that sphere.</p>'+orphan.map(function(x){ return '<div class="li"><span style="flex:1">'+esc(x.d.name||'(unnamed)')+' <span class="note">('+esc(x.d.sphere)+')</span></span><button class="mini danger" data-a="sphDbDel" data-src="own" data-i="'+x.i+'">Remove</button></div>'; }).join('')+'</section>';
  if(!refs.length) h+='<section class="card"><p class="empty">No talents yet. Start with a base sphere: type “Life sphere” below (Counts as: Base sphere), then add its base abilities on its card.</p></section>';
  order.forEach(function(k){
    var open=UI.sphOpen[k]!==false, list=spheres[k], base=k==='(no sphere)'?null:list.filter(function(r){ return isBase(r.p); })[0], rest=list.filter(function(r){ return r!==base; }), n=cost(list), free=pSum(list,function(r){ return r.p; })-n;
    h+='<section class="card" id="sph-'+esc(slug(k))+'"'+(k!=='(no sphere)'?' data-drop="sph" data-id="'+esc(k)+'"':'')+'><div class="cardhead"><span class="row" style="margin:0;flex:1 1 260px">'+(k!=='(no sphere)'?dragH('sph',k)+'<button class="mini mv" data-a="sphMv" data-k="'+esc(k)+'" data-n="-1" aria-label="Move sphere up">↑</button><button class="mini mv" data-a="sphMv" data-k="'+esc(k)+'" data-n="1" aria-label="Move sphere down">↓</button>':'')+(k==='(no sphere)'?'<h2>No Sphere</h2>':'<input type="text" data-sphren="'+esc(k)+'" value="'+esc(k)+'" aria-label="Sphere name (renames it on every talent)" style="font-family:var(--f-display);font-size:20px;font-weight:700;flex:1 1 180px">')+
      '<span class="tag gold">'+plural(n,'talent')+' used'+(free?' · '+free+' free':'')+'</span>'+(k!=='(no sphere)'?(function(){ var st=sphereStats(k); return st.dc!=null?'<span class="tag" title="Add a modifier on “Sphere DC: '+esc(k)+'” or “Sphere caster level” to raise just this sphere">DC '+st.dc+(st.cl!=null?' · CL '+st.cl:'')+'</span>':''; })():'')+'</span>'+
      '<button class="mini" data-a="sphToggle" data-k="'+esc(k)+'" aria-expanded="'+open+'">'+(open?'Collapse':'Show')+'</button></div>';
    if(!open){ h+='<p class="note">'+esc((base?[base.p.name+(abilList(base.p).length?' ('+abilList(base.p).map(function(a){return a.name;}).join(', ')+')':'')]:[]).concat(rest.map(function(r){return r.p.name;})).join(', '))+'</p></section>'; return; }
    if(base) h+=baseBlock(base,k);
    else if(k!=='(no sphere)'&&libFor(k)) h+='<div class="row"><span class="note" style="flex:1 1 240px">No base sphere listed. The first talent spent on a sphere buys its base abilities.</span><button class="mini" data-a="addBase" data-k="'+esc(k)+'">Add the base sphere</button></div>';
    if(!base&&k!=='(no sphere)'&&sphDbs(k).length) h+=sphDbLines(k)+'<details class="basehead"><summary class="note">Edit its drawbacks</summary>'+sphDbEdit(k)+'</details>';
    if(k!=='(no sphere)'&&hasAssoc(k)) h+=assocRow(k,list);
    if(rest.length) h+=(base?'<h3>Talents</h3>':'')+pkSorted(rest).map(function(r){ return pickRow(r,true); }).join('');
    h+=wkBrowse(k);
    h+='</section>';
  });
  h+='</div><div class="col" style="flex:1 1 320px"><section class="card"><h2>Add a Talent</h2><div class="fields">'+
    '<label class="fld wide"><span>Talent</span><input type="text" id="tk-name" data-wkpick="tk" autocomplete="off" placeholder="Type to search the wiki, e.g. Greater Healing"></label><label class="fld"><span>Sphere</span><input type="text" id="tk-sphere" list="spheresList" style="width:10rem"></label>'+
    '<label class="fld"><span>Counts as</span><select id="tk-role">'+ROLES.map(function(o){return '<option value="'+o[0]+'"'+(o[0]==='talent'?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>'+
    '<label class="fld"><span>Type</span><select id="tk-kind">'+TKINDS.map(function(k){return '<option value="'+k[0]+'">'+k[1]+'</option>';}).join('')+'</select></label><label class="fld"><span>Taken at</span><select id="tk-lvl">'+lvlOpts(ch.levels.length)+'</select></label></div>'+
    '<div class="wkres" id="tk-res"></div><div id="tk-prevbox">'+tkPickBox()+'</div>'+
    '<label class="fld"><span>Notes</span><textarea id="tk-notes" rows="2"></textarea></label><div class="row"><button class="primary" data-a="addTalent">Add talent</button></div>'+
    '<p class="note">A base sphere costs 1 talent and its base abilities ride along free: list them as tags on the sphere’s card. “Bonus talent (free)” is for talents a class feature hands you. Talents from a tradition are always free. Renaming a sphere at the top of its card renames it on every talent in it.</p></section></div></div>';
  return h;
}
/* the skill dropdown for a sphere's associated skill: the wiki's choices first, then every other skill */
function skOpts(sel,sug){
  var all=SKILLS.map(function(s){ return [s[0],s[1]+((ch.skillLabel||{})[s[0]]?' ('+ch.skillLabel[s[0]]+')':''),s[0]]; }).concat((ch.extraSkills||[]).map(function(e){ return [e.id,xsName(e),e.base]; }));
  var o=function(x){ return '<option value="'+esc(x[0])+'"'+(x[0]===sel?' selected':'')+'>'+esc(x[1])+'</option>'; }, a=all.filter(function(x){ return sug.indexOf(x[2])>=0; }), b=all.filter(function(x){ return sug.indexOf(x[2])<0; });
  return a.length?'<optgroup label="Allowed by the sphere">'+a.map(o).join('')+'</optgroup><optgroup label="Other skills">'+b.map(o).join('')+'</optgroup>':b.map(o).join(''); }
function hasAssoc(k){ return !!SSK[sphKey(k)]||Array.isArray((ch.sphSkills||{})[k])||sphereKind(k)==='skill'; }
/* "Associated skill" row on a sphere card (Talents tab) */
function assocRow(k,list){
  var d=SSK[sphKey(k)]||{s:[],w:''}, base=sphAssocBase(ch,k), ex=sphAssocExtra(k,list.map(function(r){ return r.p; })).filter(function(x){ return base.indexOf(x.id)<0; }), n=sphRankTalents(ch,k,list.length), g=Math.min(5*n,D.lvl), cnt=base.length+ex.length, dbT=list.length-n;
  var choice=(d.c&&list.some(function(r){ return d.c.indexOf(talKey(r.p.name))>=0; }))||(d.x&&list.some(function(r){ var x=d.x[talKey(r.p.name)]; return x&&SK_GENERIC[x]; }));
  var generic=!cnt&&d.s.length===1&&SK_GENERIC[d.s[0]];
  var h='<div class="assoc"><div class="row" style="margin:0;gap:6px;align-items:center"><b style="font-size:14px">Associated skill'+(cnt>1?'s':'')+'</b>';
  h+=base.map(function(id,i){ return '<span class="row" style="margin:0;gap:2px"><select data-assoc="'+esc(k)+'|'+i+'" aria-label="Associated skill for '+esc(k)+'">'+skOpts(id,d.s)+'</select><button class="link" data-a="assocDel" data-k="'+esc(k)+'" data-i="'+i+'" aria-label="Remove this associated skill" style="color:var(--muted);text-decoration:none;font-size:16px">×</button></span>'; }).join('');
  h+=ex.map(function(x){ return '<span class="tag" title="Added by the '+esc(x.by)+' talent">'+esc((SKN[x.id]||[])[1]||x.id)+' · '+esc(talKey(x.by).replace(/\b\w/g,function(c){ return c.toUpperCase(); }))+'</span>'; }).join('');
  h+='<select data-assoc="'+esc(k)+'|new" aria-label="Add an associated skill for '+esc(k)+'"><option value="">'+(cnt?'+ another skill…':'Choose the skill…')+'</option>'+skOpts('',d.s)+'</select></div>';
  h+='<p class="note" style="margin:4px 0 0">'+(cnt?'<b>'+plural(g,'free rank')+'</b>'+(cnt>1?' in each':'')+': 5 × '+plural(n,'talent')+' in this sphere'+(dbT?' (not counting '+plural(dbT,'bonus talent')+' from its drawbacks)':'')+(5*n>D.lvl?', capped at your Hit Dice ('+D.lvl+')':'')+'. They cost no skill points.':(generic?'Choose the line for '+esc(d.w)+'. If you don’t have one, add it with “+ another” next to '+esc((SKN[d.s[0]]||[])[1]||'it')+' on the Skills tab, so it stays apart from other '+esc((SKN[d.s[0]]||[])[1]||'')+' skills.':'Choose the skill this sphere gives free ranks in.'))+(d.w?' Wiki: '+esc(d.w)+'.':'')+(choice?' One of your talents here adds another associated skill: add it with “+ another skill”.':'')+(d.dup&&base.some(function(x,i){ return base.indexOf(x)!==i; })?' A skill listed twice (two packages with the same skill) gets its ranks once, plus the shared-skill competence bonus.':'')+'</p></div>';
  return h; }
function bonusWarn(){
  var w=clsList().filter(function(x){ return D.cc[x[0]]&&x[1].cast!=='none'&&n0(x[1].bonusTalents)===2; });
  return w.length?'<p class="warn" style="margin-bottom:0">The sheet now adds the 2 bonus magic talents for casting itself. If '+esc(w.map(function(x){return x[1].name;}).join(', '))+'’s “Bonus talents 2” was for those, set it to 0 on the Build tab, or they count twice.</p>':'';
}
function rPicks(){
  var refs=pickRefs().filter(function(r){ return r.p.kind!=='talent'; }), h='<div class="cols"><div class="col" style="flex:999 1 640px">';
  h+='<section class="card"><div class="tiles">'+tile('Feats',D.featsHave+' / '+D.featsExpected,'1 per odd level + bonus feats')+tile('Bonus feats',refs.filter(function(r){return r.p.kind==='bonus';}).length,'don’t use a feat slot')+tile('Class features',refs.filter(function(r){return r.p.kind==='feature';}).length,'')+tile('Traits & other',refs.filter(function(r){return r.p.kind==='trait';}).length,'')+'</div>'+
    '<p class="note">Your record of everything chosen. If one changes a number, add a modifier for it (“+ Modifier” starts one with its name). Talents have their own tab.</p>'+(refs.length?openAllBtns():'')+'</section>';
  h+='<datalist id="pkHeads">'+pkHeads().map(function(g){ return '<option value="'+esc(g)+'">'; }).join('')+'</datalist>';
  KINDS.filter(function(k){return k[0]!=='talent';}).forEach(function(k){ var list=pkSorted(refs.filter(function(r){return (r.p.kind||'feat')===k[0];})); if(!list.length) return;
    var heads=[]; list.forEach(function(r){ var g=String(r.p.grp||''); if(g&&heads.indexOf(g)<0) heads.push(g); });
    h+='<section class="card"><h2>'+hCase(k[1]+'s')+'</h2>'+list.filter(function(r){ return !r.p.grp; }).map(function(r){ return pickRow(r,false); }).join('')+
      heads.map(function(g){ var l=list.filter(function(r){ return r.p.grp===g; }); return '<h3 style="margin:12px 0 4px">'+esc(g)+' <span class="tag">'+l.length+'</span></h3>'+l.map(function(r){ return pickRow(r,false); }).join(''); }).join('')+'</section>'; });
  h+='</div><div class="col" style="flex:1 1 320px"><section class="card"><h2>Add One</h2><div class="fields"><label class="fld wide"><span>Name</span><input type="text" id="pk-name"></label><label class="fld"><span>Kind</span><select id="pk-kind">'+KINDS.filter(function(k){return k[0]!=='talent';}).map(function(k){return '<option value="'+k[0]+'">'+k[1]+'</option>';}).join('')+'</select></label>'+
    '<label class="fld"><span>Taken at</span><select id="pk-lvl">'+lvlOpts(0)+'</select></label></div><label class="fld"><span>Notes</span><textarea id="pk-notes" rows="2"></textarea></label><div class="row"><button class="primary" data-a="addPick">Add</button></div></section></div></div>';
  return h;
}

/* ---------- MODIFIERS ---------- */
function secOf(m){ return m.when==='sit'?'sit':m.when==='toggle'&&m.group?'g:'+m.group:m.grp?'h:'+m.grp:'always'; }
function modHeads(){ var o={}; (ch.mods||[]).forEach(function(m){ if(m.when!=='sit'&&m.when!=='toggle'&&m.grp) o[m.grp]=1; }); return Object.keys(o).sort(function(a,b){ return a.localeCompare(b); }); }
/* drag to reorder: desktop (a fine pointer) only; ↑ ↓ everywhere */
var FINE=!!(window.matchMedia&&window.matchMedia('(pointer:fine)').matches);
function dragH(type,id){ return FINE?'<span class="drag" draggable="true" data-drag="'+type+'" data-id="'+esc(id)+'" title="Drag to move" aria-hidden="true">⠿</span>':''; }
function secOpts(){ return [['always','Always on']].concat(modHeads().map(function(g){ return ['h:'+g,'Always on › '+g]; })).concat([['h:+','Always on › New heading…'],['sit','Situational (reminder)']]).concat((ch.groups||[]).map(function(g){return ['g:'+g.id,'Toggle: '+g.name];})).concat((ch.customRules||[]).map(function(r){return ['g:'+r.id,'House rule: '+r.name];})); }
function modRows(list,sit){
  if(!list.length) return '<p class="empty" style="margin:6px 0">None yet.</p>';
  var TL={}; targetOpts().forEach(function(o){ TL[o[0]]=o[1]; });
  return '<div class="table-wrap"><table class="modt"><tr><th><span class="sr-only">Move</span></th><th>Source</th><th>Value or formula</th><th>Affects</th><th>Type</th>'+(sit?'<th>Applies when…</th>':'')+'<th>Section</th><th><span class="sr-only">Actions</span></th></tr>'+list.map(function(x){ var m=x.m, i=x.i, p='mods.'+i+'.';
    return '<tr data-drop="mod" data-id="'+esc(m.id)+'"><td class="c-mv">'+dragH('mod',m.id)+'<button class="mini mv" data-a="modMv" data-i="'+i+'" data-n="-1" aria-label="Move up">↑</button><button class="mini mv" data-a="modMv" data-i="'+i+'" data-n="1" aria-label="Move down">↓</button></td><td class="c-src" data-l="Source"><input type="text" data-f="'+p+'src" value="'+esc(m.src)+'" aria-label="Source"></td>'+
      '<td class="c-val" data-l="Value"><input type="text" data-f="'+p+'val" value="'+esc(m.val)+'" aria-label="Value"><div class="fres" style="max-width:16rem;white-space:normal">'+fRes(m.val)+'</div></td>'+
      '<td class="c-tgt" data-l="Affects"><input type="text" data-tgt="'+i+'" list="tgtList" value="'+esc(TL[m.target]||m.target)+'" aria-label="Affects (type to search)" title="Type to search, e.g. reflex, climb, fire"></td>'+
      '<td class="c-typ" data-l="Type"><select data-f="'+p+'type" aria-label="Type">'+TYPES.map(function(t){return '<option'+(t===m.type?' selected':'')+'>'+t+'</option>';}).join('')+'</select></td>'+
      (sit?'<td class="c-sit" data-l="Applies when"><input type="text" data-f="'+p+'note" value="'+esc(m.note||'')+'" aria-label="Applies when"></td>':'')+
      '<td class="c-sec" data-l="Section"><select data-msec="'+i+'" aria-label="Section">'+secOpts().map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===secOf(m)?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select></td>'+
      '<td class="c-del"><button class="mini danger" data-a="delMod" data-i="'+i+'" aria-label="Remove '+esc(m.src)+'">×</button></td></tr>'; }).join('')+'</table></div>';
}
function rMods(){
  var all=(ch.mods||[]).map(function(m,i){return {m:m,i:i};}), by=function(sec){ return all.filter(function(x){return secOf(x.m)===sec;}); };
  var h='<datalist id="tgtList">'+targetOpts().map(function(o){ return '<option value="'+esc(o[1])+'">'; }).join('')+'</datalist><section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Modifiers</h2><span class="row" style="margin:0"><button class="mini primary" data-a="commonToggles">Add common toggles…</button><button class="mini" data-a="importPreset">Import preset…</button><button class="mini" data-a="addGroup">New toggle</button></span></div>'+
    '<p class="note">One row per bonus or penalty. Same-type bonuses don’t stack (the highest counts); untyped, dodge, circumstance and penalties add up. A <b>toggle</b> switches its rows on together (a buff, a stance, Power Attack) from the Sheet tab. Move a row with its Section menu.</p></section>';
  h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Always On</h2><button class="mini" data-a="addMod" data-sec="always">Add a row</button></div><p class="note">Feats, traits, racial bonuses, gear you always wear. File rows under your own headings with the Section menu (Always on › New heading…); move them with ↑ ↓'+(FINE?' or drag ⠿':'')+'.</p>'+modRows(by('always'))+
    modHeads().map(function(g){ return '<details class="modhead" data-keep="mh-'+esc(slug(g))+'" open><summary><h3 style="display:inline">'+esc(g)+'</h3> <span class="tag">'+by('h:'+g).length+'</span> <button class="link" data-a="modHeadRen" data-k="'+esc(g)+'" style="font-size:12.5px">Rename</button></summary>'+modRows(by('h:'+g))+'</details>'; }).join('')+'</section>';
  (ch.groups||[]).forEach(function(g,gi){
    h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><span class="row" style="margin:0;flex:1 1 300px"><button class="mini" data-a="grp" data-id="'+esc(g.id)+'" aria-pressed="'+!!g.on+'" style="min-width:52px">'+(g.on?'On':'Off')+'</button>'+
      '<input type="text" data-f="groups.'+gi+'.name" value="'+esc(g.name)+'" aria-label="Toggle name" style="font-family:var(--f-display);font-size:19px;font-weight:700;flex:1 1 200px">'+
      (tabOn('poss')?fC('groups.'+gi+'.body','Body effect (paused while you possess something)'):'')+'<select data-f="groups.'+gi+'.kind" aria-label="Kind">'+[['buff','Buff'],['stance','Stance (one at a time)'],['option','Option']].map(function(o){return '<option value="'+o[0]+'"'+(g.kind===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></span>'+
      '<span class="row" style="margin:0"><button class="mini" data-a="addMod" data-sec="g:'+esc(g.id)+'">Add a row</button><button class="mini" data-a="exportGroup" data-id="'+esc(g.id)+'">Export preset</button><button class="mini danger" data-a="delGroup" data-id="'+esc(g.id)+'">Remove toggle</button></span></div>'+modRows(by('g:'+g.id))+notesBox('groups.'+gi+'.notes',g.notes)+'</section>';
  });
  (ch.customRules||[]).forEach(function(r){ var l=by('g:'+r.id); if(!l.length) return; h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>House Rule: '+esc(r.name)+'</h2><span class="note">'+(r.on?'On':'Off')+' (House Rules tab)</span></div>'+modRows(l)+'</section>'; });
  h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Situational</h2><button class="mini" data-a="addMod" data-sec="sit">Add a row</button></div><p class="note">Never added to totals; shown as a blue reminder next to the number (+2 vs fear, +4 vs nonlethal…).</p>'+modRows(by('sit'),true)+'</section>';
  var V=D.V, vars=[['lvl','character level'],['hd','Hit Dice'],['bab','base attack'],['cl','caster level'],['msb','magic skill bonus'],['castlv','casting class levels'],['castmod','casting modifier'],['pm','practitioner modifier'],['om','operative modifier'],['ranks.diplomacy','ranks in a skill (ranks.alchemy for Craft (alchemy), ranks.knowledgearcana…)'],['lvl.bravo','levels in one class'],['str','… cha: ability modifiers'],['dc','magic DC'],['mdc','martial DC'],['spmax','spell points'],['close','close range (ft)'],['medium','medium range'],['long','long range'],['durcl','CL for durations (+Wis with the house rule)']];
  h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Writing values and formulas</h2><button class="mini" data-a="fhelp">Open the formula guide</button></div>'+fGuideHTML(false)+'</section>';
  return h;
}

function fGuideHTML(full){
  var V=D.V, vars=[['lvl','character level (also: level)'],['hd','Hit Dice (also: hit dice)'],['bab','base attack bonus'],['cl','caster level'],['msb','magic skill bonus'],['castlv','casting class levels'],['castmod','casting modifier'],['pm','practitioner modifier'],['om','operative modifier'],['ranks.diplomacy','ranks in a skill (ranks.alchemy for Craft (alchemy), ranks.knowledgearcana…)'],['lvl.bravo','levels in one class'],['str','dex con int wis cha: ability modifiers'],['dc','magic DC'],['mdc','martial DC'],['spmax','spell points'],['close','close range (ft)'],['medium','medium range'],['long','long range'],['durcl','CL for durations'],['wlvl','wraith level (Possession)']];
  var h='<p class="note">A plain number works (<i>2</i>, <i>-1</i>). For anything that grows, write it like a calculator using the names below. Words like <i>minimum</i>, <i>half</i> and <i>per</i> are understood too, and the sheet shows how it read them.</p>'+
    '<div class="table-wrap"><table><tr><th>You want</th><th>Write</th><th>Or say</th><th class="num">Now</th></tr>'+FEXAMPLES.map(function(x){ var r=fParse(x[1],V).v; return '<tr><td>'+esc(x[0])+'</td><td><code class="goldtxt">'+esc(x[1])+'</code></td><td>'+(x[2]?'<code>'+esc(x[2])+'</code>':'')+'</td><td class="num">'+(isNaN(r)?'—':sgn(r))+'</td></tr>'; }).join('')+'</table></div>'+
    '<p class="note"><b>max(a, b)</b> takes the bigger one, so <i>max(3, hd)</i> means “Hit Dice, but at least 3”. <b>min(a, b)</b> takes the smaller, so <i>min(5, wis)</i> means “Wis, at most 5”. <b>floor()</b> rounds down, as Pathfinder does.</p>';
  h+='<details data-keep="fvars"'+(full?' open':'')+'><summary>Every name you can use, with its value now</summary><div class="tiles">'+vars.map(function(v){ return '<div class="tile"><span class="k" style="text-transform:none;color:var(--gold);font-family:monospace;font-size:13px">'+v[0]+'</span><span class="v" style="font-size:16px">'+(v[0]==='str'?AB.map(function(a){return sgn(V[a]);}).join(' '):V[v[0]])+'</span><span class="n">'+v[1]+'</span></div>'; }).join('')+'</div></details>';
  return h;
}

/* ---------- ACTIONS & RESOURCES ---------- */
function rActs(){
  var h='<div class="cols"><div class="col">';
  h+='<section class="card"><div class="cardhead"><h2>Resources</h2><button class="mini" data-a="addRes">Add a resource</button></div><p class="note">Anything you spend and get back: spell points (max: <i>spmax</i>), martial focus (max: <i>1</i>), uses per day (<i>3+wis</i>). Pools that build up during a fight and go away after it (tension, a delayed damage pool) use “Empties on a short rest”; a long rest empties them too.</p>';
  (ch.resources||[]).forEach(function(r,i){ var p='resources.'+i+'.';
    h+='<div class="edit"><div class="fields top">'+fT(p+'name','Name','',' wide')+fF(p+'max','Maximum')+fN(p+'cur','Now',' min="0"')+fS(p+'reset','Resets',[['long','Long rest (refills)'],['short','Short rest (refills)'],['short0','Empties on a short rest'],['long0','Empties on a long rest'],['none','Never (by hand)']])+'<button class="mini danger" data-a="delRes" data-i="'+i+'" style="align-self:flex-end">Remove</button></div></div>';
  });
  h+='</section></div><div class="col">';
  h+='<section class="card"><div class="cardhead"><h2>Actions</h2><span class="row" style="margin:0"><button class="mini" data-a="importPreset">Import preset…</button><button class="mini" data-a="addAct">Add an action</button></span></div>'+
    '<p class="note">Cost, DC, range and duration can be formulas, so they keep up as you level. Range can be <i>close</i>, <i>medium</i> or <i>long</i>. “Turns on” switches a toggle when used (a stance).</p>';
  h+='<datalist id="sphActList">'+sphereNames().map(function(n){ return '<option value="'+esc(n)+'">'; }).join('')+'</datalist>';
  (ch.actions||[]).forEach(function(a,i){ var p='actions.'+i+'.', ai=actInfo(a);
    h+=itemD('ac-'+a.id,'<span class="nm">'+esc(a.name||'(unnamed)')+'</span><span class="tag">'+esc(a.act||'')+'</span>'+(tempPaused({src:a.name})?'<span class="tag" title="Named after a temporary talent that isn’t active: it can’t be used until that talent is on again">temporary talent off</span>':'')+'<span class="snip">'+esc(ai.bits.join(' · ')||snip(a.text))+'</span>','<div class="edit"><div class="fields">'+fT(p+'name','Name','',' wide')+fS(p+'act','Action',ACTS.map(function(x){return [x,x];}))+fS(p+'res','Costs',[['','Nothing']].concat((ch.resources||[]).map(function(r){return [r.id,r.name];})))+(a.res?fF(p+'cost','How many',false,i):'')+'</div>'+
      '<div class="fields">'+fS(p+'dcBase','DC',[['none','No DC'],['magic','Magic DC ('+D.dc+')'],['martial','Martial DC ('+D.mdc+')'],['custom','Custom formula']])+(a.dcBase==='custom'?fF(p+'dc','DC formula',false,i):'')+fT(p+'save','Save',' style="width:9rem"')+fF(p+'range','Range',true,i)+fF(p+'dur','Duration',true,i)+fT(p+'unit','Unit',' style="width:7rem"')+fS(p+'group','Turns on',groupOpts())+'</div>'+
      '<div class="fields"><label class="fld"><span>Sphere (for its own DC)</span><input type="text" data-f="'+p+'sphere" value="'+esc(a.sphere||'')+'" list="sphActList" style="width:10rem"></label>'+fS(p+'freq','How often',FREQ)+'</div>'+
      '<label class="fld"><span>What it does</span><textarea data-f="'+p+'text" rows="2">'+esc(a.text||'')+'</textarea></label>'+fxEditor(a,i)+'<div class="row"><span class="spacer"></span><button class="mini" data-a="exportAct" data-i="'+i+'">Export preset</button><button class="mini danger" data-a="delAct" data-i="'+i+'">Remove</button></div></div>');
  });
  if(!(ch.actions||[]).length) h+='<p class="empty">No actions yet.</p>';
  h+='</section></div></div>';
  return h;
}

