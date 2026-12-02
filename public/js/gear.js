/* Spheres Character Sheet: js/gear.js. Gear (weapons, armor, items, containers, wealth), Notes and the portrait, House Rules, printing, Roll20 macros.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ---------- GEAR ---------- */
function rGear(){
  var h='<div class="cols"><div class="col">';
  var apOpts='<option value="">Pick an armor…</option>'+ARMORS.map(function(a,i){ return '<option value="'+i+'">'+esc(a[0])+' (+'+a[1]+', '+a[5]+')</option>'; }).join('');
  var wpOpts=weaponOpts(ch.size);
  var spOpts='<option value="">Pick a shield…</option>'+SHIELDS.map(function(a,i){ return '<option value="'+i+'">'+esc(a[0])+' (+'+a[1]+')</option>'; }).join('');
  function matOpts(on){ return [['','No special material']].concat(Object.keys(MATS).filter(function(k){ return MATS[k].on===on||MATS[k].on==='both'; }).map(function(k){ return [k,MATS[k].n]; })); }
  h+=slotsCard();
  var armH='<section class="card"><div class="cardhead"><h2>Armor</h2><select data-apreset="armor" aria-label="Armor from the list">'+apOpts+'</select></div><div class="fields">'+fT('armor.name','Armor','',' wide')+fS('armor.type','Type',Object.keys(ARMOR_TYPES).map(function(k){return [k,ARMOR_TYPES[k]];}))+fN('armor.bonus','Armor bonus',' min="0"')+fN('armor.enh','Enhancement',' min="0"')+fN('armor.maxDex','Max Dex')+fN('armor.acp','Check penalty',' max="0"')+fN('armor.asf','Spell failure %',' min="0"')+fN('armor.wt','Weight (lb)',' min="0"')+fS('armor.mat','Material',matOpts('armor'))+fC('armor.mw','Masterwork')+'</div>'+
    (MATS[(ch.armor||{}).mat]&&MATS[ch.armor.mat].note?'<p class="note">'+esc(MATS[ch.armor.mat].n+': '+MATS[ch.armor.mat].note)+'</p>':'')+apropBlock('armor')+
    cardNote('armor','Armor notes')+'<p class="note">Picking from the list fills the boxes; edit anything after. Materials adjust max Dex, check penalty, spell failure and movement, and add their DR, resistance or other bonus. Mage Armor and Bracers of Armor are modifiers (Modifiers tab, “Add common toggles”); they compete with armor of the same type.</p><p class="note">Enhancements from a boon or spell: a modifier on “Armor enhancement”.</p></section>';
  var shH='<section class="card"><div class="cardhead"><h2>Shield</h2><select data-apreset="shield" aria-label="Shield from the list">'+spOpts+'</select></div>'+'<div class="fields">'+fT('shield.name','Shield','',' wide')+fN('shield.bonus','Shield bonus',' min="0"')+fN('shield.enh','Enhancement',' min="0"')+fN('shield.maxDex','Max Dex')+fN('shield.acp','Check penalty',' max="0"')+fN('shield.asf','Spell failure %',' min="0"')+fN('shield.wt','Weight (lb)',' min="0"')+fS('shield.mat','Material',matOpts('shield'))+fC('shield.mw','Masterwork')+fC('shield.tower','Tower shield (−2 attack)')+'</div>'+apropBlock('shield')+cardNote('shield','Shield notes')+'<p class="note">The Shield spell is a modifier (Modifiers tab, “Add common toggles”). Enhancements from a boon or spell: a modifier on “Shield enhancement”.</p></section>';
  h+='<section class="card"><div class="cardhead"><h2>Weapons</h2><select data-wpreset="new" aria-label="Add a weapon from the list">'+wpOpts.replace('Pick a weapon…','Add from the list…')+'</select><button class="mini" data-a="addWeapon">Add a weapon</button></div>';
  (ch.weapons||[]).forEach(function(w,i){ var p='weapons.'+i+'.', kd=w.kind||'melee', nat=kd==='nat1'||kd==='nat2', wa=D.atk[w.id];
    h+=itemD('wp-'+w.id,'<span class="nm">'+esc(w.name||'Weapon')+'</span>'+(wa?'<b>'+wa.its.map(sgn).join('/')+'</b><span>'+esc(wa.dice||'')+(wa.dmg?sgn(wa.dmg):'')+'</span>':'')+'<span class="snip">'+esc([WKIND[kd],w.hand==='off'?'off hand':'',w.crit,w.range].filter(Boolean).join(' · '))+'</span>','<div class="edit"><div class="fields">'+(nat||kd==='cmb'||kd==='flurry'?'':'<label class="fld wide"><span>Fill from the list (replaces the name, kind, dice, critical, type and range; keeps enhancement, special abilities and notes)</span><select data-wpreset="'+i+'" style="width:100%">'+wpOpts+'</select></label>')+fT(p+'name','Name','',' wide')+fS(p+'kind','Kind',Object.keys(WKIND).map(function(k2){ return [k2,WKIND[k2]]; }))+(kd==='cmb'?'':fS(p+'abil','Attack with',ABOPT))+fT(p+'dice','Damage dice',' style="width:6rem"')+fT(p+'dtype','Type (B/P/S, fire…)',' style="width:11rem;max-width:100%"')+
      fS(p+'dmgAbil','Damage ability',ABOPT)+(nat?'<span class="note" style="align-self:flex-end">'+(kd==='nat2'?'½ ability':'1½ × ability if it’s the only natural attack')+'</span>':fS(p+'mult','× ability',[['1','×1'],['1.5','×1½ (two-handed)'],['0.5','×½'],['custom','Other…']])+(w.mult==='custom'?fT(p+'multC','×',' style="width:4rem"'):''))+'</div>'+
      '<div class="fields">'+(nat?fN(p+'count','How many',' min="1"'):kd==='cmb'||kd==='flurry'?'':fS(p+'hand','Hand',[['main','Main hand'],['off','Off hand']])+(w.hand==='off'?fC(p+'light','Light weapon'):''))+
        (kd==='cmb'?'':fS(p+'base','Base',[['bab','BAB'],['cl','Caster level instead of BAB']]))+(kd==='flurry'?fF(p+'flv','Flurry BAB (monk level)'):'')+fC(p+'noScale','Don’t scale dice with size')+(nat?fC(p+'keepShape','Keeps in other forms (bestial trait)'):'')+'</div>'+
      '<div class="fields">'+fT(p+'crit','Critical',' style="width:7rem"')+fT(p+'range','Range / reach',' style="width:8rem"')+fN(p+'enh','Enhancement',' min="0"')+fC(p+'mw','Masterwork')+fF(p+'atk','Attack misc')+fF(p+'dmg','Damage misc')+'</div>'+
      notesBox(p+'notes',w.notes)+
      '<details class="wprops" data-keep="wpp-'+esc(w.id)+'"'+((w.props||[]).length?' open':'')+'><summary style="font-size:13px">Special Abilities'+((w.props||[]).length?' ('+w.props.length+')':' (optional: extra damage, bane, burst, charges)')+'</summary>'+
        (w.props||[]).map(function(x,j){ var b=p+'props.'+j+'.'; return '<div class="edit" style="margin:6px 0"><div class="fields">'+fC(b+'on','On')+fT(b+'name','Ability','',' wide')+fT(b+'dmg','Extra damage',' style="width:6rem" placeholder="1d6"')+fT(b+'dtype','Type',' style="width:7rem" placeholder="fire"')+
          selF(b+'when','Applies',[['always','Always'],['crit','Critical hits only'],['note','Note only']].concat((x.when&&['always','crit','note'].indexOf(x.when)<0)?[[x.when,x.when]]:[]).concat([['vs …','Against… (type it below)']]),x.when||'always')+
          ((x.when||'always')!=='always'&&x.when!=='crit'&&x.when!=='note'?fT(b+'when','Against (e.g. vs evil, vs undead)','',''):'')+
          fT(b+'crit','Extra on a critical',' style="width:6rem" placeholder="1d10"')+fN(b+'atk','Attack bonus')+selF(b+'res','Spends',[['','(nothing)']].concat((ch.resources||[]).map(function(r){ return [r.id,r.name]; })),x.res||'')+(x.res?fT(b+'cost','Cost',' style="width:4rem"'):'')+
          '<button class="mini danger" data-a="wpropDel" data-i="'+i+'" data-j="'+j+'" style="align-self:flex-end" aria-label="Remove ability">×</button></div>'+(x.notes||x.when==='note'?notesBox(b+'notes',x.notes):'<button class="link" data-a="wpropNote" data-i="'+i+'" data-j="'+j+'" style="font-size:12.5px">+ notes</button>')+'</div>'; }).join('')+
        '<div class="row"><select id="wpadd-'+esc(w.id)+'" aria-label="Ability to add"><option value="">Custom ability</option>'+WPROPS.map(function(x){ return '<option value="'+esc(x[0])+'">'+esc(x[0])+(x[1]?' ('+x[1]+(x[2]?' '+x[2]:'')+(x[3]!=='always'&&x[3]!=='note'?' '+x[3]:'')+')':'')+'</option>'; }).join('')+'</select><button class="mini" data-a="wpropAdd" data-i="'+i+'">Add ability</button></div>'+
        '<p class="note">Extra damage shows on the attack line (it isn’t added to the number: it’s a different damage type). Bursts add their critical dice by your multiplier. Abilities that spend a resource get a Use button on the Sheet.</p></details>'+
      '<div class="row"><span class="spacer"></span><button class="mini danger" data-a="delWeapon" data-i="'+i+'">Remove</button></div></div>');
  });
  h+='</section>';
  h+=armH;
  var CO=ch.combat||{};
  h+='<section class="card"><h2>Combat Options</h2><div class="fields">'+fC('combat.twfOn','Fighting with two weapons (uses the off-hand weapon)')+fS('combat.twfFeat','Two-Weapon Fighting',[['none','No feat'],['twf','Two-Weapon Fighting'],['itwf','Improved (2 off-hand attacks)'],['gtwf','Greater (3 off-hand attacks)']])+fC('combat.doubleSlice','Double Slice (full Str on off hand)')+fC('combat.multiattack','Multiattack (secondary natural −2)')+'</div>'+
    '<p class="note">Two weapons: −6/−10, or −4/−4 with the feat; a light off-hand weapon improves both by 2. Extra attacks from Haste, Rapid Shot or an Unchained flurry are modifiers (“Extra attack at full bonus”); they never add natural attacks.</p></section>';
  h+='</div><div class="col">';
  h+=wealthCard()+itemsCard()+containersCard()+shH;
  h+='</div></div>';
  return h;
}
function fD(path,label,extra){ var v=getPath(ch,path); return '<label class="fld"><span>'+label+'</span><input type="number" step="any" min="0" data-f="'+path+'" data-dec="1" value="'+esc(v==null||v===''?'':v)+'" style="width:6rem"'+(extra||'')+'></label>'; }
function selF(path,label,opts,cur){ return '<label class="fld"><span>'+label+'</span><select data-f="'+path+'">'+opts.map(function(o){ return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(cur)?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select></label>'; }
function fmtN(n){ return String(Math.round(n*100)/100); }
function aonUrl(name){ return 'https://aonprd.com/Search.aspx?Query='+encodeURIComponent(String(name||'').trim()); }
function whereOpts(forK){ return [['','On you']].concat((ch.companions||[]).map(function(c){ return ['c:'+c.id,(c.name||'Companion')+' carries it']; })).concat(forK?[]:(ch.containers||[]).map(function(k){ return ['k:'+k.id,'In '+(k.name||'a container')]; })).concat([['stored','Stored (not carried)']]); }
function whereName(wh){ if(!wh) return 'on you'; if(wh==='stored') return 'stored';
  var id=wh.slice(2), c=wh.indexOf('c:')===0?(ch.companions||[]).filter(function(x){ return x.id===id; })[0]:null, k=wh.indexOf('k:')===0?(ch.containers||[]).filter(function(x){ return x.id===id; })[0]:null;
  return c?(c.name||'companion')+' carries it':k?'in '+(k.name||'a container'):'on you'; }
/* slots for you and each companion: what's worn where, what's free, what's too many */
function slotsCard(){
  var Ws=[{key:'',name:'You',body:ch.bodyType||'humanoid',extra:ch.slotExtra||{},p:''}].concat((ch.companions||[]).map(function(c,i){ return {key:'c:'+c.id,name:c.name||'Companion',body:compBody(c),extra:c.slotExtra||{},p:'companions.'+i+'.',comp:c}; }));
  var h='<section class="card"><div class="cardhead"><h2>Worn Items</h2><span class="note">Magic item slots</span></div>';
  Ws.forEach(function(W,wi){
    var S=slotsFor(W.body,W.extra), worn=(ch.gear||[]).map(function(g,i){ return {g:g,i:i}; }).filter(function(x){ return gCat(x.g)==='worn'&&(x.g.where||'')===W.key&&x.g.slot&&x.g.slot!=='slotless'; });
    if(wi&&!worn.length&&W.comp.on===false) return;
    var free=0, used=0, bad=0;
    var rows=SLOTDEF.map(function(s){ var k=s[0], have=worn.filter(function(x){ return x.g.slot===k; }), cap=S[k]; if(!cap&&!have.length) return '';
      var n=cap?cap.n:0; used+=Math.min(n,have.length); free+=Math.max(0,n-have.length); if(have.length>n) bad++;
      return '<div class="li slotrow"><span class="slotk" title="'+esc(s[2])+'"><b>'+s[1]+'</b>'+(n>1?' <span class="note">×'+n+'</span>':'')+(cap&&cap.only?' <span class="tag">'+cap.only+' only</span>':'')+'</span>'+
        '<span class="slotv">'+(have.length?have.map(function(x){ return '<button class="link" data-a="gOpen" data-i="'+x.i+'">'+esc(x.g.name||'(unnamed)')+'</button>'; }).join(', '):'<span class="note">empty</span>')+
        (have.length>n?' <span class="bad">'+(n?'only '+n+' work at once':'no '+s[1].toLowerCase()+' slot')+'</span>':'')+'</span>'+
        (have.length<n?'<button class="mini" data-a="gAddSlot" data-s="'+k+'" data-w="'+esc(W.key)+'" aria-label="Add a '+esc(s[1].toLowerCase())+' item for '+esc(W.name)+'">+</button>':'')+'</div>'; }).join('');
    var gear=wi?'':'<div class="li slotrow"><span class="slotk"><b>Armor</b></span><span class="slotv">'+esc((ch.armor||{}).name||'none')+(n0((ch.shield||{}).bonus)||(ch.shield||{}).name?' <span class="note">· shield: '+esc(ch.shield.name||'shield')+'</span>':'')+'</span></div>';
    var cfg='<details data-keep="slotcfg-'+esc(W.key||'you')+'"><summary style="font-size:13px">Slot Setup: '+esc(BODYN[W.body]?BODYN[W.body][1]:W.body)+'</summary>'+
      '<div class="fields">'+selF(W.p+'bodyType','Body type',BODIES.map(function(b){ return [b[0],b[1]]; }),W.body)+'</div>'+
      '<p class="note" style="margin:0">Extra slots from abilities, extra limbs or a GM ruling (−1 takes one away):</p><div class="fields">'+SLOTDEF.map(function(s){ return '<label class="fld"><span>'+s[1]+'</span><input type="number" data-f="'+W.p+'slotExtra.'+s[0]+'" data-num="1" value="'+(n0(W.extra[s[0]])||'')+'" placeholder="0" style="width:4rem"></label>'; }).join('')+'</div>'+
      '<p class="note">Body types follow Ultimate Wilderness (Magic Item Slots). “Saddle only” and “horseshoes only” slots take just those items.</p></details>';
    var list='<div class="list">'+gear+rows+'</div>'+cfg;
    var sum=(used?used+' worn':'nothing worn')+(free?' · '+free+' free':'')+(bad?' · <span class="bad">'+plural(bad,'slot')+' over</span>':'');
    h+=wi?'<details data-keep="slotw-'+esc(W.comp.id)+'" style="margin-top:10px"><summary><b style="color:var(--ink)">'+esc(W.name)+'</b> <span class="note">'+sum+'</span></summary>'+list+'</details>'
         :'<h3 style="margin-top:4px">'+esc(ch.name||'You')+' <span class="note" style="font-weight:400">'+sum+'</span></h3>'+list;
  });
  return h+'</section>';
}
function wealthCard(){
  var coins=coinGp(ch.money), items=(ch.gear||[]).reduce(function(s2,g){ return s2+(parseFloat(g.price)||0)*n0(g.qty,1); },0)+(ch.containers||[]).reduce(function(s2,k){ return s2+(parseFloat(k.price)||0); },0);
  var h='<section class="card"><h2>Wealth and Load</h2><div class="fields">'+['pp','gp','sp','cp'].map(function(c){ return fN('money.'+c,c,' min="0"'); }).join('')+'</div>'+
    '<div class="list"><div class="li"><span style="flex:1">Coins</span><b>'+fmtN(coins)+' gp</b></div><div class="li"><span style="flex:1">Gear value (price × quantity, containers too)</span><b>'+fmtN(items)+' gp</b></div><div class="li"><span style="flex:1"><b>Total wealth</b></span><b class="goldtxt">'+fmtN(coins+items)+' gp</b></div></div>';
  if(D.gearAbsorbed) h+='<p class="note">While you possess something, your gear is absorbed with your body and doesn’t count against the host.</p>';
  var row=function(name,w,L){ var st=loadName(w,L); return '<div class="li"><span style="flex:1 1 160px"><b>'+esc(name)+'</b><br><span class="note">light '+L.light+' · medium '+L.medium+' · heavy '+L.heavy+' lb</span></span><span style="text-align:right"><b>'+fmtN(w)+' lb</b><br><span class="'+(st==='light'?'note':st==='overloaded'?'bad':'warn')+'">'+st+' load</span></span></div>'; };
  h+='<h3>Load</h3><div class="list">'+row((ch.name||'You')+' (gear, armor, shield, coins at 50 per lb)',D.carried,D.loads);
  (ch.companions||[]).forEach(function(c){ var w=gearWeight(ch,'c:'+c.id); if(!w&&c.on===false) return; if(!w&&!(ch.gear||[]).some(function(g){ return (g.where||'')==='c:'+c.id; })) return;
    var o=compStats(c); h+=row((c.name||'Companion')+(/^quad/.test(compBody(c))?' (quadruped)':''),w,loadFor(typeof o.score.str==='number'?o.score.str:10,c.size||'M',/^quad/.test(compBody(c)),1)); });
  h+='</div><div class="fields">'+fN('carry.str','Extra Str for carrying',' min="0"')+fD('carry.mult','Carrying ×')+fC('quadruped','Quadruped (×1½)')+'</div>'+
    '<p class="note">Extra Str: a heavyload belt (+8), a muleback cord (+8); a masterwork backpack adds +1 by itself. Carrying ×: Ant Haul is ×3. Str used: '+D.carryStr+'.</p>'+
    '<p class="note">'+(ch.rules.encumbrance?'Load penalties are on (House Rules tab).':'Load penalties are off: switch on “Track encumbrance” on the House Rules tab if your table uses them.')+'</p></section>';
  return h;
}
function itemsCard(){
  var GI=(ch.gear||[]).map(function(g,i){ return {g:g,i:i}; });
  var h='<section class="card"><div class="cardhead"><h2>Items</h2><span class="row" style="margin:0"><select id="g-cat" aria-label="Kind of item">'+GCATS.map(function(c){ return '<option value="'+c[0]+'"'+(c[0]==='gear'?' selected':'')+'>'+esc(c[1])+'</option>'; }).join('')+'</select><button class="mini primary" data-a="addGear">Add an item</button></span></div>';
  if(!GI.length) return h+'<p class="empty">Nothing yet.</p></section>';
  h+='<div class="row" style="margin-top:0">'+openAllBtns()+'</div>';
  GCATS.forEach(function(c){ var l=GI.filter(function(x){ return gCat(x.g)===c[0]; }); if(!l.length) return; h+='<h3>'+esc(hCase(c[1]))+' <span class="note" style="font-weight:400">('+l.length+')</span></h3>'+l.map(gearRow).join(''); });
  return h+'</section>';
}
function gearRow(x){
  var g=x.g, i=x.i, p='gear.'+i+'.', cat=gCat(g), q=n0(g.qty,1), wt=(parseFloat(g.wt)||0)*q, pr=(parseFloat(g.price)||0)*q, wh=g.where||'', tags=[];
  if(cat==='worn') tags.push(SLOTN[g.slot]?SLOTN[g.slot]+(wh&&wh.indexOf('c:')!==0?' (not worn)':''):'no slot yet');
  if(wh) tags.push(whereName(wh));
  if(n0(g.usesMax)) tags.push(n0(g.uses)+' / '+n0(g.usesMax)+' charges');
  if(g.dc) tags.push('DC '+g.dc);
  var sum='<span class="nm">'+(q!==1?q+'× ':'')+esc(g.name||'(unnamed)')+'</span>'+tags.map(function(s){ return '<span class="tag">'+esc(s)+'</span>'; }).join('')+'<span class="snip">'+esc([wt?fmtN(wt)+' lb':'',pr?fmtN(pr)+' gp':'',snip(g.notes)].filter(Boolean).join(' · '))+'</span>';
  var form='<div class="edit"><div class="fields">'+fT(p+'name','Name','',' wide')+selF(p+'cat','Kind',GCATS,cat)+fN(p+'qty','Quantity',' min="0"')+fD(p+'wt','Weight each (lb)')+fD(p+'price','Price each (gp)')+selF(p+'where','Where',whereOpts(false),wh)+
    (cat==='worn'?selF(p+'slot','Slot',[['','Choose a slot…']].concat(SLOTDEF.map(function(s){ return [s[0],s[1]]; })),g.slot&&SLOTN[g.slot]?g.slot:''):'')+
    (cat==='consumable'?fN(p+'uses','Charges left',' min="0"')+fN(p+'usesMax','Charges (max, wands)',' min="0"'):'')+(cat==='consumable'||cat==='alch'?fT(p+'dc','DC',' style="width:5rem"'):'')+'</div>'+
    notesBox(p+'notes',g.notes)+'<div class="row" style="margin-bottom:0"><a class="note" href="'+esc(aonUrl(g.name))+'" target="_blank" rel="noopener">Look it up on Archives of Nethys ↗</a><span class="spacer"></span><button class="mini" data-a="pickMod" data-name="'+esc(g.name||'Item')+'" title="Add a modifier named after it">+ Modifier</button><button class="mini danger" data-a="delGear" data-i="'+i+'">Remove</button></div></div>';
  return itemD('gi-'+g.id,sum,form);
}
function containersCard(){
  var h='<section class="card"><div class="cardhead"><h2>Containers</h2><select data-kpreset="1" aria-label="Add a container"><option value="">Add a container…</option>'+KPRESETS.map(function(k,i){ return '<option value="'+i+'">'+esc(k[0])+'</option>'; }).join('')+'<option value="custom">Something else…</option></select></div>'+
    '<p class="note">Put an item in one with the item’s “Where” box. What’s inside an extradimensional space (bag of holding, handy haversack, portable hole) doesn’t count toward anyone’s load; the bag itself does. An ordinary bag’s contents count for whoever carries the bag.</p>';
  if(!(ch.containers||[]).length) return h+'<p class="empty">None yet.</p></section>';
  h+=(ch.containers||[]).map(function(k,i){ var p='containers.'+i+'.', u=kUsed(ch,k.id), cap=parseFloat(k.cap)||0, n=(ch.gear||[]).filter(function(g){ return (g.where||'')==='k:'+k.id; }).length;
    var sum='<span class="nm">'+esc(k.name||'Container')+'</span>'+(k.where?'<span class="tag">'+esc(whereName(k.where))+'</span>':'')+(k.extradim?'<span class="tag">extradimensional</span>':'')+'<span class="'+(cap&&u>cap?'bad':'note')+'">'+fmtN(u)+(cap?' / '+fmtN(cap):'')+' lb · '+plural(n,'item')+'</span>';
    var form='<div class="edit"><div class="fields">'+fT(p+'name','Name','',' wide')+selF(p+'where','Where',whereOpts(true),k.where||'')+fD(p+'wt','Weight (lb)')+fD(p+'cap','Holds up to (lb, 0 = no limit)')+fD(p+'price','Price (gp)')+fN(p+'strBonus','Adds to Str for carrying',' min="0"')+fC(p+'extradim','Extradimensional')+'</div>'+
      '<div class="row" style="margin-bottom:0"><span class="spacer"></span><button class="mini danger" data-a="kDel" data-id="'+esc(k.id)+'">Remove</button></div></div>';
    return itemD('kc-'+k.id,sum,form); }).join('');
  return h+'</section>';
}
/* ---------- NOTES ---------- */
/* ---------- portrait (Notes tab; a card on the Play page, party cards, the Characters list) ----------
   ch.art = {th, p, old}: th a ART_T px square thumbnail (data URL, inside the character: the Characters list, party cards); p the
   id of the picture in the picture store (since 2026-11-25), so the character itself stays small; old the ids it replaced this
   session (kept for Undo, dropped the next time the character is opened: artTidy). A picture has up to three parts, made on this
   device by artCrop: c the card (ART_W×ART_H, the Play page and Notes tab), b a sharper crop (ART_BW×ART_BH, the large view), f the
   whole uncropped picture (up to ART_FULL px on its longer side, "Whole picture" in the large view).
   Older characters have the card inside the character (art.img, 2026-11-22) and files carry the parts (art.pics): artAdopt moves
   either into the store under a new id when the character is opened or stored. Files get the parts back in (artWithPics).
   The store (pic*): memory, then IndexedDB ('spheres-pics', on this device), then the account: one Firestore document per part,
   pics/<id>-c, -b, -f (firestore.rules "pics"), written once when the picture is made and deleted when it's replaced, removed or
   its character deleted. Anyone with the id can read them (like a share link): the id travels only inside the character, so only
   people who can see the character can. Uploads and deletes wait in localStorage (PIC_UP, PIC_DEL) until signed in (picSync). */
var ART_W=360, ART_H=480, ART_BW=720, ART_BH=960, ART_FULL=1600, ART_T=96, ART_MAX=200000, ART_TMAX=8000;
var PIC_K=['c','b','f'], PIC_URLMAX={c:ART_MAX,b:600000,f:1200000}, PIC_ID=/^[A-Za-z0-9]{16,40}$/, PIC_UP='spheres-pics-up', PIC_DEL='spheres-pics-del';
var ART_RE=/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/]+={0,2}$/;
function artOk(s,max){ return typeof s==='string'&&s.length<=max&&ART_RE.test(s); }
var PICS={mem:{},busy:{},gc:{},dbp:null,syncing:false};
function picNewId(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', r=crypto.getRandomValues(new Uint8Array(24)), s='p'; r.forEach(function(b){ s+=a[b%a.length]; }); return s; }
function picDB(){ if(!PICS.dbp){ PICS.dbp=new Promise(function(ok,no){ try{ var r=indexedDB.open('spheres-pics',1); r.onupgradeneeded=function(){ r.result.createObjectStore('pics'); }; r.onsuccess=function(){ ok(r.result); }; r.onerror=function(){ no(r.error); }; }catch(e){ no(e); } }); PICS.dbp.catch(function(){}); } return PICS.dbp; }
function picIdb(mode,fn){ return picDB().then(function(db){ return new Promise(function(ok,no){ var t=db.transaction('pics',mode), r=fn(t.objectStore('pics')); t.oncomplete=function(){ ok(r&&r.result); }; t.onerror=t.onabort=function(){ no(t.error); }; }); }); }
function picClean(P){ var o={}; PIC_K.forEach(function(k){ if(P&&artOk(P[k],PIC_URLMAX[k])) o[k]=P[k]; }); return o; }
function picMark(key,p,on){ var m=lsGet(key); m=m&&typeof m==='object'&&!Array.isArray(m)?m:{}; if(on) m[p]=1; else delete m[p]; lsSet(key,m); }
/* a new picture: memory at once, then this device, then (signed in) the account */
function picSave(p,P){ P=picClean(P); PICS.mem[p]=Object.assign(PICS.mem[p]||{},P); picIdb('readwrite',function(s){ return s.put(PICS.mem[p],p); }).catch(function(e){ try{ console.warn('Couldn’t keep the picture on this device:',e); }catch(x){} });
  picMark(PIC_DEL,p,false); picMark(PIC_UP,p,true); picSync(); }
/* one part, from memory, this device or the account: '' if it isn't anywhere, null if the account couldn't be asked (yet) */
function picGet(p,k){ if(!PIC_ID.test(p||'')) return Promise.resolve(''); var M=PICS.mem[p]; if(M&&M[k]) return Promise.resolve(M[k]);
  var key=p+'-'+k; if(PICS.busy[key]) return PICS.busy[key];
  return PICS.busy[key]=picIdb('readonly',function(s){ return s.get(p); }).catch(function(){ return null; }).then(function(D){ D=picClean(D);
      if(Object.keys(D).length) PICS.mem[p]=Object.assign(PICS.mem[p]||{},D); if(D[k]) return D[k];
      if(!window.SheetCloud||!window.SheetCloud.picGet) return null;
      return window.SheetCloud.picGet(key).then(function(u){ if(!artOk(u,PIC_URLMAX[k])) return ''; PICS.mem[p]=Object.assign(PICS.mem[p]||{},{[k]:u}); var all=PICS.mem[p];
        /* someone else's picture (a share link, a party sheet) stays in memory only: a viewer keeps nothing on their device */
        if(!UI.ro) picIdb('readwrite',function(s){ return s.put(all,p); }).catch(function(){}); return u; }, function(){ return null; }); })
    .then(function(u){ delete PICS.busy[key]; return u; }); }
/* every part there is (for files and copies) */
function picAll(p){ return Promise.all(PIC_K.map(function(k){ return picGet(p,k); })).then(function(L){ var o={}; PIC_K.forEach(function(k,i){ if(L[i]) o[k]=L[i]; }); return o; }); }
/* for drawing: the part now if it's in memory, else '' and a repaint once it arrives (a part the account doesn't have isn't
   asked for again this session; one it couldn't be asked about is, on the next repaint) */
function picNow(p,k){ var M=PICS.mem[p]; if(M&&M[k]) return M[k]; var key=p+'-'+k; PICS.miss=PICS.miss||{}; if(!PICS.busy[key]&&!PICS.miss[key]) picGet(p,k).then(function(u){ if(u) paintSoon(); else if(u==='') PICS.miss[key]=1; }); return ''; }
/* a picture nobody uses any more: off this device, and off the account (now, or once signed in) */
function picDrop(p){ if(!PIC_ID.test(p||'')) return; delete PICS.mem[p]; picIdb('readwrite',function(s){ return s.delete(p); }).catch(function(){});
  picMark(PIC_UP,p,false); picMark(PIC_DEL,p,true); picSync(); }
/* send waiting uploads (the card first: the rules tie the other parts to it) and deletes, one picture at a time */
function picSync(){ if(PICS.syncing||!CL.user||!window.SheetCloud||!window.SheetCloud.picPut) return; var up=Object.keys(lsGet(PIC_UP)||{}), del=Object.keys(lsGet(PIC_DEL)||{}); if(!up.length&&!del.length) return;
  PICS.syncing=true; var SC=window.SheetCloud;
  var next=function(){ var d=Object.keys(lsGet(PIC_DEL)||{})[0];
      if(d) return Promise.all(PIC_K.map(function(k){ return SC.picDel(d+'-'+k).catch(function(){}); })).then(function(){ picMark(PIC_DEL,d,false); return next(); });
      var u=Object.keys(lsGet(PIC_UP)||{})[0]; if(!u) return null;
      return picAll(u).then(function(P){ if(!P.c){ picMark(PIC_UP,u,false); return next(); }
        return PIC_K.filter(function(k){ return P[k]; }).reduce(function(a,k){ return a.then(function(){ return SC.picPut(u+'-'+k,P[k]); }); },Promise.resolve())
          .then(function(){ picMark(PIC_UP,u,false); return next(); }); }); };
  next().catch(function(e){ try{ console.warn('A portrait didn’t reach your account yet; it will try again:',e); }catch(x){} }).then(function(){ PICS.syncing=false; }); }
/* the parts carried inside a character (a file, or an older save) go into the store under a new id; true if it changed */
function artAdopt(c){ var A=c&&c.art; if(!A||!A.th) return false; var P=picClean(A.pics); if(!P.c&&artOk(A.img,ART_MAX)) P.c=A.img; if(!P.c){ var had=!!(A.pics||A.img); delete A.pics; delete A.img; return had; }
  var p=picNewId(); picSave(p,P); A.p=p; delete A.pics; delete A.img; return true; }
/* once per session per character: drop the pictures it replaced (Undo can't reach them any more) */
function artTidy(c){ if(!c||PICS.gc[c.id]) return false; PICS.gc[c.id]=1; var A=c.art||{}; if(!(A.old||[]).length) return false; A.old.forEach(picDrop); A.old=[]; return true; }
/* a copy for someone's own (Duplicate, Save a copy): its own picture, so deleting either never takes the other's */
function artClone(c){ var A=c&&c.art; if(!A||!A.p) return Promise.resolve(c); var from=A.p;
  return picAll(from).then(function(P){ A.old=[]; if(P.c){ A.pics=P; A.p=''; artAdopt(c); } return c; }); }
/* a character with its picture's parts inside, for a file (Export, Save file, Back up) */
function artWithPics(c){ var x=JSON.parse(JSON.stringify(c)), A=x.art; if(!A||!A.p){ if(A){ delete A.p; A.old=[]; } return Promise.resolve(x); }
  return picAll(A.p).then(function(P){ if(P.c) A.pics=P; delete A.p; A.old=[]; return x; }); }
function artHas(A){ return !!(A&&A.th&&(A.p||A.img||A.pics)); }
/* the part to draw: the store's, or one still inside the character; the card stands in for a missing sharper part */
function artSrc(A,k){ if(!A) return ''; var P=A.pics||{}; if(artOk(P[k],PIC_URLMAX[k])) return P[k]; if(k!=='c'&&!A.p) return artSrc(A,'c');
  if(A.p){ var u=picNow(A.p,k); return u||(k!=='c'?artSrc(A,'c'):''); } return artOk(A.img,ART_MAX)?A.img:''; }
function artThumb(src,cls,label){ return artOk(src,ART_TMAX)?'<img class="athumb'+(cls?' '+cls:'')+'" src="'+esc(src)+'" alt="'+esc(label||'')+'"'+(label?'':' aria-hidden="true"')+'>':''; }
/* the portrait as a button: a click (or Enter) opens it larger (artView). Until the card arrives, the thumbnail stands in. */
function artZoom(A,cls){ var u=artSrc(A,'c'); return '<button type="button" class="artzoom'+(cls?' '+cls:'')+'" data-a="artView" title="Show it larger"><img class="artimg'+(u?'':' wait')+'" src="'+esc(u||A.th)+'" alt="Portrait of '+esc(ch.name||'this character')+' (show it larger)"></button>'; }
function artEncode(cv,max){ var q=[0.85,0.75,0.6,0.45,0.3], out='';
  for(var i=0;i<q.length;i++){ out=cv.toDataURL('image/webp',q[i]); if(out.indexOf('data:image/webp')!==0) out=cv.toDataURL('image/jpeg',q[i]); if(out.length<=max) return out; }
  return out.length<=max?out:''; }
/* the picture-placing dialog: drag (or the arrow keys) to move, the slider to zoom; resolves {th, pics:{c, b, f}} or null */
function artCrop(im){ var w=im.naturalWidth, hh=im.naturalHeight, base=Math.max(ART_W/w,ART_H/hh), S={z:1,cx:w/2,cy:hh/2};
  var frame=function(){ var sc=base*S.z, sw=ART_W/sc, sh=ART_H/sc; S.cx=Math.min(Math.max(S.cx,sw/2),w-sw/2); S.cy=Math.min(Math.max(S.cy,sh/2),hh-sh/2); return {x:S.cx-sw/2,y:S.cy-sh/2,w:sw,h:sh,sc:sc}; };
  var draw=function(cv){ var f=frame(), g=cv.getContext('2d'); g.imageSmoothingQuality='high'; g.clearRect(0,0,cv.width,cv.height); g.drawImage(im,f.x,f.y,f.w,f.h,0,0,cv.width,cv.height); return f; };
  var canvas=function(W,H){ var cv=document.createElement('canvas'); cv.width=W; cv.height=H; return cv; };
  return modal({title:'Place the Portrait',html:'<canvas id="artCv" class="artcv" width="'+ART_W+'" height="'+ART_H+'" tabindex="0" aria-label="The portrait as it will show. Drag it, or use the arrow keys, to move the picture"></canvas>'+
      '<label class="fld"><span>Zoom</span><input type="range" id="artZ" min="1" max="4" step="0.01" value="1"></label>'+
      '<p class="note">Drag the picture (or use the arrow keys) to choose what shows on the Play page. The round thumbnail on party cards and in your Characters list is the top of it; the large view can also show the whole picture. Anyone who can see this character can see it.</p>',
    buttons:[{label:'Cancel',value:null},{label:'Use this picture',value:'ok',primary:true}],
    onOpen:function(root){ var cv=root.querySelector('#artCv'), z=root.querySelector('#artZ'), drag=null; draw(cv);
      z.addEventListener('input',function(){ S.z=+z.value||1; draw(cv); });
      cv.addEventListener('pointerdown',function(e){ drag={x:e.clientX,y:e.clientY}; try{ cv.setPointerCapture(e.pointerId); }catch(x){} });
      cv.addEventListener('pointermove',function(e){ if(!drag) return; var k=ART_W/cv.getBoundingClientRect().width/(base*S.z); S.cx-=(e.clientX-drag.x)*k; S.cy-=(e.clientY-drag.y)*k; drag={x:e.clientX,y:e.clientY}; draw(cv); });
      cv.addEventListener('pointerup',function(){ drag=null; }); cv.addEventListener('pointercancel',function(){ drag=null; });
      cv.addEventListener('keydown',function(e){ var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]; if(!d) return; e.preventDefault(); var st=20/(base*S.z); S.cx+=d[0]*st; S.cy+=d[1]*st; draw(cv); }); },
    read:function(){ var cc=canvas(ART_W,ART_H); draw(cc); var bc=canvas(ART_BW,ART_BH); draw(bc);
      var sm=canvas(ART_T,ART_T), g=sm.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(cc,0,0,ART_W,ART_W,0,0,ART_T,ART_T);
      var fs=Math.min(1,ART_FULL/Math.max(w,hh)), fc=canvas(Math.max(1,Math.round(w*fs)),Math.max(1,Math.round(hh*fs))), fg=fc.getContext('2d'); fg.imageSmoothingQuality='high'; fg.drawImage(im,0,0,fc.width,fc.height);
      return {th:artEncode(sm,ART_TMAX),pics:{c:artEncode(cc,PIC_URLMAX.c),b:artEncode(bc,PIC_URLMAX.b),f:artEncode(fc,PIC_URLMAX.f)}}; }
  }).then(function(r){ return r.value&&r.data&&r.data.th&&r.data.pics.c?r.data:null; }); }
function artPick(){ return new Promise(function(resolve){ var inp=document.createElement('input'); inp.type='file'; inp.accept='image/png,image/jpeg,image/webp,image/gif'; inp.hidden=true;
    inp.addEventListener('change',function(){ var f=inp.files&&inp.files[0]; inp.remove(); resolve(f||null); }); inp.addEventListener('cancel',function(){ inp.remove(); resolve(null); });
    document.body.appendChild(inp); inp.click(); })
  .then(function(f){ if(!f) return null; if(f.size>40e6){ alertBox('That picture is over 40 MB. Pick a smaller one.'); return null; }
    var url=URL.createObjectURL(f); return new Promise(function(ok){ var im=new Image(); im.onload=function(){ ok(im); }; im.onerror=function(){ ok(null); }; im.src=url; })
      .then(function(im){ URL.revokeObjectURL(url); if(!im||!im.naturalWidth){ alertBox('That file couldn’t be read as a picture. PNG, JPG, WebP and GIF work.'); return null; } return artCrop(im); }); }); }
function artCard(){ var A=ch.art||{}, has=artHas(A);
  return '<section class="card"><div class="cardhead"><h2>Portrait</h2>'+(has?'<span class="row" style="margin:0"><button class="mini" data-a="artSet">Replace…</button><button class="mini" data-a="artDel">Remove</button></span>':'')+'</div>'+
    (has?'<div class="row" style="align-items:flex-start;gap:14px">'+artZoom(A,'small')+artThumb(A.th,'big','')+'</div>'
      :'<p class="note">A picture of your character: on the Play page (move or hide it with Arrange there), on party cards and in your Characters list.</p><button data-a="artSet">Add a picture…</button>')+
    '<p class="note" style="margin-bottom:0">PNG, JPG, WebP or GIF (an animated one keeps its first frame). It’s shrunk on this device and kept '+(CL.user?'in your account':'on this device (and in your account once you sign in)')+'; share links, parties and exported files carry it.</p></section>'; }
function rNotes(){
  var h='<div class="cols"><div class="col">';
  h+='<section class="card"><h2>Notes</h2>'+[['look','Appearance'],['story','Background'],['goals','Goals']].map(function(n){ return '<label class="fld"><span>'+n[1]+'</span><textarea data-f="notes.'+n[0]+'" rows="'+(n[0]==='story'?5:3)+'">'+esc(ch.notes[n[0]]||'')+'</textarea></label>'+
      (n[0]==='story'?'<details data-keep="bgq"><summary style="font-size:13px">Need ideas? Background questions</summary><ul style="margin:6px 0;padding-left:20px;font-size:14px">'+BGQ.map(function(q){ return '<li>'+esc(q)+'</li>'; }).join('')+'</ul><button class="mini" data-a="bgPrompts">Add them to Background</button></details>':''); }).join('')+'</section>';
  h+='</div><div class="col">'+artCard()+'<section class="card"><h2>Session Notes</h2><label class="fld"><span>What happened, who you met, loot to split</span><textarea data-f="notes.session" rows="14">'+esc(ch.notes.session||'')+'</textarea></label></section></div></div>';
  return h;
}

/* ---------- HOUSE RULES ---------- */
function rRules(){
  var h='<div class="cols"><div class="col" style="flex:999 1 640px">';
  h+='<section class="card"><div class="cardhead"><h2>House Rules</h2><span class="row" style="margin:0"><button class="mini" data-a="importRules">Import table rules…</button><button class="mini primary" data-a="exportRules">Export table rules</button></span></div>'+
    '<p class="note">Set these once for the table, export them, and everyone imports the same file. Each character keeps its own copy, so a sheet still works on its own.</p>';
  HOUSE.forEach(function(g){ h+='<h3>'+hCase(g[0])+'</h3><div class="list">'+g[1].map(function(r){ var on=!!ch.rules[r[0]]; return '<div class="li"><button class="mini" data-a="rule" data-k="'+r[0]+'" aria-pressed="'+on+'" style="min-width:58px">'+(on?'On':'Off')+'</button><span style="flex:1 1 260px"><b>'+esc(r[1])+'</b><br><span class="note">'+esc(r[2])+'</span></span></div>'; }).join('')+'</div>'; });
  h+='<h3>Hit Points</h3><div class="fields">'+fS('rules.hpMethod','HP per level',HPM)+'</div><p class="note">Average gives half the die + ½ per level (d8 = 4½); rounded up gives half the die + 1. Rolled values stay saved, so switching back loses nothing.</p>';
  h+='<h3>Your table’s own rules</h3><p class="note">A custom rule can carry modifiers: pick it as the toggle on any modifier.</p>';
  (ch.customRules||[]).forEach(function(r,i){ h+='<div class="edit"><div class="fields">'+fT('customRules.'+i+'.name','Rule','',' wide')+'<button class="mini" data-a="crule" data-i="'+i+'" aria-pressed="'+!!r.on+'" style="align-self:flex-end">'+(r.on?'On':'Off')+'</button><button class="mini danger" data-a="delCRule" data-i="'+i+'" style="align-self:flex-end">Remove</button></div>'+fT('customRules.'+i+'.desc','What it does','',' wide')+'</div>'; });
  h+='<button class="mini" data-a="addCRule">Add a rule</button></section></div>';
  h+='<div class="col" style="flex:1 1 340px"><section class="card"><div class="cardhead"><h2>Rulings</h2><button class="mini" data-a="addRuling">Add</button></div><p class="note">One-off calls from the GM, kept with the sheet so nobody has to remember them.</p>';
  if(!(ch.rulings||[]).length) h+='<p class="empty">None yet.</p>';
  (ch.rulings||[]).forEach(function(r,i){ h+='<div class="edit">'+fT('rulings.'+i+'.text','Ruling','',' wide')+'<div class="row"><span class="spacer"></span><button class="mini danger" data-a="delRuling" data-i="'+i+'">Remove</button></div></div>'; });
  h+='</section><section class="card"><h2>What they change here</h2><div class="list">'+
    '<div class="li"><span style="flex:1">Spell points</span><b>'+D.spMax+'</b></div><div class="li"><span style="flex:1">Concentration</span><b>'+sgn(D.conc)+'</b></div><div class="li"><span style="flex:1">Magic DC</span><b>'+D.dc+'</b></div><div class="li"><span style="flex:1">CL for durations</span><b>'+D.V.durcl+'</b></div></div></section></div></div>';
  return h;
}

/* ---------- SAVE ---------- */
function xpInfo(){ var t=XPT[ch.xpTrack||'medium'], L1=(ch.levels||[]).length, nx=t[L1+1]; return {next:nx,ready:nx!=null&&n0(ch.xp)>=nx,need:nx!=null?nx-n0(ch.xp):0}; }
function xpNote(){ var x=xpInfo(); return x.next==null?'At the top of the chart.':x.ready?'<b class="goldtxt">Enough XP for level '+((ch.levels||[]).length+1)+'!</b>':'Next level at '+x.next.toLocaleString()+' ('+x.need.toLocaleString()+' to go)'; }
/* ---------- PRINT ---------- */
function printHTML(){
  if(!ch) return ''; D=derive(ch);
  var T=function(rows,head){ return '<table>'+(head?'<tr>'+head.map(function(x,i){ return '<th'+(i?' class="n"':'')+'>'+x+'</th>'; }).join('')+'</tr>':'')+rows.map(function(r){ return '<tr>'+r.map(function(x,i){ return '<td'+(i?' class="n"':'')+'>'+x+'</td>'; }).join('')+'</tr>'; }).join('')+'</table>'; };
  var ticks=function(n){ n=Math.min(40,Math.max(0,n)); var o=''; for(var i=0;i<n;i++) o+='<span class="tick"></span>'; return o; };
  var h='<div class="pv-page"><h1>'+esc(ch.name||'Unnamed character')+'</h1><div class="sub">'+esc([classLine(),ch.race,ch.alignment,SIZES[D.size][0],ch.deity,ch.player?'Player: '+ch.player:''].filter(Boolean).join(' · '))+'</div>';
  h+='<div class="stats">'+AB.map(function(a){ return '<div><div class="k">'+ABS[a]+'</div><div class="big">'+scTxt(a)+'</div>'+mdTxt(a)+'</div>'; }).join('')+'</div><div class="grid" style="margin-top:8pt"><div>';
  h+='<div class="blk"><h2>Hit Points</h2>Max <span class="big">'+D.hpMax+'</span> &nbsp; Current <span class="box"></span> &nbsp; Temp <span class="box" style="min-width:28pt"></span> &nbsp; Nonlethal <span class="box" style="min-width:28pt"></span></div>';
  if(possHost()) h+='<div class="blk"><b>Possessing '+esc(possHost().name||'a host')+' ('+(possActive()?'active':'passive')+')</b>'+(possActive()?': Str, Dex, Con, AC, Fort, Ref, HP and size are the host’s.':'')+'</div>';
  h+='<div class="blk"><h2>Defense</h2>'+T([['Armor class','<b>'+D.ac+'</b> (touch '+D.touch+', flat-footed '+D.ff+')'],['Fortitude / Reflex / Will',sgn(D.fort)+' / '+sgn(D.ref)+' / '+sgn(D.will)],['CMD',D.cmd],['Initiative',sgn(D.init)],['Speed',D.speed+' ft'+(Object.keys(D.moves).length?', '+Object.keys(D.moves).map(function(m){ return m+' '+D.moves[m]+' ft'; }).join(', '):'')+' · run '+D.run+' · charge '+D.charge]].concat(Object.keys(D.dr).length?[['DR',Object.keys(D.dr).map(function(b){ return esc(D.dr[b].v+'/'+b); }).join(', ')]]:[]).concat(Object.keys(D.resist).length?[['Resistances',Object.keys(D.resist).map(function(r){ return r+' '+D.resist[r]; }).join(', ')]]:[]).concat(D.sr?[['Spell resistance',D.sr]]:[]))+
    ((ch.cardNotes||{}).defence?'<div class="small">'+esc(ch.cardNotes.defence)+'</div>':'')+'</div>';
  h+='<div class="blk"><h2>Attacks</h2><div class="small">BAB '+sgn(D.bab)+' · CMB '+sgn(D.cmb)+'</div>'+T((ch.weapons||[]).map(function(w){ var a=D.atk[w.id]||{its:[],dice:''}; return [esc(w.name||'Weapon'),a.its.map(sgn).join('/'),esc(a.dice||'')+(a.dmg?sgn(a.dmg):''),esc([w.crit,w.range,w.dtype].filter(Boolean).join(' '))]; }),['Weapon','Attack','Damage','Crit / range'])+
    (ch.profs?'<div class="small">Proficiencies: '+esc(ch.profs)+'</div>':'')+((ch.cardNotes||{}).attacks?'<div class="small">'+esc(ch.cardNotes.attacks)+'</div>':'')+'</div>';
  if((ch.resources||[]).length) h+='<div class="blk"><h2>Resources</h2>'+T(ch.resources.map(function(r){ var m=D.res[r.id].max; return [esc(r.name)+' <span class="small">('+m+', '+({long:'long rest',short:'short rest',none:'by hand',short0:'empties on a short rest',long0:'empties on a long rest'})[r.reset||'long']+')</span>',m<=24?ticks(m):'<span class="box"></span>']; }))+'</div>';
  h+='</div><div>';
  var skr=SKILLS.filter(function(s){ return !s[3]||D.skills[s[0]].ranks||D.skills[s[0]].cls; }).map(function(s){ var x=D.skills[s[0]]; return [(x.cls?'● ':'')+esc(s[1]+((ch.skillLabel||{})[s[0]]?' ('+ch.skillLabel[s[0]]+')':'')),x.ranks||'',x.usable?sgn(x.total):'—']; })
    .concat((ch.extraSkills||[]).map(function(e){ var x=D.skills[e.id]; return [(x.cls?'● ':'')+esc(xsName(e)),x.ranks||'',x.usable?sgn(x.total):'—']; }));
  h+='<div class="blk"><h2>Skills</h2>'+T(skr,['Skill','Ranks','Total'])+'<div class="small">● class skill · armor check penalty '+D.acp+'</div></div>';
  h+='</div></div></div>';
  /* page 2 */
  h+='<div class="pv-page"><h1>'+esc(ch.name||'')+': spheres, talents and features</h1><div class="grid" style="margin-top:6pt"><div>';
  if(D.castLv||D.mdc){ h+='<div class="blk"><h2>Spheres</h2>'+T([].concat(D.castLv?[['Caster level',D.clEff],['Magic DC',D.dc],['MSB / MSD',sgn(D.msb)+' / '+D.msd],['Concentration',sgn(D.conc)],['Spell points',D.spMax+' &nbsp;'+(D.spMax<=30?ticks(D.spMax):'')]]:[]).concat([['Martial DC',D.mdc]]))+((ch.cardNotes||{}).spheres?'<div class="small">'+esc(ch.cardNotes.spheres)+'</div>':'')+'</div>'; }
  var tl=['casting','martial','trade'].filter(function(k){ return tradOn(ch,k); }), TCp=(ch.traditions.casting||{}), dbl=function(d){ return esc(d.name||'unnamed')+(d.sphere?' ('+esc(d.sphere)+')':'')+(n0(d.weight,1)>1?' ×'+n0(d.weight,1):''); };
  var gD=(TCp.drawbacks||[]).filter(function(d){ return d.kind!=='sphere'; }), sD=(TCp.drawbacks||[]).filter(function(d){ return d.kind==='sphere'; }).concat(ch.sphDrawbacks||[]);
  if(tl.length||sD.length) h+='<div class="blk"><h2>Traditions</h2><ul>'+tl.map(function(k){ return '<li><b>'+esc(TRADK[k])+':</b> '+esc(tradName(ch,k)||'unnamed')+'</li>'; }).join('')+
    (tradOn(ch,'casting')&&gD.length?'<li><b>Drawbacks:</b> '+gD.map(dbl).join(', ')+'</li>':'')+(tradOn(ch,'casting')&&(TCp.boons||[]).length?'<li><b>Boons:</b> '+TCp.boons.map(function(b){ return esc(b.name||''); }).join(', ')+'</li>':'')+
    (sD.length?'<li><b>Sphere drawbacks:</b> '+sD.map(dbl).join(', ')+'</li>':'')+'</ul></div>';
  var bySph={}; pickRefs().forEach(function(r){ if(r.p.kind!=='talent') return; var k=(r.p.sphere||'').trim()||'Other'; (bySph[k]=bySph[k]||[]).push(r.p); });
  h+='<div class="blk"><h2>Talents</h2>'+Object.keys(bySph).sort().map(function(k){ return '<div style="margin:2pt 0"><b>'+esc(k)+'</b>: '+esc(bySph[k].map(function(p){ return p.name+(abilList(p).length?' ('+abilList(p).map(function(a){return a.name;}).join(', ')+')':''); }).join('; '))+'</div>'; }).join('')+'</div>';
  h+='</div><div>';
  var pk=pickRefs().filter(function(r){ return r.p.kind!=='talent'; });
  h+='<div class="blk"><h2>Feats and Features</h2>'+KINDS.filter(function(k){ return k[0]!=='talent'; }).map(function(k){ var l=pk.filter(function(r){ return (r.p.kind||'feat')===k[0]; }); return l.length?'<div style="margin:2pt 0"><b>'+({trait:'Traits, drawbacks and other',racial:'Racial traits',feature:'Class features',bonus:'Bonus feats',feat:'Feats'}[k[0]]||k[1])+':</b> '+esc(l.map(function(r){ return r.p.name+((r.p.subs||[]).length?' ('+r.p.subs.map(function(x){return x.name;}).join(', ')+')':''); }).join('; '))+'</div>':''; }).join('')+'</div>';
  if((ch.actions||[]).length) h+='<div class="blk"><h2>Actions</h2>'+T(ch.actions.map(function(a){ var x=actInfo(a); return [esc(a.name)+(x.fx&&x.fx.names.length?' <span class="small">('+esc(x.fx.names.join(', '))+')</span>':''),esc(a.act||''),esc([x.fx&&x.fx.line].concat(x.bits).filter(Boolean).join(' · '))]; }))+'</div>';
  var cps=(ch.companions||[]).filter(function(c){ return c.on!==false; }); if(cps.length) h+='<div class="blk"><h2>Companions</h2>'+cps.map(function(c){ var o=compStats(c); return '<div style="margin:2pt 0"><b>'+esc(c.name||'Companion')+'</b> ('+esc(CKN[c.kind]||'')+'): HP '+o.hpMax+' <span class="box" style="min-width:30pt"></span> AC '+o.ac+' · F '+sgn(o.fort)+' R '+sgn(o.ref)+' W '+sgn(o.will)+' · '+esc(o.attacks.map(function(a){ return a.name+' '+a.its.map(sgn).join('/')+' '+(a.dice||'')+(a.dmg?sgn(a.dmg):''); }).join(', '))+'</div>'; }).join('')+'</div>';
  if((ch.gear||[]).length) h+='<div class="blk"><h2>Gear</h2><div class="small">'+esc(ch.gear.map(function(g){ return (n0(g.qty,1)>1?g.qty+'× ':'')+g.name; }).join(', '))+'</div><div class="small">'+['pp','gp','sp','cp'].map(function(c){ return n0((ch.money||{})[c])+' '+c; }).join(', ')+' · carried '+D.carried+' lb ('+D.load+')</div></div>';
  if((ch.notes||{}).session) h+='<div class="blk"><h2>Session Notes</h2><div class="small" style="white-space:pre-line">'+esc(ch.notes.session)+'</div></div>';
  h+='</div></div></div>';
  return h;
}
/* a part that can't be drawn mustn't leave the previous character's page in the print view */
function fillPrint(){ var el=$('printView'); if(!el) return; try{ el.innerHTML=ch?printHTML():''; }catch(e){ try{ console.error(e); }catch(x){} el.innerHTML='<p>'+esc((ch&&ch.name||'This character')+' couldn’t be laid out for printing: part of it is damaged ('+(e&&e.message||e)+').')+'</p>'; } }
window.addEventListener('beforeprint',fillPrint);
/* ===================== ROLL20 MACROS =====================
   One macro per roll, for pasting into a Roll20 character's Abilities (free accounts). They use Roll20's built-in
   "default" roll template, which every game has. Numbers are fixed when exported; each roll asks for an extra modifier. */
function r20t(x){ return String(x==null?'':x).replace(/\r?\n+/g,' ').replace(/\[\[/g,'[').replace(/\]\]/g,']').replace(/\{/g,'(').replace(/\}/g,')').replace(/\|/g,'/').trim(); }
function r20n(n){ n=Math.round(n||0); return n<0?String(n):'+'+n; }
function r20q(x){ return String(x).replace(/&/g,'&amp;').replace(/\|/g,'&#124;').replace(/,/g,'&#44;').replace(/\}/g,'&#125;'); } /* text inside a ?{query} option */
function r20sit(k){ return (D.sit[k]||[]).map(function(x){ return sgn(x.v)+' '+x.src+(x.note?' ('+x.note+')':''); }).join('; '); }
function r20crit(c){ c=String(c||''); var m=c.match(/(\d+)\s*[-–—]\s*20/), x=c.match(/[×x]\s*(\d)/i); return {t:m?Math.max(2,Math.min(20,+m[1])):20,mult:x?+x[1]:2}; }
/* text that reads as dice ("1d6", "2d6+1d4", "1d6−1") → Roll20 dice; anything else → null (shown as words instead) */
function r20dice(x){ var P=diceParse(String(x||'').replace(/[−–]/g,'-'),D.V); return P.ok&&(P.terms.length||P.flat)?diceText(P):null; }
function roll20Macros(){
  var nm=r20t(ch.name||'Character'), H=function(t){ return '&{template:default} {{name='+nm+': '+r20t(t)+'}}'; }, M='+?{Modifier|0}', out=[];
  var add=function(name,txt,what){ out.push({name:name,text:txt,what:what||''}); };
  add('Init',H('Initiative')+' {{Initiative=[['+'1d20'+r20n(D.init)+M+' &{tracker}]]}}'+(D.sit.init?' {{Situational='+r20t(r20sit('init'))+'}}':''),'Adds you to the turn tracker when your token is selected.');
  /* one save at a time, picked from a list (like Skills); a save's situational bonuses show in its card */
  add('Saves','&{template:default} {{name='+nm+': ?{Saving throw|'+[['fort','Fortitude'],['ref','Reflex'],['will','Will']].map(function(x){ var v=D[x[0]], st=r20sit(x[0]);
      return r20q(x[1]+' ('+sgn(v)+')')+','+r20q(x[1]+' save}}'+(st?' {{Situational='+r20t(st)+'}}':'')+' {{Roll=[[1d20'+r20n(v)); }).join('|')+'}'+M+']]}}',
    'Pick Fortitude, Reflex or Will from a list. Paste it as a character Ability, like Skills.');
  add('Checks',H('Checks')+' {{CMB=[[1d20'+r20n(D.cmb)+M+']]}} {{CMD='+D.cmd+'}}'+(D.castLv?' {{Concentration=[[1d20'+r20n(D.conc)+M+']]}} {{Magic skill check=[[1d20'+r20n(D.msb)+M+']]}} {{Magic DC='+D.dc+'}}':'')+(hasMartial()?' {{Martial DC='+D.mdc+'}}':''),'Combat maneuver'+(D.castLv?', concentration and magic skill checks':'')+'.');
  var sk=SKILLS.map(function(s2){ return {id:s2[0],n:s2[1]+((ch.skillLabel||{})[s2[0]]?' ('+ch.skillLabel[s2[0]]+')':'')}; }).concat((ch.extraSkills||[]).map(function(e){ return {id:e.id,n:xsName(e)}; }))
    .filter(function(x){ return D.skills[x.id]&&D.skills[x.id].usable; });
  if(sk.length) add('Skills','&{template:default} {{name='+nm+': ?{Skill|'+sk.map(function(x){ var t=D.skills[x.id].total, n2=r20t(x.n).replace(/[,|]/g,' '); return r20q(n2+' ('+sgn(t)+')')+','+r20q(n2+'}} {{Check=[[1d20'+r20n(t)); }).join('|')+'}'+M+']]}}','Pick the skill from a list. Paste it as a character Ability (Roll20’s Collections macro editor can break its symbols).');
  (ch.weapons||[]).forEach(function(w){ var a=D.atk[w.id]; if(!a) return; var lab=r20t(w.name||'Weapon');
    if(a.kind==='cmb'){ add(w.name||'Maneuver',H(lab)+' {{Combat maneuver=[[1d20'+r20n(a.its[0])+'+?{Attack modifier|0}]]}}'+(w.notes?' {{Notes='+r20t(String(w.notes).split('\n')[0])+'}}':'')); return; }
    var cr=r20crit(w.crit), wp=(w.props||[]).filter(function(x){ return x.on!==false; }), ex=wp.filter(function(x){ return (x.when||'always')==='always'&&x.dmg; }).map(function(x){ var dd=r20dice(x.dmg); return dd?' + [['+dd+']] '+r20t(x.dtype):' + '+r20t(x.dmg)+' '+r20t(x.dtype); }).join('');
    var wd=r20dice(a.dice)||r20dice(String(a.dice||'').split(/[\/;,]|\s+or\s+/)[0]), wdOdd=a.dice&&r20dice(a.dice)!==wd;
    var other=wp.filter(function(x){ return (x.when||'always')!=='always'; }).map(function(x){ var wh=x.when||''; return wh==='crit'?'on a crit +'+critDice(x.crit,w.crit)+' '+x.dtype:wh==='note'?x.name:'+'+(x.dmg||'')+' '+(x.dtype||'')+' '+wh; }).join('; ');
    var t=H(lab+(a.its.length>1?' (full attack)':''));
    a.its.forEach(function(b,i2){ var d=a.dmg+(i2===0?(a.first||0):0); t+=' {{Attack '+(i2+1)+'=[[1d20'+(cr.t<20?'cs>'+cr.t:'')+r20n(b)+'+?{Attack modifier|0}]] confirm [[1d20'+r20n(b)+'+?{Attack modifier|0}]]}} {{Damage '+(i2+1)+'=[['+(wd||'0')+r20n(d)+'+?{Damage modifier|0}]] '+r20t(w.dtype||'')+ex+'}}'; });
    if(wdOdd) t+=' {{Dice as written='+r20t(a.dice)+'}}';
    t+=' {{Critical='+(cr.t<20?cr.t+'–20':'20')+', ×'+cr.mult+'}}'+(other?' {{Also='+r20t(other)+'}}':'')+(w.notes?' {{Notes='+r20t(String(w.notes).split('\n')[0])+'}}':'');
    add(w.name||'Weapon',t,a.its.length>1?'A full attack: the first line is a single attack.':''); });
  (ch.actions||[]).forEach(function(ac){ var x=actInfo(ac), f=x.fx, lo=ac.lore&&loreFits(ac), lab=r20t(ac.name||'Action')+(f&&f.names.length?' ('+f.names.join(', ')+')':'')+(lo?' (forbidden lore)':''), t=H(lab);
    t+=' {{Action='+r20t(ac.act||'—')+'}}'+(x.res&&x.cost?' {{Cost='+x.cost+' '+r20t(x.res.name)+'}}':'')+(lo?' {{Forbidden lore=+'+loreBonus()+' caster level · backlash on [[1d100]] if '+loreChance()+' or less}}':'');
    if(f&&f.atk) t+=' {{Attack=[[1d20'+r20n(f.hit)+'+?{Attack modifier|0}]] '+FX_ATKN[f.atk].toLowerCase()+'}}';
    if(f&&f.pools.length) t+=' {{Damage='+f.pools.map(function(pl,k){ return '[['+pl.text+(k?'':'+?{Damage modifier|0}')+']]'+(pl.type?' '+r20t(pl.type):''); }).join(' + ')+'}}';
    if(f&&f.area) t+=' {{Area='+r20t(f.area)+'}}';
    var rest=x.bits.filter(function(b){ return !(x.res&&x.cost&&b.indexOf(x.res.name+' −')===0)&&b.indexOf('turns on ')!==0; });
    if(rest.length) t+=' {{Details='+r20t(rest.join(' · '))+'}}';
    var txt=[].concat(f?f.notes:[]).concat(ac.text?[ac.text]:[]).join(' '); if(txt) t+=' {{Effect='+r20t(txt)+'}}';
    add((ac.name||'Action')+(f&&f.names.length?' ('+f.names.join(', ')+')':''),t,f&&(ac.aug||[]).length?'Uses the augments switched on now'+(f.names.length?'':' (none)')+'. Switch others on in the Sheet tab and copy again for another version, under another name.':''); });
  return out; }
function hasMartial(){ return clsList().some(function(x){ return x[1].martial!=='none'&&D.cc[x[0]]; })||allPicks(ch).some(function(p){ return p.kind==='talent'&&p.tkind==='combat'; }); }
function roll20Card(){
  var ms=roll20Macros(), on=(ch.groups||[]).filter(function(g){ return g.on; }).map(function(g){ return g.name; }).concat(Object.keys(ch.conds||{}).filter(function(k){ return ch.conds[k]; }));
  var h='<section class="card" id="roll20"><div class="cardhead"><h2>Roll20 Macros</h2><button class="mini" data-a="r20all">Download all (.txt)</button></div>'+
    '<p class="note">One macro per roll, with the numbers as they are now (level '+D.lvl+'). Export again after leveling up or changing gear. Spell points, tension and hit points stay on this sheet.</p>'+
    (on.length?'<p class="warn" style="margin:4px 0">On right now: '+esc(on.join(', '))+'. Their bonuses are in these numbers. To keep them out, switch them off before copying (each roll also asks for an extra modifier).</p>':'')+
    '<details data-keep="r20how"><summary><b>How to add them in Roll20</b></summary><ol class="note" style="padding-left:20px;margin:6px 0">'+
      '<li>In your Roll20 game, open the Journal tab and open your character.</li><li>Go to <b>Attributes &amp; Abilities</b>. Under <b>Abilities</b>, click <b>+ Add</b>.</li>'+
      '<li>Click the new ability’s name and type the name shown below (for example “Saves”). Click <b>Copy</b> here and paste into the big box.</li>'+
      '<li>Tick <b>Show as Token Action</b> to get a button above your token when it’s selected. Click the check mark to save.</li>'+
      '<li>To roll: click the token button, or the ability’s name on the character. When it asks for a modifier, type a number (like 2 or -4), or leave 0.</li></ol>'+
      '<p class="note">If a macro shows an error or a roll looks wrong, copy the bad line from the chat and tell whoever looks after this sheet.</p></details><div class="list">';
  h+=ms.map(function(m,i){ return '<div class="li" style="flex-wrap:wrap"><span style="flex:1 1 200px;min-width:0"><b>'+esc(m.name)+'</b>'+(m.what?'<br><span class="note">'+esc(m.what)+'</span>':'')+'</span><button class="mini" data-a="r20copy" data-i="'+i+'">Copy</button>'+
    '<details style="flex-basis:100%"><summary class="note" style="font-size:12.5px">Show the text</summary><textarea readonly id="r20-'+i+'" rows="4" style="width:100%;font-family:monospace;font-size:12px" aria-label="Roll20 macro: '+esc(m.name)+'">'+esc(m.text)+'</textarea></details></div>'; }).join('');
  return h+'</div></section>'; }
function copyText(t){ function old(){ var ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); var ok=false; try{ ok=document.execCommand('copy'); }catch(e){} ta.remove(); return ok; }
  if(navigator.clipboard&&window.isSecureContext) return navigator.clipboard.writeText(t).then(function(){ return true; },function(){ return old(); }); return Promise.resolve(old()); }
function rSave(){
  return '<div class="cols"><div class="col"><section class="card"><h2>Keep It Safe</h2><p class="note">This browser keeps a copy as you go'+(ch.savedAt?' (last saved '+new Date(ch.savedAt).toLocaleString()+')':'')+'. Don’t rely on it alone:</p>'+
    '<div class="list"><div class="li"><button class="primary" data-a="saveFile">Save sheet file</button><span class="note" style="flex:1 1 240px">Downloads this whole sheet with the character inside. Open it anywhere, from Drive or after clearing the browser, and it picks up where you left off.</span></div>'+
    '<div class="li"><button data-a="print">Print</button><span class="note" style="flex:1 1 240px">A black-and-white character sheet: the main sheet first, then spheres, talents and features. Ctrl+P does the same.</span></div>'+
    '<div class="li"><button data-a="exportJson">Export (.json)</button><span class="note" style="flex:1 1 240px">A small backup file of the character.</span></div>'+
    '<div class="li"><button data-a="importJson">Import…</button><span class="note" style="flex:1 1 240px">Load a character backup. It opens as its own character; this one stays in your character list.</span></div></div></section>'+
    shareCard()+'</div><div class="col">'+roll20Card()+'<section class="card"><h2>More Characters</h2><div class="row"><button data-a="home">All characters</button><button data-a="newChar">New character</button><button data-a="example" data-k="incanter">Load Ilyra (example caster)</button><button data-a="example" data-k="striker">Load Tova (example martial)</button></div><p class="note">Each opens as a new character. This one stays in your character list.</p></section></div></div>';
}

