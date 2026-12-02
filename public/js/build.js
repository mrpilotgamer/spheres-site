/* Spheres Character Sheet: js/build.js. Character tabs: Build, Traditions, Possession, weapon and armor special abilities, Shapeshift, the History tab.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ---------- BUILD ---------- */
function rBuild(){
  var h='<div class="cols"><div class="col">';
  h+='<section class="card"><h2>Identity</h2><div class="fields">'+fT('name','Name','',' wide')+fT('player','Player')+fT('race','Race')+fS('alignment','Alignment',[['',''],['LG','LG'],['NG','NG'],['CG','CG'],['LN','LN'],['N','N'],['CN','CN'],['LE','LE'],['NE','NE'],['CE','CE']])+
    fT('pronouns','Pronouns')+fT('deity','Deity')+fS('size','Size',Object.keys(SIZES).map(function(z){return [z,SIZES[z][0]];}))+fN('baseSpeed','Base speed (ft)',' step="5" min="0"')+'</div>'+
    '<div class="fields">'+fT('languages','Languages','',' wide')+fS('age','Age',AGES.map(function(a){ return [a[0],a[1]]; }))+'</div>'+
    '<div class="fields">'+fT('profs','Weapon and armor proficiencies','',' wide')+'</div>'+
    (ch.rules.xp?'<div class="fields">'+fN('xp','Experience points',' min="0" step="100"')+fS('xpTrack','Progression',[['slow','Slow'],['medium','Medium'],['fast','Fast']])+'<span class="note" style="align-self:flex-end">'+xpNote()+'</span></div>':'')+'</section>';
  h+='<section class="card"><div class="cardhead"><h2>Ability Scores</h2><button class="mini" data-a="pointBuy">Point Buy</button></div><div class="table-wrap"><table class="stick abil"><tr><th>Ability</th><th class="num">Base</th><th class="num">Racial</th><th class="num">Level +1s</th><th class="num">Modifiers</th><th class="num" title="−1 on the modifier per 2 points">Damage</th><th class="num" title="Lowers the score">Drain</th><th class="num" title="No score (—): undead and constructs have no Con, mindless creatures no Int">None</th><th class="num">Score</th><th class="num">Mod</th></tr>'+
    AB.map(function(a){ var inc=(ch.levels||[]).filter(function(l){return l.inc===a;}).length, b=D.bd[a], mt=b.lines.filter(function(l){return l.type!=='base'&&l.type!=='racial'&&l.src!=='Drain'&&l.counts;}).reduce(function(s,l){return s+l.v;},0);
      return '<tr><td>'+ABN[a]+'</td><td class="num"><input type="number" data-f="abil.'+a+'" data-num="1" value="'+n0(ch.abil[a],10)+'" aria-label="'+ABN[a]+' base"></td><td class="num"><input type="number" data-f="racial.'+a+'" data-num="1" value="'+n0(ch.racial[a])+'" aria-label="'+ABN[a]+' racial"></td><td class="num">'+(inc?'+'+inc:'')+'</td><td class="num">'+(mt?sgn(mt):'')+'</td><td class="num"><input type="number" min="0" data-f="abilDmg.'+a+'" data-num="1" value="'+n0(ch.abilDmg[a])+'" aria-label="'+ABN[a]+' damage"></td><td class="num"><input type="number" min="0" data-f="abilDrain.'+a+'" data-num="1" value="'+n0((ch.abilDrain||{})[a])+'" aria-label="'+ABN[a]+' drain"></td><td class="num"><input type="checkbox" data-f="noAb.'+a+'"'+((ch.noAb||{})[a]?' checked':'')+' aria-label="'+ABN[a]+': no score"></td><td class="num big">'+scTxt(a)+'</td><td class="num">'+mdTxt(a)+(D.dmgPen[a]?' <span class="note" title="from ability damage">('+sgn(-D.dmgPen[a])+')</span>':'')+'</td></tr>'; }).join('')+'</table></div>'+
    '<div class="fields">'+fS('hpAb','Hit points & Fortitude use',[['con','Constitution'],['cha','Charisma (undead)'],['none','No ability (construct)']])+'</div><p class="note">Base is your rolled or point-buy score. +1s come from levels (chosen in the level-up dialog). Modifiers are typed bonuses from the Modifiers tab, like a belt or Rage.</p></section>';
  h+='<section class="card"><h2>Sphere Abilities</h2><div class="fields">'+fS('castAbil','Casting ability',[['int','Intelligence'],['wis','Wisdom'],['cha','Charisma'],['highest','Highest mental']])+fS('pracAbil','Practitioner ability',AB.map(function(a){return [a,ABN[a]];}))+pracMoreBox()+fS('opAbil','Operative ability',[['','Not chosen (highest mental for now)'],['int','Intelligence'],['wis','Wisdom'],['cha','Charisma']])+'</div>'+
    '<p class="note">Your casting tradition sets the casting ability; your class sets the practitioner modifier (Wisdom without one). The operative ability (skill talents) is Intelligence, Wisdom or Charisma, chosen when you first gain a skill talent (or your old casting ability if you traded spellcasting for skill expertise). Casting and practitioner are on the <button class="link" data-tab="trad">Traditions</button> tab too. House Rules can change what they feed (House Rules tab).</p></section>';
  h+='<section class="card"><h2>Movement and Defenses</h2><div class="fields">'+['climb','swim','fly','burrow'].map(function(m){ return fN('move.'+m,{climb:'Climb',swim:'Swim',fly:'Fly',burrow:'Burrow'}[m]+' (ft)',' min="0" step="5" style="width:5rem"'); }).join('')+
      fS('move.flyMan','Fly maneuverability',[['clumsy','Clumsy (−8)'],['poor','Poor (−4)'],['average','Average'],['good','Good (+4)'],['perfect','Perfect (+8)']])+
      fS('armorSpeed','Armor slows you',[['none','Normally'],['medium','Not in medium armor (Armor Training I)'],['all','Not in medium or heavy armor'],['allload','Never (Slow and Steady)']])+'</div>'+
    '<h3>Damage Reduction</h3>'+(ch.dr||[]).map(function(d,i){ var b='dr.'+i+'.'; return '<div class="fields" style="margin:4px 0">'+fT(b+'src','Source','',' wide')+fF(b+'val','Amount')+fT(b+'bypass','Bypassed by (blank = —)',' style="width:9rem"')+fS(b+'group','Only while',groupOpts())+'<button class="mini danger" data-a="drDel" data-i="'+i+'" style="align-self:flex-end">×</button></div>'; }).join('')+
    '<button class="mini" data-a="drAdd">Add damage reduction</button><p class="note">The best value for each bypass counts (DR 5/cold iron and DR 10/adamantine both show). Energy resistances are modifiers: “Fire resistance” and so on.</p></section>';
  h+='</div><div class="col">';
  /* classes */
  h+='<section class="card"><div class="cardhead"><h2>Classes</h2><span class="row" style="margin:0"><button class="mini primary" data-a="addLibClass">Add from the class list</button><button class="mini" data-a="addClass">Add a blank class</button></span></div><p class="note">Describe each class once: its progressions do the rest. Archetypes are just a different description (rename it, change what it gets).</p>';
  var cl=clsList(); h+=xtalNote();
  if(!cl.length) h+='<p class="empty">No classes yet. Level Up adds one, or add it here first.</p>';
  cl.forEach(function(x){ var id=x[0], k=x[1], p='classes.'+id+'.';
    h+='<div class="edit"><div class="fields">'+fT(p+'name','Name','',' wide')+fN(p+'hd','Hit die',' min="4" max="12" step="2"')+fS(p+'bab','Base attack',Object.keys(BABP).map(function(b){return [b,BABP[b][1]];}))+fN(p+'skills','Skill ranks / level',' min="0"')+'</div>'+
      '<div class="row"><span class="note">Good saves</span>'+['fort','ref','will'].map(function(s){ return '<label class="ck"><input type="checkbox" data-in="'+p+'good" data-v="'+s+'"'+((k.good||[]).indexOf(s)>=0?' checked':'')+'> '+({fort:'Fort',ref:'Ref',will:'Will'})[s]+'</label>'; }).join('')+'</div>'+
      '<div class="fields">'+fS(p+'cast','Casting',Object.keys(CASTP).map(function(c){return [c,CASTP[c]];}))+fS(p+'martial','Martial',Object.keys(MARTP).map(function(c){return [c,MARTP[c]];}))+fS(p+'skill','Skill expertise',Object.keys(SKILLP).map(function(c){return [c,SKILLP[c]];}))+fS(p+'talents','Talents (guide)',Object.keys(TALP).map(function(c){return [c,TALP[c]];}))+fN(p+'bonusTalents','Bonus talents',' min="0"')+fS(p+'talx','More talents from class features',Object.keys(TALX).map(function(c){return [c,TALX[c]];}))+fS(p+'utilx','Extra [utility] talents',[['','None'],['even','At every even level'],['odd','At every odd level']])+fC(p+'prestige','Prestige class saves')+fC(p+'util','Utilitarian progression (variant: trade some magic or combat talents for [utility] ones)')+'</div>'+
      (D.xtal&&n0(k.bonusTalents)>0?'<p class="note warn" style="margin:0 0 6px">Your '+esc(xtalFeats(ch).map(function(x){ return x.name+(x.n>1?' ×'+x.n:''); }).join(', '))+' feat'+(xtalFeats(ch).length>1||D.xtal>1?'s':'')+' now count'+(D.xtal>1?'':'s')+' toward your talents on '+(D.xtal>1?'their':'its')+' own. If you raised “Bonus talents” here for '+(D.xtal>1?'them':'it')+', lower it so '+(D.xtal>1?'they aren’t':'it isn’t')+' counted twice. <button class="link" data-a="xtalFix" data-id="'+esc(id)+'" data-n="'+Math.min(D.xtal,n0(k.bonusTalents))+'">Lower Bonus talents by '+Math.min(D.xtal,n0(k.bonusTalents))+'</button></p>':'')+
      '<details data-keep="cs-'+esc(id)+'"><summary>Class Skills ('+(k.classSkills||[]).length+')'+(D.tradeSkills?' · not used: your trade tradition sets class skills':'')+'</summary><div class="skgrid" style="max-height:none">'+SKILLS.map(function(s){ return '<label class="ck"><input type="checkbox" data-in="'+p+'classSkills" data-v="'+s[0]+'"'+((k.classSkills||[]).indexOf(s[0])>=0?' checked':'')+'> '+s[1]+'</label>'; }).join('')+'</div></details>'+
      '<label class="fld" style="margin-top:6px"><span>Class features (notes)</span><textarea data-f="'+p+'features" rows="2">'+esc(k.features||'')+'</textarea></label>'+
      (function(){ var auto=k.wiki?'':clsWiki(k), en=CLASSLIB.filter(function(e){ return e.c==='Spheres'; }).map(function(e){ return [clsSlug(e.n),e.n]; }).sort(function(a2,b2){ return a2[1].localeCompare(b2[1]); });
        return '<div class="fields">'+fS(p+'wiki','Class features from the wiki',[['',auto?'By its name ('+(en.filter(function(x){ return x[0]===auto; })[0]||['',auto])[1]+')':'By its name (no match)'],['-','None']].concat(en))+'</div>'+
          '<p class="note" style="margin:0 0 6px">Level Up fills in this class’s features from the wiki class table, with their text. An archetype renamed from a class keeps it; set it here if the name doesn’t match.</p>'; })()+
      /* class presets: caster level for a sphere, free and required spheres at 1st level (blank = none; cleared = the class list's) */
      (function(){ var ph=function(f){ var t=typeof k[f]==='string'; return t?'':' placeholder="'+esc(clsPre((function(){ var o=Object.assign({},k); o[f]=null; return o; })(),f).join(', ')||'none')+' (class list)"'; };
        var inp=function(f,lab){ return '<label class="fld"><span>'+lab+'</span><input type="text" data-f="'+p+f+'" value="'+esc(typeof k[f]==='string'?k[f]:'')+'"'+ph(f)+' style="width:11rem"></label>'; };
        return '<div class="fields">'+inp('scl','Class level as caster level for')+inp('bs','Free base sphere at 1st level')+inp('rs','Required sphere at 1st level')+'</div>'+
          '<p class="note" style="margin:0 0 6px">From the class features: the sphere’s caster level counts this class’s full level (stacking with other classes), and level 1 fills in the spheres. Sphere names, separated by commas.</p>'; })()+
      /* archetypes from the wiki (2026-11-12): ticked ones change what level up fills in */
      (function(){ var sl=clsWiki(k); if(!sl) return ''; var st=cwState(sl);
        if(st==='none'||st==='loading') return '<p class="note" data-cwneed="'+esc(sl)+'" style="margin:0 0 6px">Loading the archetypes…</p>';
        var d=cwOf(k); if(!d||!(d.a||[]).length) return '';
        var on=(k.arch||[]).map(wkNorm), mine=cwArchs(d,k), seen={}, clash=[];
        mine.forEach(function(a,i){ mine.slice(i+1).forEach(function(b2){ var c=cwArchClash(d,a,b2); if(c) clash.push(a[0]+' and '+b2[0]+' both change '+c); }); });
        var blockBy=function(a){ if(on.indexOf(wkNorm(a[0]))>=0) return null; for(var i=0;i<mine.length;i++){ var c=cwArchClash(d,a,mine[i]); if(c) return [mine[i][0],c]; } return null; };
        var sum=function(a){ var R={}, M={}; a[2].forEach(function(x){ (x[3]||[]).forEach(function(r){ var nm=cwName(d.f[r[0]][0]).replace(/\s*\((Ex|Su|Sp)\)$/,'')+(r[1]?' at '+r[1]:''); (r[2]==='r'?R:M)[nm]=1; }); });
          a[2].forEach(function(x){ (x[5]||[]).forEach(function(c){ var f0=d.f[c[0]], o0=f0&&(f0[2]||[])[c[1]]; if(o0) (c[2]==='r'?R:M)[cwName(o0[0])+' ('+cwName(f0[0]).replace(/\s*\((Ex|Su|Sp)\)$/,'')+')']=1; }); (x[7]||[]).forEach(function(c){ var f0=d.f[c[0]]; if(f0) M[c[1]+' (part of '+cwName(f0[0]).replace(/\s*\((Ex|Su|Sp)\)$/,'')+')']=1; }); });
          var b=[]; if(Object.keys(R).length) b.push('Replaces '+Object.keys(R).join(', ')); if(Object.keys(M).length) b.push('changes '+Object.keys(M).join(', '));
          /* its numbers: saves, base attack, hit die, ranks, class skills */
          var st=a[3]||{}, sk=function(x){ return ((SKN[x]||[])[1])||x; }, nb=[];
          if(st.g) nb.push('good '+(st.g.map(function(x){ return ({fort:'Fort',ref:'Ref',will:'Will'})[x]; }).join(', ')||'no')+' saves'); if(st.bab) nb.push((BABP[st.bab]||[0,st.bab])[1].replace(/ \(.*\)$/,'').toLowerCase()+' BAB'); if(st.hd) nb.push('d'+st.hd);
          if(st.sk) nb.push(st.sk+' + Int ranks'); if(st.cs) nb.push('its own class skills'); else if((st.ca||[]).length||(st.cr||[]).length) nb.push('class skills '+[(st.ca||[]).length?'+ '+st.ca.map(sk).join(', '):'',(st.cr||[]).length?'− '+st.cr.map(sk).join(', '):''].filter(Boolean).join(' '));
          if(st.trade) nb.push('a trade tradition for class skills'); if(nb.length) b.push(nb.join('; '));
          return b.length?b.join('; '):a[2].map(function(x){ return cwName(x[0]); }).slice(0,6).join(', ')+(a[2].length>6?'…':''); };
        return '<details data-keep="ar-'+esc(id)+'"><summary>Archetypes'+(mine.length?': '+esc(mine.map(function(a){ return a[0]; }).join(', ')):' ('+d.a.length+' on the wiki)')+'</summary>'+
          '<p class="note" style="margin:4px 0">Ticked archetypes change what level up fills in: replaced features are left out, altered ones are swapped for the archetype’s version, and the archetype’s own features come at their levels. On a class with levels, ticking or unticking one shows what it would swap first (retraining).</p>'+
          d.a.map(function(a){ var bl=blockBy(a); return '<label class="ck" style="display:flex;align-items:flex-start;gap:8px;margin:6px 0'+(bl?';opacity:.6':'')+'"><input type="checkbox" data-in="'+p+'arch" data-v="'+esc(a[0])+'"'+(on.indexOf(wkNorm(a[0]))>=0?' checked':'')+(bl?' disabled':'')+'><span><b>'+esc(a[0])+'</b> <a class="note" href="'+esc(WK_WIKI+a[1])+'" target="_blank" rel="noopener">Wiki ↗</a><br><span class="note">'+esc(sum(a))+'</span>'+
            (bl?'<br><span class="note warn">Can’t combine with '+esc(bl[0])+': both change '+esc(bl[1])+'.</span>':'')+'</span></label>'; }).join('')+
          '<p class="note" style="margin:4px 0">Archetypes of one class combine only when they replace or change different features; one that clashes with a ticked one can’t be ticked. The check uses the features each page names; read the wiki page when in doubt.</p>'+
          (clash.length?'<p class="note warn" style="margin:4px 0">'+esc(clash.join('. '))+': these can’t be taken together. Untick one.</p>':'')+'</details>'; })()+
      /* paths (Hedgewitch, Wraith): choose them here to change them later (level up's first level fills them in too) */
      (function(){ var d=cwOf(k); if(!d||!d.paths) return ''; var P=d.paths, on=(k.paths||[]).map(wkNorm), full=on.length>=P.n, skn=function(x){ return ((SKN[x]||[])[1])||x; };
        return '<details data-keep="pa-'+esc(id)+'"'+(on.length<P.n?' open':'')+'><summary>'+esc(cwName(d.f[P.f][0]))+(on.length?': '+esc((k.paths||[]).join(', ')):' (choose '+P.n+')')+'</summary>'+
          '<p class="note" style="margin:4px 0">Choose '+(P.n>1?P.n+' paths':'one')+'. A path adds its class skills'+(P.p.some(function(x){ return x.sph.length; })?', its sphere (free, with your class level as its caster level)':'')+(P.p.some(function(x){ return x.bs.length; })?', any sphere its benefit grants (free)':'')+(P.p.some(function(x){ return x.sec.length; })?', and its secrets to the secrets you can choose':'')+'; changing it takes those back.</p>'+
          P.p.map(function(x){ var me=on.indexOf(wkNorm(x.n))>=0, dis=!me&&full, sp=x.sph.length>1?'<select data-pthsph="'+esc(x.n)+'" data-cid="'+esc(id)+'" aria-label="'+esc(x.n)+' sphere">'+x.sph.map(function(o){ return '<option'+(((k.pathSph||{})[x.n]||x.sph[0])===o?' selected':'')+'>'+esc(o)+'</option>'; }).join('')+'</select>':'';
            var bits=[]; if(x.sph.length) bits.push(x.sph.join(' or ')+' sphere'); if(x.bs.length) bits.push(x.bs.join(', ')+' sphere (free)'); if(x.cs.length) bits.push('class skills '+x.cs.map(skn).join(', ')); if(x.sec.length) bits.push(plural(x.sec.length,'secret')+(x.gsec.length?' + '+plural(x.gsec.length,'grand secret'):''));
            return '<div style="margin:6px 0'+(dis?';opacity:.6':'')+'"><label class="ck" style="display:flex;align-items:flex-start;gap:8px"><input type="checkbox" data-pth="'+esc(x.n)+'" data-cid="'+esc(id)+'"'+(me?' checked':'')+(dis?' disabled':'')+'><span><b>'+esc(x.n)+'</b> <span class="note">'+esc(bits.join(' · '))+'</span></span></label>'+(me&&sp?'<div style="margin:2px 0 0 1.8rem">'+sp+'</div>':'')+
              '<details style="margin:2px 0 0 1.8rem"><summary class="note">What It Does</summary><div class="wkt" style="font-size:14px">'+mdLite(x.t)+'</div></details></div>'; }).join('')+'</details>'; })()+
      '<div class="row"><span class="note">'+(D.cc[id]?plural(D.cc[id],'level'):'No levels yet')+'</span><span class="spacer"></span>'+(D.cc[id]?'':'<button class="mini danger" data-a="delClass" data-id="'+esc(id)+'">Remove</button>')+'</div></div>';
  });
  h+='</section>';
  /* levels */
  h+='<section class="card"><div class="cardhead"><h2>Levels</h2><span class="row" style="margin:0"><button class="mini primary" data-a="levelUp">Level Up</button>'+(ch.levels.length?'<button class="mini danger" data-a="undoLevel">Remove level '+ch.levels.length+'</button>':'')+'</span></div>';
  if(ch.levels.length) h+='<div class="table-wrap"><table><tr><th>Lvl</th><th>Class</th><th class="num">HP</th><th>Favored</th><th>+1</th><th>Took</th></tr>'+ch.levels.map(function(l,i){ return '<tr><td>'+(i+1)+'</td><td>'+esc(ch.classes[l.cls]?ch.classes[l.cls].name:'?')+'</td><td class="num"><input type="number" min="0" data-f="levels.'+i+'.hp" data-num="1" value="'+n0(l.hp)+'" aria-label="Level '+(i+1)+' hit points"></td><td><select data-f="levels.'+i+'.fcb" aria-label="Level '+(i+1)+' favored class bonus">'+[['none','—'],['hp','+1 hp'],['skill','+1 skill'],['other','other']].map(function(o){return '<option value="'+o[0]+'"'+(l.fcb===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></td><td>'+((i+1)%4===0?'<select data-f="levels.'+i+'.inc" aria-label="Level '+(i+1)+' ability increase"><option value="">—</option>'+AB.map(function(a){return '<option value="'+a+'"'+(l.inc===a?' selected':'')+'>'+ABS[a]+'</option>';}).join('')+'</select>':'')+'</td><td class="note">'+esc((l.picks||[]).map(function(p){return p.name;}).join(', '))+'</td></tr>'; }).join('')+'</table></div>';
  else h+='<p class="empty">Level 0. Press Level Up to take 1st level.</p>';
  h+='<div class="fields">'+fN('bonusFeats','Bonus feats (race, other)',' min="0"')+fN('skillPerLevel','Extra skill ranks / level (race)',' min="0"')+fN('bonusRanks','Bonus skill ranks (spheres, feats)',' min="0"')+'</div></section>';
  h+='</div></div>';
  return h;
}

/* ---------- TRADITIONS ---------- */
var TRADK={casting:'Casting',martial:'Martial',trade:'Trade'};
var GKINDS=[['talent','Talent'],['bonus','Bonus feat'],['trait','Proficiency or other']];
var TRAD_ABOUT={
  casting:'How your magic works: its casting ability, its drawbacks (limits) and boons (strengths). Every 2 general drawbacks buy a boon; drawbacks left over give bonus spell points. Without one, magic is innate and uses Charisma. Taking one adds the 2 bonus magic talents every caster gets.',
  martial:'Where you learned to fight: usually two Equipment talents, a base combat sphere and one more talent, chosen at 1st level in place of your class’s weapon and armor proficiencies.',
  trade:'Your background and training: automatic trade talents and a skill sphere (competent), plus bonus talents at adroit rank. It replaces your class skills with Craft, Perception, Perform, Profession and the skills its trade talents give.',
  unified:'A casting and a martial tradition designed together under one name. It includes your 2 bonus magic talents, so it replaces both the martial tradition and those talents.'};
function rowBtns(name,path,i){ var n=linkedMods(name); return '<span class="row" style="margin:0;align-self:flex-end">'+(n?'<span class="note">'+plural(n,'modifier')+'</span>':'')+'<button class="mini" data-a="pickMod" data-name="'+esc(name)+'" title="Add a modifier named after it">+ Modifier</button><button class="mini danger" data-a="tradDel" data-p="'+path+'" data-i="'+i+'">Remove</button></span>'; }
function grantRows(k){
  var t=ch.traditions[k], p='traditions.'+k+'.grants.';
  var h=(t.grants||[]).map(function(g,i){ var b=p+i+'.', n=linkedMods(g.name);
    return itemD('gr-'+g.id,'<span class="nm">'+esc(g.name||'(unnamed)')+(pN(g)>1?' <b>×'+pN(g)+'</b>':'')+'</span><span class="tag'+(g.kind==='talent'&&isBase(g)?' gold':'')+'">'+(g.kind==='talent'&&isBase(g)?'Base sphere':esc((GKINDS.filter(function(x){ return x[0]===g.kind; })[0]||['','Other'])[1]))+(g.kind==='talent'&&g.sphere?' · '+esc(g.sphere):'')+'</span>'+(k==='trade'&&g.adroit?'<span class="tag">adroit</span>':'')+(n?'<span class="tag">'+plural(n,'modifier')+'</span>':'')+'<span class="snip">'+esc(snip(g.notes))+'</span>',
      '<div class="edit"><div class="fields">'+fS(b+'kind','Kind',GKINDS)+fT(b+'name','Name','',' wide')+
      (g.kind==='talent'?'<label class="fld"><span>Sphere</span><input type="text" data-f="'+b+'sphere" value="'+esc(g.sphere||'')+'" list="spheresList" style="width:10rem"></label>'+fS(b+'tkind','Type',TKINDS)+
        '<label class="ck" style="align-self:flex-end"><input type="checkbox" data-grbase="'+b.slice(0,-1)+'"'+(isBase(g)?' checked':'')+'> Base sphere (its base abilities come with it)</label>':'')+
      (g.kind==='talent'&&isBase(g)?'':fN(b+'n','Times taken',' min="1" max="50" placeholder="1" style="width:5rem"'))+(k==='trade'?fC(b+'adroit','Adroit only'):'')+'</div>'+notesBox(b+'notes',g.notes)+'<div class="row" style="margin:0;justify-content:flex-end">'+rowBtns(g.name,'traditions.'+k+'.grants',i)+'</div></div>'); }).join('');
  return '<h3>What It Gives</h3>'+(h||'<p class="empty">Nothing listed yet.</p>')+'<button class="mini" data-a="tradAdd" data-p="traditions.'+k+'.grants">Add a talent, feat or proficiency</button>';
}
function castingBody(){
  var t=ch.traditions.casting, T=D.trad, h='';
  h+='<div class="fields">'+fS('castAbil','Casting ability',[['int','Intelligence'],['wis','Wisdom'],['cha','Charisma'],['highest','Highest mental']])+fF('traditions.casting.sp','Extra spell points (special boons)')+'</div>';
  h+='<div class="list" style="margin:4px 0 6px">'+
    '<div class="li"><span style="flex:1">General drawbacks (some count as 2)</span><b>'+T.genD+'</b></div>'+
    '<div class="li"><span style="flex:1">Spent on boons (2 each)</span><b'+(T.short?' class="bad"':'')+'>'+Math.min(T.genD,2*T.boons)+(T.short?' · '+T.short+' short':'')+'</b></div>'+
    '<div class="li"><span style="flex:1">Left over → bonus spell points'+(D.castLv?'':' (once you have a casting class)')+'</span><b>'+T.left+' → +'+T.sp+'</b></div>'+
    (T.sphD?'<div class="li"><span style="flex:1">Sphere-specific drawbacks → bonus magic talents</span><b>+'+T.sphD+'</b></div>':'')+
    (T.bonus2?'<div class="li"><span style="flex:1">Bonus magic talents every caster gets</span><b>+2</b></div>':ch.traditions.mode==='unified'?'<div class="li"><span style="flex:1">Bonus magic talents</span><b class="note">listed in the tradition</b></div>':'')+'</div>';
  if(T.short) h+='<p class="bad">'+plural(T.boons,'boon')+' need '+2*T.boons+' general drawbacks; this tradition has '+T.genD+'.</p>';
  h+='<h3>Drawbacks</h3>';
  var OWNd=ownedSpheres(ch), onCard=function(d){ return d.kind==='sphere'&&sphKey(d.sphere)&&OWNd[sphKey(d.sphere)]; };
  var onSph=(t.drawbacks||[]).filter(onCard);
  var sphT=onSph.reduce(function(a,d){ return a+Math.max(1,n0(d.weight,1)); },0);
  if(onSph.length) h+='<p class="note">Sphere-specific ('+onSph.length+', +'+sphT+' magic talent'+(sphT>1?'s':'')+'): '+esc(onSph.map(function(d){ return (d.name||'unnamed')+' ('+d.sphere+(n0(d.weight,1)>1?', '+n0(d.weight,1)+' talents':'')+')'; }).join(', '))+'. They’re shown and edited on each sphere’s card. <button class="link" data-tab="talents">Open Talents</button></p>';
  h+=(t.drawbacks||[]).map(function(d,i){ var b='traditions.casting.drawbacks.'+i+'.'; if(onCard(d)) return '';
    return '<div class="edit"><div class="fields">'+fT(b+'name','Drawback','',' wide')+fS(b+'kind','Kind',[['general','General'],['sphere','Sphere-specific']])+
      (d.kind==='sphere'?'<label class="fld"><span>Sphere</span><input type="text" data-f="'+b+'sphere" value="'+esc(d.sphere||'')+'" list="spheresList" style="width:10rem"></label>'+fN(b+'weight','Talents it gives',' min="1" max="9"'):fN(b+'weight','Counts as',' min="1" max="4"'))+
      fT(b+'notes','Notes','',' wide')+rowBtns(d.name,'traditions.casting.drawbacks',i)+'</div>'+wkFold(d,'traditions.casting.drawbacks.'+i,'drawback')+(d.kind==='sphere'&&sphKey(d.sphere)?'<p class="note" style="margin:4px 0 0">Not counted yet: no talents in the '+esc(d.sphere)+' sphere. It moves to that sphere’s card when you have one.</p>':'')+'</div>'; }).join('')||'<p class="empty">No general drawbacks.</p>';
  h+='<button class="mini" data-a="tradAdd" data-p="traditions.casting.drawbacks">Add a drawback</button>';
  h+='<h3>Boons</h3>';
  h+=(t.boons||[]).map(function(d,i){ var b='traditions.casting.boons.'+i+'.';
    return '<div class="edit"><div class="fields">'+fT(b+'name','Boon','',' wide')+fT(b+'notes','Notes','',' wide')+rowBtns(d.name,'traditions.casting.boons',i)+'</div>'+wkFold(d,'traditions.casting.boons.'+i,'boon')+'</div>'; }).join('')||'<p class="empty">No boons.</p>';
  h+='<button class="mini" data-a="tradAdd" data-p="traditions.casting.boons">Add a boon</button>';
  return h;
}
/* more practitioner abilities (a second practitioner class with another one): ticked ones count, the highest modifier is used */
function pracMoreBox(){ var main=ch.pracAbil||'wis', on=ch.pracMore||[];
  return '<div class="fld"><span>Also from another practitioner class'+(D&&D.pmAll&&D.pmAll.length>1?' (using '+ABS[D.pmAb]+', '+sgn(D.pm)+')':'')+'</span><span class="row" style="margin:0;gap:4px 10px">'+AB.filter(function(a){ return a!==main; }).map(function(a){ return '<label class="ck"><input type="checkbox" data-in="pracMore" data-v="'+a+'"'+(on.indexOf(a)>=0?' checked':'')+'> '+ABS[a]+'</label>'; }).join('')+'</span></div>'; }
function martialBody(){
  return '<div class="fields">'+fS('pracAbil','Practitioner ability',AB.map(function(a){return [a,ABN[a]];}))+pracMoreBox()+'</div><p class="note">Set by your practitioner class (Wisdom if you have none), not the tradition; it’s here so it’s easy to find. With a second practitioner class, tick its ability too: the highest is used.</p>';
}
function tradeBody(){
  var t=ch.traditions.trade;
  return '<div class="fields">'+fS('traditions.trade.rank','Trade rank',[['competent','Competent (4 + Int ranks or fewer)'],['adroit','Adroit (5 + Int or more)']])+'</div>'+fC('traditions.trade.replace','Replaces my class skills (uncheck to keep class lists)')+
    '<details data-keep="tradesk"><summary>Class skills from its trade talents ('+(t.skills||[]).length+') · plus Craft, Perception, Perform, Profession</summary><div class="skgrid" style="max-height:none">'+
    SKILLS.filter(function(x){ return TRADE_AUTO.indexOf(x[0])<0; }).map(function(x){ return '<label class="ck"><input type="checkbox" data-in="traditions.trade.skills" data-v="'+x[0]+'"'+((t.skills||[]).indexOf(x[0])>=0?' checked':'')+'> '+x[1]+'</label>'; }).join('')+'</div></details>'+
    (function(){ var have=TRADE_AUTO.concat(t.skills||[]), p4=(t.plus4||[]).filter(function(s){ return have.indexOf(s)>=0; });
      return '<details data-keep="tradep4"><summary>Overlapping class skills: +4 instead of +3 ('+p4.length+')</summary>'+
        '<p class="note" style="margin:6px 0">When two of your (trade) talents grant the same class skill, you may swap the overlap for another class skill, up to 1 swap for every 2 (trade) talents. Each overlap you <b>don’t</b> swap gives that class skill <b>+4</b> instead of +3. Tick those here. (Each trade tradition marks them with *, “increased class skill bonus”.)</p>'+
        (t.replace===false?'<p class="note warn">Only used while the trade tradition replaces your class skills (the box above).</p>':'')+
        '<div class="skgrid" style="max-height:none">'+SKILLS.filter(function(x){ return have.indexOf(x[0])>=0; }).map(function(x){ return '<label class="ck"><input type="checkbox" data-in="traditions.trade.plus4" data-v="'+x[0]+'"'+(p4.indexOf(x[0])>=0?' checked':'')+'> '+x[1]+'</label>'; }).join('')+'</div></details>'; })()+
    (function(){ var M=D&&D.tradeMC||tradeMulti(ch), h='';
      if(M.rank&&M.rank!==(t.rank||'competent')) h+='<p class="note warn">Your classes make your trade rank <b>'+M.rank+'</b>: '+esc(M.why)+'. <button class="link" data-a="tradeRankSet" data-k="'+M.rank+'">Set it to '+M.rank+'</button></p>';
      else if(M.rank) h+='<p class="note">Trade rank '+M.rank+': '+esc(M.why)+'.</p>';
      h+='<p class="note">Multiclassing: each class after your first gives one trade talent (Vocation sphere) instead of its class skills'+(M.extra.length?'. Yours: <b>'+M.extra.length+'</b> ('+esc(M.extra.map(function(k){ return k.name||'class'; }).join(', '))+'), already added to your talent count; pick '+(M.extra.length>1?'them':'it')+' on the Talents tab':'; they’re added to your talent count automatically')+'.</p>';
      return h; })();
}
function tradCard(k,title,body,nameField,notesField){
  var on=k==='unified'?true:ch.traditions[k].on, h='<section class="card"><div class="cardhead"><h2>'+title+'</h2>';
  if(!on) return '<section class="card"><div class="row" style="margin:0"><span style="flex:1 1 200px"><b>No '+esc(title.toLowerCase())+'</b> <span class="note">· optional</span></span><button class="mini primary" data-a="tradToggle" data-k="'+k+'">Add</button></div><details data-keep="tab-'+k+'"><summary style="font-size:13px">What It Is</summary><p class="note">'+TRAD_ABOUT[k]+'</p></details></section>';
  h+='<span class="row" style="margin:0"><button class="mini" data-a="tradExport" data-k="'+k+'">Export</button><button class="mini danger" data-a="tradToggle" data-k="'+k+'">Remove</button></span></div>';
  h+='<div class="fields">'+fT(nameField,'Name','',' wide')+'</div>'+body+'<label class="fld" style="margin-top:10px"><span>Notes (what it says, GM changes)</span><textarea data-f="'+notesField+'" rows="2">'+esc(getPath(ch,notesField)||'')+'</textarea></label></section>';
  return h;
}
function rTrad(){
  var T=ch.traditions, uni=T.mode==='unified', h='', spheres={};
  pickRefs().forEach(function(r){ if(r.p.sphere) spheres[r.p.sphere]=1; });
  h+='<datalist id="spheresList">'+Object.keys(spheres).sort().map(function(k){return '<option value="'+esc(k)+'">';}).join('')+'</datalist>';
  h+='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Traditions</h2><span class="row" style="margin:0"><button class="mini" data-a="importPreset">Import…</button>'+
    '<button class="mini" data-a="tradMode" data-k="separate" aria-pressed="'+!uni+'">Casting + martial</button><button class="mini" data-a="tradMode" data-k="unified" aria-pressed="'+uni+'">Unified</button></span></div>'+
    '<p class="note">'+(uni?TRAD_ABOUT.unified:'Pick up to one of each. Talents a martial or trade tradition gives are free. Talents you list under your casting tradition are the 2 bonus magic talents every caster gets, so they use those 2 slots. All of them show on the <button class="link" data-tab="talents">Talents</button> and <button class="link" data-tab="picks">Feats & Features</button> tabs.')+'</p>';
  h+=bonusWarn()+'</section>';
  h+='<div class="cols"><div class="col">';
  if(uni) h+=tradCard('unified','Unified Tradition','<h3 style="font-size:16px">Magic Training</h3>'+castingBody()+grantRows('casting')+'<h3 style="font-size:16px;margin-top:22px">Martial Training</h3>'+martialBody()+grantRows('martial'),'traditions.unifiedName','traditions.unifiedNotes');
  else h+=tradCard('casting','Casting Tradition',T.casting.on?castingBody()+grantRows('casting'):'','traditions.casting.name','traditions.casting.notes');
  h+='</div><div class="col">';
  if(!uni) h+=tradCard('martial','Martial Tradition',T.martial.on?martialBody()+grantRows('martial'):'','traditions.martial.name','traditions.martial.notes');
  h+=tradCard('trade','Trade Tradition',T.trade.on?tradeBody()+grantRows('trade'):'','traditions.trade.name','traditions.trade.notes');
  h+='</div></div>';
  return h;
}

/* ---------- POSSESSION ---------- */
function possCost(c,mode,willing){ if(ch.possessCollective&&c.kind==='cohort') return 0; if(c.possFree) return 0; return (mode==='active'||!willing?1:0)+((ch.possessOpt||{}).failcost?n0(c.possFails):0); }
function spRes(){ return (ch.resources||[]).filter(function(r){ return r.max==='spmax'||/spell points/i.test(r.name||''); })[0]||null; }
function durUnits(s){ var m=/^(\d+) (\w+)/.exec(s||''); return m?{n:+m[1],u:m[2]}:null; }
function possDur(){ var c=possHost(); if(!c) return ''; var o=compStats(c), cr=hostCR(c,o), P=ch.possess, tier=possTier(cr.cr,D.wLvl||D.lvl,P.lengthen&&!!(ch.possessOpt||{}).lengthen), col=possActive()?'active':P.willing?'willing':'unwilling';
  return {text:durFill(POSS_DUR[col][tier],D.wLvl||D.lvl),rule:POSS_DUR[col][tier],cr:cr,col:col}; }
/* time left, in the units of the current duration (rounds, minutes…); passive and active time are traded 1 for 1 */
/* units used so far carry over when the duration row changes: "each time unit expended from a passive possession
   reduces the time available for an active possession by 1 time unit ... and vice versa" (1 for 1, whatever the units) */
function possUsedR(){ var P=ch.possess; return P&&P.total!=null&&P.left!=null?P.total-P.left:null; }
function possRetime(used){ var P=ch.possess; if(!P||used==null) return; var u=durUnits(possDur().text); if(!u){ P.total=P.left=null; P.unit=''; return; } P.total=u.n; P.left=Math.max(0,u.n-used); P.unit=u.u; }
function possTimerStart(){ var P=ch.possess; if(!P||!(ch.possessOpt||{}).timer) return; var u=durUnits(possDur().text); P.left=u?u.n:null; P.total=u?u.n:null; P.unit=u?u.u:''; }
function possStrip(){ var c=possHost(), P=ch.possess, act=possActive(), d=possDur();
  var h='<section class="card" style="border-color:var(--gold)"><div class="cardhead"><h2>Possessing '+esc(c.name||'a host')+'</h2><span class="row" style="margin:0"><span class="tag gold">'+(act?'Active':'Passive')+'</span><button class="link" data-tab="poss">Details</button></span></div>'+
    '<p class="note" style="margin:0">'+esc(d.text)+' ('+esc(d.rule)+') · host CR '+crText(d.cr.cr)+(d.cr.dflt?' (HD − 2)':'')+'</p>';
  if(act&&(D.hostAtk||[]).length) h+='<div style="margin-top:6px">'+D.hostAtk.map(function(a){ return '<div class="atk" style="margin-bottom:4px"><b class="nm">'+esc(a.name||'Attack')+'</b><span class="hit">'+a.its.map(sgn).join('/')+'</span><span>'+esc(a.dice||'')+(a.dmg?sgn(a.dmg):'')+'</span><span class="note">'+({primary:'primary natural',secondary:'secondary natural',melee:'melee weapon',ranged:'ranged'})[a.kind]+' · your BAB</span></div>'; }).join('')+'</div>';
  if(!act) h+='<p class="note">No control: you share its senses and can speak to it telepathically.</p>';
  h+='<div class="row">'+(ch.possessCollective?'':'<button class="mini" data-a="possMode">'+(act?'Switch to passive':'Take control (active)')+'</button>')+'<button class="mini" data-a="possEnd">End possession</button><button class="mini danger" data-a="possEnd" data-k="slain">Host was slain</button></div></section>';
  return h; }
/* ---------- weapon special abilities (optional): extra damage, conditions, crit-only dice, attack bonus, charges ---------- */
var WPROPS=[['Flaming','1d6','fire','always','',0],['Frost','1d6','cold','always','',0],['Shock','1d6','electricity','always','',0],['Corrosive','1d6','acid','always','',0],['Thundering','','sonic','crit','1d8',0],
  ['Flaming burst','1d6','fire','always','1d10',0],['Icy burst','1d6','cold','always','1d10',0],['Shocking burst','1d6','electricity','always','1d10',0],['Corrosive burst','1d6','acid','always','1d10',0],
  ['Holy','2d6','','vs evil','',0],['Unholy','2d6','','vs good','',0],['Axiomatic','2d6','','vs chaotic','',0],['Anarchic','2d6','','vs lawful','',0],['Bane','2d6','','vs (chosen type)','',2],
  ['Merciful','1d6','nonlethal','always','',0],['Vicious','2d6','','always','',0],['Wounding','1','bleed','always','',0],['Keen','','','note','',0],['Speed','','','note','',0]];
var WPROPN={}; WPROPS.forEach(function(x){ WPROPN[x[0].toLowerCase()]=x; });
/* burst dice scale with the critical multiplier: ×2 → 1d10, ×3 → 2d10, ×4 → 3d10 */
function critDice(d,crit){ var m=/[×x](\d)/.exec(String(crit||'×2')), mult=m?+m[1]:2, dm=/^(\d+)d(\d+)$/.exec(String(d||'').trim()); return dm&&mult>2?(+dm[1]*(mult-1))+'d'+dm[2]:d; }
function wpropText(w){ var on=(w.props||[]).filter(function(x){ return x.on!==false; }); if(!on.length) return '';
  var always=on.filter(function(x){ return (x.when||'always')==='always'&&x.dmg; }).map(function(x){ return ' + '+x.dmg+(x.dtype?' '+x.dtype:''); }).join('');
  var crit=on.filter(function(x){ return x.crit; }).map(function(x){ return 'crit +'+critDice(x.crit,w.crit)+(x.dtype?' '+x.dtype:''); });
  var vs=on.filter(function(x){ var wh=x.when||'always'; return wh!=='always'&&wh!=='crit'&&wh!=='note'&&(x.dmg||n0(x.atk)); }).map(function(x){ return '('+(n0(x.atk)?sgn(n0(x.atk))+' to hit, ':'')+(x.dmg?'+'+x.dmg+(x.dtype?' '+x.dtype:''):'')+' '+x.when+')'; });
  return {always:always,extra:crit.concat(vs).join(' · '),names:on.map(function(x){ return x.name; }).join(', ')}; }
/* ---------- armor and shield special abilities (optional) ----------
   eff: note | fort (fortification %) | sr | resist (energy) | skill (competence) | dr (with bypass) | mod (any target) */
var APROPS=[['Fortification (light)','fort',25],['Fortification (moderate)','fort',50],['Fortification (heavy)','fort',75],['Spell resistance','sr',13],['Energy resistance','resist',10,'fire'],['Improved energy resistance','resist',20,'fire'],['Greater energy resistance','resist',30,'fire'],
  ['Shadow','skill',5,'stealth'],['Improved shadow','skill',10,'stealth'],['Greater shadow','skill',15,'stealth'],['Slick','skill',5,'escape'],['Improved slick','skill',10,'escape'],['Greater slick','skill',15,'escape'],
  ['Invulnerability','dr',5,'magic'],['Arrow catching','mod',1,'ac','deflection','vs ranged attacks'],['Glamered','note'],['Ghost touch','note'],['Etherealness','note'],['Bolstering','note'],['Determination','note'],['Arrow deflection','note'],['Bashing','note'],['Blinding','note'],['Reflecting','note'],['Animated','note']];
var APROPN={}; APROPS.forEach(function(x){ APROPN[x[0].toLowerCase()]=x; });
var AP_EFF=[['note','Note only'],['fort','Fortification (%)'],['sr','Spell resistance'],['resist','Energy resistance'],['skill','Skill bonus (competence)'],['dr','Damage reduction'],['mod','Other modifier']];
function apropWorn(it,kind){ return !!(it&&(n0(it.bonus)||String(it.name||'').trim())); }
/* the numbers armor and shield abilities add (only while that armor or shield is in use) */
function apropMods(ch){ var out=[]; [['armor',ch.armor],['shield',ch.shield]].forEach(function(x){ var it=x[1]; if(!apropWorn(it)) return;
  (it.props||[]).forEach(function(q){ if(q.on===false) return; var src=(q.name||'Ability')+' ('+(it.name||x[0])+')', v=String(q.val||0);
    if(q.eff==='sr') out.push({src:src,target:'sr',val:v,type:'untyped',when:'always'});
    else if(q.eff==='resist') out.push({src:src,target:'resist.'+(q.energy||'fire'),val:v,type:'untyped',when:'always'});
    else if(q.eff==='skill') out.push({src:src,target:'skill.'+(q.skill||'stealth'),val:v,type:'competence',when:'always'});
    else if(q.eff==='mod'&&q.target) out.push({src:src,target:q.target,val:v,type:q.type||'untyped',when:q.cond?'sit':'always',note:q.cond||''}); }); }); return out; }
function apropDR(ch){ var out=[]; [ch.armor,ch.shield].forEach(function(it){ if(!apropWorn(it)) return; (it.props||[]).forEach(function(q){ if(q.on!==false&&q.eff==='dr') out.push({src:q.name||'Armor',val:String(q.val||0),bypass:q.bypass||'magic'}); }); }); return out; }
function apropLine(ch){ var bits=[]; [['Armor',ch.armor],['Shield',ch.shield]].forEach(function(x){ var it=x[1]; if(!apropWorn(it)) return; var on=(it.props||[]).filter(function(q){ return q.on!==false; }); if(!on.length) return;
  bits.push('<b>'+esc(it.name||x[0])+':</b> '+on.map(function(q){ return esc(q.name||'Ability')+(q.eff==='fort'?' '+n0(q.val)+'%':'')+(q.notes?' <span class="note">('+esc(String(q.notes).trim())+')</span>':''); }).join(', ')+on.filter(function(q){ return q.res; }).map(function(q){ var r=(ch.resources||[]).filter(function(y){ return y.id===q.res; })[0]; return r?' <button class="mini" data-a="apropUse" data-k="'+(x[0]==='Armor'?'armor':'shield')+'" data-id="'+esc(q.id)+'">'+esc(q.name||'Use')+' ('+n0(r.cur)+')</button>':''; }).join('')); });
  return bits.length?'<p class="note" style="margin-top:8px">'+bits.join('<br>')+'</p>':''; }
function apropBlock(kind){ var it=ch[kind]||{}, base=kind+'.props.';
  return '<details class="wprops" data-keep="ap-'+kind+'"'+((it.props||[]).length?' open':'')+'><summary style="font-size:13px">'+(kind==='armor'?'Armor':'Shield')+' special abilities'+((it.props||[]).length?' ('+it.props.length+')':' (optional: fortification, resistance, shadow…)')+'</summary>'+
    (it.props||[]).map(function(q,j){ var b=base+j+'.', e=q.eff||'note'; return '<div class="edit" style="margin:6px 0"><div class="fields">'+fC(b+'on','On')+fT(b+'name','Ability','',' wide')+selF(b+'eff','Does',AP_EFF,e)+
      (e!=='note'?fN(b+'val',e==='fort'?'Chance %':e==='skill'?'Bonus':'Amount'):'')+(e==='resist'?selF(b+'energy','Energy',ENERGY,q.energy||'fire'):'')+(e==='skill'?selF(b+'skill','Skill',SKILLS.map(function(x){ return [x[0],x[1]]; }),q.skill||'stealth'):'')+
      (e==='dr'?fT(b+'bypass','Bypassed by',' style="width:8rem"'):'')+(e==='mod'?selF(b+'target','Affects',targetOpts(),q.target||'ac')+selF(b+'type','Type',TYPES.map(function(t){ return [t,t]; }),q.type||'untyped')+fT(b+'cond','Only when (blank = always)','',''):'')+
      selF(b+'res','Spends',[['','(nothing)']].concat((ch.resources||[]).map(function(r){ return [r.id,r.name]; })),q.res||'')+(q.res?fT(b+'cost','Cost',' style="width:4rem"'):'')+
      '<button class="mini danger" data-a="apropDel" data-k="'+kind+'" data-j="'+j+'" style="align-self:flex-end" aria-label="Remove ability">×</button></div>'+(q.notes||e==='note'?notesBox(b+'notes',q.notes):'<button class="link" data-a="apropNote" data-k="'+kind+'" data-j="'+j+'" style="font-size:12.5px">+ notes</button>')+'</div>'; }).join('')+
    '<div class="row"><select id="apadd-'+kind+'" aria-label="Ability to add"><option value="">Custom ability</option>'+APROPS.map(function(x){ return '<option value="'+esc(x[0])+'">'+esc(x[0])+(x[1]!=='note'?' ('+(x[1]==='fort'?x[2]+'%':x[1]==='skill'?'+'+x[2]+' '+((SKN[x[3]]||[])[1]||''):x[1]==='resist'?x[2]+' '+x[3]:x[1]==='dr'?'DR '+x[2]+'/'+x[3]:x[1]==='sr'?'SR '+x[2]:'+'+x[2])+')':'')+'</option>'; }).join('')+'</select><button class="mini" data-a="apropAdd" data-k="'+kind+'">Add ability</button></div>'+
    '<p class="note">Works only while this '+kind+' is in use (not while possessing or in a form that melds gear). Fortification and notes show on the Sheet’s Defense card.</p></details>'; }
/* a note's first line, with the rest one tap away */
function wpropUse(w){ return (w.props||[]).filter(function(x){ return x.on!==false&&x.res; }).map(function(x){ var r=(ch.resources||[]).filter(function(y){ return y.id===x.res; })[0]; if(!r) return ''; return '<button class="mini" data-a="wpropUse" data-w="'+esc(w.id)+'" data-id="'+esc(x.id)+'" title="Spend '+esc(x.cost||'1')+' '+esc(r.name)+'">'+esc(x.name||'Use')+' ('+n0(r.cur)+')</button>'; }).join(''); }
function longNote(t){ var L0=String(t||'').trim().split(/\n+/), first=L0.shift(); return '<span class="note" style="flex-basis:100%">'+esc(first)+(L0.length?'<details class="more"><summary>more</summary>'+L0.map(function(x){ return '<div>'+esc(x)+'</div>'; }).join('')+'</details>':'')+'</span>'; }
function formSummary(info){ var bits=[];
  if(info.sizeSteps) bits.push(SIZES[D.size][0]+' ('+sgn(info.sizeSteps)+' size)');
  bits.push('Speed '+D.speed+' ft.'+Object.keys(D.moves).map(function(m){ return ', '+m+' '+D.moves[m]+(m==='fly'?' ('+(D.flyMan||'average')+')':''); }).join(''));
  if(info.na) bits.push('Natural armor +'+info.na); if(info.dodge) bits.push('Dodge +'+info.dodge+' AC');
  if(info.fx&&info.fx.length) bits.push(info.fx.join(', '));
  if(info.attacks.length) bits.push(info.attacks.map(function(w){ var a=D.atk[w.id]; return w.name+(a?' '+a.its.map(sgn).join('/')+' '+(a.dice||'')+(a.dmg?sgn(a.dmg):''):''); }).join(', '));
  if(info.meld) bits.push('Gear melded: armor and shield bonuses off');
  if(!info.hands) bits.push('No hands');
  return bits; }
function compFormLine(o){ var I=o.form||{}, v=o.view||{}; return [v.size&&v.size!=='M'?SIZES[v.size][0]:'',v.speed?'Speed '+v.speed:'',I.na?'natural armor +'+I.na:'',o.attacks.length?o.attacks.map(function(a){ return a.name+' '+a.dice; }).join(', '):'',I.meld?'gear melded':''].filter(Boolean).join(' · '); }
function shapeTimerBtns(S,id){ var d=id?' data-id="'+esc(id)+'"':'';
  return S.dur==='min'?'<span>Left: <b>'+shapeLeft(S)+'</b></span><button class="mini" data-a="shapeTick" data-n="1"'+d+'>−1 rd</button><button class="mini" data-a="shapeTick" data-n="10"'+d+'>−1 min</button>'+(n0(S.total)>=600?'<button class="mini" data-a="shapeTick" data-n="600"'+d+'>−1 h</button>':''):
    S.dur==='perm'?'<span class="tag">permanent</span>':'<span class="tag">concentrating</span>'; }
function formStrip(){ var I=D.form, S=ch.shape;
  return '<section class="card" style="border-color:var(--gold)"><div class="cardhead"><h2>In Form: '+esc(I.name)+'</h2><span class="row" style="margin:0"><span class="tag gold">'+esc(I.tf)+'</span><button class="link" data-tab="shape">Details</button></span></div>'+
    '<p class="note" style="margin:0">'+esc(formSummary(I).join(' · '))+(S&&S.left!=null?' · <b>'+shapeLeft(S)+'</b> left':S&&S.dur==='conc'?' · concentrating':S&&S.dur==='perm'?' · permanent':S&&S.dur==='free'?' · Second Skin':'')+'</p></section>'; }
/* which trait-granting Alteration talents you have: ticked by hand, or found among your Alteration talents by name */
var TAL_ALWAYS={'Alteration (base)':1,'Other':1};
function talGroups(){ var g={}; Object.keys(STRAIT).forEach(function(k){ if(!TAL_ALWAYS[STRAIT[k].g]) g[STRAIT[k].g]=1; }); Object.keys(TF).forEach(function(k){ if(!TF[k].blank) g[TF[k].n]=1; }); return Object.keys(g).sort(function(a,b){ return a.localeCompare(b); }); }
function talNorm(n){ return slug(String(n||'').replace(/[\(\[].*$/,'').replace(/\s+transformation\s*$/i,'').trim()); }
function talAuto(){ var o={}; pickRefs().forEach(function(r){ if(tempOn(ch,r.p)&&/^alteration$/i.test(String(r.p.sphere||'').trim())) o[talNorm(r.p.name)]=1; }); return o; }
function talKnown(g,auto){ var O=(ch.shapeOpt||{}).tal||{}, k=slug(g); return O[k]!==undefined?!!O[k]:!!(auto||talAuto())[k]; }
function talFilter(){ if((ch.shapeOpt||{}).showAll) return null; var a=talAuto(), on={}, any=false; talGroups().forEach(function(g){ if(talKnown(g,a)){ on[g]=1; any=true; } }); return any?on:null; }
function shapeLeft(S){ var r=n0(S.left), hrs=Math.floor(r/600), mins=Math.floor(r%600/10), rd=r%10;
  return r>=600?hrs+' h'+(mins?' '+mins+' min':''):r>=10?Math.floor(r/10)+' min'+(rd?' '+rd+' rd':''):r+' round'+(r===1?'':'s'); }
function shifterLvl(){ var n=0; Object.keys(D.cc||{}).forEach(function(id){ if(/shifter/i.test((ch.classes[id]||{}).name||'')) n+=D.cc[id]; }); return n; }
/* how long a shapeshift lasts: the spell-point duration per CL (rounds), lingering after concentration, permanent and unlimited options */
function shapeDur(acl,other){ var O=ch.shapeOpt||{}, sl=O.noShiftDur||other?0:shifterLvl(), per=10, src=['1 minute per CL'], lin=[];
  if(sl>=17){ per=600; src=['1 hour per level (Greater Transformation)']; } else if(sl>=9){ per=100; src=['10 minutes per level (Extended Transformation)']; }
  if(O.lingT){ if(per===10){ per=100; src=['10 minutes per CL (Lingering Transformation)']; } else if(per===100){ per=600; src=['1 hour per CL (Lingering Transformation on top of 10 minutes)']; } lin.push('2 rounds (Lingering Transformation talent)'); }
  if(sl>=4) lin.push(Math.floor(sl/2)+' rounds (shifter Lingering Transformation)');
  var unit=per===600?'hour':per===100?'10 minutes':'minute';
  return {per:per,rounds:per*acl,label:(per===600?acl+' hour':per===100?(10*acl)+' minute':acl+' minute')+((per===600?acl:per===100?10*acl:acl)===1?'':'s'),unit:unit,src:src[0],linger:lin,perm:!!O.permT,unlimited:sl>=20};
}
/* what a form gives at your Alteration CL, before you take it */
function formPreview(f,acl){ var sv=shapeView(ch,f,acl,D), I=sv.info, T=TF[f.tf]||TF.blank, mv=I.move||{}, bits=[];
  if(!T.blank&&!(f.tf==='anthro'&&f.hybrid)) bits.push('Speed '+I.land+' ft.'+['climb','swim','burrow','fly'].filter(function(m){ return n0(mv[m])>0; }).map(function(m){ return ', '+m+' '+mv[m]+' ft.'+(m==='fly'?' ('+(mv.flyMan||'average')+')':''); }).join(''));
  else if(['climb','swim','burrow','fly'].some(function(m){ return n0(mv[m])>n0((ch.move||{})[m]); })||I.land>n0(ch.baseSpeed,30)) bits.push('Speed '+I.land+' ft.'+['climb','swim','burrow','fly'].filter(function(m){ return n0(mv[m])>0; }).map(function(m){ return ', '+m+' '+mv[m]+' ft.'; }).join(''));
  if(I.na) bits.push('Natural armor +'+I.na); if(I.dodge) bits.push('Dodge +'+I.dodge+' AC');
  if(I.sizeSteps) bits.push(sgn(I.sizeSteps)+' size');
  if(I.fx.length) bits.push(I.fx.join(', '));
  if(I.attacks.length) bits.push(I.attacks.map(function(w){ return w.name+' '+w.dice+(w.kind==='nat2'?' (secondary)':''); }).join(', '));
  if(I.meld) bits.push('Gear melds');
  return '<div class="list" style="margin:6px 0">'+'<div class="li"><b>At CL '+acl+'</b>&nbsp;'+esc(bits.join(' · ')||'No changes yet')+'</div>'+I.notes.map(function(n){ return '<div class="li note">'+esc(n)+'</div>'; }).join('')+'</div>'+(I.warn.length?'<p class="note warn">'+I.warn.map(esc).join('<br>')+'</p>':''); }
function traitRow(f,i,t,j,nat){ var d=STRAIT[t.k]||STRAIT.other, b='forms.'+i+'.traits.'+j+'.';
  return '<div class="li" style="flex-wrap:wrap;gap:6px 10px"><span style="flex:1 1 180px">'+(t.k==='other'?'':'<b>'+esc(d.n)+'</b> <span class="note">'+esc(d.g)+'</span>'+(d.d?'<details class="trule"><summary>Rules</summary><span class="note">'+esc(d.d)+'</span></details>':''))+'</span>'+
    (t.k==='other'?fT(b+'name','Trait','',' wide')+selF(b+'group','Turns on toggle',togOpts(),t.group||''):'')+
    (STRAIT_P[d.p]?selF(b+'p',{steps:'Steps',energy:'Energy',energy4:'Energy',bypass:'Bypassed by',element:'Element',head:'Benefit',holy:'Ability',wfeat:'Weapon feature (CL 5)'}[d.p]||'Choice',STRAIT_P[d.p],t.p||STRAIT_P[d.p][d.p==='steps'?4:0][0]):
      d.p==='natatk'?selF(b+'p','Which natural attack',[['','Choose…']].concat((nat||[]).map(function(n){ return [n,n]; })).concat(t.p&&(nat||[]).indexOf(t.p)<0?[[t.p,t.p+' (not on this form)']]:[]),t.p||''):
      d.p==='text'?fT(b+'p',d.pl||'Which','',''):'')+(d.chk?fC(b+'legs',esc(d.chk)):'')+
    fC(b+'free','Doesn’t count')+'<button class="mini danger" data-a="formTraitDel" data-i="'+i+'" data-j="'+j+'" aria-label="Remove trait">×</button>'+
    (t.k==='other'?'<div style="flex-basis:100%">'+notesBox(b+'notes',t.notes)+'</div>':'')+'</div>'; }
function rShape(){
  var D0=D, f0=shapeForm(), acl=D.form?D.form.acl:shapeCL(ch,D), lim=shapeLimit(ch,acl), O=ch.shapeOpt||{}, h='<div class="cols"><div class="col">';
  h+='<section class="card"><div class="cardhead"><h2>Shapeshift</h2><span class="note">Alteration sphere</span></div><div class="tiles">'+tile('Alteration CL',acl,String(O.cl||'').trim()?'your formula':'caster level')+tile('Traits per form',lim,'1 + 1 per 5 CL'+(n0(O.extra)?' + '+n0(O.extra):''))+tile('Forms',(ch.forms||[]).length,f0?'in one now':'')+'</div>'+
    '<div class="fields">'+fF('shapeOpt.cl','Alteration caster level (blank = yours)')+fN('shapeOpt.extra','Extra traits (Greater Changes…)',' min="0"')+'</div>'+
    (function(){ var a=talAuto(), gs=talGroups(), n=gs.filter(function(g){ return talKnown(g,a); }).length;
      return '<details data-keep="shape-tal"><summary style="font-size:13px">Alteration talents you have ('+(n||'none ticked: showing everything')+')</summary><p class="note">Only these talents’ transformations and traits are offered when you build a form. Ones you took on the Talents tab are ticked for you.</p>'+
        '<div class="talgrid">'+gs.map(function(g){ var k=slug(g); return '<label class="ck"><input type="checkbox" data-f="shapeOpt.tal.'+esc(k)+'"'+(talKnown(g,a)?' checked':'')+'> <span>'+esc(g+(Object.keys(TF).some(function(t){ return TF[t].n===g; })?' Transformation':''))+(a[k]?' <span class="note">(from Talents)</span>':'')+'</span></label>'; }).join('')+'</div>'+
        fC('shapeOpt.showAll','Show every trait and transformation anyway')+'</details>'; })()+
    '<details data-keep="shape-dur"><summary style="font-size:13px">Duration talents and features</summary>'+fC('shapeOpt.lingT','Lingering Transformation (talent): +2 rounds after concentrating; a spell point buys 10 minutes per CL (1 hour per CL if already 10 minutes)')+fC('shapeOpt.permT','Permanent Transformation (advanced talent, CL 10): 2 spell points make the shapeshift permanent')+fC('shapeOpt.massT','Mass Alteration (talent): +1 spell point to shapeshift 1 more creature per 2 CL into the same form')+
    (isShifter()?fC('shapeOpt.noShiftDur','My archetype replaces the shifter’s Lingering, Extended and Greater Transformation'):'')+
    '<p class="note">'+(function(){ var d=shapeDur(acl); return 'With a spell point: <b>'+d.label+'</b> ('+esc(d.src)+').'+(d.linger.length?' After you stop concentrating it lingers '+esc(d.linger.join(' + '))+'.':'')+(d.unlimited?' Second Skin: changes to yourself last without limit and cost no spell point.':''); })()+'</p></details>'+
    '<p class="note">Shapeshift: a standard action'+(isShifter()?' (a move action on yourself, Quick Transformation)':'')+', lasting while you concentrate, or 1 minute per caster level for a spell point. One shapeshift at a time. A transformation other than Blank replaces your natural attacks, form-based senses and speeds; if your basic shape changes, your gear melds in (armor and shield bonuses stop; constant magic item bonuses stay). Natural attacks you keep in any form (bestial traits): tick “Keeps in other forms” on the weapon in Gear.</p></section>';
  if(f0){ var I=D.form, S=ch.shape;
    h+='<section class="card" style="border-color:var(--gold)"><div class="cardhead"><h2>In Form: '+esc(I.name)+'</h2><span class="tag gold">'+esc(I.tf)+'</span></div>'+
      '<div class="list">'+formSummary(I).map(function(b){ return '<div class="li">'+esc(b)+'</div>'; }).join('')+I.notes.map(function(n){ return '<div class="li note">'+esc(n)+'</div>'; }).join('')+'</div>'+
      (I.warn.length?'<p class="note warn">'+I.warn.map(esc).join('<br>')+'</p>':'')+
      (S.dur==='min'?'<div class="row"><span>Time left: <b>'+shapeLeft(S)+'</b></span><button class="mini" data-a="shapeTick" data-n="1">−1 round</button><button class="mini" data-a="shapeTick" data-n="10">−1 min</button>'+(n0(S.total)>=600?'<button class="mini" data-a="shapeTick" data-n="100">−10 min</button><button class="mini" data-a="shapeTick" data-n="600">−1 hour</button>':'')+'</div>':
       S.dur==='perm'?'<p class="note">Permanent (Permanent Transformation): an instantaneous effect that can’t be dispelled. Another Permanent Transformation, Make Whole or polymorph any object reverses it.</p>':
       S.dur==='free'?'<p class="note">Second Skin: lasts until you change it; an extraordinary ability (no attack of opportunity, can’t be dispelled, works in an antimagic field).</p>':
       '<p class="note">Concentrating: '+(isShifter()?'a move action each round on yourself':'a standard action each round')+'.'+(shapeDur(acl).linger.length?' When you stop, it lingers '+esc(shapeDur(acl).linger.join(' + '))+'.':'')+'</p>'+(spRes()?'<div class="row"><button class="mini" data-a="shapeExtend">Spend 1 spell point: '+esc(shapeDur(acl).label)+'</button></div>':''))+
      '<div class="row"><button data-a="shapeEnd">Dismiss the form</button></div></section>';
  }
  var shaped=(ch.companions||[]).filter(function(c){ return c.shape&&(ch.forms||[]).some(function(f){ return f.id===c.shape.form; }); });
  if(shaped.length) h+='<section class="card" style="border-color:var(--gold)"><h2>Companions in a form</h2><div class="list">'+shaped.map(function(c){ var o=compStats(c), S=c.shape, F0=o.form||{};
    return '<div class="li" style="flex-wrap:wrap;gap:6px 10px"><span style="flex:1 1 200px"><b>'+esc(c.name||'Companion')+'</b>: '+esc(F0.name||'a form')+' <span class="note">('+esc(F0.tf||'')+')</span><br><span class="note">'+esc(compFormLine(o))+'</span></span>'+shapeTimerBtns(S,c.id)+'<button class="mini" data-a="shapeEnd" data-id="'+esc(c.id)+'">Dismiss</button></div>'; }).join('')+'</div></section>';
  {
    var tg=[]; if(!f0&&!possActive()) tg.push(['self','Yourself']); (ch.companions||[]).forEach(function(c){ if(c.on!==false&&!c.shape) tg.push([c.id,c.name||'Companion']); });
    h+='<section class="card"><h2>Take a Form</h2>';
    if(!(ch.forms||[]).length) h+='<p class="empty">No forms yet: build one on the right.</p>';
    else if(!tg.length) h+='<p class="note">Everyone is already in a form'+(possActive()?' (you can’t shapeshift yourself while possessing)':'')+'.</p>';
    else h+='<div class="fields"><label class="fld wide"><span>Form</span><select id="shape-form">'+ch.forms.map(function(f){ return '<option value="'+esc(f.id)+'">'+esc((f.name||'Unnamed form')+' · '+(TF[f.tf]||TF.blank).n)+'</option>'; }).join('')+'</select></label></div>'+
      '<div><span class="note">Target'+((ch.shapeOpt||{}).massT?'s (Mass Alteration: up to '+(1+Math.max(1,Math.floor(acl/2)))+', +1 spell point for more than one)':'')+'</span><div class="row" style="margin-top:2px">'+tg.map(function(t,ti){ return '<label class="ck"><input type="checkbox" name="shape-tgt" value="'+esc(t[0])+'"'+(ti===0?' checked':'')+'> '+esc(t[1])+'</label>'; }).join('')+'</div></div>'+
      '<div class="row">'+(function(){ var d=shapeDur(acl), o=[['conc','Concentration',true],['min',d.label+' (1 spell point)',false]]; if(d.perm&&acl>=10) o.push(['perm','Permanent (2 spell points)',false]); if(d.unlimited) o.push(['free','Second Skin: unlimited, on yourself (no spell point)',false]); return fRadio('shape-dur',o); })()+'</div>'+
      '<p class="note">Traits marked “+1 spell point” add to the cost. '+(spRes()?'Spell points come out of '+esc(spRes().name)+'.':'Add a Spell points resource to have them taken off.')+'</p><div class="row"><button class="primary" data-a="shapeStart">Take the form</button></div>';
    h+='</section>';
  }
  h+='</div><div class="col"><section class="card"><div class="cardhead"><h2>Forms</h2><button class="mini primary" data-a="formNew">New form</button></div><p class="note">A form is a transformation plus traits. Numbers grow with your Alteration CL. Traits the sheet can’t work out go in as “Other” with notes, and can switch on one of your toggles for any numbers.</p>';
  h+=(ch.forms||[]).map(function(f,i){ var natNames=(function(){ var seen={}; return shapeView(ch,f,acl,D).c.weapons.filter(function(w){ return w.kind==='nat1'||w.kind==='nat2'; }).map(function(w){ return String(w.name||'').replace(/^\s*\d+\s+/,''); }).filter(function(n){ if(seen[n]) return false; seen[n]=1; return true; }); })(), T=TF[f.tf]||TF.blank, used=(f.traits||[]).filter(function(t){ return !t.free; }).length, cost=(f.traits||[]).reduce(function(s2,t){ return s2+((STRAIT[t.k]||{}).cost||0); },0)+(f.xsp&&TF_PK[f.tf]&&TF_PK[f.tf].xsp?1:0), p='forms.'+i+'.';
    var body='<div class="fields">'+fT(p+'name','Name','',' wide')+selF(p+'tf','Transformation',Object.keys(TF).filter(function(k2){ var kn=talFilter(); return !kn||TF[k2].blank||k2===f.tf||kn[TF[k2].n]; }).map(function(k2){ return [k2,TF[k2].n]; }),f.tf||'blank')+
      selF(p+'meld','Gear',[['','Auto ('+(T.meld?'melds':'stays')+')'],['1','Melds in'],['0','Stays usable']],f.meld||'')+selF(p+'group','Also turns on toggle',togOpts(),f.group||'')+'</div>'+
      (f.tf==='anthro'?fC(p+'hybrid','Hybrid: keep your natural attacks, abilities and speeds instead of adding traits'):'')+(f.tf==='vermin'?fC(p+'legs8','8 legs (instead of 6)'):'')+
      (TF_PK[f.tf]?'<div class="fields">'+selF(p+'pk',TF_PK[f.tf].pk[0],TF_PK[f.tf].pk[1],f.pk||TF_PK[f.tf].pk[1][0][0])+(TF_PK[f.tf].pk2?selF(p+'pk2',TF_PK[f.tf].pk2[0],TF_PK[f.tf].pk2[1],f.pk2||TF_PK[f.tf].pk2[1][0][0]):'')+'</div>'+(TF_PK[f.tf].xsp?fC(p+'xsp',esc(TF_PK[f.tf].xsp)):''):'')+
      (f.tf==='elemental'?fC(p+'noArms','No arms (no hands and no slams)'):'')+
      '<p class="note">'+esc(T.blank?'Keeps your body; only adds traits.':(function(){ var pi=shapeView(ch,f,acl,D).info; return [T.limbs,(pi.speech?'speaks':'can’t speak'),(pi.hands?'has hands':'no hands')].join(' · '); })())+'</p>'+formPreview(f,acl)+
      '<h3>Traits <span class="note">'+used+' / '+lim+(cost?' · +'+cost+' spell point'+(cost>1?'s':''):'')+'</span></h3>'+((f.traits||[]).length?'<div class="list">'+f.traits.map(function(t,j){ return traitRow(f,i,t,j,natNames); }).join('')+'</div>':'<p class="note">No traits yet.</p>')+
      '<div class="row"><select id="ftadd-'+esc(f.id)+'" aria-label="Trait to add">'+(function(){ var gs={}, kn=talFilter(); Object.keys(STRAIT).forEach(function(k2){ var g=STRAIT[k2].g; if(kn&&!TAL_ALWAYS[g]&&!kn[g]&&g!==(TF[f.tf]||{}).n) return; (gs[g]=gs[g]||[]).push(k2); }); return Object.keys(gs).sort(function(a,b){ var o=function(g){ return g==='Alteration (base)'?0:g==='Other'?2:1; }; return o(a)-o(b)||a.localeCompare(b); }).map(function(g){ return '<optgroup label="'+esc(g)+'">'+gs[g].map(function(k2){ return '<option value="'+k2+'">'+esc(STRAIT[k2].n)+'</option>'; }).join('')+'</optgroup>'; }).join(''); })()+'</select><button class="mini" data-a="formTraitAdd" data-i="'+i+'">Add trait</button></div>'+
      notesBox(p+'notes',f.notes)+'<div class="row"><button class="mini danger" data-a="formDel" data-i="'+i+'">Remove form</button></div>';
    return itemD('fm-'+f.id,'<span class="nm">'+esc(f.name||'Unnamed form')+'</span><span class="tag">'+esc(T.n)+'</span><span class="snip">'+used+' / '+lim+' traits'+(ch.shape&&ch.shape.form===f.id?' · in use':'')+'</span>',body); }).join('');
  return h+'</section></div></div>';
}
function togOpts(){ return [['','(none)']].concat((ch.groups||[]).map(function(g){ return [g.id,g.name]; })); }
/* ---------- HISTORY tab ---------- */
var HIST_T={start:'Started',add:'Added',remove:'Removed',rename:'Renamed',level:'Level Up',note:'Note',archive:'Archived',retrain:'Retrained'};
function histText(list){ return list.map(function(e){ var d=new Date(e.at||0); return d.toLocaleString([], {dateStyle:'medium',timeStyle:'short'})+'  [Lvl '+n0(e.lvl)+']  '+(HIST_T[e.t]||e.t)+(e.cat?' '+e.cat:'')+': '+(e.text||''); }).join('\n'); }
function rHist(){ var H0=ch.history||[], L=(ch.levels||[]).length, lv=UI.histLvl==null?'':String(UI.histLvl), size=JSON.stringify(H0).length;
  var h='<section class="card"><div class="cardhead"><h2>History</h2><span class="row" style="margin:0"><button class="mini" data-a="histTxt">Download as text</button><button class="mini" data-a="histArchive">Archive old history…</button></span></div>'+
    '<p class="note">A permanent record of what was added, removed or renamed, and every level-up, with the date and your level at the time. It can’t be cleared; Undo still takes back a change you just made. Changes are written down a few seconds after you stop editing.</p>'+
    (function(){ var all=JSON.stringify(ch).length, acc=CL.size[ch.id]; return '<p class="note">This character: '+kb(all)+' ('+kb(size)+' of it history)'+(acc?'; in your account: '+kb(acc.size)+(acc.compressed?' compressed':'')+' of '+kb(SIZE_MAX):'')+'.</p>'+
      ((acc&&acc.size>=SIZE_WARN)||(!acc&&all>=SIZE_WARN)?'<p class="note warn">This character is getting close to the account limit. Archive old history to make room.</p>':''); })()+
    '<label class="fld"><span>Add a note (session, loot, a ruling…)</span><textarea id="hist-note" rows="2" placeholder="Session 12: got the flaming sword from the lich"></textarea></label><div class="row"><button class="primary mini" data-a="histAdd">Add note</button></div></section>';
  var lvls={}; H0.forEach(function(e){ lvls[n0(e.lvl)]=1; });
  h+='<section class="card"><div class="row" style="margin:0 0 8px"><select id="hist-lvl" aria-label="Show level" data-a2="histLvl"><option value="">All levels</option>'+Object.keys(lvls).map(Number).sort(function(a,b){ return b-a; }).map(function(n){ return '<option value="'+n+'"'+(lv===String(n)?' selected':'')+'>'+(n?'Level '+n:'Before level 1')+'</option>'; }).join('')+'</select>'+
    '<input type="search" id="histQ" placeholder="Search" aria-label="Search the history" value="'+esc(UI.histQ||'')+'" style="flex:1 1 160px"><span class="note">'+plural(H0.length,'entry','entries')+'</span></div>';
  var q=String(UI.histQ||'').trim().toLowerCase(), rows=H0.map(function(e,i){ return {e:e,i:i}; }).filter(function(x){ return (lv===''||String(n0(x.e.lvl))===lv)&&(!q||((x.e.cat||'')+' '+(x.e.text||'')+' '+(HIST_T[x.e.t]||'')).toLowerCase().indexOf(q)>=0); }).reverse();
  if(!rows.length) h+='<p class="empty">Nothing recorded yet.</p>';
  var day='';
  h+=rows.map(function(x){ var e=x.e, d=new Date(e.at||0), ds=d.toLocaleDateString([], {dateStyle:'medium'}), head=ds!==day?'<h3 style="margin:12px 0 2px">'+esc(ds)+'</h3>':''; day=ds;
    return head+'<div class="li hrow" data-find="'+esc(((e.cat||'')+' '+(e.text||'')+' '+(HIST_T[e.t]||'')).toLowerCase())+'" style="gap:8px;align-items:flex-start'+(e.t==='level'?';background:var(--gold-deep);border-radius:var(--r);padding:6px 8px':'')+'">'+
      '<span class="note" style="flex:0 0 auto;min-width:3.6rem">'+esc(d.toLocaleTimeString([], {timeStyle:'short'}))+'</span><span class="tag" style="flex:0 0 auto">'+(n0(e.lvl)?'Lvl '+n0(e.lvl):'Lvl 0')+'</span>'+
      '<span style="flex:1 1 200px"><b class="'+(e.t==='remove'?'bad':e.t==='level'?'goldtxt':'')+'">'+esc(HIST_T[e.t]||e.t)+'</b>'+(e.cat?' <span class="note">'+esc(e.cat)+'</span>':'')+' '+
      (e.t==='note'?'<textarea data-f="history.'+x.i+'.text" rows="'+Math.min(8,Math.max(1,Math.ceil(String(e.text||'').length/70)))+'" aria-label="Note" style="width:100%;margin-top:4px">'+esc(e.text||'')+'</textarea>':esc(e.text||''))+'</span></div>'; }).join('');
  return h+'</section>'; }
function histFilter(){ var q=String(UI.histQ||'').trim().toLowerCase(); document.querySelectorAll('#main .hrow').forEach(function(r){ r.hidden=!!q&&r.dataset.find.indexOf(q)<0; }); }
function rPoss(){
  var P=ch.possess, c=possHost(), h='<div class="cols"><div class="col">';
  h+='<section class="card"><div class="cardhead"><h2>Possession</h2><span class="note">Wraith, Possession (Su)</span></div><div class="tiles">'+tile('Wraith level',D.wLvl||'—',String(ch.possessLvl||'').trim()?'from your formula':D.wLvlAuto?'from your Wraith class':'no Wraith class: set it below')+tile('Possession DC',D.possDC,'Will · 10 + ½ wraith level + casting mod')+'</div>'+
    '<div class="fields">'+fF('possessLvl','Wraith level (blank = your Wraith class levels)')+'</div>'+
    '<details data-keep="poss-opt"><summary style="font-size:13px">Haunts and Options'+(function(){ var n=Object.keys((ch.possessOpt||{})).filter(function(k){ return (ch.possessOpt||{})[k]&&k!=='wfRes'; }).length+(ch.possessCollective?1:0); return n?' ('+n+' on)':''; })()+'</summary><p class="note">Tick what you have; each adds its controls. All off by default.</p>'+
      '<h3>Haunts</h3>'+fC('possessOpt.lengthen','Lengthened Control (duration one row longer)')+fC('possessOpt.lingering','Lingering Incorporeality (remember to regain wraith form within 2 rounds)')+fC('possessOpt.disorient','Disorienting Possession (reminder when an active possession ends)')+fC('possessOpt.amnesiac','Amnesiac Possession (reminder when a possession ends)')+fC('possessOpt.consume','Consume Host (1 spell point: damage the host, heal yourself)')+
      '<h3>Tracking</h3>'+fC('possessOpt.timer','Track time left (renew, extend, passive and active time traded 1 for 1)')+fC('possessOpt.failcost','Track failed attempts (+1 spell point per resisted attempt, for 24 hours)')+
      '<div class="fields">'+selF('possessOpt.wfRes','Leave in wraith form: rounds come from',[['','(not used)']].concat((ch.resources||[]).map(function(r){ return [r.id,r.name]; })),(ch.possessOpt||{}).wfRes||'')+'</div>'+
      '<h3>Other</h3>'+fC('possessOpt.gearCounts','My gear goes with me into the host (counts against its carrying capacity). Off: your gear is absorbed with your body.')+fC('possessCollective','Collective: act through my controlled cohorts (always active; switching to a cohort costs no spell point)')+'</details></section>';
  if(!c){
    var hosts=(ch.companions||[]).map(function(x,i){ return {c:x,i:i}; }).filter(function(x){ return x.c.on!==false; });
    h+='<section class="card"><h2>Possess a Creature</h2>';
    if(!hosts.length) h+='<p class="empty">No creatures yet. Add the creature you’re possessing (its Str, Dex, Con, HP, AC, saves and natural attacks), then come back.</p>';
    else h+='<div class="fields"><label class="fld wide"><span>Host</span><select id="poss-host">'+hosts.map(function(x){ var o=compStats(x.c), cr=hostCR(x.c,o); return '<option value="'+x.i+'">'+esc((x.c.name||'Unnamed')+' · '+(CKN[x.c.kind]||'')+' · CR '+crText(cr.cr)+(cr.dflt?' (HD − 2)':''))+'</option>'; }).join('')+'</select></label></div>'+
      (ch.possessCollective?'':'<div class="row">'+fRadio('poss-mode',[['active','Active (you control it)',true],['passive','Passive (you ride along)',false]])+'</div>')+
      '<div class="row"><label class="ck"><input type="checkbox" id="poss-willing"> Willing host</label></div>'+
      '<p class="note">Active possession costs 1 spell point, as does possessing an unwilling creature passively'+(ch.possessCollective?' (switching to one of your cohorts is free)':'')+'. '+(spRes()?'It comes out of '+esc(spRes().name)+'.':'Add a Spell points resource to track it.')+'</p>'+
      '<div class="row"><button class="primary" data-a="possStart">Possess</button></div>'+
      ((ch.possessOpt||{}).failcost?'<h3>Resisted attempts (24 hours)</h3><div class="list">'+hosts.map(function(x){ return '<div class="li"><span style="flex:1">'+esc(x.c.name||'Unnamed')+(n0(x.c.possFails)?' <span class="tag">+'+n0(x.c.possFails)+' spell point'+(n0(x.c.possFails)>1?'s':'')+'</span>':'')+'</span><button class="mini" data-a="possFail" data-i="'+x.i+'">It resisted</button>'+(n0(x.c.possFails)?'<button class="mini" data-a="possFailClear" data-i="'+x.i+'">Clear</button>':'')+'</div>'; }).join('')+'</div>':'');
    h+='<div class="row"><button class="mini" data-a="possNewHost">Add a creature to possess</button><span class="note">It’s removed again when the possession ends (you can change that on its card).</span></div></section>';
  } else {
    var o=compStats(c), d=possDur(), act=possActive();
    h+='<section class="card" style="border-color:var(--gold)"><div class="cardhead"><h2>Possessing '+esc(c.name||'a host')+'</h2><span class="tag gold">'+(act?'Active':'Passive')+'</span></div>'+
      '<div class="list"><div class="li"><span style="flex:1">Duration</span><b>'+esc(d.text)+'</b></div><div class="li"><span style="flex:1">Rule</span><span class="note">'+esc(d.rule)+' · host CR '+crText(d.cr.cr)+(d.cr.dflt?' (HD − 2)':'')+' vs wraith level '+(D.wLvl||D.lvl)+'</span></div></div>'+
      '<div class="row">'+fC('possess.willing','Willing host')+((ch.possessOpt||{}).lengthen?fC('possess.lengthen','Use Lengthened Control (1 spell point when you possess)'):'')+'</div>'+
      ((ch.possessOpt||{}).timer&&P.left!=null?'<div class="row"><span>Time left: <b>'+P.left+'</b> '+esc(P.unit||'')+'</span><button class="mini" data-a="possTick" data-n="1">−1</button><button class="mini" data-a="possTick" data-n="10">−10</button><button class="mini" data-a="possRenew">Renew</button>'+(P.willing?'<button class="mini" data-a="possRenew" data-k="extend">Extend</button>':'')+'</div>':(ch.possessOpt||{}).timer?'<p class="note">Time left: indefinite.</p>':'')+
      (act?'':'<p class="note">Passive: no control. You share its senses and can speak to it telepathically. If it becomes dazed, stunned or unconscious you may control it as if actively possessing it while that lasts. Each unit of passive time used takes one unit from active time, and the reverse.</p>')+
      '<div class="row">'+(ch.possessCollective?'':'<button data-a="possMode">'+(act?'Switch to passive':'Take control (active)')+'</button>')+'<button data-a="possEnd">End possession</button>'+((ch.possessOpt||{}).wfRes?'<button data-a="possEnd" data-k="wf">End in wraith form (−1 round)</button>':'')+'<button class="danger" data-a="possEnd" data-k="slain">Host was slain</button></div>'+
      ((ch.possessOpt||{}).consume?'<div class="row"><span class="note">Consume Host: 1d6 per 2 class levels ('+Math.max(1,Math.floor((D.wLvl||D.lvl)/2))+'d6), Fort half.</span><input type="number" id="consume-amt" min="0" placeholder="rolled" aria-label="Consume Host damage rolled" style="width:5rem"><button class="mini" data-a="possConsume">Consume</button></div>':'')+
      ((ch.possessOpt||{}).disorient||(ch.possessOpt||{}).amnesiac||(ch.possessOpt||{}).lingering?'<p class="note">'+[(ch.possessOpt||{}).disorient?'Disorienting Possession on leaving an active host':'',(ch.possessOpt||{}).amnesiac?'Amnesiac Possession on leaving':'',(ch.possessOpt||{}).lingering?'Lingering Incorporeality: you may regain wraith form within 2 rounds of leaving':''].filter(Boolean).join(' · ')+'.</p>':'');
    if(ch.possessCollective){ var others=(ch.companions||[]).map(function(x,i){ return {c:x,i:i}; }).filter(function(x){ return x.c.on!==false&&x.c.id!==c.id&&x.c.kind==='cohort'; });
      if(others.length) h+='<h3>Act through another cohort</h3><div class="row">'+others.map(function(x){ return '<button class="mini" data-a="possStart" data-i="'+x.i+'">'+esc(x.c.name||'Cohort')+'</button>'; }).join('')+'</div>'; }
    h+='</section>';
    var W=D.wLvl||D.lvl;
    h+='<section class="card"><h2>The Host’s Abilities</h2>'+((c.traits||[]).length?'<div class="list">'+c.traits.map(function(x){ var g=traitNeed(x), lock=act&&g&&W<g, u=traitUse(x); return '<div class="li"><span style="flex:1'+(lock?';opacity:.55':'')+'"><b>'+esc(x.name||'(unnamed)')+'</b> <span class="tag">'+({always:'always works',active:'needs activating',feat:'host feat'})[u]+'</span>'+(x.notes?'<br><span class="note">'+esc(snip(x.notes))+'</span>':'')+'</span>'+(lock?'<span class="note">unlocks at wraith '+g+'</span>':act?'<span class="goldtxt" style="font-size:13px">usable</span>':'')+'</div>'; }).join('')+'</div>':'<p class="empty">None listed. Add them on its Companions card; tag them (Ex), (Su) or (Sp), and set “While possessed” on each to say which you can use.</p>')+
      (W>=18?'<p class="note">At wraith 18+ you can also use its spheres, feats and spells (you pay the spell points).</p>':'')+
      '<p class="note">Speed: '+esc(c.speed||'—')+' · size '+esc((SIZES[c.size]||SIZES.M)[0])+'. Its DR, immunities, resistances, senses and weaknesses apply to you: list them as its abilities.</p></section>';
  }
  h+='</div><div class="col"><section class="card"><h2>What swaps while actively possessing</h2><div class="table-wrap"><table><tr><th>The host’s</th><th>Yours</th></tr>'+
    [['Str, Dex, Con (and everything built on them)','Int, Wis, Cha'],['Armor class, Fortitude, Reflex','Base attack bonus, Will'],['Hit points (damage goes to the host)','Skill ranks; class abilities, feats, talents'],['Size, space, reach, speeds','Caster level, spell points, DCs'],['Natural attacks (made with your BAB)','Languages, traits, alignment'],['Effects on the body; physical items','Mind-affecting effects; mental items']].map(function(r){ return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>'; }).join('')+'</table></div>'+
    '<p class="note">Your body is absorbed: your armor, shield, deflection, resistance and other physical bonuses are set aside, and conditions on your body (fatigued, sickened…) wait until you leave. Mind-affecting conditions (shaken, confused…) stay with you. Conditions you pick up in the host’s body stay with it when you leave. Ex abilities of the host unlock at wraith 6, Su at 12, SLAs at 16.</p></section></div></div>';
  return h;
}

