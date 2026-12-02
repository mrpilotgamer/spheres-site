/* Spheres Character Sheet: js/engine.js. The rules engine (no page, no storage): rules libraries, formulas, stacking, class progressions, derive(), shapeshift and
   possession, sanitizeChar(), and the two example characters.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== RULES LIBRARIES ===================== */
/* The libraries (#traitLib, #classLib, #wsLib, #persLib, #baseLib until 2026-12-01) live in lib/libs.js (window.SHEET_LIBS), loaded
   just before this script. A sheet saved as a file carries them in the #sheetLibs slot instead (saveFileFlow fills it), and that
   copy wins. LIBS_JSON is the libraries as loaded, before anything can change them, for saveFileFlow.
   Without them the sheet doesn't start (LIBS_OK false: the scripts still load, with empty libraries, but boot.js stops before
   opening a character, and there is no test handle): loading a character would fill its base sphere abilities from an empty
   library (abilRefill) and the next save would keep them blank. */
var LIBS=null, LIBS_JSON='', LIBS_OK=false;
(function(){ var el=document.getElementById('sheetLibs'), t=el?el.textContent.trim():'';
  if(t&&t!=='null'){ try{ var o=JSON.parse(t); if(o&&typeof o==='object'&&!Array.isArray(o)){ LIBS=o; LIBS_JSON=t; return; } }catch(e){} }
  var w=window.SHEET_LIBS; if(w&&typeof w==='object'&&!Array.isArray(w)){ try{ LIBS_JSON=JSON.stringify(w); LIBS=JSON.parse(LIBS_JSON); }catch(e){ LIBS=null; } } })();
LIBS_OK=!!(LIBS&&LIBS.baseLib&&LIBS.classLib);
if(!LIBS_OK){ LIBS={};
  var libMsg=document.getElementById('main')||document.body, libP=document.createElement('p');
  libP.className='note warn'; libP.style.cssText='max-width:40rem;margin:2rem auto;padding:0 16px';
  libP.textContent='The sheet couldn’t load its rules library (lib/libs.js), so it hasn’t started: nothing was changed or saved. Check your connection and reload the page.'
    +(/^https?:$/.test(location.protocol)?'':' This page was opened from a file: keep the lib folder next to it, or open a sheet saved with “Save file”, which carries the library inside.');
  libMsg.appendChild(libP); console.error('Rules library missing: lib/libs.js did not load.');
}
/* one library: a value of the right kind, else the empty default */
function libData(k,def){ var v=own(LIBS,k)?LIBS[k]:null; return v!=null&&typeof v==='object'&&Array.isArray(v)===Array.isArray(def)?v:def; }
/* ===================== RULES ENGINE (no DOM) ===================== */
var AB=['str','dex','con','int','wis','cha'];
var ABN={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
var ABS={str:'Str',dex:'Dex',con:'Con',int:'Int',wis:'Wis',cha:'Cha'};
/* [id, name, ability, trained only, armor check penalty] */
var SKILLS=[
  ['acro','Acrobatics','dex',0,1],['appr','Appraise','int',0,0],['bluff','Bluff','cha',0,0],['climb','Climb','str',0,1],['craft','Craft','int',0,0],
  ['diplo','Diplomacy','cha',0,0],['disable','Disable Device','dex',1,1],['disguise','Disguise','cha',0,0],['escape','Escape Artist','dex',0,1],['fly','Fly','dex',0,1],
  ['handle','Handle Animal','cha',1,0],['heal','Heal','wis',0,0],['intim','Intimidate','cha',0,0],['karc','Knowledge (arcana)','int',1,0],['kdun','Knowledge (dungeoneering)','int',1,0],
  ['keng','Knowledge (engineering)','int',1,0],['kgeo','Knowledge (geography)','int',1,0],['khis','Knowledge (history)','int',1,0],['kloc','Knowledge (local)','int',1,0],
  ['knat','Knowledge (nature)','int',1,0],['knob','Knowledge (nobility)','int',1,0],['kpla','Knowledge (planes)','int',1,0],['krel','Knowledge (religion)','int',1,0],
  ['ling','Linguistics','int',1,0],['perc','Perception','wis',0,0],['perform','Perform','cha',0,0],['prof','Profession','wis',1,0],['ride','Ride','dex',0,1],
  ['sense','Sense Motive','wis',0,0],['sleight','Sleight of Hand','dex',1,1],['spell','Spellcraft','int',1,0],['stealth','Stealth','dex',0,1],['surv','Survival','wis',0,0],
  ['swim','Swim','str',0,1],['umd','Use Magic Device','cha',1,0],['art','Artistry','int',1,0],['lore','Lore','int',1,0]
];
var SKN={}; SKILLS.forEach(function(s){ SKN[s[0]]=s; });
/* ---------- free skill ranks from spheres ----------
   Spheres of Guile, "Associated Skill": a sphere gives 5 ranks in its associated skill when you gain it, plus 5 per further
   talent spent in it (maximum = your Hit Dice). The ranks cost no skill points. Two spheres with the same associated skill
   don't give more than the maximum; you get a competence bonus of half your character level (minimum +1) instead.
   Some Spheres of Might spheres work the same way (Alchemy, Athletics, Beastmastery, Fencing, Gladiator, Leadership,
   Pilot, Scoundrel, Scout, Tech, Tinker, Trap).
   s = skills the wiki allows (SKILLS ids; craft/prof/perform/art/lore also match their extra entries),
   w = the wiki's wording, x = talents that add a fixed extra associated skill, c = talents that add one of your choice. */
var KNOW=['karc','kdun','keng','kgeo','khis','kloc','knat','knob','kpla','krel'];
var SSK={
  artifice:{s:['craft','art'],w:'one Artistry or Craft skill, by package',c:['fundamental expertise']},
  bluster:{s:['bluff','intim'],w:'Bluff or Intimidate',c:['skilled bluster']},
  'body control':{s:['escape'],w:'Escape Artist'},
  communication:{s:['diplo','ling'],w:'Diplomacy or Linguistics',c:['skilled communicator']},
  faction:{s:['appr','prof'].concat(KNOW),w:'Appraise, a Knowledge or a Profession skill, by package'},
  herbalism:{s:['heal','prof'],w:'Heal or Profession (herbalist), by package'},
  infiltration:{s:['disable','stealth'],w:'Disable Device (Stealth instead with Ghost)',x:{'skilled sneak':'stealth'}},
  investigation:{s:['sense'],w:'Sense Motive'},
  navigation:{s:['fly','prof','swim','acro','climb','surv'],w:'one skill from your package',x:{'experienced navigator':'kgeo'},c:['rudimentary training','expanded wayfarer']},
  occultism:{s:['karc','knat','krel','kpla'],w:'Knowledge (arcana, nature, religion or planes)'},
  performance:{s:['perform'],w:'Perform, by package'},
  spellhacking:{s:['umd'],w:'Use Magic Device',x:{'innate spellhacking':'spell'}},
  study:{s:KNOW.concat(['lore']),w:'one Knowledge or Lore skill',c:['focused study']},
  subterfuge:{s:['disguise','sleight'],w:'Disguise (Sleight of Hand instead with Deft)'},
  survivalism:{s:['surv'],w:'Survival'},
  alchemy:{s:['craft'],w:'Craft (alchemy)'},
  athletics:{s:['climb','fly','acro','swim'],dup:{acro:2},w:'one per package: Climb, Fly, Acrobatics (leap or run) or Swim',x:{'ace pilot':'prof'}},
  beastmastery:{s:['handle','ride'],w:'Handle Animal or Ride, by package'},
  fencing:{s:['bluff'],w:'Bluff',x:{'read foe':'sense'}},
  gladiator:{s:['intim'],w:'Intimidate'},
  leadership:{s:['diplo'],w:'Diplomacy',x:{'military training':'prof'}},
  pilot:{s:['prof','fly','ride'],w:'one per package: Profession (sailor) for Naval, Fly for Stellar, Ride for Terrestrial (or Piloting, which the sheet does not list)'},
  scoundrel:{s:['sleight'],w:'Sleight of Hand'},
  scout:{s:['stealth'],w:'Stealth',x:{'great senses':'perc'}},
  tech:{s:['craft'],w:'Craft (mechanical)'},
  tinker:{s:['craft'],w:'Craft (mechanical)'},
  trap:{s:['craft'],w:'Craft (traps)'}
};
function sphKey(n){ return String(n||'').trim().toLowerCase().replace(/ sphere$/,''); }
function talKey(n){ return String(n||'').replace(/\[[^\]]*\]/g,'').trim().toLowerCase(); }
/* every talent a character has, by sphere name: level picks, extra picks and active tradition grants */
/* the spheres a character has (any talent in them), by sphKey */
function ownedSpheres(c){ var o={}; Object.keys(talBySphere(c)).forEach(function(n){ o[sphKey(n)]=1; }); return o; }
function talBySphere(c){ var m={}; function add(p){ if(!p||p.kind!=='talent'||isTemp(c,p)) return; /* temporary talents: no free ranks, don't make you have the sphere */ var k=String(p.sphere||'').trim(); if(k) for(var t=pN(p);t>0;t--) (m[k]=m[k]||[]).push(p); }
  (c.levels||[]).forEach(function(l){ (l.picks||[]).forEach(add); }); (c.extraPicks||[]).forEach(add); ['casting','martial','trade'].forEach(function(k){ tradGrants(c,k).forEach(add); }); return m; }
/* the skills a player picked for a sphere, or the wiki default when only one skill is allowed */
/* Craft, Profession, Perform, Artistry and Lore have subtypes (Craft (alchemy) is not Craft (traps)), so the player picks the line */
var SK_GENERIC={craft:1,prof:1,perform:1,art:1,lore:1};
function sphAssocBase(c,name){ var st=(c.sphSkills||{})[name]; if(Array.isArray(st)) return st.filter(Boolean); var d=SSK[sphKey(name)]; return d&&d.s.length===1&&!SK_GENERIC[d.s[0]]?[d.s[0]]:[]; }
/* talents that add a fixed associated skill (Read Foe → Sense Motive) */
function sphAssocExtra(name,tals){ var d=SSK[sphKey(name)], out=[]; if(d&&d.x) (tals||[]).forEach(function(p){ var x=d.x[talKey(p.name)]; if(x&&!SK_GENERIC[x]) out.push({id:x,by:p.name}); }); return out; }
function sphAssoc(c,name,tals){ var out=sphAssocBase(c,name).slice(); sphAssocExtra(name,tals).forEach(function(x){ if(out.indexOf(x.id)<0) out.push(x.id); }); return out; }
/* a skill using another ability score (a talent that says "use X instead of Y for this skill"), 2026-11-08:
   ch.skillAbil = {skill id: {a: ability, why: text, sit: only sometimes}}. Always: the skill uses that ability. Only sometimes:
   the normal total stays and the swap shows as a situational difference ("+2 Str instead of Cha (why)"). */
function skAbOf(c,id){ var o=(c.skillAbil||{})[id]; return o&&typeof o==='object'&&own(ABS,o.a)?o:null; }
function skAbSrc(ab,std,AO){ return ab===std?ABS[ab]:ABS[ab]+' (instead of '+ABS[std]+(AO&&AO.why?': '+AO.why:'')+')'; }
function skAbSit(R,key,std,AO){ if(!AO||!AO.sit||AO.a===std) return; (R.sit[key]=R.sit[key]||[]).push({src:ABS[AO.a]+' instead of '+ABS[std],v:R.mod[AO.a]-R.mod[std],type:'situational',note:AO.why||''}); }
/* skill id → [{sphere, v: ranks before the Hit Dice cap}] */
function sphRanks(c){ var tb=talBySphere(c), out={}; Object.keys(tb).forEach(function(n){ var cnt=sphRankTalents(c,n,tb[n].length); sphAssoc(c,n,tb[n]).forEach(function(id){ (out[id]=out[id]||[]).push({sphere:n,v:5*cnt}); }); }); return out; }
/* "If a base sphere or drawback grants an additional talent, the additional talents do not count as talents spent" for skill ranks:
   a sphere's drawbacks take their bonus talents off the count (at least the base sphere still counts) */
function sphDbTalents(c,n){ var k=sphKey(n), f=function(d){ return sphKey(d.sphere)===k; }, w=function(a,d){ return a+Math.max(1,n0(d.weight,1)); };
  return ((c.traditions||{}).casting&&c.traditions.casting.drawbacks||[]).filter(function(d){ return d.kind==='sphere'&&f(d); }).reduce(w,0)+(c.sphDrawbacks||[]).filter(f).reduce(w,0); }
function sphRankTalents(c,n,total){ return Math.max(1,total-sphDbTalents(c,n)); }
var TYPES=['untyped','alchemical','armor','circumstance','competence','deflection','dodge','enhancement','inherent','insight','luck','morale','natural armor','profane','racial','resistance','sacred','shield','size','trait'];
var ALWAYS_STACK={untyped:1,dodge:1,circumstance:1};
var NO_TOUCH={armor:1,shield:1,'natural armor':1};
var CMD_TYPES={deflection:1,dodge:1,insight:1,luck:1,morale:1,profane:1,sacred:1,circumstance:1}; /* AC bonuses of these types add to CMD; AC penalties of any type do */
var BABP={full:[1,'Full (+1 per level)'],'3/4':[0.75,'Three-quarters'],'1/2':[0.5,'Half']};
var CASTP={none:'Not a casting class',high:'High-caster',mid:'Mid-caster',low:'Low-caster',adv:'Advances an existing casting class (+1 level of it)',advcl:'Adds its levels to caster level only'};
/* Paizo and 3PP psionic classes (2026-11-27, owner): the casting their "Sphere X" conversion archetype gives ("is considered a High-Caster";
   the Druid page lacks the line, owner: High). The class list has the same values; tests/check.js keeps the two in step. Used for
   saves made before (sanitizeChar) and for ticking the archetype on a class that has none (archEff). */
var SPH_CAST={alchemist:'mid',antipaladin:'low',arcanist:'high',bard:'mid',bloodrager:'low',cleric:'high',druid:'high',hunter:'mid',inquisitor:'mid',investigator:'mid',magus:'mid',medium:'low',mesmerist:'mid',oracle:'high',paladin:'low',psion:'high',ranger:'low',shaman:'high',skald:'mid',sorcerer:'high',summoner:'mid',warpriest:'mid',wilder:'high',witch:'high',wizard:'high'};
/* headings (2026-11-27, owner): a two- or three-word heading is in title case; longer ones read as a sentence and stay as written */
var H_SMALL={a:1,an:1,the:1,and:1,or:1,nor:1,but:1,of:1,to:1,in:1,on:1,at:1,by:1,for:1,from:1,with:1,as:1,per:1,vs:1};
function hCase(t){ t=String(t==null?'':t); var w=t.split(' '); if(w.length<2||w.length>3) return t;
  return w.map(function(x,i){ return i&&i<w.length-1&&H_SMALL[x]?x:x.replace(/(^|[-\/])([a-z])/g,function(m0,p,c){ return p+c.toUpperCase(); }); }).join(' '); }
function sphCastOf(arch){ var m=/^Sphere\s+(.+)$/i.exec(String(arch||'').trim()), sl=m?clsSlug(m[1]):''; return sl&&own(SPH_CAST,sl)?SPH_CAST[sl]:''; }
var MARTP={none:'No martial progression',expert:'Expert practitioner',adept:'Adept practitioner',proficient:'Proficient practitioner'};
/* Talent guide. "auto" follows the class's casting progression (magic talents) plus its martial progression (combat talents):
   full = 1 per level, ¾ = floor(¾ × levels), ½ = floor(½ × levels), as Table: Caster Level and Table: Combat Talents. */
var TALP={auto:'From casting & martial progressions',skillonly:'Skill expertise only (blended operative)','none':'No talents','1':'1 per level','0.75':'¾ per level (mid-caster / adept)','0.5':'½ per level (low-caster / proficient)','0.5up':'½ per level, rounded up (1st, 3rd, 5th…)'};
/* talents a class feature adds on top of the progression, at set levels (Incanter, Troubadour) */
var TALX={'':'None',odd:'1 at every odd level',even:'1 at every even level',f4:'1 at 1st and every 4 levels after (5th, 9th…)','m5':'1 at 5th and every 4 levels after',all:'1 at every level'};
function talxFor(k,n){ return k.talx==='all'?n:k.talx==='odd'?Math.ceil(n/2):k.talx==='even'?Math.floor(n/2):k.talx==='f4'?Math.floor((n+3)/4):k.talx==='m5'?(n>=5?Math.floor((n-1)/4):0):0; }
var SKILLP={none:'No skill expertise',virtuoso:'Virtuoso operative',journeyman:'Journeyman operative',trained:'Trained operative'};
var TALP_OLD={'0':'auto','1.5':'0.75','2':'0.5'};
/* size: [name, AC & attack, CMB & CMD, Stealth, Fly] */
var SIZES={F:['Fine',8,-8,16,8],D:['Diminutive',4,-4,12,6],T:['Tiny',2,-2,8,4],S:['Small',1,-1,4,2],M:['Medium',0,0,0,0],L:['Large',-1,1,-4,-2],H:['Huge',-2,2,-8,-4],G:['Gargantuan',-4,4,-12,-6],C:['Colossal',-8,8,-16,-8]};
/* Armor and shields (AutoSheet armor table). [name, bonus, max Dex (null = none), check penalty, spell failure %, type, weight lb (0 = enter it)] */
var ARMORS=[['Clothing',0,null,0,0,'none',0],['Armored Kilt',1,6,0,0,'light',10],['Haramaki',1,null,0,0,'light',1],['Martial Arts Training Gear',1,8,0,5,'light',5],['Padded Cloth',1,8,0,5,'light',10],['Quilted Cloth',1,8,0,10,'light',15],['Reinforced Tunic',1,5,0,5,'light',5],['Silken Ceremonial Armor',1,null,0,0,'light',4],['Lamellar Cuirass',2,4,0,5,'light',8],['Leather',2,6,0,10,'light',15],['Rosewood Armor',2,6,0,10,'light',15],['Varisian Dancing Scarves',2,null,0,0,'light',8],['Hellknight Leather',3,5,1,15,'light',25],['Hide Shirt',3,4,1,15,'light',18],['Leaf Armor',3,5,0,15,'light',20],['Parade Armor',3,5,1,15,'light',20],['Spider-Silk Bodysuit',3,6,1,10,'light',4],['Studded Leather',3,5,1,15,'light',20],['Wooden',3,3,1,15,'light',25],['Chain Shirt',4,4,2,20,'light',25],['Armored Coat',4,3,2,20,'medium',20],['Leather Lamellar',4,3,2,20,'medium',25],['Chain Coat',4,5,2,30,'medium',40],['Erutaki Coat',4,3,2,20,'medium',24],['Hide',4,4,3,20,'medium',25],['Do-Maru',5,4,4,25,'medium',30],['Horn Lamellar',5,3,4,25,'medium',30],['Kikko Armor',5,4,3,20,'medium',25],['Scale Mail',5,3,4,25,'medium',30],['Agile Breastplate',6,3,4,25,'medium',25],['Breastplate',6,3,4,25,'medium',30],['Chainmail',6,2,5,30,'medium',40],['Four-Mirror Armor',6,2,5,30,'medium',45],['Mountain Pattern Armor',6,3,4,30,'medium',40],['Steel Lamellar',6,3,5,25,'medium',35],['Banded Mail',7,1,6,35,'heavy',35],['Field Plate',7,1,5,35,'heavy',50],['Iron Lamellar',7,0,7,40,'heavy',50],['Kusari Gusoku',7,1,7,35,'heavy',45],['Splint Mail',7,0,7,40,'heavy',45],['Tatami-Do',7,3,6,35,'heavy',45],['Agile Half-Plate',8,0,7,40,'heavy',55],['Alkenstar Fortress Plate',8,0,7,40,'heavy',75],['Half-Plate',8,0,7,40,'heavy',50],['Hellknight Half-Plate',8,0,7,40,'heavy',50],['O-Yoroi',8,2,6,35,'heavy',45],['Stone Lamellar',8,0,7,40,'heavy',45],['Full Plate',9,1,6,35,'heavy',50],['Gray Maiden Plate',9,1,6,35,'heavy',50],['Hellknight Plate',9,1,5,35,'heavy',50],['Stoneplate',9,1,6,35,'heavy',75]];
var SHIELDS=[['Buckler',1,null,1,5,5],['Klar',1,null,1,5,6],['Madu (leather)',1,null,2,5,5],['Madu (steel)',1,null,2,5,6],['Light Shield (wooden)',1,null,1,5,5],['Light Shield (steel)',1,null,1,5,6],['Dwarven War-Shield',1,null,1,20,8],['Heavy Shield (wooden)',2,null,2,15,10],['Heavy Shield (steel)',2,null,2,15,15],['Snarlshield (wooden)',2,null,3,15,15],['Snarlshield (steel)',2,null,3,15,20],['Tower Shield',4,2,10,50,45]];
/* Weapons: the Core Rulebook list (from Archives of Nethys) plus the unarmed strike. [name, proficiency (s simple, m martial, e exotic), group (u unarmed, l light, o one-handed, t two-handed, r ranged), Medium damage dice ("a/b" = the two heads of a double weapon, "" = none), critical (page's x3 → ×3, hyphen → en dash: 19–20/×2), range increment in ft (0 = none), weight lb (0 = none or varies), damage type as printed (B, P, S, "P or S"), special qualities as printed]. Generated, not retyped. */
var WEAPONS=[['Unarmed strike','s','u','1d3','×2',0,0,'B','nonlethal'],['Dagger','s','l','1d4','19–20/×2',10,1,'P or S',''],['Gauntlet','s','l','1d3','×2',0,1,'B',''],['Light mace','s','l','1d6','×2',0,4,'B',''],['Punching dagger','s','l','1d4','×3',0,1,'P',''],['Sickle','s','l','1d6','×2',0,2,'S','trip'],['Spiked gauntlet','s','l','1d4','×2',0,1,'P',''],['Club','s','o','1d6','×2',10,3,'B',''],['Heavy mace','s','o','1d8','×2',0,8,'B',''],['Morningstar','s','o','1d8','×2',0,6,'B and P',''],['Shortspear','s','o','1d6','×2',20,3,'P',''],['Longspear','s','t','1d8','×3',0,9,'P','brace, reach'],['Quarterstaff','s','t','1d6/1d6','×2',0,4,'B','double, monk'],['Spear','s','t','1d8','×3',20,6,'P','brace'],['Blowgun','s','r','1d2','×2',20,1,'P',''],['Dart','s','r','1d4','×2',20,0.5,'P',''],['Heavy crossbow','s','r','1d10','19–20/×2',120,8,'P',''],['Javelin','s','r','1d6','×2',30,2,'P',''],['Light crossbow','s','r','1d8','19–20/×2',80,4,'P',''],['Sling','s','r','1d4','×2',50,0,'B',''],['Handaxe','m','l','1d6','×3',0,3,'S',''],['Kukri','m','l','1d4','18–20/×2',0,2,'S',''],['Light hammer','m','l','1d4','×2',20,2,'B',''],['Light pick','m','l','1d4','×4',0,3,'P',''],['Light shield','m','l','1d3','×2',0,0,'B',''],['Sap','m','l','1d6','×2',0,2,'B','nonlethal'],['Short sword','m','l','1d6','19–20/×2',0,2,'P',''],['Spiked armor','m','l','1d6','×2',0,0,'P',''],['Spiked light shield','m','l','1d4','×2',0,0,'P',''],['Starknife','m','l','1d4','×3',20,3,'P',''],['Throwing axe','m','l','1d6','×2',10,2,'S',''],['Battleaxe','m','o','1d8','×3',0,6,'S',''],['Heavy pick','m','o','1d6','×4',0,6,'P',''],['Heavy shield','m','o','1d4','×2',0,0,'B',''],['Light flail','m','o','1d8','×2',0,5,'B','disarm, trip'],['Longsword','m','o','1d8','19–20/×2',0,4,'S',''],['Rapier','m','o','1d6','18–20/×2',0,2,'P',''],['Scimitar','m','o','1d6','18–20/×2',0,4,'S',''],['Spiked heavy shield','m','o','1d6','×2',0,0,'P',''],['Trident','m','o','1d8','×2',10,4,'P','brace'],['Warhammer','m','o','1d8','×3',0,5,'B',''],['Falchion','m','t','2d4','18–20/×2',0,8,'S',''],['Glaive','m','t','1d10','×3',0,10,'S','reach'],['Greataxe','m','t','1d12','×3',0,12,'S',''],['Greatclub','m','t','1d10','×2',0,8,'B',''],['Greatsword','m','t','2d6','19–20/×2',0,8,'S',''],['Guisarme','m','t','2d4','×3',0,12,'S','reach, trip'],['Halberd','m','t','1d10','×3',0,12,'P or S','brace, trip'],['Heavy flail','m','t','1d10','19–20/×2',0,10,'B','disarm, trip'],['Lance','m','t','1d8','×3',0,10,'P','reach'],['Ranseur','m','t','2d4','×3',0,12,'P','disarm, reach'],['Scythe','m','t','2d4','×4',0,10,'P or S','trip'],['Composite longbow','m','r','1d8','×3',110,3,'P',''],['Composite shortbow','m','r','1d6','×3',70,2,'P',''],['Longbow','m','r','1d8','×3',100,3,'P',''],['Shortbow','m','r','1d6','×3',60,2,'P',''],['Kama','e','l','1d6','×2',0,2,'S','monk, trip'],['Nunchaku','e','l','1d6','×2',0,2,'B','disarm, monk'],['Sai','e','l','1d4','×2',0,1,'B','disarm, monk'],['Siangham','e','l','1d6','×2',0,1,'P','monk'],['Bastard sword','e','o','1d10','19–20/×2',0,6,'S',''],['Dwarven waraxe','e','o','1d10','×3',0,8,'S',''],['Whip','e','o','1d3','×2',0,2,'S','disarm, nonlethal, reach, trip'],['Dire flail','e','t','1d8/1d8','×2',0,10,'B','disarm, double, trip'],['Dwarven urgrosh','e','t','1d8/1d6','×3',0,12,'P or S','brace, double'],['Elven curve blade','e','t','1d10','18–20/×2',0,7,'S',''],['Gnome hooked hammer','e','t','1d8/1d6','×3/×4',0,6,'B or P','double, trip'],['Orc double axe','e','t','1d8/1d8','×3',0,15,'S','double'],['Spiked chain','e','t','2d4','×2',0,10,'P','disarm, trip'],['Two-bladed sword','e','t','1d8/1d8','19–20/×2',0,10,'S','double'],['Bolas','e','r','1d4','×2',10,2,'B','nonlethal, trip'],['Halfling sling staff','e','r','1d8','×3',80,3,'B',''],['Hand crossbow','e','r','1d4','19–20/×2',30,2,'P',''],['Net','e','r','','',10,6,'','see text'],['Repeating heavy crossbow','e','r','1d10','19–20/×2',120,12,'P',''],['Repeating light crossbow','e','r','1d8','19–20/×2',80,6,'P',''],['Shuriken (5)','e','r','1d2','×2',10,0.5,'P','monk']];
var WSTRR=/^(Dart|Javelin|Sling|Halfling sling staff|Bolas|Shuriken)/;
/* the table's dice are Medium; a row holds the dice for the character's own size (the sheet only scales for changes from it) */
function weaponDice(d,sz){ var i=Math.max(0,SIZEK.indexOf(sz||'M')), m=SIZEK.indexOf('M'); return i===m?d:scaleDice(d,m,i-m); }
function weaponNote(a,sz){ var sp=a[8], hd=a[3].split('/'), n=[];
  if(sp==='see text') n.push('Special rules: see the weapon’s entry in the Core Rulebook.'); else if(sp) n.push(sp.replace('monk','monk weapon').replace(/^./,function(c){ return c.toUpperCase(); })+'.');
  if(hd.length>1) n.push('Double weapon: the other head deals '+weaponDice(hd[1],sz)+' (add a second weapon row to attack with it). Strength counts ×1 here; use ×1½ if you hold it in two hands and use one head.');
  if(a[6]) n.push('Weight '+a[6]+' lb.');
  return n.join(' '); }
/* fill a weapon row from a WEAPONS entry; enhancement, masterwork, special abilities, misc bonuses, hand, count and the player's own notes stay */
function weaponPreset(w,a,sz){ var rg=a[2]==='r', hd=a[3].split('/'), tp=a[7].replace(/\bB\b/g,'bludgeoning').replace(/\bP\b/g,'piercing').replace(/\bS\b/g,'slashing');
  w.name=a[0]; w.kind=rg?'ranged':'melee'; w.abil=rg?'dex':'str'; w.dmgAbil=rg&&!WSTRR.test(a[0])?'none':'str'; w.mult=a[2]==='t'&&hd.length<2?1.5:1;
  w.dice=weaponDice(hd[0],sz); w.crit=a[4]; w.dtype=tp; w.range=a[5]?a[5]+' ft.':''; w.light=a[2]==='l'||a[2]==='u';
  if(!String(w.notes||'').trim()||WEAPONS.some(function(x){ return SIZEK.some(function(z){ return weaponNote(x,z)===w.notes; }); })) w.notes=weaponNote(a,sz); }
function weaponOpts(sz){ var G={u:'unarmed',l:'light',o:'one-handed',t:'two-handed',r:'ranged'}, P={s:'Simple',m:'Martial',e:'Exotic'}, o='<option value="">Pick a weapon…</option>';
  ['s','m','e'].forEach(function(p){ ['u','l','o','t','r'].forEach(function(g){ var rows=[]; WEAPONS.forEach(function(a,i){ if(a[1]===p&&a[2]===g) rows.push('<option value="'+i+'">'+esc(a[0])+' ('+esc((a[3]?a[3].split('/').map(function(d){ return weaponDice(d,sz); }).join('/'):'special')+(a[4]?', '+a[4]:''))+')</option>'); });
    if(rows.length) o+='<optgroup label="'+esc(P[p]+', '+G[g])+'">'+rows.join('')+'</optgroup>'; }); }); return o; }
/* special materials: max Dex +, check penalty lessened by (counts masterwork), spell failure −%, lighter for movement, AC, DR by armor type, resist, init, fly, note */
var MATS={
 adamantine:{n:'Adamantine',on:'armor',dr:{light:1,medium:2,heavy:3},mw:1},
 angelskin:{n:'Angelskin',on:'armor',note:'Masks evil alignment'},
 bone:{n:'Bone',on:'both',ac:-1,note:'Fragile'},
 bronze:{n:'Bronze',on:'both',note:'Fragile'},
 darkleaf:{n:'Darkleaf cloth',on:'armor',dex:2,acp:3,asf:10},
 darkwood:{n:'Darkwood',on:'shield',acp:2},
 dragonhide:{n:'Dragonhide',on:'both',note:'Immune to one energy type (the dragon’s)',mw:1},
 eel:{n:'Eel hide',on:'armor',dex:1,res:{elec:2},mw:1},
 elysian:{n:'Elysian bronze',on:'armor',note:'DR 1/— against animals, magical beasts and humanoids'},
 fireforged:{n:'Fire-forged steel',on:'armor',res:{fire:2},mw:1},
 frostforged:{n:'Frost-forged steel',on:'armor',res:{cold:2},mw:1},
 griffon:{n:'Griffon mane',on:'armor',fly:2},
 horacalcum:{n:'Horacalcum',on:'armor',init:{light:1,medium:2,heavy:3},mw:1},
 mithral:{n:'Mithral',on:'both',dex:2,acp:2,asf:10,lighter:1,mw:1,note:'Counts as silver; one category lighter for movement'}};
var CARRY=[0,10,20,30,40,50,60,70,80,90,100,115,130,150,175,200,230,260,300,350,400,460,520,600,700,800,920,1040,1200,1400];
function heavyLoad(str){ if(str<=0) return 0; if(str<CARRY.length) return CARRY[str]; return heavyLoad(str-10)*4; }
var CARRY_SZ={F:[0.125,0.25],D:[0.25,0.5],T:[0.5,0.75],S:[0.75,1],M:[1,1.5],L:[2,3],H:[4,6],G:[8,12],C:[16,24]};
var SLOTS=[['','—'],['head','Head'],['headband','Headband'],['eyes','Eyes'],['neck','Neck'],['shoulders','Shoulders'],['body','Body'],['chest','Chest'],['wrists','Wrists'],['hands','Hands'],['belt','Belt'],['feet','Feet'],['ring','Ring (2)'],['slotless','Slotless']];
/* magic item slots (Core Rulebook), with what usually goes there and the names other sheets use */
var SLOTDEF=[['head','Head','helmets, hats, circlets'],['headband','Headband','headbands, phylacteries'],['eyes','Eyes','goggles, lenses (face/eyes)'],['neck','Neck','amulets, necklaces (throat)'],['shoulders','Shoulders','cloaks, capes, mantles'],['body','Body','robes, vestments'],['chest','Chest','shirts, vests (torso)'],['wrists','Wrists','bracers, bracelets (arms)'],['hands','Hands','gloves, gauntlets'],['belt','Belt','belts, sashes (waist)'],['feet','Feet','boots, slippers'],['ring','Ring','rings: two by default']];
var SLOTN={}; SLOTDEF.forEach(function(s){ SLOTN[s[0]]=s[1]; });
/* which slots a body has (Ultimate Wilderness, Magic Item Slots). "slot:saddle" = only saddles there */
var BODIES=[['humanoid','Humanoid (hands)','armor head headband eyes neck shoulders body chest wrists hands belt feet ring'],
  ['bipedClaws','Biped (claws)','armor belt chest eyes head headband neck ring shoulders wrists'],
  ['avian','Avian','armor belt chest:saddle eyes head headband neck ring wrists'],
  ['quadClaws','Quadruped (claws)','armor belt:saddle chest eyes head headband neck shoulders wrists'],
  ['quadHooves','Quadruped (hooves)','armor belt:saddle chest eyes feet:horseshoes head headband neck shoulders'],
  ['quadShort','Quadruped (short legs)','armor eyes head headband neck shoulders'],
  ['quadOther','Quadruped (other)','armor belt:saddle chest eyes head headband neck shoulders'],
  ['piscine','Piscine','belt chest:saddle eyes'],
  ['serpentine','Serpentine','belt eyes headband'],
  ['unusual','Unusual (plant, vermin, ooze)','belt eyes'],
  ['custom','Custom (only the extra slots below)','']];
var BODYN={}; BODIES.forEach(function(b){ BODYN[b[0]]=b; });
/* slot -> {n: how many, only: 'saddle'/'horseshoes'} for a body plus its extra slots (negative removes) */
function slotsFor(body,extra){ var o={}, B=BODYN[body]||BODYN.humanoid; B[2].split(' ').filter(Boolean).forEach(function(x){ var p=x.split(':'); if(p[0]==='armor') return; o[p[0]]={n:p[0]==='ring'?2:1,only:p[1]||''}; });
  Object.keys(extra||{}).forEach(function(k){ if(!SLOTN[k]) return; var n=(o[k]?o[k].n:0)+n0(extra[k]); if(n>0) o[k]={n:n,only:o[k]?o[k].only:''}; else delete o[k]; }); return o; }
function compBody(c){ return c.bodyType||(c.kind==='conj'?{avian:'avian',biped:'bipedClaws',quadruped:'quadClaws',serpentine:'serpentine'}[c.form]||'unusual':c.kind==='animal'||c.kind==='tamed'?'quadOther':'humanoid'); }
/* gear categories; old items fall into one from their slot */
var GCATS=[['worn','Worn magic items'],['magic','Other magic items (slotless)'],['consumable','Potions, scrolls and wands'],['alch','Alchemical items'],['gear','Gear']];
var GCATN={}; GCATS.forEach(function(c){ GCATN[c[0]]=c[1]; });
function gCat(g){ return g.cat||(g.slot&&g.slot!=='slotless'?'worn':g.slot==='slotless'?'magic':'gear'); }
/* containers people often have: [name, weight lb, capacity lb (0 = no limit), extradimensional, price gp, carrying Str bonus] */
var KPRESETS=[['Backpack',2,0,false,2,0],['Backpack (masterwork)',4,0,false,50,1],['Handy haversack',5,120,true,2000,0],['Bag of holding I',15,250,true,2500,0],['Bag of holding II',25,500,true,5000,0],['Bag of holding III',35,1000,true,7400,0],['Bag of holding IV',60,1500,true,10000,0],['Portable hole',0,0,true,20000,0],['Sack',0.5,0,false,0.1,0],['Chest',25,0,false,2,0]];
/* weight carried by '' (you), 'c:<companion id>'; items in a bag go with whoever holds the bag, except an extradimensional bag's contents */
function gearWeight(ch,car){ var K={}, w=0; (ch.containers||[]).forEach(function(k){ K[k.id]=k; });
  (ch.gear||[]).forEach(function(g){ var wh=g.where||'', q=n0(g.qty,1)*(parseFloat(g.wt)||0);
    if(wh.indexOf('k:')===0){ var k=K[wh.slice(2)]; if(!k){ if(car==='') w+=q; return; } if((k.where||'')===car&&!k.extradim) w+=q; }
    else if(wh===car) w+=q; });
  (ch.containers||[]).forEach(function(k){ if((k.where||'')===car) w+=parseFloat(k.wt)||0; });
  return Math.round(w*10)/10; }
function kUsed(ch,id){ return Math.round((ch.gear||[]).reduce(function(s2,g){ return s2+((g.where||'')==='k:'+id?n0(g.qty,1)*(parseFloat(g.wt)||0):0); },0)*10)/10; }
function coinGp(m){ m=m||{}; return n0(m.pp)*10+n0(m.gp)+n0(m.sp)/10+n0(m.cp)/100; }
function loadFor(str,size,quad,mult){ var hv=Math.floor(heavyLoad(str)*(CARRY_SZ[size]||CARRY_SZ.M)[quad?1:0]*(parseFloat(mult)||1)); return {light:Math.floor(hv/3),medium:Math.floor(hv*2/3),heavy:hv}; }
function loadName(w,L){ return w<=L.light?'light':w<=L.medium?'medium':w<=L.heavy?'heavy':'overloaded'; }
/* modifiers that come from what you wear: materials and the tower shield */
function gearMods(ch){
  var out=[], ar=ch.armor||{}, sh=ch.shield||{}, ma=MATS[ar.mat], ms=MATS[sh.mat];
  [[ma,ar,'armor'],[ms,sh,'shield']].forEach(function(x){ var m=x[0], it=x[1]; if(!m) return; var src=m.n+' '+(it.name||x[2]);
    if(m.res) Object.keys(m.res).forEach(function(r){ out.push({src:src,target:'resist.'+r,val:String(m.res[r]),type:'untyped',when:'always'}); });
    var iv=typeof m.init==='object'?(m.init[it.type]||0):m.init; if(iv) out.push({src:src,target:'init',val:String(iv),type:'untyped',when:'always'});
    if(m.fly) out.push({src:src,target:'skill.fly',val:String(m.fly),type:'untyped',when:'always'}); });
  if(sh.tower) out.push({src:sh.name||'Tower shield',target:'atk',val:'-2',type:'untyped',when:'always'});
  out=out.concat(apropMods(ch));
  var ag=AGES.filter(function(a){ return a[0]===(ch.age||''); })[0]; if(ag&&ag[0]) AB.forEach(function(a,i){ if(ag[2][i]&&!(ch._host&&i<3)) out.push({src:'Age: '+ag[1],target:a,val:String(ag[2][i]),type:'untyped',when:'always'}); });
  return out;
}
var FREQ=[['','—'],['atwill','At will'],['constant','Constant'],['day1','1/day'],['day3','3/day'],['res','Uses a resource'],['other','Other']];
/* ready-made toggles: [name, kind, rows [target, value, type], note] */
var COMMON=[
 ['Power Attack','stance',[['atk.melee','-(1+floor(bab/4))','untyped'],['dmg.melee','2*(1+floor(bab/4))','untyped']],'One-handed; off-hand gets half.'],
 ['Power Attack (two-handed)','stance',[['atk.melee','-(1+floor(bab/4))','untyped'],['dmg.melee','3*(1+floor(bab/4))','untyped']],''],
 ['Combat Expertise','stance',[['atk.melee','-(1+floor(bab/4))','untyped'],['ac','1+floor(bab/4)','dodge']],''],
 ['Deadly Aim','option',[['atk.ranged','-(1+floor(bab/4))','untyped'],['dmg.ranged','2*(1+floor(bab/4))','untyped']],''],
 ['Rapid Shot','option',[['atk.ranged','-2','untyped'],['extra.ranged','1','untyped']],''],
 ['Haste','buff',[['atk','1','untyped'],['ac','1','dodge'],['ref','1','dodge'],['speed','min(30, basespeed)','enhancement'],['extra','1','untyped']],'+30 ft to every speed, up to double it (the formula caps land speed).'],
 ['Heroism','buff',[['atk','2','morale'],['saves','2','morale'],['skills','2','morale']],''],
 ['Bless','buff',[['atk','1','morale']],'+1 morale on saves against fear too.'],
 ['Enlarge Person','buff',[['size','1','untyped'],['str','2','size'],['dex','-2','size']],''],
 ['Reduce Person','buff',[['size','-1','untyped'],['dex','2','size'],['str','-2','size']],''],
 ['Mage Armor','buff',[['ac','4','armor']],'Doesn’t stack with worn armor.'],
 ['Shield (spell)','buff',[['ac','4','shield']],'Doesn’t stack with a shield.'],
 ['Fighting Defensively','option',[['atk','-4','untyped'],['ac','2','dodge']],'With 3+ Acrobatics ranks: +3 dodge instead.'],
 ['Charge','option',[['atk','2','untyped'],['ac','-2','untyped']],''],
 ['Flanking','option',[['atk.melee','2','untyped']],'']];
/* XP needed for each level (Formula References: Experience Chart) */
var XPT={slow:[0,0,3000,7500,14000,23000,35000,53000,77000,115000,160000,235000,330000,475000,665000,955000,1350000,1900000,2700000,3850000,5350000],
 medium:[0,0,2000,5000,9000,15000,23000,35000,51000,75000,105000,155000,220000,315000,445000,635000,890000,1300000,1800000,2550000,3600000],
 fast:[0,0,1300,3300,6000,10000,15000,23000,34000,50000,71000,105000,145000,210000,295000,425000,600000,850000,1200000,1700000,2400000]};
/* age categories (cumulative): Str, Dex, Con, Int, Wis, Cha */
var AGES=[['','Adult',[0,0,0,0,0,0]],['young','Young',[-2,2,-2,0,-2,0]],['middle','Middle age',[-1,-1,-1,1,1,1]],['old','Old',[-3,-3,-3,2,2,2]],['venerable','Venerable',[-6,-6,-6,3,3,3]]];
var BGQ=['How were you raised, and who is your family?','Where did you learn your skills?','What are your personal goals?','What are your three most important beliefs?','What flaws are likely to get you into trouble?','What do you secretly fear?'];
var WKIND={melee:'Melee',ranged:'Ranged or thrown',nat1:'Natural (primary)',nat2:'Natural (secondary)',cmb:'Combat maneuver',flurry:'Flurry of blows (core monk)'};
var ABOPT=[['str','Str'],['dex','Dex'],['con','Con'],['int','Int'],['wis','Wis'],['cha','Cha'],['castmod','Casting modifier'],['none','None']];
var ARMOR_TYPES={none:'No armor',light:'Light',medium:'Medium',heavy:'Heavy'};
var ACTS=['standard','move','swift','immediate','full-round','free','attack action','1 round','1 minute','10 minutes','1 hour','other'];

/* Targets a modifier can affect. Parents feed their children: "saves" feeds fort/ref/will, "atk" feeds melee and ranged, "skills" feeds every skill. */
var TARGETS=[
  ['Abilities',AB.map(function(a){return [a,ABN[a]];})],
  ['Defense',[['size','Size (steps: +1 = one larger)'],['ac','AC'],['armorenh','Armor enhancement'],['shieldenh','Shield enhancement'],['saves','All saves'],['fort','Fortitude'],['ref','Reflex'],['will','Will'],['cmd','CMD'],['hp','Hit points (max)'],['sr','Spell resistance'],['speed','Speed'],['speed.climb','Climb speed'],['speed.swim','Swim speed'],['speed.fly','Fly speed'],['speed.burrow','Burrow speed'],['run','Run multiplier (+1 = ×5)'],['charge','Charge distance (ft)'],['init','Initiative'],['dr','DR/— (any weapon)'],['hardness','Hardness (objects, constructs)'],['resist.fire','Fire resistance'],['resist.cold','Cold resistance'],['resist.acid','Acid resistance'],['resist.elec','Electricity resistance'],['resist.sonic','Sonic resistance']]],
  ['Offence',[['atk','Attack (all)'],['atk.melee','Attack (melee)'],['atk.ranged','Attack (ranged)'],['dmg','Damage (all)'],['dmg.melee','Damage (melee)'],['dmg.ranged','Damage (ranged)'],['cmb','CMB'],['atk.first','Attack (first attack only)'],['dmg.first','Damage (first attack only)'],['extra','Extra attacks at full bonus (all)'],['extra.melee','Extra attack at full bonus (melee)'],['extra.ranged','Extra attack at full bonus (ranged)']]],
  ['Spheres',[['cl','Caster level'],['msb','Magic skill bonus'],['msd','Magic skill defense'],['conc','Concentration'],['sp','Spell points (max)'],['dc','All sphere DCs'],['dc.magic','Magic DCs'],['dc.martial','Martial DCs']]],
  ['Skills',[['skills','All skills']].concat(SKILLS.map(function(s){return ['skill.'+s[0],s[1]];}))]
];
var TNAME={}; TARGETS.forEach(function(g){ g[1].forEach(function(t){ TNAME[t[0]]=t[1]; }); });
var PARENT={'extra.melee':'extra','extra.ranged':'extra',fort:'saves',ref:'saves',will:'saves','atk.melee':'atk','atk.ranged':'atk','dmg.melee':'dmg','dmg.ranged':'dmg','dc.magic':'dc','dc.martial':'dc'};
SKILLS.forEach(function(s){ PARENT['skill.'+s[0]]='skills'; });

/* Conditions: built-in modifier groups. [name, mods [target,value], note] */
/* Attack penalties reach CMB through the atk target; ability-check penalties reach initiative (a Dex check). */
var STRDEX_SK=SKILLS.filter(function(s){ return s[2]==='str'||s[2]==='dex'; }).map(function(s){ return ['skill.'+s[0],-4]; });
var CONDS=[
  ['Shaken',[['atk',-2],['saves',-2],['skills',-2],['init',-2]],'−2 attacks, saves, skill and ability checks.'],
  ['Frightened',[['atk',-2],['saves',-2],['skills',-2],['init',-2]],'As shaken, and flees.'],
  ['Sickened',[['atk',-2],['dmg',-2],['saves',-2],['skills',-2],['init',-2]],'−2 attacks, weapon damage, saves, skill and ability checks.'],
  ['Fatigued',[['str',-2],['dex',-2]],'−2 Str and Dex; can’t run or charge.'],
  ['Exhausted',[['str',-6],['dex',-6]],'−6 Str and Dex; half speed.',{speed:0.5}],
  ['Entangled',[['atk',-2],['dex',-4]],'−2 attacks, −4 Dex, half speed.',{speed:0.5}],
  ['Grappled',[['atk',-2],['dex',-4]],'−2 attacks and CMB (not to grapple or escape: add +2 back for those), −4 Dex; can’t move.',{speed:0}],
  ['Prone',[['atk.melee',-4]],'−4 melee attacks; +4 AC vs ranged, −4 AC vs melee.'],
  ['Dazzled',[['atk',-1],['skill.perc',-1]],'−1 attacks and sight-based Perception.'],
  ['Blinded',[['ac',-2]].concat(STRDEX_SK),'−2 AC, loses Dex to AC, −4 on Str/Dex skills and opposed Perception, 50% miss chance.'],
  ['Flat-footed',[],'Loses Dex and dodge bonuses to AC; no attacks of opportunity.'],
  ['Staggered',[],'One move or standard action a turn.'],
  ['Nauseated',[],'Only a move action; can’t cast or concentrate.'],
  ['Dazed',[],'Can take no actions.'],
  ['Stunned',[['ac',-2]],'Drops what it holds, loses Dex to AC, −2 AC, no actions.'],
  ['Deafened',[['init',-4]],'−4 initiative and opposed Perception; fails sound-based Perception. 20% failure on sphere effects only with the Verbal Casting drawback.'],
  ['Invisible',[['atk',2]],'+2 on attacks against creatures that can’t see you, and they lose Dex to AC against you.'],
  ['Panicked',[['saves',-2],['skills',-2],['init',-2]],'−2 saves, skill and ability checks; drops what it holds and flees.'],
  ['Cowering',[['ac',-2]],'−2 AC, loses Dex to AC; can take no actions.'],
  ['Pinned',[['ac',-4]],'−4 AC, flat-footed (loses Dex); can’t move; limited actions.',{speed:0}],
  ['Paralyzed',[],'Str and Dex count as 0; helpless; can’t move or act.',{speed:0,zero:['str','dex']}],
  ['Helpless',[],'Dex counts as 0 (−5 to AC); melee attacks against it get +4; can be coup de grâced.',{speed:0,zero:['dex']}],
  ['Confused',[],'Roll each turn: act normally, babble, hurt itself, or attack the nearest creature.'],
  ['Fascinated',[],'−4 on reactive skill checks such as Perception; takes no actions while it lasts.'],
  ['Bleed',[],'Takes the bleed damage at the start of each turn until healed (Heal DC 15 or any magical healing).']
];
/* common toggles that work on the body, so a possessing wraith's are paused */
var BODY_TOGGLES={'Haste':1,'Enlarge Person':1,'Reduce Person':1,'Mage Armor':1,'Shield (spell)':1};
var CONDM={}; CONDS.forEach(function(c){ CONDM[c[0]]=c; });
/* a condition's effects don't count while a worse version of it is on (exhausted includes fatigued, and so on) */
var COND_WORSE={Fatigued:['Exhausted'],Shaken:['Frightened','Panicked'],Frightened:['Panicked'],Dazzled:['Blinded'],Grappled:['Pinned'],Staggered:['Paralyzed','Helpless']};
function condCovered(ch,k){ return (COND_WORSE[k]||[]).some(function(w){ return ch.conds&&ch.conds[w]; }); }
var LOSE_DEX={'Flat-footed':1,Blinded:1,Stunned:1,Cowering:1,Pinned:1,Paralyzed:1,Helpless:1};
function condExtra(ch,key){ return Object.keys(ch.conds||{}).filter(function(k){ return ch.conds[k]&&!condCovered(ch,k)&&CONDM[k]&&CONDM[k][3]&&CONDM[k][3][key]!=null; }).map(function(k){ return [k,CONDM[k][3][key]]; }); }

/* House rules that change formulas. Your table switches them on or off. */
var HOUSE=[
  ['Casting',[
    ['divCast','Divided casting scores','Each mental score has its own job, whatever the casting ability: spell points = casting class levels + Int; concentration = caster level + Wis; “per caster level” durations add Wis (formulas use durcl); sphere DCs = 10 + ½ CL + the best of Int, Wis and Cha.']]],
  ['Defense',[
    ['srDmg','Spell resistance reduces magic damage','SR 5 means 5 less damage from magic (shown as a reminder).'],
    ['srSave','Spell resistance helps saves','+1 on saves against magic per 5 points of SR (situational).']]],
  ['Combat & advancement',[
    ['stance','Stances last until ended','No duration on stance toggles; ending one is a free action.'],
    ['encumbrance','Track encumbrance','Medium and heavy loads apply their max Dex, check penalty and speed (the worse of armor or load; for the check penalty, armor and shield together), and heavy load runs at ×3. Off: the Gear tab still shows your load.'],
    ['xp','Track experience points','Off for milestone levelling. On: an XP box on the Build tab and a reminder when you can level.'],
    ['min4','Minimum 4 + Int skill ranks','Any class with fewer than 4 skill ranks per level gets 4 + Int instead.'],
    ['avgHP','Average hit points every level','The level-up dialog fills in the average (half the die + 1) instead of asking for a roll.'],
    ['maxFirst','Maximum hit points at 1st level','Standard rule; on by default.']]],
  ['Companions',[
    ['compLimit','Companion limits','In an encounter, active companions: 2 + 1 per 3 character levels; of those, companions that gain talents: 1 + 1 per 4 levels. Up to 4 identical companions that don’t gain talents can form a pack, which counts as one and acts on one turn (1 pack active; 2 from 10th level). A mount you’re riding counts only if it gains talents. The sheet warns; it never stops you.'],
    ['packBonus','Pack attack bonus','With Companion limits: +2 on a pack’s attack roll when 2 or more members attack the same target.']]],
  ['Talents',[
    ['advLimit','Advanced talents: 1, +1 per 5 levels','Advanced, legendary and exceptional talents share one limit: 1 at 1st level, 2 at 5th, 3 at 10th, and so on. The Talents tab counts them (from the wiki’s lists, or ones you mark yourself) and warns when you go over.']]]
];

/* ---------- formulas ----------
   Plain maths on the sheet's numbers: lvl, hd, bab, cl, str…cha and so on.
   Friendly forms are translated first: "hd, minimum 3" → max(hd, 3); "1 per 2 levels" → floor(lvl/2). */
var FUN={floor:Math.floor,ceil:Math.ceil,min:Math.min,max:Math.max,abs:Math.abs,round:Math.round};
var WORDS=[[/\bcaster\s+levels?\b/g,'cl'],[/\bcharacter\s+levels?\b/g,'lvl'],[/\bhit\s*dice\b/g,'hd'],[/\bbase\s+attack(\s+bonus)?\b/g,'bab'],[/\blevels?\b/g,'lvl'],
  [/\bstrength\b/g,'str'],[/\bdexterity\b/g,'dex'],[/\bconstitution\b/g,'con'],[/\bintelligence\b/g,'int'],[/\bwisdom\b/g,'wis'],[/\bcharisma\b/g,'cha'],[/\bhalf\s+of\s+/g,'half '],[/\bhalf\s+([a-z_][a-z_0-9]*(?:\.[a-z_0-9]+)?)(?![a-z_0-9.])/g,'floor($1/2)']];
function fNorm(src){
  var s=String(src).toLowerCase().replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\s+/g,' ').trim();
  WORDS.forEach(function(w){ s=s.replace(w[0],w[1]); });
  /* "1 per 2 lvl" / "+1 per 4 bab" / "2 per lvl" */
  s=s.replace(/(\d+)\s*per\s*(\d+)\s*([a-z_]+)/g,function(m,a,b,c){ return (a==='1'?'':a+'*')+'floor('+c+'/'+b+')'; });
  s=s.replace(/(\d+)\s*per\s*([a-z_]+)/g,function(m,a,c){ return a==='1'?c:a+'*'+c; });
  s=s.replace(/(\d)\s*([a-z_][a-z_0-9]*)(?!\s*\()/g,function(m,a,b){ return FUN[b]||b==='per'||/^min|^max/.test(b)?m:a+'*'+b; });
  /* trailing "min 3", "minimum of 3", "(min 3)", "min(3)" = at least 3; "max 5" = at most 5 */
  var m=/^(.*?\S)\s*,?\s*\(?\s*(minimum|min|maximum|max)\s*(?:of\s*)?\(?\s*(-?\d+)\s*\)?\s*\)?$/.exec(s);
  if(m&&!/[+\-*\/(,]$/.test(m[1])) s=(/^min/.test(m[2])?'max(':'min(')+m[1]+', '+m[3]+')';
  return s;
}
function fParse(src,V){
  if(src==null||String(src).trim()==='') return {v:0,norm:''};
  if(typeof src==='number') return {v:src,norm:String(src)};
  var s=fNorm(src), i=0, err='';
  function fail(msg){ err=msg; throw 0; }
  function sp(){ while(i<s.length&&/\s/.test(s[i])) i++; }
  function num(){ sp(); var m=/^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i)); if(!m) return null; i+=m[0].length; return parseFloat(m[0]); }
  function prim(){
    sp(); var c=s[i];
    if(c==='('){ i++; var v=expr(); sp(); if(s[i]!==')') fail('A bracket is opened but never closed.'); i++; return v; }
    var n=num(); if(n!==null) return n;
    var m=/^[a-z_][a-z_0-9.]*/.exec(s.slice(i));
    if(!m) fail(i>=s.length?'It ends too soon: something is missing after the last sign.':'“'+s[i]+'” isn’t something it understands.');
    i+=m[0].length; var id=m[0]; sp();
    if(s[i]==='('){ i++; var args=[]; sp(); if(s[i]!==')'){ args.push(expr()); sp(); while(s[i]===','){ i++; args.push(expr()); sp(); } } if(s[i]!==')') fail('A bracket is opened but never closed.'); i++;
      if(!FUN[id]) fail('“'+id+'(…)” isn’t a function it knows. Use floor, ceil, min, max, abs or round.');
      if((id==='min'||id==='max')&&args.length<2) fail(id+'() compares two or more values, like max(3, hd) for “at least 3”.');
      return FUN[id].apply(null,args); }
    if(FUN[id]) fail(id+' needs brackets, like '+(id==='max'?'max(3, hd)':id==='min'?'min(5, wis)':id+'(lvl/2)')+'.');
    if(!(id in V)&&/^(lvl|ranks)\.[a-z0-9_]+$/.test(id)) return 0; /* a class you don't have (level 0), a skill with no ranks */
    if(!(id in V)) fail('“'+id+'” isn’t a number the sheet knows. Try lvl, hd, bab, cl, str…cha (see the list).');
    return +V[id]||0;
  }
  function un(){ sp(); if(s[i]==='-'){ i++; return -un(); } if(s[i]==='+'){ i++; return un(); } return prim(); }
  function term(){ var v=un(); for(;;){ sp(); var c=s[i]; if(c==='*'){ i++; v*=un(); } else if(c==='/'){ i++; var d=un(); v=d?v/d:0; } else return v; } }
  function expr(){ var v=term(); for(;;){ sp(); var c=s[i]; if(c==='+'){ i++; v+=term(); } else if(c==='-'){ i++; v-=term(); } else return v; } }
  try{ var r=expr(); sp(); if(i<s.length){ var rest=s.slice(i); fail(/^[a-z]/.test(rest)?'Two things sit side by side without a sign between them (before “'+rest.split(/\W/)[0]+'”). Add + − * / or use max()/min().':'Couldn’t read “'+rest+'”.'); }
    return {v:Math.floor(r)===r?r:Math.floor(r),norm:s}; }catch(e){ return {v:NaN,err:err||'Couldn’t read this.',norm:s}; }
}
function evalF(src,V){ return fParse(src,V).v; }
var FEXAMPLES=[['Toughness (+3 hp, +1 per Hit Die past 3rd)','max(3, hd)','hd, minimum 3'],['+1, and +1 more per 4 BAB (Power Attack penalty)','1+floor(bab/4)','1 + 1 per 4 bab'],['Half your level','floor(lvl/2)','half lvl'],
  ['Half level, at least 1','max(1, floor(lvl/2))','half lvl, min 1'],['A modifier, at least +1','max(1, wis)','wis, minimum 1'],['Use Str or Con instead of Cha (whichever is higher)','max(str,con) - cha',''],
  ['+1 per 5 points of something (SR → saves)','floor(sr/5)',''],['Caster level + Wis','cl + wis',''],['Twice the Power Attack step (two-handed damage)','3*(1+floor(bab/4))','']];
function fOK(src,V){ return !isNaN(evalF(src,V)); }

/* ---------- small helpers ---------- */
function n0(v,d){ var x=parseInt(v,10); return isNaN(x)?(d||0):x; }
function amod(s){ return Math.floor((s-10)/2); }
function sgn(n){ return (n<0?'−':'+')+Math.abs(n); }
function uidG(){ return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }

/* ---------- a blank character ---------- */
function blankChar(){
  return {app:'spheres-sheet',v:1,id:uidG(),name:'',player:'',race:'',alignment:'',size:'M',baseSpeed:30,languages:'',pronouns:'',deity:'',
    abil:{str:10,dex:10,con:10,int:10,wis:10,cha:10},racial:{str:0,dex:0,con:0,int:0,wis:0,cha:0},
    castAbil:'wis',pracAbil:'wis',pracMore:[],opAbil:'',hpAb:'con',classes:{},levels:[],extraPicks:[],bonusFeats:0,skillPerLevel:0,bonusRanks:0,
    skillRanks:{},skillClass:{},skillLabel:{craft:'',perform:'',prof:'',art:'',lore:''},
    mods:[],groups:[],conds:{},negLevels:0,abilDmg:{str:0,dex:0,con:0,int:0,wis:0,cha:0},abilDrain:{str:0,dex:0,con:0,int:0,wis:0,cha:0},noAb:{},meta:{},forms:[],shape:null,shapeOpt:{},history:[],tempSrc:[],deathOpt:{},loreOpt:{},seq:{n:0},play:{L:[],R:[],hide:[]},art:{th:'',p:'',old:[]},leadOpt:{},deck:{},ws:wsBlank(),pers:{list:[],active:'',qc:0,borrow:[]},histSnap:null,histDb:0,skillAbil:{},sphOrder:[],
    resources:[],actions:[],weapons:[],
    armor:{name:'',bonus:0,enh:0,maxDex:99,acp:0,type:'none',asf:0,mw:false,wt:0,mat:''},shield:{name:'',bonus:0,enh:0,acp:0,maxDex:99,mw:false,asf:0,wt:0,mat:'',tower:false},quadruped:false,
    gear:[],containers:[],bodyType:'humanoid',tabsOff:{},possess:null,possessLvl:'',possessCollective:false,possessOpt:{},slotExtra:{},carry:{str:0,mult:1},money:{pp:0,gp:0,sp:0,cp:0},hp:{dmg:0,temp:0,non:0},
    rules:{maxFirst:true},customRules:[],rulings:[],notes:{look:'',story:'',goals:'',session:''},log:[],traditions:blankTrads(),companions:[],extraSkills:[],xp:0,xpTrack:'medium',age:'',profs:'',cardNotes:{defence:'',attacks:'',spheres:'',armor:''},dr:[],move:{climb:0,swim:0,fly:0,burrow:0,flyMan:'average'},armorSpeed:'none',combat:{twfOn:false,twfFeat:'none',doubleSlice:false,multiattack:false}};
}
/* Traditions. A unified tradition is a casting + martial pair under one name, so it keeps both halves. */
function blankTrad(k){
  var t={on:false,name:'',grants:[],notes:''};
  if(k==='casting') Object.assign(t,{drawbacks:[],boons:[],sp:''});
  if(k==='trade') Object.assign(t,{rank:'competent',replace:true,skills:[]});
  return t;
}
function blankTrads(){ return {mode:'separate',unifiedName:'',unifiedNotes:'',casting:blankTrad('casting'),martial:blankTrad('martial'),trade:blankTrad('trade')}; }
/* class library: [{n,c,hd,bab,good,sk,cs,pre,cast,mart,skill,tal,ux}] */
var CLASSLIB=libData('classLib',[]);
function libLabel(e){ return e.n+' — '+e.c+(e.sk==null||!e.cs.length?' (check the class table)':''); }
function libFind(v){ v=String(v||'').trim().toLowerCase(); if(!v) return null; return CLASSLIB.filter(function(e){ return libLabel(e).toLowerCase()===v; })[0]||CLASSLIB.filter(function(e){ return e.n.toLowerCase()===v; })[0]||null; }
function libClass(e){
  var k=Object.assign(blankClass(e.n),{hd:e.hd,bab:e.bab,good:e.good.slice(),skills:e.sk==null?2:e.sk,classSkills:e.cs.filter(function(x){ return SKN[x]; }),cast:e.cast||'none',martial:e.mart||'none',skill:e.skill||'none',talents:e.tal||'auto',utilx:e.ux||'',prestige:!!e.pre,bonusTalents:n0(e.bt),talx:own(TALX,e.tx)?e.tx:''});
  if(e.c==='Spheres') k.wiki=clsSlug(e.n);
  k.scl=e.scl||''; k.bs=e.bs||''; k.rs=e.rs||'';
  k.features='From the class list ('+e.c+'). Check it against your class table'+(e.c==='Spheres'?' and archetypes':'')+'; everything here stays editable.'+(e.sk==null?' Skill ranks per level weren’t listed: set them.':'')+(!e.cs.length?' Class skills weren’t listed: tick them below.':'')+(e.nt?' '+e.nt:'');
  return k;
}
function libPreview(e){ if(!e) return '<span class="note">Type to search: name or category (Base, Hybrid, Spheres, Prestige, Monstrous…).</span>';
  var bits=['d'+e.hd,BABP[e.bab][1]+' BAB','good '+(e.good.length?e.good.map(function(x){return ({fort:'Fort',ref:'Ref',will:'Will'})[x];}).join(', '):'none')+(e.pre?' (prestige)':''),(e.sk==null?'?':e.sk)+' + Int ranks',e.cs.length+' class skills'];
  if(e.cast&&e.cast!=='none') bits.push(CASTP[e.cast]); if(e.mart&&e.mart!=='none') bits.push(MARTP[e.mart]); if(e.skill&&e.skill!=='none') bits.push(SKILLP[e.skill]); if(e.tal&&e.tal!=='auto') bits.push('talents: '+TALP[e.tal]); if(e.bt) bits.push(e.bt+' bonus talent'+(e.bt>1?'s':'')); if(e.tx) bits.push('+'+TALX[e.tx].replace(/^1 /,'1 talent ')); if(e.ux) bits.push('[utility] at '+e.ux+' levels');
  return '<span class="note"><b>'+esc(e.n)+'</b> · '+esc(bits.join(' · '))+'</span>'; }
function libInput(name,cur){ return '<input type="text" name="'+name+'" list="classLibList" aria-label="Search the class list" placeholder="Search the class list…" autocomplete="off" style="width:100%" value="'+(cur?esc(libLabel(cur)):'')+'"><datalist id="classLibList">'+CLASSLIB.slice().sort(function(a,b){ return a.n.localeCompare(b.n); }).map(function(e){ return '<option value="'+esc(libLabel(e))+'">'; }).join('')+'</datalist><p class="lib-prev" style="margin:6px 0 0">'+libPreview(cur||null)+'</p>'; }
function libWire(root,name){ var i=root.querySelector('[name='+name+']'), pv=root.querySelector('.lib-prev'); i.addEventListener('input',function(){ pv.innerHTML=libPreview(libFind(i.value)); }); }
function applyLibSideEffects(c,k){ if(/^undead$/i.test(k.name)&&c.hpAb!=='cha'){ c.hpAb='cha'; return 'Hit points and Fortitude now use Charisma (undead).'; } if(/^construct$/i.test(k.name)&&c.hpAb==='con'){ c.hpAb='none'; return 'Hit points now use no ability (construct). Constructs also get bonus hp by size: add it as a modifier.'; } return ''; }
function blankClass(name){ return {name:name||'New class',hd:8,bab:'3/4',good:['will'],skills:4,classSkills:[],cast:'none',martial:'none',skill:'none',util:false,utilx:'',prestige:false,talents:'auto',bonusTalents:0,talx:'',features:'',wiki:'',arch:[],scl:null,bs:null,rs:null,castChk:1}; }

/* ---------- temporary talents ----------
   Core rules, "Temporary Talents": talents held for less than 24 hours (implements don't count). Effects made with one end when it's
   lost; they can't gain or buy off sphere-specific drawbacks; limited uses don't refresh by losing and regaining the talent; and
   (Skill and Tinker pages) you never gain or retrain skill ranks from them.
   ch.tempSrc = [{id, name, slots (formula), on, excl (sources sharing this word: only one on at a time), rest:'keep'|'off', notes}].
   A pick with p.temp = <source id> is temporary: it never uses your talent budget, gives no free skill ranks and doesn't make you
   "have" its sphere for drawbacks; while its source is off it doesn't count at all, and modifiers named after it are paused. */
var TOFF=[];
function tempSrc(c,id){ return ((c||ch).tempSrc||[]).filter(function(s){ return s.id===id; })[0]||null; }
function isTemp(c,p){ return !!(p&&p.temp&&tempSrc(c,p.temp)); }
/* a source with "active at once" set holds prepared talents, and only the active ones (p.on) count (Bravo's Spontaneous Technique) */
function tempLim(s){ return !!s&&String(s.act==null?'':s.act).trim()!==''; }
function tempOn(c,p){ var s=isTemp(c,p)?tempSrc(c,p.temp):null; return !s||s.on!==false&&(!tempLim(s)||!!p.on); }
function tempN(s,k){ var t=String(s[k]==null?'':s[k]).trim(); if(!t) return null; var v=evalF(t,D.V); return isNaN(v)?0:Math.max(0,Math.floor(v)); }
/* names of temporary talents that are switched off right now (their modifiers pause) */
function tempOnNames(c){ var o=[]; if(!c) return o; pickRefsOf(c).forEach(function(p){ var n=String(p.name||'').trim(); if(n&&!(isTemp(c,p)&&!tempOn(c,p))) o.push(n.toLowerCase()); }); return o; }
function tempOffNames(c){ var o=[]; if(!c||!(c.tempSrc||[]).length) return o; pickRefsOf(c).forEach(function(p){ if(isTemp(c,p)&&!tempOn(c,p)&&String(p.name||'').trim()) o.push(String(p.name).trim().toLowerCase()); }); return o; }
/* a modifier or action pauses when its source starts with an inactive temporary talent's name as whole words ("Prep A strike"
   for Prep A, not "Powerful" for Power), unless it starts with the longer name of another pick you have that is on
   ("Power Attack" belongs to the Power Attack feat, not to a temporary talent called Power) */
var TON=[];
function tempPaused(m){ if(!TOFF.length||!m||!m.src) return false; var s=String(m.src).toLowerCase().trim(), at=function(n){ return s.indexOf(n)===0&&!/^[a-z0-9]/.test(s.slice(n.length)); };
  return TOFF.some(function(n){ return at(n)&&!TON.some(function(o){ return o.length>n.length&&at(o); }); }); }
function tempPicks(id){ var o=[]; pickRefs().forEach(function(r){ if(r.p.temp===id) o.push(r); }); return o; }
function tempSlots(s){ var v=evalF(String(s.slots==null||s.slots===''?'0':s.slots),D.V); return isNaN(v)?0:Math.max(0,Math.floor(v)); }
/* [name, how many, one-at-a-time word, active at once, uses per day]; lvl.<class> is that class's level */
var TEMP_PRESETS=[['Spontaneous Technique (Bravo)','max(1,om)+floor(max(0,lvl.bravo-4)/3)','','1+min(1,floor(lvl.bravo/8))+min(1,floor(lvl.bravo/14))+min(1,floor(lvl.bravo/18))','3+floor(lvl.bravo/2)'],['Quick Study (Mastermind)','','','',''],['Spiritualism path (Hedgewitch)','','','',''],['Flexible Stance (Master of Many Stances)','','stance','',''],['Customized weapon set (Armiger)','1+floor((lvl.armiger+1)/4)','weapon','',''],['Spontaneous Talent (feat)','1','','',''],['Other','1','','','']];
function tempCard(){ if(!tabOn('temp')) return ''; var L=(ch.tempSrc||[]).filter(function(x){ return !x.pers; });
  var h='<section class="card"><div class="cardhead"><h2>Temporary Talents</h2><span class="row" style="margin:0"><select id="tmp-preset" aria-label="Kind of source">'+TEMP_PRESETS.map(function(x,i){ return '<option value="'+i+'">'+esc(x[0])+'</option>'; }).join('')+'</select><button class="mini" data-a="tempNew">Add a source</button></span></div>';
  if(!L.length) return h+'<p class="note">Class features, feats and items that lend you talents for less than a day (Quick Study, a Hedgewitch’s Spiritualism, an Armiger’s weapon sets). They don’t use your talent budget, give no free skill ranks and can’t pay for drawbacks; their modifiers work only while the source is on.</p></section>';
  h+='<p class="note">They don’t use your talent budget, give no free skill ranks and can’t gain or buy off drawbacks. While a source is off its talents don’t count and modifiers named after them pause; effects you made with them end when they’re lost.</p>';
  h+=L.map(function(s,i){ var refs=tempPicks(s.id), n=tempSlots(s), on=s.on!==false, b='tempSrc.'+i+'.', lim=tempLim(s), A=lim?tempN(s,'act'):0, U=tempN(s,'uses'), own=ownedSpheres(ch), act=refs.filter(function(r){ return r.p.on; }).length;
    return '<div style="border-top:1px solid var(--soft);padding:8px 0"><div class="row" style="margin:0;justify-content:space-between"><span><button class="mini" data-a="tempTog" data-id="'+esc(s.id)+'" aria-pressed="'+on+'">'+(on?'On':'Off')+'</button> <b>'+esc(s.name||'Unnamed source')+'</b> '+
      (n||refs.length?'<span class="tag'+(refs.length>n&&n?' bad':'')+'">'+refs.length+(n?' of '+n:'')+(lim?' prepared':' talent'+(refs.length===1&&!n?'':'s'))+'</span>':'')+(lim?' <span class="tag'+(act>A?' bad':' gold')+'">'+act+' of '+A+' active</span>':'')+(U!=null?' <span class="tag">'+Math.max(0,U-n0(s.used))+' of '+U+' uses left</span> <button class="link" data-a="tempUses" data-id="'+esc(s.id)+'" title="Back to full (a new day)">reset</button>':'')+(s.excl?' <span class="note">one at a time: '+esc(s.excl)+'</span>':'')+'</span></div>'+
      (refs.length&&lim?'<div class="chips" style="margin-top:6px">'+refs.map(function(r){ var miss=r.p.sphere&&roleOf(r.p)!=='sphere'&&!own[sphKey(r.p.sphere)]; return '<button class="mini" data-a="tempAct" data-id="'+esc(r.p.id)+'" aria-pressed="'+!!r.p.on+'"'+(miss?' title="You need the '+esc(r.p.sphere)+' sphere itself to prepare this"':'')+'>'+esc(r.p.name||'(unnamed)')+(r.p.sphere&&sphKey(r.p.sphere)!==sphKey(r.p.name)?' <small>'+esc(r.p.sphere)+'</small>':'')+(miss?' ⚠':'')+'</button>'; }).join('')+'</div><p class="note" style="margin:4px 0 0">Tap a prepared talent to make it active'+(U!=null?' (uses 1)':'')+'; '+(A>1?'when all '+A+' are in use, the one active longest is replaced':'it replaces the one that’s active')+'.</p>':'')+
      (refs.length&&!lim?'<div class="chips" style="margin-top:6px">'+refs.map(function(r){ return '<span class="tag" style="'+(on?'':'opacity:.55')+'">'+esc(r.p.name||'(unnamed)')+(r.p.sphere&&sphKey(r.p.sphere)!==sphKey(r.p.name)?' · '+esc(r.p.sphere):'')+'</span>'; }).join('')+'</div>':'')+
      '<div class="row" style="margin:6px 0 0"><input type="text" id="tmpn-'+esc(s.id)+'" placeholder="Talent name" aria-label="Talent name" style="flex:1 1 160px"><input type="text" id="tmps-'+esc(s.id)+'" placeholder="Sphere" list="spheresList" aria-label="Sphere" style="width:9rem"><button class="mini" data-a="tempAdd" data-id="'+esc(s.id)+'">Add a talent</button></div>'+
      '<details data-keep="tmp-ed-'+esc(s.id)+'"><summary style="font-size:13px">Edit source</summary><div class="fields">'+fT(b+'name','Name','',' wide')+fF(b+'slots','How many talents (prepared, if only some are active; blank = no limit)')+fT(b+'excl','Only one on at a time with sources marked','  placeholder="e.g. weapon, stance"')+
        fF(b+'act','Active at once (blank = all of them)')+fF(b+'uses','Uses per day to make one active (blank = no count)')+fS(b+'rest','On a long rest',[['keep','Stays as it is (swap talents yourself)'],['off','Switches off']])+'</div>'+notesBox(b+'notes',s.notes)+
        '<div class="row" style="margin:0"><span class="spacer"></span><button class="mini danger" data-a="tempDel" data-id="'+esc(s.id)+'">Remove source'+(refs.length?' and its '+plural(refs.length,'talent'):'')+'</button></div></details></div>'; }).join('');
  return h+'</section>'; }
/* Sheet tab: one tap per source (a weapon set, a stance) */
function tempChips(){ var L=(ch.tempSrc||[]).filter(function(x){ return !x.pers; }); if(!L.length||!tabOn('temp')) return '';
  return '<h3>Temporary Talents</h3><div class="chips">'+L.map(function(s){ var refs=tempPicks(s.id); return '<button data-a="tempTog" data-id="'+esc(s.id)+'" aria-pressed="'+(s.on!==false)+'" title="'+esc(refs.map(function(r){ return r.p.name; }).join(', ')||'No talents yet')+'">'+esc(s.name||'Unnamed')+'<small>'+(tempLim(s)?refs.filter(function(r){ return r.p.on; }).length+' of '+tempN(s,'act')+' active':plural(refs.length,'talent'))+(tempN(s,'uses')!=null?' · '+plural(Math.max(0,tempN(s,'uses')-n0(s.used)),'use')+' left':'')+'</small></button>'; }).join('')+'</div>'+
    L.filter(function(s){ return tempLim(s)&&s.on!==false&&tempPicks(s.id).length; }).map(function(s){ return '<div class="chips" style="margin-top:4px"><span class="note" style="align-self:center">'+esc(s.name||'Prepared')+':</span>'+tempPicks(s.id).map(function(r){ return '<button class="mini" data-a="tempAct" data-id="'+esc(r.p.id)+'" aria-pressed="'+!!r.p.on+'">'+esc(r.p.name||'(unnamed)')+'</button>'; }).join('')+'</div>'; }).join(''); }
function tempSel(base,p){ var L=(ch.tempSrc||[]).filter(function(x){ return !x.pers||x.id===p.temp; }); if(!p.temp&&(!L.length||!tabOn('temp'))) return '';
  return '<label class="fld"><span>Temporary</span><select data-f="'+base+'temp"><option value="">No (a permanent talent)</option>'+L.map(function(x){ return '<option value="'+esc(x.id)+'"'+(p.temp===x.id?' selected':'')+'>From '+esc(x.name||'an unnamed source')+'</option>'; }).join('')+'</select></label>'; }
/* ---------- stacking ---------- */
function activeMod(ch,m){
  if(tempPaused(m)) return false;
  if(m.when==='sit') return false;
  if(m.when==='toggle'){ var g=(ch.groups||[]).filter(function(x){return x.id===m.group;})[0]; if(g) return !!g.on; var r=(ch.customRules||[]).filter(function(x){return x.id===m.group;})[0]; return !!(r&&r.on); }
  return true;
}
function modsFor(ch,targets,V,cache){
  var out=[];
  (ch.mods||[]).concat(gearMods(ch)).concat(mountRiderMods(ch)).concat(presetMods(ch)).forEach(function(m){ if(targets.indexOf(m.target)<0||!activeMod(ch,m)) return; var v=evalF(m.val,V); var nm=String(m.src||'').trim(), anon=!nm||nm==='New modifier'||nm==='Modifier'; out.push({src:nm||'Modifier',sk:anon?'\u0000'+(m.id||'i'+out.length):'',v:isNaN(v)?0:v,type:m.type||'untyped',bad:isNaN(v),perm:m.when!=='toggle'}); });
  Object.keys(ch.conds||{}).forEach(function(k){ if(!ch.conds[k]||!CONDM[k]||condCovered(ch,k)) return; var hit=CONDM[k][1].filter(function(x){ return targets.indexOf(x[0])>=0; }); if(hit.length) out.push({src:k,v:Math.min.apply(null,hit.map(function(x){return x[1];})),type:'untyped',cond:true}); });
  var pxs=PERSX.base&&PERSX.t>0?persSave(PERSX.t):0; if(pxs&&targets.indexOf('saves')>=0) out.push({src:'Performer’s Synergy (base persona)',v:pxs,type:'morale'});
  var nl=n0(ch.negLevels); if(nl>0&&['atk','saves','skills','cmb','cmd','cl','msb','init'].some(function(t){ return targets.indexOf(t)>=0; })) out.push({src:'Negative levels ('+nl+')',v:-nl,type:'untyped',cond:true});
  return out;
}
/* Same source never counts twice; same type takes the highest (dodge, untyped, circumstance and all penalties add). */
/* spell resistance and DR from different sources don't stack: the best one counts (penalties still apply) */
function bestOf(lines){ var bi=-1, neg=0; lines.forEach(function(l,i){ if(l.v>0&&(bi<0||l.v>lines[bi].v)) bi=i; });
  lines.forEach(function(l,i){ l.counts=l.v<0||i===bi||!l.v; delete l.why; if(l.v<0) neg+=l.v; if(!l.counts) l.why='doesn’t stack: the best one counts'; });
  return (bi<0?0:lines[bi].v)+neg; }
/* size changes don't stack (Enlarge Person + Size Change is one size larger, not two): the biggest increase and the biggest decrease count */
function sizeSteps(lines){ var up=-1, dn=-1; lines.forEach(function(l,i){ if(l.v>0&&(up<0||l.v>lines[up].v)) up=i; if(l.v<0&&(dn<0||l.v<lines[dn].v)) dn=i; });
  lines.forEach(function(l,i){ l.counts=i===up||i===dn||!l.v; delete l.why; if(!l.counts) l.why='size changes don’t stack: the biggest counts'; });
  return (up<0?0:lines[up].v)+(dn<0?0:lines[dn].v); }
/* l.sk, when set, is the line's source for stacking (a modifier row nobody named is its own source); l.why says why a line doesn't count */
function stackLines(lines){
  var bySrc=Object.create(null), key=function(l){ return (l.sk||l.src)+'|'+l.type; };
  lines.forEach(function(l,i){ if(l.v<0) return; var k=key(l); if(bySrc[k]==null||l.v>lines[bySrc[k]].v) bySrc[k]=i; });
  var best=Object.create(null);
  lines.forEach(function(l,i){ if(l.v<0||ALWAYS_STACK[l.type]) return; if(bySrc[key(l)]!==i) return; if(best[l.type]==null||l.v>lines[best[l.type]].v) best[l.type]=i; });
  var worstSz=-1; lines.forEach(function(l,i){ if(l.v<0&&l.type==='size'&&(worstSz<0||l.v<lines[worstSz].v)) worstSz=i; });
  var total=0;
  lines.forEach(function(l,i){
    var same=l.v>=0&&bySrc[key(l)]!==i, counts=l.v<0?(l.type!=='size'||i===worstSz):(!same&&(ALWAYS_STACK[l.type]||best[l.type]===i));
    l.counts=counts; delete l.why; if(!counts) l.why=same?'same source':l.v<0?'a bigger size penalty counts':'a bigger '+l.type+' bonus counts';
    if(counts) total+=l.v;
  });
  return total;
}
function chain(t){ var a=[t]; while(PARENT[t]){ t=PARENT[t]; a.push(t); } return a; }
function sitFor(ch,targets,V){
  return (ch.mods||[]).concat(apropMods(ch)).filter(function(m){ return m.when==='sit'&&targets.indexOf(m.target)>=0; }).map(function(m){ var v=evalF(m.val,V); return {src:m.src,v:isNaN(v)?0:v,type:m.type,note:m.note||''}; });
}

/* ---------- class progressions ---------- */
function classCounts(ch){ var c={}; (ch.levels||[]).forEach(function(l){ c[l.cls]=(c[l.cls]||0)+1; }); return c; }
function babFor(p,n){ return p==='full'?n:p==='3/4'?Math.floor(n*3/4):Math.floor(n/2); }
/* the casting class a prestige class advances: the one with the most levels */
function advBase(ch,cc){ var best=null; Object.keys(cc).forEach(function(id){ var k=ch.classes[id]; if(k&&k.cast&&RATE[k.cast]&&k.cast!=='adv'&&(!best||cc[id]>cc[best])) best=id; }); return best; }
function clFor(p,n){ return p==='high'?n:p==='mid'?Math.floor(n*3/4):p==='low'?Math.floor(n/2):0; }
function talFor(p,n){ p=TALP_OLD[p]||p; return p==='1'?n:p==='0.75'?Math.floor(n*3/4):p==='0.5'?Math.floor(n/2):p==='0.5up'?Math.ceil(n/2):0; }
/* Table: bonus spell points from general drawbacks not spent on boons */
function drawbackSP(d,n){ if(d<=0||n<=0) return 0; return d===1?1+Math.floor(n/6):d===2?1+Math.floor(n/3):d===3?Math.ceil(n/2):d===4?1+Math.floor(n*2/3):n; }
function tradOn(ch,k){ var t=ch.traditions||{}; return k!=='trade'&&t.mode==='unified'?true:!!(t[k]&&t[k].on); }
function tradName(ch,k){ var t=ch.traditions||{}; return k!=='trade'&&t.mode==='unified'?(t.unifiedName||'Unified tradition'):((t[k]&&t[k].name)||''); }
/* Trade traditions and multiclassing (Trade Traditions page): the tradition comes with your first class. Each later class
   gives one (trade) talent from the Vocation sphere instead of its class skills. Trade rank: from the first class's skill
   ranks per level (5 + Int or more = adroit), and it rises to adroit if a later class has more skill ranks per level than
   the first (you then gain the adroit bonus talents). Only while the tradition replaces class skills. */
function tradeMulti(c){ var o={extra:[],first:null,rank:'',why:''}, T=(c.traditions||{}).trade; if(!T||!tradOn(c,'trade')||T.replace===false) return o;
  var seen={}, order=[]; (c.levels||[]).forEach(function(l){ var k=l&&l.cls; if(k&&own(c.classes||{},k)&&!seen[k]){ seen[k]=1; order.push(k); } });
  if(!order.length) return o; var cls=function(id){ return c.classes[id]||{}; }, first=cls(order[0]), r0=n0(first.skills);
  o.first=first; o.extra=order.slice(1).map(cls);
  var up=o.extra.filter(function(k){ return n0(k.skills)>r0; })[0];
  if(r0>=5){ o.rank='adroit'; o.why=(first.name||'Your first class')+' has '+r0+' + Int skill ranks per level'; }
  else if(up){ o.rank='adroit'; o.why=(up.name||'A later class')+' has more skill ranks per level ('+n0(up.skills)+') than '+(first.name||'your first class')+' ('+r0+')'; }
  else { o.rank='competent'; o.why=(first.name||'Your first class')+' has '+r0+' + Int skill ranks per level'; }
  return o; }
/* a tradition's grants that are in force (adroit-only grants need adroit trade rank) */
function tradGrants(ch,k){ var t=(ch.traditions||{})[k]; if(!t||!tradOn(ch,k)) return []; return (t.grants||[]).filter(function(g){ return !(k==='trade'&&g.adroit&&t.rank!=='adroit'); }); }
/* the wiki adds Artistry and Lore "if your game uses background skills": the sheet always has them */
var TRADE_AUTO=['craft','perc','perform','prof','art','lore'];
/* what a talent pick is: the base sphere (1 talent, its base abilities ride along free), a talent (1), or a free bonus talent */
var ROLES=[['sphere','Base sphere (1 talent)'],['basefree','Base sphere (free, from a class feature)'],['talent','Talent (1 talent)'],['utility','[Utility] talent (utility slot first)'],['bonus','Bonus talent (free)']];
function roleOf(p){ if(p.role) return p.role; if(/\[utility\]/i.test(p.name||'')) return 'utility'; var n=String(p.name||'').trim().toLowerCase(), sp=String(p.sphere||'').trim().toLowerCase();
  /* the base sphere is the one named after its sphere ("Life", "Life sphere"); "Energy Sphere" in Destruction is a talent */
  if(sp){ var nb=n.replace(/\(\s*base(\s+sphere)?\s*\)/g,'').replace(/\bbase\b/g,'').trim(); return (!nb||nb==='sphere')&&/\bbase\b/.test(n)||sphKey(nb)===sphKey(sp)?'sphere':'talent'; }
  return /\bsphere\b/.test(n)?'sphere':'talent'; }
/* martial and trade tradition talents are free; a casting tradition's talents are the 2 bonus magic talents every caster gets, so they use those
   (a unified tradition already counts its own, so its talents stay free) */
function tradPays(c0,k){ return k==='casting'&&((c0||ch).traditions||{}).mode!=='unified'; }
/* how many times a talent or feat was taken (Greater Reanimate twice, Extra Combat Talent ×3…); base spheres count once */
function pN(p){ var n=Math.floor(Number(p&&p.n)); return isFinite(n)&&n>1&&!isBase(p)?Math.min(n,50):1; }
function pSum(list,get){ return list.reduce(function(a,x){ return a+pN(get?get(x):x); },0); }
function talentCosts(p){ var r=roleOf(p); return p.kind==='talent'&&!isTemp(ch,p)&&(!p.trad||p.tradPaid)&&r!=='bonus'&&r!=='basefree'; }
function isBase(p){ var r=roleOf(p); return r==='sphere'||r==='basefree'; }
/* size categories in order; a modifier on "size" moves along them */
var SIZEK=['F','D','T','S','M','L','H','G','C'];
/* Pathfinder damage dice progression (size changes): up one step when Small or smaller or 1d6 or less, otherwise two; down one step when Medium or smaller or 1d8 or less, otherwise two */
var DCHAIN=['1d1','1d2','1d3','1d4','1d6','1d8','1d10','2d6','2d8','3d6','3d8','4d6','4d8','6d6','6d8','8d6','8d8','12d6','12d8','16d6','16d8','24d6','24d8','32d6','32d8'];
function scaleDice(dice,fromIdx,steps){
  if(!steps||!dice) return dice;
  return String(dice).replace(/(\d+)d(\d+)/,function(m,a,b){
    var avg=a*(+b+1)/2, ci=DCHAIN.indexOf(a+'d'+b==='2d10'?(steps>0?'3d8':'3d6'):a+'d'+b); /* 2d10 is off the chain: Table 6-5 gives Large 4d8, Tiny 2d6 */
    if(ci<0){ var best=0; DCHAIN.forEach(function(d,i){ var m2=/(\d+)d(\d+)/.exec(d), av=m2[1]*(+m2[2]+1)/2; if(Math.abs(av-avg)<Math.abs(DCHAIN[best].split('d')[0]*(+DCHAIN[best].split('d')[1]+1)/2-avg)) best=i; }); ci=best; }
    var sz=fromIdx;
    for(var k=0;k<Math.abs(steps);k++){
      if(steps>0){ ci+=(sz<=3||ci<=4)?1:2; sz++; } else { ci-=(sz<=4||ci<=5)?1:2; sz--; }
      ci=Math.max(0,Math.min(DCHAIN.length-1,ci)); }
    return DCHAIN[ci]; });
}
/* hit points one level gives under the table's HP method (rolled keeps what was entered) */
var HPM=[['rolled','Rolled (what’s entered each level)'],['avg','Average'],['avgmax','Average, maximum at 1st level'],['avgup','Average rounded up'],['avgupmax','Average rounded up, maximum at 1st level'],['max','Maximum']];
function levelHP(ch,l,i){ var m=(ch.rules||{}).hpMethod||'rolled', k=(ch.classes||{})[l.cls], hd=n0(k&&k.hd,8);
  if(m==='rolled') return n0(l.hp);
  if(m==='max'||(i===0&&(m==='avgmax'||m==='avgupmax'))) return hd;
  return m==='avgup'||m==='avgupmax'?Math.floor(hd/2)+1:(hd+1)/2; }
var XBASE=[['craft','Craft'],['perform','Perform'],['prof','Profession'],['art','Artistry'],['lore','Lore']];
function xsName(e){ var b=SKN[e.base]; return (e.base==='custom'?(e.label||'Custom skill'):(b?b[1]:'Skill')+(e.label?' ('+e.label+')':'')); }
function martFor(p,n){ return p==='expert'?n:p==='adept'?Math.floor(n*3/4):p==='proficient'?Math.floor(n/2):0; }
/* talents a class gives at n levels (bonus talents arrive with its first level) */
/* Talent rates: '1' (high-caster, expert, virtuoso), '0.75' (mid, adept, journeyman), '0.5' (low, proficient, trained).
   Skill expertise always splits into "any" and [utility] talents (Table: Skill Talents by Expertise Tier);
   the Utilitarian Talent Progression variant splits a magic or combat progression the same way. */
var RATE={high:'1',mid:'0.75',low:'0.5',expert:'1',adept:'0.75',proficient:'0.5',virtuoso:'1',journeyman:'0.75',trained:'0.5'};
function tierSplit(r,n){ if(r==='0.5up') r='0.5'; return r==='1'?{any:n-Math.floor(n/4),util:Math.floor(n/2)}:r==='0.75'?{any:Math.floor(n/2),util:Math.ceil(n/2)}:r==='0.5'?{any:Math.floor(n/4),util:Math.ceil(n/2)}:{any:0,util:0}; }
function classTalentSplit(k,n){ var o={any:0,util:0}; if(!n) return o; var p=TALP_OLD[k.talents]||k.talents||'auto'; if(p==='none') return o;
  function add(r){ if(!r) return; if(k.util){ var t=tierSplit(r,n); o.any+=t.any; o.util+=t.util; } else o.any+=talFor(r,n); }
  if(p==='auto'){ add(RATE[k.cast]); add(RATE[k.martial]); } else if(p!=='skillonly') add(p);
  if(RATE[k.skill]){ var t=tierSplit(RATE[k.skill],n); o.any+=t.any; o.util+=t.util; }
  if(k.utilx==='even') o.util+=Math.floor(n/2); else if(k.utilx==='odd') o.util+=Math.ceil(n/2);
  o.any+=n0(k.bonusTalents)+talxFor(k,n); return o; }
function classTalents(k,n){ var o=classTalentSplit(k,n); return o.any+o.util; }

/* ---------- derive everything ---------- */
/* ---------- possession (Wraith, Possession (Su)) ---------- */
function possHost(c0){ c0=c0||ch; var p=c0&&c0.possess; if(!p) return null; return (c0.companions||[]).filter(function(c){ return c.id===p.host; })[0]||null; }
function possActive(c0){ c0=c0||ch; return !!possHost(c0)&&(c0.possess.mode==='active'||!!c0.possessCollective); }
function hasWraith(c0){ return Object.keys((c0||ch).classes||{}).some(function(id){ return /wraith/i.test(((c0||ch).classes[id]||{}).name||''); }); }
/* the record damage and healing go to: the host body's while actively possessing */
function hpObj(){ return possActive()?possHost():ch.hp; }
/* leave the host: its body's conditions stay with it, yours come back; returns whether it was removed (or, when switching, the held conditions) */
function possLeave(slain,switching){ var P=ch.possess, c=possHost(); if(!P) return false; var held=P.held||{};
  if(switching){ ch.possess=null; return held; }
  Object.keys(ch.conds||{}).forEach(function(k){ if(!MIND_CONDS[k]) delete ch.conds[k]; }); Object.keys(held).forEach(function(k){ ch.conds[k]=true; });
  if(slain) ch.conds.Dazed=true;
  ch.possess=null;
  if(c&&c.tempHost){ (ch.gear||[]).concat(ch.containers||[]).forEach(function(g){ if((g.where||'')==='c:'+c.id) g.where=''; }); ch.companions=ch.companions.filter(function(x){ return x!==c; }); return true; }
  return false; }
/* mind-affecting conditions stay with the wraith; the rest belong to whichever body has them */
var MIND_CONDS={Shaken:1,Frightened:1,Panicked:1,Cowering:1,Confused:1,Fascinated:1,Dazed:1};
/* what the wraith's own body brings that the host replaces: physical targets and armor-like bonus types */
var POSS_PHYS={str:1,dex:1,con:1,ac:1,armorenh:1,shieldenh:1,fort:1,ref:1,hp:1,size:1,speed:1,cmd:1,dr:1,sr:1};
var POSS_TYPES={armor:1,deflection:1,resistance:1,shield:1,'natural armor':1};
function possKeep(m,c0){ var sk=/^skill\.(.+)$/.exec(m.target||''), g=m.group&&((c0||ch).groups||[]).filter(function(x){ return x.id===m.group; })[0];
  if(g&&g.body) return false;
  if(m.type==='racial'&&sk&&SKN[sk[1]]&&/^(str|dex|con)$/.test(SKN[sk[1]][2])) return false;
  return !(POSS_PHYS[m.target]||/^(speed|resist)\./.test(m.target||'')||POSS_TYPES[m.type]); }
/* a host trait while possessed (Active Possession table): passive abilities and racial bonus feats always work;
   abilities that need activating unlock at wraith 6 (Ex), 12 (Su), 16 (Sp/SLA); the host's other feats at 18 */
var TRAIT_USE=[['','Auto (from its tag)'],['always','Always works (passive, racial bonus feat)'],['active','Needs activating (Ex 6, Su 12, Sp 16)'],['feat','Host feat (wraith 18)']];
function traitTag(n){ var m=/\((ex|su|sp|sla)\)/i.exec(n||''); return m?m[1].toLowerCase():''; }
function traitUse(x){ return x.use||({su:'active',sp:'active',sla:'active'}[traitTag(x.name)]||'always'); }
function traitNeed(x){ var u=traitUse(x); return u==='feat'?18:u==='active'?({su:12,sp:16,sla:16}[traitTag(x.name)]||6):0; }
function traitBase(n){ return String(n||'').replace(/\s*\((ex|su|sp|sla)\)\s*/ig,' ').trim().toLowerCase(); }
/* a host modifier named after one of its traits counts only while that trait is usable */
function hostModOk(c,m,W){ var s=String(m.src||'').toLowerCase(), tr=(c.traits||[]).filter(function(x){ var b=traitBase(x.name); return b&&s.indexOf(b)===0; })[0]; return !tr||W>=traitNeed(tr); }
/* the wraith as seen while in the host: no own armor, shield, physical buffs, movement or DR; host size and speed */
/* "30 ft., climb 20 ft., fly 60 ft. (good)" -> land 30 and the other modes; no leading number = no land speed */
function parseSpeeds(s){ s=String(s||''); var o={land:0,move:{},man:''}, lm=/^\s*(\d+)/.exec(s); if(lm) o.land=+lm[1];
  s.replace(/(fly|swim|climb|burrow)\s+(\d+)/gi,function(m,k,v){ o.move[k.toLowerCase()]=+v; return m; });
  var mm=/\b(clumsy|poor|average|good|perfect)\b/i.exec(s); if(mm) o.man=mm[1].toLowerCase(); return o; }
function possView(c0,H){ var c=H.c, ps=parseSpeeds(c.speed), hm=(H.mods||[]).filter(function(m){ return /^(init|skills|skill\.|cmb$|cmd$|dr$|hardness$|sr$|resist\.)/.test(m.target||''); }).map(function(m,i){ return {id:'hm'+i,src:(c.name||'Host')+': '+(m.src||'modifier'),target:m.target,val:m.val,type:m.type||'untyped',when:'always',group:''}; });
  return Object.assign({},c0,{armor:{name:'',bonus:0,enh:0,maxDex:99,acp:0,type:'none',asf:0,mw:false,wt:0,mat:''},shield:{name:'',bonus:0,enh:0,acp:0,maxDex:99,mw:false,asf:0,wt:0,mat:'',tower:false},
    mods:(c0.mods||[]).filter(function(m){ return possKeep(m,c0); }).concat(hm),size:SIZES[c.size]?c.size:'M',baseSpeed:ps.land,move:Object.assign({flyMan:ps.man||'average'},ps.move),dr:[],_host:true,armorSpeed:'allload',bodyType:compBody(c),quadruped:false,
    abilDmg:Object.assign({},c0.abilDmg,{str:0,dex:0,con:0}),abilDrain:Object.assign({},c0.abilDrain,{str:0,dex:0,con:0})}); }
/* Table: Possession Duration, rows top to bottom (0-3); Lengthened Control moves one row toward longer (4 = past the bottom row) */
function crText(v){ return v>0&&v<1?'1/'+Math.round(1/v):String(v); }
function hostCR(c,o){ var s=String(c.cr==null?'':c.cr).trim(), fr=/^(\d+)\s*\/\s*(\d+)$/.exec(s), v=fr?(+fr[1])/(+fr[2]||1):/^\d*\.\d+$/.test(s)?parseFloat(s):s?evalF(s,D.V):NaN; return isNaN(v)?{cr:Math.max(0,o.hd-2),dflt:true}:{cr:v,dflt:false}; }
function possTier(cr,lvl,lengthen){ var d=cr-lvl, t=d>5?0:d>=2?1:d>=-4?2:3; return lengthen?Math.min(4,t+1):t; }
var POSS_DUR={active:['1 round/level (it saves each round to end it)','1 round/level','1 minute/level','10 minutes/level','1 hour/level'],
  unwilling:['1 minute/level','1 minute/level','1 hour/level','1 day/level','indefinite (new save every 24 hours)'],
  willing:['1 hour/level','1 hour/level','8 hours/level','1 day/level','indefinite (new save every 24 hours)']};
function durFill(s,n){ return s.replace(/(\d+) (round|minute|hour|day)s?\/level/,function(m,k,u){ var v=k*n; return v+' '+u+(v===1?'':'s'); }); }
/* everything is worked out once; while actively possessing, a second time inside the host's body */
/* ===================== SHAPESHIFT (Alteration sphere) ===================== */
/* Transformations: limbs, speech, hands, legs, gear melding, land speed, other speeds, natural attacks [name, count, Medium dice, kind],
   natural armor (or dodge for the orb) and special notes; numbers take the Alteration caster level (c = CL, c5 = CL/5). */
var TF={
  blank:{n:'Blank Transformation',limbs:'your own body',speech:1,hands:1,legs:null,meld:0,blank:1},
  anthro:{n:'Anthropomorphic',limbs:'1 head, 2 arms, 2 legs',speech:1,hands:1,legs:2,meld:0,land:function(){ return 30; },spec:function(){ return ['Speaks one language you know','Intelligence at least 6; a mindless creature loses that immunity']; }},
  animal:{n:'Animalistic',limbs:'1 head, 4 legs',legs:4,meld:1,land:function(c,c5){ return 40+20*c5; },atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Scent']; }},
  aquan:{n:'Aquan',limbs:'1 head, tail',legs:0,meld:1,land:function(){ return 5; },mv:{swim:function(c,c5){ return 40+20*c5; }},atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.','Aquatic subtype (breathes water); amphibious if you breathe air']; }},
  avian:{n:'Avian',limbs:'1 head, 2 legs, 2 wings',legs:2,meld:1,land:function(){ return 20; },mv:{fly:function(c){ return c>=5?40+20*Math.floor((c-5)/5):0; }},man:function(c){ return c>=25?'perfect':c>=15?'good':'average'; },atk:[['Talons',2,'1d4','nat1']],na:function(c,c5){ return 2+c5; },spec:function(c){ return ['Darkvision 60 ft.'].concat(c<5?['Glide 30 ft. (poor): no falling damage, falls 1 ft. per 5 ft. (fly speed from CL 5)']:[]); }},
  dragon:{n:'Dragon',limbs:'1 head, 4 legs (the front 2 have hands), tail',speech:1,hands:1,legs:4,meld:1,land:function(){ return 40; },atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.']; }},
  elemental:{n:'Elemental',limbs:'up to 1 head, 2 arms, 2 legs (chosen)',speech:1,hands:1,legs:2,meld:0,land:function(){ return 20; },atk:[['Slams',2,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.']; }},
  object:{n:'Object',limbs:'none',legs:0,meld:1,land:function(){ return 20; },atk:[['Slam',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.','Looks like a simple object of wood, hemp or cotton; keeps your normal senses']; }},
  ooze:{n:'Ooze',limbs:'none',legs:0,meld:1,land:function(){ return 20; },atk:[['Slam',1,'1d6','nat1','+1d4 acid']],na:function(c,c5){ return 4+c5; },spec:function(){ return ['No extra limbs or natural attacks from traits','Moves through a quarter of its space (an eighth squeezing)']; }},
  orb:{n:'Orb',limbs:'none',speech:1,legs:0,meld:1,land:function(){ return 5; },mv:{fly:function(c,c5){ return c>=7?30+5*c5:0; }},man:function(){ return 'perfect'; },atk:[['Slam',1,'1d6','nat1']],dodge:function(c,c5){ return 2+c5; },spec:function(c,c5){ return [(c<7?'Floats '+(5+5*c5)+' ft. up, moving '+(30+5*c5)+' ft. (a fly speed from CL 7)':'Flight is supernatural'),'Counts as one size smaller for Stealth and squeezing; can’t be beheaded']; }},
  plant:{n:'Plant',limbs:'2 arms (limbs or vines, no hands)',legs:0,meld:1,land:function(){ return 20; },atk:[['Slams',2,'1d6','nat1']],na:function(c,c5){ return 4+c5; },spec:function(){ return ['Darkvision 60 ft.','Counts as a plant for effects that target creature types']; }},
  serpent:{n:'Serpentine',limbs:'1 head, tail',legs:0,quad:1,meld:1,land:function(){ return 40; },mv:{climb:function(){ return 20; }},atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Low-light vision','Carries as a quadruped']; }},
  subterr:{n:'Subterranean',limbs:'1 head, 4 legs',legs:4,meld:1,land:function(){ return 30; },mv:{burrow:function(c,c5){ return 15+15*c5; }},atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.','Tremorsense 20 ft.']; }},
  vermin:{n:'Vermin',limbs:'1 head, 6 or 8 legs',legs:6,meld:1,land:function(c,c5){ return 30+15*c5; },mv:{climb:function(c,c5){ return 30+15*c5; }},atk:[['Bite',1,'1d6','nat1']],na:function(c,c5){ return 2+c5; },spec:function(){ return ['Darkvision 60 ft.']; }}
};
/* Packages and choices that come with a transformation (not traits: they don't count against the limit).
   pk/pk2: [label, options, effect(x, choice, form)]; xsp: an optional extra spell point upgrade. */
var TF_PK={
  dragon:{pk:['Breath weapon energy',[['fire','Fire'],['elec','Electricity'],['acid','Acid'],['cold','Cold']]],pk2:['Breath weapon shape',[['line','60-ft. line'],['cone','30-ft. cone']]],
    fx:function(x,f){ var en={fire:'fire',elec:'electricity',acid:'acid',cold:'cold'}[f.pk||'fire'], sh=f.pk2==='cone'?'30-ft. cone':'60-ft. line'; x.note('Breath weapon: '+sh+' of '+en+', '+Math.max(1,Math.floor(x.c/2))+'d8, Reflex half; 1d4 rounds between uses'); }},
  elemental:{pk:['Element',[['air','Air'],['earth','Earth'],['fire','Fire'],['water','Water']]],xsp:'1 more spell point: chance to ignore critical hits and precision damage',
    fx:function(x,f){ var e=f.pk||'air';
      if(e==='air'){ if(x.c>=5){ x.speed('fly',30); x.man('good'); } else x.note('Glide 30 ft. (good), no falling damage (a 30 ft. fly speed from CL 5)'); x.mod('resist.elec',x.c,'untyped','Air elemental'); x.note('Whirlwind (bonus trait): see the Elemental Transformation traits'); }
      if(e==='earth'){ x.speed('burrow',30); x.note('Tremorsense 20 ft.'); x.mod('resist.acid',x.c,'untyped','Earth elemental'); x.mod('ac',2,'untyped','Earth elemental (stacks with natural armor)'); }
      if(e==='fire'){ x.setLand(40); x.mod('resist.fire',x.c,'untyped','Fire elemental'); x.note('Burn (bonus trait): '+diceStep('1d6',x.c5)+' fire with natural weapons, unarmed strikes or weapons (Reflex DC '+x.dc+' or catch fire)'); }
      if(e==='water'){ x.speed('swim',30); x.note('Breathes water'); x.mod('resist.cold',x.c,'untyped','Water elemental'); x.note('Vortex (whirlwind bonus trait, swimming)'); }
      if(f.xsp) x.note(Math.min(100,25+25*x.c5)+'% chance to ignore critical hits and precision damage'); }},
  ooze:{pk:['Ooze',[['amoeba','Amoeba'],['cube','Gelatinous Cube'],['jelly','Jelly'],['pudding','Pudding']]],xsp:'1 more spell point: ignore criticals, blind with blindsight 60 ft.',
    fx:function(x,f){ var o=f.pk||'amoeba';
      if(o==='amoeba'){ x.speed('swim',20); x.speed('climb',10); x.note('Amoeba: breathes water'); }
      if(o==='cube'){ x.mod('skill.stealth',5,'circumstance','Gelatinous Cube (transparent)'); x.mod('resist.elec',x.c,'untyped','Gelatinous Cube'); }
      if(o==='jelly'){ x.mod('resist.elec',x.c,'untyped','Jelly'); x.note('Jelly: acid only affects organic material; on a hit it damages clothing and non-metal armor (Reflex DC 10 + ½ HD + Con), and wooden weapons that hit it, ignoring hardness'); }
      if(o==='pudding'){ x.speed('climb',20); x.note('Pudding: acid as a jelly; suction (swift action): half speed, climbs any surface, +10 CMD vs being moved'); x.sit('cmd',10,'circumstance','Pudding suction','vs bull rush and being moved, while using suction'); }
      if(f.xsp) x.note(Math.min(100,25+25*x.c5)+'% chance to ignore critical hits and precision damage; blind but blindsight 60 ft.; immune to gaze and visual effects'); }},
  serpent:{pk:['Serpent',[['constrictor','Constrictor'],['poisonous','Poisonous']]],
    fx:function(x,f){ if(f.pk==='poisonous') x.note('Poisonous bite: Fort DC 10 + ½ HD + Con, 1/round for 6 rounds, 1d2 Con damage, cure 1 save'); else { x.note('Constrictor: grab on the bite and constrict 1d6 + Str'); x.sit('cmb',4+x.c5,'untyped','Constrictor (grab)','to start and maintain a grapple'); } }}
};
/* Traits the sheet works out for you: the ones that change numbers (attacks, speeds, AC, size, DR, saves).
   Anything else goes in as "Other": a name, notes and optionally a toggle that switches on with the form.
   p: what to ask for (steps, energy, bypass, attack); cost: extra spell points; rep: may be granted more than once. */
var ENERGY=[['fire','Fire'],['cold','Cold'],['acid','Acid'],['elec','Electricity'],['sonic','Sonic']];
var STRAIT={
  claws:{g:'Alteration (base)',n:'Two claws',rep:1,e:function(x){ x.atk('Claws',2,'1d4','nat1'); }},
  bite:{g:'Alteration (base)',n:'Bite',rep:1,e:function(x){ x.atk('Bite',1,'1d6','nat1'); }},
  gore:{g:'Alteration (base)',n:'Gore',rep:1,e:function(x){ x.atk('Gore',1,'1d6','nat1'); }},
  slams:{g:'Alteration (base)',n:'Two slams',rep:1,e:function(x){ x.atk('Slams',2,'1d4','nat1'); }},
  pincers:{g:'Alteration (base)',n:'Two pincers',rep:1,e:function(x){ x.atk('Pincers',2,'1d6','nat2'); }},
  dv:{g:'Alteration (base)',n:'Darkvision 60 ft.',e:function(x){ x.note('Darkvision 60 ft.'); }},
  ll:{g:'Alteration (base)',n:'Low-light vision',e:function(x){ x.note('Low-light vision'); }},
  cosm:{g:'Alteration (base)',n:'Cosmetic change (Blank only)',e:function(x){ x.mod('skill.disguise',10,'circumstance','Cosmetic change'); }},
  arm:{g:'Additional Limbs',n:'One extra arm',rep:1,e:function(x){ x.note('Extra arm (no extra attacks)'); }},
  arms2:{g:'Additional Limbs',n:'Two secondary arms',rep:1,e:function(x){ x.note('Two secondary arms: hold objects, not shields, attacks or somatic components'); }},
  ptail:{g:'Additional Limbs',n:'Prehensile tail',rep:1,e:function(x){ x.note('Prehensile tail: holds objects, draws from a belt or pouch as a swift action'); }},
  tailslap:{g:'Additional Limbs',n:'Tail slap',rep:1,e:function(x){ x.atk('Tail slap',1,'1d6','nat2'); }},
  stinger:{g:'Additional Limbs',n:'Stinger',rep:1,e:function(x){ x.atk('Stinger',1,'1d4','nat1'); }},
  legs:{g:'Additional Limbs',n:'A pair of legs',rep:1,e:function(x){ x.addLegs(2); }},
  head:{g:'Additional Limbs',n:'Extra head',rep:1,e:function(x,t){ var o=t.p||'skills'; if(o==='skills') x.mod('skills',1,'untyped','Extra head'); else if(o==='ench') x.sit('saves',2,'untyped','Extra head','vs enchantment; a second save a round later'); x.note('Extra head: '+choiceLabel(STRAIT.head,{p:o})); }},
  dodge:{g:'Agile',n:'Dodge (+2 dodge AC)',e:function(x){ x.mod('ac',2,'dodge','Agile: Dodge'); }},
  init:{g:'Agile',n:'Initiative (+4)',e:function(x){ x.mod('init',4,'competence','Agile: Initiative'); }},
  evasion:{g:'Agile',n:'Evasion',e:function(x){ x.note('Evasion (not in medium or heavy armor)'); }},
  uncanny:{g:'Agile',n:'Uncanny dodge',e:function(x){ x.note('Uncanny dodge (improved if you already have it)'); }},
  land:{g:'Animalistic',n:'Land speed',e:function(x){ x.speed('land',40+20*x.c5); x.addLegs(0,2); }},
  scent:{g:'Animalistic',n:'Scent',e:function(x){ x.note('Scent'); }},
  hooves:{g:'Animalistic',n:'Two hooves',rep:1,e:function(x){ x.atk('Hooves',2,'1d4','nat2'); }},
  amphib:{g:'Aquan',n:'Amphibious (swim speed)',e:function(x){ x.speed('swim',40+20*x.c5); x.note('Amphibious: breathes water and air'); }},
  talons:{g:'Avian',n:'Two talons',rep:1,e:function(x){ x.atk('Talons',2,'1d4','nat1'); }},
  wings:{g:'Avian',n:'Wings (flight)',e:function(x){ if(x.c>=5){ x.speed('fly',40+20*Math.floor((x.c-5)/5)); x.man(x.c>=25?'perfect':x.c>=15?'good':'average'); } else x.note('Wings: glide 30 ft. (poor), no falling damage (fly speed from CL 5)'); }},
  wingatk:{g:'Avian',n:'Two wing attacks',rep:1,e:function(x){ x.atk('Wings',2,'1d4','nat2'); }},
  maneuver:{g:'Avian',n:'Improved maneuverability',e:function(x){ x.manUp(1+Math.floor(x.c/10)); }},
  pounce:{g:'Bestial Reflexes',n:'Pounce (+1 spell point)',cost:1,e:function(x){ x.note('Pounce: full attack after a charge'); }},
  lunge:{g:'Bestial Reflexes',n:'Lunge',e:function(x,t){ x.note('Lunge'+(t.p?' ('+t.p+')':'')+': full-round, one attack at double reach, +4 to hit'); }},
  trample:{g:'Bestial Reflexes',n:'Trample',e:function(x){ x.note('Trample: full-round, 1d6 + 1½ Str to smaller creatures (Reflex half)'); }},
  cosmic:{g:'Cosmic Body',n:'Cosmic Form (deflection)',e:function(x){ x.mod('ac',Math.floor(x.hd/4),'deflection','Cosmic Form'); }},
  breath:{g:'Dragon',n:'Breath weapon',e:function(x){ x.note('Breath weapon: 60-ft. line or 30-ft. cone, '+Math.max(1,Math.floor(x.c/2))+'d8, Reflex half; 1d4 rounds between uses'); }},
  dragres:{g:'Dragon',n:'Draconic resistances',e:function(x){ x.sit('saves',2+x.c5,'racial','Draconic resistances','vs magic sleep and paralysis'); }},
  eres:{g:'Elemental',n:'Elemental resistance',rep:1,p:'energy4',e:function(x,t){ x.mod('resist.'+(t.p||'fire'),x.c,'untyped','Elemental resistance'); }},
  fey:{g:'Fey Body',n:'Fey Skin (DR/cold iron)',e:function(x){ x.dr(3+x.c5,'cold iron','Fey Skin'); }},
  gfort:{g:'Giant Traits',n:'Giant Fortitude',e:function(x){ x.mod('fort',1+Math.floor(x.c/10),'untyped','Giant Fortitude'); x.note('Giant Fortitude: '+x.c+' temporary hp (refill after a minute without damage)'); }},
  rocks:{g:'Giant Traits',n:'Rock throwing',e:function(x){ x.rock(); }},
  plating:{g:'Object',n:'Construct Plating (DR/adamantine)',e:function(x){ x.dr(2+x.c5,'adamantine','Construct Plating'); }},
  osr:{g:'Object',n:'Spell resistance (+1 spell point)',cost:1,e:function(x){ x.mod('sr',10+x.c,'untyped','Form: spell resistance'); }},
  anarchic:{g:'Outsider Body',n:'Anarchic Form (DR/lawful)',e:function(x){ x.dr(2+x.c5,'lawful','Anarchic Form'); }},
  axiomatic:{g:'Outsider Body',n:'Axiomatic Form (DR/chaotic)',e:function(x){ x.dr(2+x.c5,'chaotic','Axiomatic Form'); }},
  celestial:{g:'Outsider Body',n:'Celestial Form (DR/evil)',e:function(x){ x.dr(2+x.c5,'evil','Celestial Form'); }},
  fiendish:{g:'Outsider Body',n:'Fiendish Form (DR/good)',e:function(x){ x.dr(2+x.c5,'good','Fiendish Form'); }},
  barkskin:{g:'Plant',n:'Barkskin (+2, stacks)',e:function(x){ x.mod('ac',2,'untyped','Barkskin trait'); }},
  rigid:{g:'Plant',n:'Rigid Body (natural armor)',e:function(x){ x.mod('ac',2+x.c5,'natural armor','Rigid Body'); }},
  roots:{g:'Plant',n:'Strong Roots',e:function(x){ x.sit('cmd',2+Math.floor(x.c/10),'untyped','Strong Roots','vs bull rush, drag, reposition and trip'); }},
  pclaws:{g:'Powerful Limbs',n:'Powerful Claws (one attack a size larger)',p:'atk',e:function(x,t){ x.bigger(t.p); }},
  plegs:{g:'Powerful Limbs',n:'Powerful Legs',e:function(x){ x.carry(1.5); x.note('Powerful Legs: always a running start on jumps'); }},
  parms:{g:'Powerful Limbs',n:'Powerful Arms',e:function(x){ x.note('Powerful Arms: wield weapons one size larger; overhead lift +50%'); }},
  spines:{g:'Prickly',n:'Spines',e:function(x){ x.atk('Spines',1,'1d6','nat2'); }},
  lycan:{g:'Protean Mastery',n:'Lycanthropic Hide (DR/silver)',e:function(x){ x.dr(3+x.c5,'silver','Lycanthropic Hide'); }},
  organs:{g:'Protean Mastery',n:'Shift Organs',e:function(x){ x.note('Shift Organs: '+Math.min(100,25+25*Math.floor(x.c/10))+'% chance to ignore critical hits and precision damage'); }},
  stail:{g:'Serpentine',n:'Serpentine Tail',e:function(x,t){ x.mod('skill.acro',1+x.c5,'circumstance','Serpentine Tail'); if(t.legs){ x.landMinus(10); x.noLegs(); } }},
  size:{g:'Size Change',n:'Size Change',p:'steps',e:function(x,t){ x.resize(parseInt(t.p,10)||1); }},
  burrow:{g:'Subterranean',n:'Burrow speed',e:function(x){ x.speed('burrow',15+15*x.c5); }},
  tremor:{g:'Subterranean',n:'Tremorsense 20 ft.',e:function(x){ x.note('Tremorsense 20 ft.'); }},
  tentacle:{g:'Tentacles',n:'Tentacle',rep:1,e:function(x){ x.atk('Tentacle',1,'1d4','nat2'); }},
  constrict:{g:'Tentacles',n:'Constrict',e:function(x){ x.note('Constrict: 1d6 + Str on each successful grapple'); }},
  ures:{g:'Undead Body',n:'Undead Resistances',e:function(x){ x.sit('saves',2+Math.floor(x.c/10),'racial','Undead Resistances','vs death, disease, mind-affecting, paralysis, poison, sleep and stun'); }},
  uskin:{g:'Undead Body',n:'Undead Skin (DR)',p:'bypass',e:function(x,t){ x.dr(5+x.c5,t.p||'bludgeoning','Undead Skin'); }},
  vclimb:{g:'Vermin',n:'Climb speed',e:function(x){ x.speed('climb',30+15*x.c5); }},
  glow:{g:'Vitality',n:'Glow of Health',e:function(x){ x.sit('saves',3+Math.floor(x.c/10),'racial','Glow of Health','vs death, negative energy, poison and disease'); }},
  fheal:{g:'Vitality',n:'Fast healing (+1 spell point)',cost:1,e:function(x){ x.note('Fast healing '+(1+Math.floor(x.c/10))); }},
  other:{g:'Other',n:'Other (write it in)',rep:1,e:function(x,t){ x.note((t.name||'Trait')+(t.notes?': '+t.notes:'')); if(t.group) x.toggle(t.group); }}
};
/* every other trait from the wiki's Alteration talents: rules text, shown as a note on the form (a few also change the sheet) */
function shortRule(d){ var m=/^(.{20,170}?[.!?])(\s|$)/.exec(d||''); return m?m[1]:String(d||'').slice(0,160)+(String(d||'').length>160?'…':''); }
var TRAIT_FX={wanthrogiftofhands:function(x){ x.gift('hands'); },wanthrogiftofspeech:function(x){ x.gift('speech'); },
  waquanaquatictail:function(x,t){ x.mod('skill.swim',1+x.c5,'circumstance','Aquatic Tail'); if(t.legs){ x.setLand(5); x.noLegs(); x.swimTail(); } },
  welemenelementalmovement:function(x,t){ var e=t.p||'air'; x.note('Elemental Movement: '+({air:'Air',earth:'Earth',fire:'Fire',water:'Water'}[e]));
    if(e==='air'){ if(x.c>=5){ x.speed('fly',30); x.man('good'); } else x.note('Glide 30 ft. (good), no falling damage'); }
    if(e==='earth'){ x.speed('burrow',30); x.note('Tremorsense 20 ft.'); } if(e==='fire') x.setLand(40); if(e==='water'){ x.speed('swim',30); x.note('Breathes water'); } },
  welemenelementalempowerme:function(x,t){ x.note('Elemental Empowerment: the first hit each round deals +'+x.c+' '+({fire:'fire',cold:'cold',acid:'acid',elec:'electricity'}[t.p||'fire'])+' damage'); }};
TRAIT_FX.welemenelementalempowerme.quiet=1;
/* dice that grow by size steps (1d6 → 1d8 → 2d6 → 3d6…) and the 1 → 1d2 → 1d3 ladder */
function diceStep(base,steps){ return steps>0?scaleDice(base,SIZEK.indexOf('M'),steps):base; }
function ladder(steps){ var L0=['1','1d2','1d3','1d4','1d6','1d8','2d6','3d6','4d6','6d6','8d6']; return L0[Math.min(L0.length-1,steps)]; }
(function(){ var F={
  welemenburn:function(x){ x.note('Burn: '+diceStep('1d6',x.c5)+' fire with natural weapons, unarmed strikes or weapons (Reflex DC '+x.dc+' or catch fire)'); },
  wadaptiappealingvisage:function(x){ var v=2+Math.floor(x.c/4); x.mod('skill.diplo',v,'circumstance','Appealing Visage'); x.mod('skill.perform',v,'circumstance','Appealing Visage'); x.note('Appealing Visage: +'+v+' Diplomacy and Perform (and impressive displays); impressed creatures +2'); },
  wodiferinured:function(x){ x.sit('saves',2+Math.floor(x.c/4),'competence','Inured','vs sickened, nauseated and poison'); },
  wodifernauseatingspray:function(x){ x.note('Nauseating Spray: '+(15+5*x.c5)+'-ft. cone, Fort DC 10 + ½ HD + Con or sickened 1d6 rounds (nauseated with the extra spell point); 1/minute'); },
  wswarmsgaseousbody:function(x){ x.note('Gaseous Body (move action): fly '+(10+5*x.c5)+' ft. (perfect) replacing other movement; loses armor and natural armor; can’t attack, speak or cast with V/S/F'); },
  wswarmsswarm:function(x){ x.note('Swarm: Tiny swarm in a 10-ft. square, reach 0; '+Math.min(100,25+25*x.c5)+'% to ignore criticals and precision damage; casting in it needs a magic skill check DC '+(20+Math.floor(x.c/2))+'; swarm damage grows 1d6 per 5 CL'); },
  wtwistetwistlegs:function(x){ x.note('Twist Legs: Fort or one speed −'+(10+5*x.c5)+' ft. (minimum 5 ft.)'); },
  wtwistewrenchstomach:function(x){ x.note('Wrench Stomach: Fort or sickened while the shapeshift lasts, up to '+x.c+' rounds'); },
  waberraacidspit:function(x){ var d=Math.max(1,Math.floor(x.c/2)); x.note('Acid Spit: ranged touch, close range, '+d+'d6 acid, then +'+d+' a round for '+Math.max(1,Math.floor(x.c/2))+' rounds (a move action wipes it off)'); },
  waberragibbering:function(x){ x.note('Gibbering: creatures within 30 ft. take −'+(2+x.c5)+' on concentration'); },
  waberramucus:function(x){ x.note('Mucus: cloud radius '+(5+5*x.c5)+' ft. for '+x.c+' rounds; Fort DC 10 + ½ HD + Con or can’t breathe air for '+x.c+' rounds; 1d4 rounds between uses'); },
  waberraroperstrands:function(x){ x.note('Roper Strands: ranged touch, close range; '+ladder(x.c5)+' Str damage a round while attached (Fort DC 10 + ½ HD + Con negates); strand hardness '+x.c+', break/Escape Artist DC and AC '+(10+x.c)); },
  wfeybodwildempathy:function(x){ x.note('Wild Empathy: Diplomacy with animals +'+Math.floor(x.c/2)+' (1 minute; magical beasts Int 1–2 at −4)'); },
  wmuenstcheesebody:function(x){ x.dr(5+Math.floor(x.c/4),'slashing','Cheese Body'); },
  wmuenstsprayfondue:function(x){ x.note('Spray Fondue: 20-ft. cone, '+Math.max(1,Math.floor(x.c/2))+'d4 fire and entangled 1d6 rounds, Reflex DC '+x.dc+' half and not entangled; 1/minute'); },
  woutsidangelbody:function(x){ var v=1+x.c5; x.note('Angel Body aura (20 ft.): +'+v+' deflection AC and +'+v+' resistance on saves vs evil creatures'); x.sit('ac',v,'deflection','Angel Body','vs evil creatures'); x.sit('saves',v,'resistance','Angel Body','vs evil creatures'); },
  woutsidinevitablebody:function(x){ x.sit('fort',2+x.c5,'racial','Inevitable Body','except vs effects that also work on objects'); x.note('Inevitable Body: counts as a construct too'); },
  woutsidproteanbody:function(x){ x.sit('saves',2+x.c5,'racial','Protean Body','vs paralysis, entangled and stunned'); x.mod('skill.escape',Math.floor(x.c/2),'racial','Protean Body'); x.note('Protean Body: +'+Math.floor(x.c/2)+' on maneuver checks to escape a grapple or pin'); },
  wundeadblooddrain:function(x){ x.note(x.c>=10?'Blood Drain: '+diceStep('1d2',Math.floor((x.c-10)/5))+' Constitution':'Blood Drain: needs CL 10'); },
  wundeadfearaura:function(x){ x.note(x.c>=10?'Fear Aura: 30 ft., Will DC 10 + ½ HD + Cha or shaken':'Fear Aura: needs CL 10'); },
  wundeadincorporeal:function(x){ x.note(x.c>=15?'Incorporeal (+1 spell point)':'Incorporeal: needs CL 15'); },
  wanimalsprint:function(x){ x.note('Sprint: once a minute, one speed +'+(10+5*Math.floor(x.c/2))+' ft. for a round (free action)'); },
  wanimalstickytongue:function(x){ x.note('Sticky Tongue: 10 ft. (or '+(15+5*x.c5)+' ft. and a grab attack for a spell point), lifts '+(10*x.c)+' lb., steal/disarm, Sleight of Hand'); },
  waquanaquatictail:function(x,t){ x.mod('skill.swim',1+x.c5,'circumstance','Aquatic Tail'); x.note('Aquatic Tail riptide: '+(10+5*Math.floor(x.c/2))+'-ft. cone, '+(2+x.c5)+'d6 nonlethal, pushed '+(10+5*x.c5)+' ft. (Reflex DC '+(x.dc+1+x.c5)+' negates); 1d4 rounds between uses'); if(t.legs){ x.setLand(5); x.noLegs(); x.swimTail(); } },
  waquanshock:function(x){ x.note('Shock: melee touch, '+(1+Math.ceil(x.c/2))+'d8 electricity (in water a 10-ft. burst, Fort half)'); },
  wdragonaffinityfortreasur:function(x){ x.mod('skill.appr',Math.floor(x.c/2),'untyped','Affinity for Treasure'); x.note('Affinity for Treasure: scent for precious metals and gems'); },
  welemenairmastery:function(x){ x.note('Air Mastery: airborne creatures take −'+(1+Math.floor(x.c/10))+' to hit and damage it'); },
  welemenearthmastery:function(x){ var v=1+Math.floor(x.c/10); x.sit('atk',v,'untyped','Earth Mastery','both on the ground'); x.sit('dmg',v,'untyped','Earth Mastery','both on the ground'); },
  welemenwatermastery:function(x){ var v=1+Math.floor(x.c/10); x.sit('atk',v,'untyped','Water Mastery','both touching water'); x.sit('dmg',v,'untyped','Water Mastery','both touching water'); },
  welemenwhirlwind:function(x){ x.note('Whirlwind/vortex: at will, Reflex DC '+x.dc+', up to '+x.c5+' size categories taller than the target'); },
  worbbeam:function(x){ x.note('Beam: ranged touch, '+(30+30*Math.floor(x.c/10))+' ft., '+(1+Math.floor(x.c/3))+'d6 untyped (ignores DR); charged (spell point): 100-ft. line, '+Math.max(1,Math.floor(x.c/2))+'d6'); },
  wplantpollen:function(x){ x.note('Pollen (swift): radius '+(5+5*Math.floor(x.c/10))+' ft., Fort DC '+x.dc+' or staggered a round'); },
  wplantsporepod:function(x){ x.note('Sporepod: splash, 20-ft. increment; confused 1+1d6 rounds within '+(10+5*x.c5)+' ft. (Will DC '+x.dc+' partial); 1/minute'); },
  wplantthornspray:function(x){ x.note('Thorn Spray: '+Math.max(1,Math.floor(x.c/2))+'d4 piercing, 30-ft. cone or 15-ft. burst, Reflex DC '+x.dc+' half; failing gives −'+(2+x.c5)+' on Reflex and Dex skills; 1d4 rounds between uses'); },
  wserpenswallowwhole:function(x){ x.note('Swallow Whole: 1d6 bludgeoning + '+Math.floor(x.c/3)+'d6 acid; one size smaller (own size, and +'+(1+Math.floor(x.c/3))+' on those grapples, if taken twice)'); },
  wmorphishapeweapon:function(x,t){ x.note('Shape Weapon'+(t.p?' ('+t.p+')':'')+': a weapon limb, +'+Math.min(5,Math.floor(x.c/4))+' enhancement, can’t be disarmed, hardness '+x.c); },
  wextremaltitudeimmunity:function(x){ x.note('Altitude Immunity: altitude zone '+(1+Math.floor(x.c/10))+' lower'); },
  wsubterarmorshredder:function(x,t){ x.note('Armor Shredder'+(t.p?' ('+t.p+')':'')+': free sunder on a hit'+' (ignores hardness '+x.c+' with the extra spell point)'); },
  wpricklrazorclaws:function(x,t){ x.note('Razor Claws'+(t.p?' ('+t.p+')':'')+': '+(1+x.c5)+' bleed'); },
  wcosmicshadowblend:function(x){ x.note(x.c>=5?'Shadow Blend: 20% concealment except in bright light':'Shadow Blend: needs CL 5'); },
  wcosmicspiritualtouch:function(x){ x.note(x.c>=6?'Spiritual Touch: weapons and natural weapons are ghost touch':'Spiritual Touch: needs CL 6'); },
  wcosmicethereal:function(x){ x.note(x.c>=15?'Ethereal (+1 spell point)':'Ethereal: needs CL 15'); },
  wmuenstholey:function(x,t){ x.note(x.c>=11?'Holey: weapons gain '+(t.p||'holy'):'Holey: needs CL 11'); }
};
Object.keys(F).forEach(function(k){ TRAIT_FX[k]=F[k]; TRAIT_FX[k].quiet=1; }); })(); TRAIT_FX.welemenelementalmovement.quiet=1;
(function(){ var L=libData('traitLib',{});
  Object.keys(L).forEach(function(k){ var t=L[k], s0=STRAIT[k]; if(s0){ s0.d=t.d; if(t.rep) s0.rep=1; return; }
    STRAIT[k]={g:t.g,n:t.n+(t.cost?' (+1 spell point)':''),d:t.d,rep:t.rep?1:0,cost:t.cost||0,e:function(x,tt){ var c0=choiceLabel(STRAIT[k],tt); if(!TRAIT_FX[k]||!TRAIT_FX[k].quiet) x.note(t.n+(c0?' ('+c0+')':'')+': '+shortRule(t.d)); if(TRAIT_FX[k]) TRAIT_FX[k](x,tt||{}); }}; });
  /* traits where the rules say to choose something: p = the choice (an option list, a natural attack, or a name you type), chk = a yes/no option */
  var CH={welemenelementalmovement:{p:'element'},welemenelementalempowerme:{p:'energy4'},head:{p:'head'},wmuenstholey:{p:'holy'},wmorphiamorphousweaponry:{p:'wfeat'},
    lunge:{p:'natatk'},wbestiatrip:{p:'natatk'},wbullypowerfulcharge:{p:'natatk'},wbullypushpull:{p:'natatk'},wtentacgrab:{p:'natatk'},woutsiddaemonbody:{p:'natatk'},wsubterarmorshredder:{p:'natatk'},wpricklrazorclaws:{p:'natatk'},pclaws:{p:'natatk'},
    wmorphigraftweapon:{p:'text',pl:'Which limb and weapon'},wmorphishapeweapon:{p:'text',pl:'Which limb'},parms:{p:'text',pl:'Which pair of limbs'},wadaptiassimilatetool:{p:'text',pl:'Body part and tool'},
    waquanaquatictail:{chk:'The tail replaces the legs (land 5 ft., swim 30 ft. or +15, can’t be tripped)'},stail:{chk:'The tail replaces the legs (land −10 ft., can’t be tripped)'}};
  Object.keys(CH).forEach(function(k){ if(STRAIT[k]) Object.assign(STRAIT[k],CH[k]); }); })();
function choiceLabel(d,t){ if(!d||!t||!d.p||!t.p) return ''; var o=STRAIT_P[d.p]; if(o){ var h=o.filter(function(x){ return x[0]===t.p; })[0]; return h?h[1]:t.p; } return String(t.p); }
var STRAIT_P={energy4:[['fire','Fire'],['cold','Cold'],['acid','Acid'],['elec','Electricity']],element:[['air','Air'],['earth','Earth'],['fire','Fire'],['water','Water']],
  head:[['skills','+1 on all skill checks'],['twf','One- or two-handed weapon counts as light for two-weapon fighting'],['flank','Can’t be flanked'],['ench','+2 on saves vs enchantment, second save a round later']],
  holy:[['holy','Holy'],['unholy','Unholy']],wfeat:[['','Damage types only'],['brace','Brace'],['deadly','Deadly'],['disarm','Disarm'],['distracting','Distracting'],['nonlethal','Nonlethal'],['reach','Reach'],['sunder','Sunder'],['trip','Trip']],steps:[['-4','Shrink 4 steps'],['-3','Shrink 3'],['-2','Shrink 2'],['-1','Shrink 1 (e.g. Medium → Small)'],['1','Grow 1 (e.g. Medium → Large)'],['2','Grow 2'],['3','Grow 3']],energy:ENERGY,bypass:[['bludgeoning','bludgeoning'],['slashing','slashing'],['silver','silver (CL 10)'],['magic','magic (CL 10)']]};
function hasAlteration(c0){ c0=c0||ch; return (c0.levels||[]).concat([{picks:c0.extraPicks||[]}]).some(function(l){ return (l.picks||[]).some(function(p){ return /^alteration$/i.test(String(p.sphere||'').trim()); }); })||Object.keys(c0.classes||{}).some(function(id){ return /shifter/i.test((c0.classes[id]||{}).name||''); }); }
function isShifter(c0){ c0=c0||ch; return Object.keys(c0.classes||{}).some(function(id){ return /shifter/i.test((c0.classes[id]||{}).name||''); }); }
function shapeForm(c0){ c0=c0||ch; var S=c0&&c0.shape; if(!S) return null; return (c0.forms||[]).filter(function(f){ return f.id===S.form; })[0]||null; }
/* Alteration caster level: your caster level plus Alteration-only modifiers, unless you write your own */
function shapeCL(c0,D0){ var o=String((c0.shapeOpt||{}).cl||'').trim(); if(o){ var v=evalF(o,D0.V); if(!isNaN(v)) return Math.max(0,Math.floor(v)); }
  /* Shifter: "uses her class level as her caster level for this sphere" comes in as a class preset modifier on cl.sphere.alteration (presetMods) */
  return Math.max(0,D0.clEff+stackLines(modsFor(c0,['cl.sphere.alteration'],D0.V))); }
function shapeLimit(c0,acl){ return 1+Math.floor(acl/5)+n0((c0.shapeOpt||{}).extra); }
/* the character as they are in the form: same person, new body */
function shapeView(c0,f,acl,D0){
  var T=TF[f.tf]||TF.blank, c5=Math.floor(acl/5), hybrid=f.tf==='anthro'&&!!f.hybrid, keepOwn=!!T.blank||hybrid;
  var bIdx=Math.max(0,SIZEK.indexOf(c0.size||'M')), mIdx=SIZEK.indexOf('M');
  var meld=f.meld==='1'?true:f.meld==='0'?false:!!T.meld;
  var info={name:f.name||T.n,tf:T.n,acl:acl,meld:meld,hands:T.hands!==undefined?!!T.hands:!!T.blank,speech:T.speech!==undefined?!!T.speech:!!T.blank,notes:[],cost:0,used:0,limit:shapeLimit(c0,acl),sizeSteps:0,warn:[]};
  var mods=(c0.mods||[]).slice(), weapons=(c0.weapons||[]).filter(function(w){ var nat=w.kind==='nat1'||w.kind==='nat2'; return keepOwn||!nat||w.keepShape; }), dr=(c0.dr||[]).slice(), groups=(c0.groups||[]).map(function(g){ return Object.assign({},g); });
  var move=keepOwn?Object.assign({},c0.move||{}):{flyMan:'average'}, land=keepOwn?n0(c0.baseSpeed,30):(T.land?T.land(acl,c5):30), legs=keepOwn?null:T.legs, carryX=1, formW=[], k=0;
  if(!keepOwn&&T.mv) Object.keys(T.mv).forEach(function(m){ var v=T.mv[m](acl,c5); if(v>0) move[m]=v; });
  if(!keepOwn&&T.man&&move.fly) move.flyMan=T.man(acl);
  var src='Form: '+(f.name||T.n);
  function dice(d){ return bIdx===mIdx?d:scaleDice(d,mIdx,bIdx-mIdx); }
  /* an attack you keep in every form (a bestial trait) takes the place of the form's attack of the same name: one bite per head */
  function anm(n){ return String(n||'').toLowerCase().replace(/^\s*\d+\s*/,'').replace(/\(.*?\)/g,'').trim().replace(/s$/,''); }
  info.replaced={}; info.fx=[];
  /* the form's DCs come from the character being shaped (D0, c0: this derive), not the last one drawn */
  var adc=10+Math.floor(acl/2), DX=D0||D, cX=D0?c0:ch; try{ if(DX&&DX.dc!=null) adc=DX.dc+stackLines(modsFor(cX,['dc.sphere.alteration'],DX.V))+Math.floor(acl/2)-Math.floor(n0(DX.clEff)/2); }catch(e){}
  var x={c:acl,c5:c5,dc:adc,hd:(c0.levels||[]).length,
    atk:function(n,cnt,d,kind,extra){ var own=weapons.filter(function(w){ return anm(w.name)===anm(n); })[0]; if(own){ var nt=n+': your own '+(own.name||n)+' takes the place of the form’s.'; info.replaced[own.id]=1; if(info.notes.indexOf(nt)<0) info.notes.push(nt); return; } formW.push({id:'sf'+(k++),name:(cnt>1?cnt+' ':'')+n,count:cnt,kind:kind,hand:'main',base:'bab',abil:'str',dmgAbil:'str',mult:1,dice:dice(d),dtype:'',crit:'×2',range:'',enh:0,mw:false,atk:'',dmg:'',notes:extra||'',_form:true}); },
    rock:function(){ formW.push({id:'sf'+(k++),name:'Rock',kind:'ranged',hand:'main',base:'bab',abil:'dex',dmgAbil:'str',mult:1.5,dice:dice('2d6'),dtype:'B',crit:'×2',range:(20+10*Math.floor(acl/2))+' ft.',enh:0,mw:false,atk:'',dmg:'',notes:'Rock throwing',_form:true}); },
    note:function(t){ info.notes.push(t); },
    mod:function(tg,v,type,s){ if(v&&!x.base) info.fx.push((TNAME[tg]||tg.replace(/^skill\./,''))+' '+sgn(v)+(type&&type!=='untyped'?' '+type:'')); if(v) mods.push({id:'sfm'+(k++),src:s||src,target:tg,val:String(v),type:type||'untyped',when:'always',group:''}); },
    sit:function(tg,v,type,s,note){ mods.push({id:'sfm'+(k++),src:s,target:tg,val:String(v),type:type||'untyped',when:'sit',group:'',note:note||''}); },
    dr:function(v,bp,s){ info.fx.push('DR '+v+'/'+bp); dr.push({src:s,val:String(v),bypass:bp,group:''}); },
    speed:function(m,v){ if(m==='land') land=Math.max(land,v); else move[m]=Math.max(n0(move[m]),v); },
    setLand:function(v){ land=v; },
    landMinus:function(v){ land=Math.max(5,land-v); },
    noLegs:function(){ legs=0; },
    swimTail:function(){ move.swim=n0(move.swim)?n0(move.swim)+15:30; },
    man:function(m){ move.flyMan=m; },
    manUp:function(n){ var L0=['clumsy','poor','average','good','perfect'], i=L0.indexOf(move.flyMan||'average'); move.flyMan=L0[Math.min(4,i+n)]; },
    addLegs:function(n,ifNone){ if(legs==null){ if(n) info.notes.push('Extra pair of legs (+4 CMD vs trip)'); return; } if(ifNone){ if(!legs) legs=ifNone; return; } if(!legs&&!land) land=20; legs+=n; },
    carry:function(m){ carryX*=m; },
    bigger:function(name){ var q=String(name||'').toLowerCase(); var hit=formW.concat(weapons).filter(function(w){ return (w.kind==='nat1'||w.kind==='nat2')&&(!q||String(w.name||'').toLowerCase().indexOf(q)>=0); })[0]; if(!hit){ info.warn.push('Powerful Claws: no natural attack matches “'+name+'”.'); return; } var i=weapons.indexOf(hit); if(i>=0){ hit=Object.assign({},hit); weapons[i]=hit; } hit.dice=scaleDice(hit.dice||'',bIdx,1); hit.notes=((hit.notes||'')+' (Powerful Claws)').trim(); },
    resize:function(st){ var lim=1+c5, s2=Math.max(-lim,Math.min(lim,st)); if(s2!==st) info.warn.push('Size Change: up to '+lim+' step'+(lim===1?'':'s')+' at CL '+acl+'.'); var cur=bIdx+n0(info.sizeSteps), lo=acl>=10?SIZEK.indexOf('D'):SIZEK.indexOf('T'), hi=acl>=10?SIZEK.indexOf('H'):SIZEK.indexOf('L'); var to=Math.max(lo,Math.min(hi,cur+s2)); if(to!==cur+s2) info.warn.push('Size Change: '+SIZES[SIZEK[lo]][0]+' to '+SIZES[SIZEK[hi]][0]+' only'+(acl<10?' until CL 10':'')+'.'); info.sizeSteps+=to-cur; },
    toggle:function(id){ groups.forEach(function(g){ if(g.id===id) g.on=true; }); },
    gift:function(k){ info[k]=true; }
  };
  if(f.tf==='elemental'&&f.noArms){ info.hands=false; }
  x.base=true;
  if(!keepOwn){ (f.tf==='elemental'&&f.noArms?[]:(T.atk||[])).forEach(function(a){ x.atk(a[0],a[1],a[2],a[3],a[4]); }); if(T.na){ info.na=T.na(acl,c5); x.mod('ac',info.na,'natural armor',src+' natural armor'); } if(T.dodge){ info.dodge=T.dodge(acl,c5); x.mod('ac',info.dodge,'dodge',src); } }
  x.base=false;
  if(f.tf==='vermin'&&f.legs8) legs=8;
  if(!keepOwn&&TF_PK[f.tf]){ TF_PK[f.tf].fx(x,f); if(TF_PK[f.tf].xsp&&f.xsp) info.cost+=1; }
  if(T.spec&&!keepOwn) T.spec(acl,c5).forEach(x.note); else if(hybrid&&T.spec) T.spec(acl,c5).forEach(x.note);
  (f.traits||[]).forEach(function(t){ var d=STRAIT[t.k]; if(!d) return; if(!t.free) info.used++; info.cost+=d.cost||0; d.e(x,t); });
  if(f.group) x.toggle(f.group);
  if(info.used>info.limit) info.warn.push(info.used+' traits but only '+info.limit+' allowed at CL '+acl+' (tick “doesn’t count” for bestial traits and the like).');
  if(info.sizeSteps){ var st=info.sizeSteps; mods.push({id:'sfz',src:'Size Change',target:'size',val:String(st),type:'size',when:'always',group:''});
    mods.push({id:'sfzs',src:'Size Change',target:'str',val:String(2*st),type:'size',when:'always',group:''}); mods.push({id:'sfzd',src:'Size Change',target:'dex',val:String(-2*st),type:'size',when:'always',group:''}); }
  if(legs!=null){ if(legs===0) info.notes.push('No legs: can’t be tripped'); else if(legs>2) mods.push({id:'sfl',src:'Extra legs',target:'cmd',val:String(4*(legs/2-1)),type:'untyped',when:'sit',group:'',note:'vs trip'}); }
  if(!info.speech) info.notes.push('Can’t speak or give verbal components (Gift of Speech fixes this)');
  info.legs=legs; info.attacks=formW; info.land=land; info.move=move;
  var out=Object.assign({},c0,{mods:mods,weapons:weapons.concat(formW),dr:dr,groups:groups,move:move,baseSpeed:land,carry:Object.assign({},c0.carry||{},{mult:n0((c0.carry||{}).mult,1)*carryX})});
  if(legs!=null) out.quadruped=legs>=4||!!T.quad;
  if(meld){ out.armor={name:'',bonus:0,enh:0,maxDex:99,acp:0,type:'none',asf:0,mw:false,wt:0,mat:''}; out.shield={name:'',bonus:0,enh:0,acp:0,maxDex:99,mw:false,asf:0,wt:0,mat:'',tower:false}; }
  return {c:out,info:info};
}
function derive(ch){
  TOFF=tempOffNames(ch); TON=TOFF.length?tempOnNames(ch):[]; PERSX=persState(ch);
  var D0=deriveCore(ch,null), c=possActive(ch)?possHost(ch):null;
  if(!c){ var f=shapeForm(ch); if(!f) return D0; var acl=shapeCL(ch,D0), sv=shapeView(ch,f,acl,D0), D1=deriveCore(sv.c,null); D1.form=sv.info; D1.formW=sv.info.attacks; D1.ownHpMax=D0.hpMax; return D1; }
  var W=D0.wLvl||D0.lvl, hmods=(c.mods||[]).filter(function(m){ return m.on!==false&&hostModOk(c,m,W); }), hc=Object.assign({},c,{mods:hmods});
  var H=compStats(hc,D0.V,{bab:D0.bab}); H.c=H.view?Object.assign({},H.view,{id:c.id}):c; H.mods=hmods;
  var D1=deriveCore(possView(ch,H),H); D1.host=H; D1.ownHpMax=D0.hpMax; return D1;
}
function deriveCore(ch,H){
  var D={bd:{},sit:{},warn:[]}, R=ch.rules||{}, cc=classCounts(ch), L=(ch.levels||[]).length;
  D.lvl=L; D.cc=cc;
  /* progressions */
  var bab=0, base={fort:0,ref:0,will:0}, castLv=0, cl=0, talents=0, hpRolls=0, skillPts=0, cs={}, talLines=[], utilT=0, utilLines=[];
  Object.keys(cc).forEach(function(id){ var k=ch.classes[id]; if(!k) return; var n=cc[id];
    bab+=babFor(PERSX.tropes.hero&&/troubadour/i.test(k.name||'')?'full':k.bab,n); /* Hero trope: Troubadour levels give full BAB */
    ['fort','ref','will'].forEach(function(s){ var g=(k.good||[]).indexOf(s)>=0; base[s]+=k.prestige?(g?Math.floor((n+1)/2):Math.floor((n+1)/3)):(g?2+Math.floor(n/2):Math.floor(n/3)); });
    if(k.cast==='adv'||k.cast==='advcl'){ var b0=advBase(ch,cc), nb=b0?cc[b0]:0, kb=b0&&ch.classes[b0];
      if(k.cast==='advcl') cl+=n; else { castLv+=n; cl+=kb?clFor(kb.cast,nb+n)-clFor(kb.cast,nb):0; }
      if(k.cast==='adv'&&kb){ var kx={cast:kb.cast,martial:'none',skill:'none',talents:kb.talents,util:kb.util,utilx:''}, dt=classTalents(kx,nb+n)-classTalents(kx,nb); if(dt){ talents+=dt; talLines.push({src:k.name+' '+n+' (as '+kb.name+')',v:dt,type:'base'}); } }
    }
    else if(k.cast&&k.cast!=='none'){ castLv+=n; cl+=clFor(PERSX.tropes.mentor&&/troubadour/i.test(k.name||'')?'high':k.cast,n); } /* Mentor trope: full caster level */
    var ct=classTalentSplit(k,n); talents+=ct.any; utilT+=ct.util; if(ct.any){ var bx=n0(k.bonusTalents)+talxFor(k,n); talLines.push({src:k.name+' '+n+(bx?' (incl. '+bx+' bonus)':''),v:ct.any,type:'base'}); }
    if(ct.util) utilLines.push({src:k.name+' '+n,v:ct.util,type:'base'});
    (k.classSkills||[]).forEach(function(s){ cs[s]=1; });
  });
  /* class skills: a trade tradition replaces every class's list with its own */
  var TT=(ch.traditions||{}).trade||{}, csFrom={}, cs4={};
  if(tradOn(ch,'trade')&&TT.replace!==false){ cs={}; TRADE_AUTO.forEach(function(s){ cs[s]=1; csFrom[s]='Trade tradition (automatic)'; }); (TT.skills||[]).forEach(function(s){ cs[s]=1; csFrom[s]='Trade tradition'; }); D.tradeSkills=true;
    /* (trade) talents: an overlapping class skill you don't swap out gives +4 instead of +3 (Vocation sphere, "Trade Talents") */
    (TT.plus4||[]).forEach(function(s){ if(cs[s]){ cs4[s]=1; csFrom[s]+=' (overlap, +4)'; } }); }
  else Object.keys(cs).forEach(function(s){ csFrom[s]='Class'; });
  Object.keys(ch.skillClass||{}).forEach(function(s){ if(ch.skillClass[s]){ cs[s]=1; if(!csFrom[s]) csFrom[s]='Trait or feat'; } });
  D.csFrom=csFrom; D.cs4=cs4;
  /* traditions: drawbacks buy boons (2 each); the rest give bonus spell points; sphere-specific drawbacks give a magic talent each */
  var TC=(ch.traditions||{}).casting||{}, castT=tradOn(ch,'casting');
  var genD=castT?(TC.drawbacks||[]).filter(function(d){return d.kind!=='sphere';}).reduce(function(s2,d){ return s2+Math.max(1,n0(d.weight,1)); },0):0;
  /* sphere drawbacks: a bonus talent once you have that sphere (blank sphere: counted, as old saves had them). Magic ones are usually
     part of a casting tradition, but a caster can also take one when gaining the sphere, so they count either way. */
  var OWN=ownedSpheres(ch), dbOn=function(d){ var k=sphKey(d.sphere); return !k||!!OWN[k]; };
  var sphD=(TC.drawbacks||[]).filter(function(d){return d.kind==='sphere'&&dbOn(d);}).reduce(function(s2,d){ return s2+Math.max(1,n0(d.weight,1)); },0), nBoon=castT?(TC.boons||[]).length:0;
  D.trad={genD:genD,sphD:sphD,boons:nBoon,left:Math.max(0,genD-2*nBoon),short:Math.max(0,2*nBoon-genD)};
  D.trad.sp=drawbackSP(D.trad.left,castLv);
  /* "All characters gain two bonus magic talents the first time they gain a level in a class with the casting class feature."
     A casting tradition (or a casting class) brings them; a unified tradition lists them among its own talents instead.
     Talents a tradition gives are free, so they count on neither side. */
  var uni=(ch.traditions||{}).mode==='unified';
  D.trad.bonus2=!uni&&(castLv>0||castT)?2:0;
  if(D.trad.bonus2) talLines.push({src:'Bonus magic talents (casting)',v:2,type:'base'});
  if(sphD) talLines.push({src:'Sphere-specific drawbacks',v:sphD,type:'base'});
  talents+=D.trad.bonus2+sphD;
  /* trade tradition and multiclassing: each class after the first gives one Vocation trade talent instead of its class skills */
  D.tradeMC=tradeMulti(ch); if(D.tradeMC.extra.length){ talLines.push({src:'Trade talents for new classes ('+D.tradeMC.extra.map(function(k){ return k.name||'class'; }).join(', ')+')',v:D.tradeMC.extra.length,type:'base'}); talents+=D.tradeMC.extra.length; }
  /* combat and skill sphere drawbacks: a bonus talent (or more) in their sphere, no tradition needed */
  ['combat','skill'].forEach(function(tk){ var n=(ch.sphDrawbacks||[]).filter(function(d){ return (d.tk||'combat')===tk&&dbOn(d); }).reduce(function(a,d){ return a+Math.max(1,n0(d.weight,1)); },0);
    if(n){ talLines.push({src:(tk==='combat'?'Combat':'Skill')+' sphere drawbacks',v:n,type:'base'}); talents+=n; } });
  /* Extra Magic / Combat / Skill Talent feats: one talent each, "Times taken" counts (2026-11-08) */
  D.xtal=0; xtalFeats(ch).forEach(function(x){ talLines.push({src:x.name+(x.n>1?' ×'+x.n:'')+' (feat)',v:x.n,type:'base'}); talents+=x.n; D.xtal+=x.n; });
  D.bd.talents={lines:talLines.map(function(l){ l.counts=true; return l; }),total:talents,label:'Talents you get (any kind)'};
  D.utilExpected=utilT; D.bd.util={lines:utilLines.map(function(l){ l.counts=true; return l; }),total:utilT,label:'[Utility] talents you get'};
  D.bab=bab; D.base=base; D.castLv=castLv; D.cls=cs; D.talentsExpected=talents;
  D.featsExpected=Math.ceil(L/2)+n0(ch.bonusFeats);
  /* abilities: formulas see base modifiers */
  D.wLvlAuto=Object.keys(cc).reduce(function(s,id){ return s+(/wraith/i.test((ch.classes[id]||{}).name||'')?cc[id]:0); },0);
  var V={lvl:L,hd:L,bab:bab,cl:cl,msb:castLv,basespeed:n0(ch.baseSpeed,30),wlvl:D.wLvlAuto||L};
  Object.keys(D.cc||{}).forEach(function(id){ var k='lvl.'+String(((ch.classes||{})[id]||{}).name||'').toLowerCase().replace(/[^a-z0-9]+/g,''); if(k!=='lvl.') V[k]=(V[k]||0)+D.cc[id]; }); /* lvl.armiger, lvl.bravo… */
  var inc={}; (ch.levels||[]).forEach(function(l){ if(l.inc) inc[l.inc]=(inc[l.inc]||0)+1; });
  AB.forEach(function(a){ V[a]=amod(n0(ch.abil[a],10)+n0((ch.racial||{})[a])); });
  D.score={}; D.mod={};
  AB.forEach(function(a){
    var hostA=H&&(a==='str'||a==='dex'||a==='con'), hv=hostA?(typeof H.score[a]==='number'?H.score[a]:10):0;
    var lines=hostA?[{src:'Host body: '+(H.c.name||'host')+(typeof H.score[a]==='number'?'':' (no score: counts as 10)'),v:hv,type:'base'}]:[{src:'Base score',v:n0(ch.abil[a],10),type:'base'}];
    if(!hostA&&n0(ch.racial[a])) lines.push({src:'Racial',v:n0(ch.racial[a]),type:'racial'});
    if(!hostA&&inc[a]) lines.push({src:'Level increases',v:inc[a],type:'base'});
    var ms=modsFor(ch,[a],V); var t=stackLines(ms);
    var dmg=n0((ch.abilDmg||{})[a]), drn=n0((ch.abilDrain||{})[a]); var lines2=lines.concat(ms); if(drn) lines2.push({src:'Drain',v:-drn,type:'untyped',counts:true});
    lines.forEach(function(l){ l.counts=true; });
    var sc=hostA?hv+t:n0(ch.abil[a],10)+n0(ch.racial[a])+(inc[a]||0)+t-drn;
    var zc=condExtra(ch,'zero').filter(function(x){ return x[1].indexOf(a)>=0; })[0]; if(zc&&sc!==0){ lines2.push({src:zc[0]+': counts as 0',v:-sc,type:'untyped',counts:true,cond:true}); sc=0; }
    if(!hostA&&(ch.noAb||{})[a]){ sc=10; dmg=0; lines2=[{src:'No score (—): no modifier',v:10,type:'base',counts:true}]; }
    D.score[a]=sc; D.mod[a]=amod(sc)-Math.floor(dmg/2); D.dmgPen=D.dmgPen||{}; D.dmgPen[a]=Math.floor(dmg/2); D.bd[a]={lines:lines2,total:sc,label:ABN[a],note:dmg?'Ability damage '+dmg+': '+sgn(-Math.floor(dmg/2))+' on the modifier (not the score).':''};
  });
  AB.forEach(function(a){ V[a]=D.mod[a]; });
  V.castmod=D.cam=ch.castAbil==='highest'?Math.max(D.mod.int,D.mod.wis,D.mod.cha):D.mod[ch.castAbil||'wis'];
  /* practitioner modifier: with more than one (ch.pracMore, from more practitioner classes), the highest (Using Spheres of Might) */
  var pmAll=[ch.pracAbil||'wis'].concat((ch.pracMore||[]).filter(function(a){ return AB.indexOf(a)>=0&&a!==(ch.pracAbil||'wis'); }));
  D.pmAb=pmAll.reduce(function(b0,a){ return D.mod[a]>D.mod[b0]?a:b0; },pmAll[0]); D.pmAll=pmAll;
  V.pm=D.pm=D.mod[D.pmAb];
  V.om=D.om=ch.opAbil&&D.mod[ch.opAbil]!=null?D.mod[ch.opAbil]:Math.max(D.mod.int,D.mod.wis,D.mod.cha); /* operative modifier */
  var mental=Math.max(D.mod.int,D.mod.wis,D.mod.cha);
  function tot(key,label,baseLines,targets,extra){ var ms=modsFor(ch,targets,V).concat(extra||[]); var all=baseLines.map(function(l){ l.counts=true; return l; }); var t=stackLines(ms); var b=all.reduce(function(s,l){return s+l.v;},0); D.bd[key]={lines:all.concat(ms),total:b+t,label:label}; var st=sitFor(ch,targets,V); if(st.length) D.sit[key]=st; return b+t; }
  /* spheres first (other formulas can use them) */
  D.cl=tot('cl','Caster level',[{src:'Casting classes',v:cl,type:'base'}],['cl']);
  /* "A caster level of 0 is treated as if it were 1 when determining a caster's capabilities." */
  D.clEff=castLv>0?Math.max(1,D.cl):D.cl; V.cl=D.clEff;
  D.msb=tot('msb','Magic skill bonus',[{src:'Casting class levels',v:castLv,type:'base'}],['msb']); V.msb=D.msb;
  D.msd=tot('msd','Magic skill defense',[{src:'11 + MSB',v:11+D.msb,type:'base'}],['msd']);
  D.conc=tot('conc','Concentration',R.divCast?[{src:'Caster level',v:D.cl,type:'base'},{src:'Wis (divided casting scores)',v:D.mod.wis,type:'base'}]:[{src:'MSB',v:D.msb,type:'base'},{src:'Casting modifier',v:D.cam,type:'base'}],['conc']);
  D.dcAbil=R.divCast?mental:D.cam;
  D.dc=tot('dc','Magic DC',[{src:'10 + ½ caster level',v:10+Math.floor(D.cl/2),type:'base'},{src:R.divCast?'Highest mental (divided casting scores)':'Casting modifier',v:D.dcAbil,type:'base'}],chain('dc.magic'));
  D.mdc=tot('mdc','Martial DC',[{src:'10 + ½ BAB',v:10+Math.floor(bab/2),type:'base'},{src:'Practitioner modifier'+(D.pmAll.length>1?' ('+ABS[D.pmAb]+', the highest of '+D.pmAll.map(function(a){ return ABS[a]; }).join(', ')+')':''),v:D.pm,type:'base'}],chain('dc.martial'));
  var spT=[]; if(castT&&D.trad.sp) spT.push({src:'Tradition: '+plural(D.trad.left,'unspent drawback'),v:D.trad.sp,type:'base'});
  if(castT&&TC.sp){ var xs=evalF(TC.sp,V); if(!isNaN(xs)&&xs) spT.push({src:'Tradition: extra spell points',v:xs,type:'base'}); }
  D.spMax=castLv||(ch.mods||[]).some(function(m){return m.target==='sp';})?tot('sp','Spell points',[{src:'Casting class levels',v:castLv,type:'base'},{src:R.divCast?'Int (divided casting scores)':'Casting modifier',v:R.divCast?D.mod.int:D.cam,type:'base'}].concat(castLv?spT:[]),['sp']):0;
  if(castLv>0&&D.spMax<1){ D.spMax=1; D.bd.sp.total=1; D.bd.sp.lines.push({src:'Minimum 1',v:0,type:'base',counts:true}); }
  V.dc=D.dc; V.mdc=D.mdc; V.spmax=D.spMax; V.close=25+5*Math.floor(V.cl/2); V.medium=100+10*V.cl; V.long=400+40*V.cl; V.durcl=V.cl+(R.divCast?Math.max(0,D.mod.wis):0);
  V.castlv=castLv; V.conc=D.conc; V.chd=1; D.V=V; /* chd is a companion's Hit Dice; 1 here so formulas preview */
  /* hit points */
  var fcbHp=(ch.levels||[]).filter(function(l){return l.fcb==='hp';}).length;
  var hpm=R.hpMethod||'rolled', hpFrac=(ch.levels||[]).reduce(function(s,l,i){ return s+levelHP(ch,l,i); },0), rolled=Math.floor(hpFrac);
  var hpA=ch.hpAb||'con', hpM=hpA==='none'?0:D.mod[hpA];
  var conHp=(ch.levels||[]).reduce(function(s,l,i){ return s+Math.max(hpM,1-Math.floor(levelHP(ch,l,i))); },0);
  D.hpMax=tot('hp','Hit points',[{src:'Hit dice'+(hpm!=='rolled'?' ('+(HPM.filter(function(x){return x[0]===hpm;})[0]||['',hpm])[1].toLowerCase()+')':''),v:rolled,type:'base',note:hpm},{src:(hpA==='none'?'No ability':ABS[hpA])+' × '+L+(conHp!==hpM*L?' (at least 1 hp per Hit Die)':''),v:conHp,type:'base'}].concat(fcbHp?[{src:'Favored class',v:fcbHp,type:'base'}]:[]).concat(n0(ch.negLevels)?[{src:'Negative levels',v:-5*n0(ch.negLevels),type:'base'}]:[]),['hp']);
  if(H) D.hpMax=tot('hp','Hit points',[{src:'Host body: '+(H.c.name||'host'),v:H.hpMax,type:'base'}],['hp']);
  if(D.hpMax<1&&L) D.hpMax=1;
  /* armor and AC */
  /* size: base plus any size steps from buffs (Enlarge Person = +1) */
  var bIdx=Math.max(0,SIZEK.indexOf(ch.size||'M')), szM=modsFor(ch,['size'],V), szS=sizeSteps(szM), cIdx=Math.max(0,Math.min(8,bIdx+szS));
  D.size=SIZEK[cIdx]; D.sizeSteps=cIdx-bIdx; D.bd.size={lines:[{src:'Base size: '+SIZES[SIZEK[bIdx]][0],v:0,type:'base',counts:true}].concat(szM),total:SIZES[D.size][0],label:'Size'};
  var ar=ch.armor||{}, sh=ch.shield||{}, SZ=SIZES[D.size], sizeAC=SZ[1];
  var MA=MATS[ar.mat]||{}, MS=MATS[sh.mat]||{};
  /* carrying capacity and load (penalties only with the encumbrance house rule) */
  var coins=(n0((ch.money||{}).pp)+n0((ch.money||{}).gp)+n0((ch.money||{}).sp)+n0((ch.money||{}).cp))/50, cy=ch.carry||{};
  D.carryStr=D.score.str+n0(cy.str)+(ch.containers||[]).reduce(function(m,k){ return (k.where||'')===''?Math.max(m,n0(k.strBonus)):m; },0);
  D.quad=!!ch.quadruped||/^quad/.test(ch.bodyType||'');
  D.carried=H&&!(ch.possessOpt||{}).gearCounts?0:Math.round((gearWeight(ch,'')+(parseFloat(ar.wt)||0)*(MA.lighter?0.5:1)+(parseFloat(sh.wt)||0)*(MS.lighter?0.5:1)+coins)*10)/10;
  D.gearAbsorbed=!!H&&!(ch.possessOpt||{}).gearCounts;
  D.loads=loadFor(D.carryStr,D.size,D.quad,cy.mult); D.load=loadName(D.carried,D.loads);
  var enc=!!R.encumbrance&&ch.armorSpeed!=='allload', ld=enc?D.load:'light';
  var armBonus=n0(ar.bonus)?Math.max(0,n0(ar.bonus)+(MA.ac||0)):0, hasArm=!!n0(ar.bonus);
  var armLines=armBonus?[{src:ar.name||'Armor',v:armBonus,type:'base'}]:[], armEnh=[];
  if(n0(ar.enh)) armEnh.push({src:(ar.name||'Armor')+' +'+n0(ar.enh),v:n0(ar.enh),type:'enhancement'});
  armEnh=armEnh.concat(modsFor(ch,['armorenh'],V));
  /* no armor: clothing or skin takes armor enhancements (Enhanced Defenses, magic vestment), as an armor bonus of 0 + enhancement */
  var clothEnh=!hasArm&&!H?stackLines(armEnh):0; D.clothEnh=clothEnh>0?clothEnh:0;
  var armorB=armBonus+(hasArm?stackLines(armEnh):D.clothEnh);
  var shEnh=n0(sh.enh)?[{src:(sh.name||'Shield')+' +'+n0(sh.enh),v:n0(sh.enh),type:'enhancement'}]:[]; shEnh=shEnh.concat(modsFor(ch,['shieldenh'],V)); var shieldB=n0(sh.bonus)?Math.max(0,n0(sh.bonus)+(MS.ac||0))+stackLines(shEnh):0;
  var maxDex=Math.min(ar.type&&ar.type!=='none'||n0(ar.bonus)?n0(ar.maxDex,99)+(n0(ar.maxDex,99)<99?(MA.dex||0):0):99,n0(sh.bonus)?n0(sh.maxDex,99)+(n0(sh.maxDex,99)<99?(MS.dex||0):0):99);
  if(ld==='medium') maxDex=Math.min(maxDex,3); else if(ld==='heavy') maxDex=Math.min(maxDex,1); else if(ld==='overloaded') maxDex=Math.min(maxDex,0);
  var loseDex=Object.keys(ch.conds||{}).some(function(k){return ch.conds[k]&&LOSE_DEX[k];});
  var dexAC=Math.min(D.mod.dex,maxDex);
  var acMods=modsFor(ch,['ac'],V);
  var acLines=[{src:'Base',v:10,type:'base'}];
  if(armorB) acLines.push({src:hasArm?(ar.name||'Armor')+(armorB!==n0(ar.bonus)?' (with enhancement)':''):'Clothing or skin (armor enhancement, no armor worn)',v:armorB,type:'armor'});
  if(shieldB) acLines.push({src:(sh.name||'Shield')+(shieldB!==n0(sh.bonus)?' (with enhancement)':''),v:shieldB,type:'shield'});
  acLines.push({src:'Dex'+(maxDex<D.mod.dex?' (capped by '+(ld!=='light'?'armor or load':'armor')+')':''),v:dexAC,type:'dex'});
  if(sizeAC) acLines.push({src:'Size',v:sizeAC,type:'size'});
  var all=acLines.concat(acMods);
  /* armor/shield from items compete with typed modifiers of the same type */
  var typed=all.filter(function(l){return l.type!=='base'&&l.type!=='dex';}); stackLines(typed);
  all.forEach(function(l){ if(l.type==='base'||l.type==='dex') l.counts=true; });
  function acSum(filter){ return all.reduce(function(s,l){ return s+(l.counts&&filter(l)?l.v:0); },0); }
  D.ac=acSum(function(){return true;});
  D.touch=acSum(function(l){return !NO_TOUCH[l.type];});
  D.ff=acSum(function(l){return l.type!=='dodge'&&!(l.type==='dex'&&l.v>0);});
  if(loseDex){ D.ac=D.ff; D.touch=acSum(function(l){return !NO_TOUCH[l.type]&&l.type!=='dodge'&&!(l.type==='dex'&&l.v>0);}); }
  if(H){ var hd=D.mod.dex-H.mod.dex, cAC=acMods.filter(function(l){ return l.cond; }).reduce(function(s,l){ return s+l.v; },0), hdx=Math.max(0,H.mod.dex);
    all=[{src:'Host body: '+(H.c.name||'host'),v:H.ac,type:'base',counts:true}].concat(hd?[{src:'Change to its Dex',v:hd,type:'dex',counts:true}]:[]).concat(acMods.filter(function(l){ l.counts=true; return l.cond; }));
    D.ac=H.ac+hd+cAC; D.touch=H.touch+hd+cAC; D.ff=H.ff+Math.min(0,hd)+cAC; if(loseDex){ D.ac=H.ff+cAC; D.touch=H.touch-hdx+cAC; } }
  D.bd.ac={lines:all,total:D.ac,label:'Armor class'};
  D.sit.ac=sitFor(ch,['ac'],V); if(!D.sit.ac.length) delete D.sit.ac;
  /* check penalties are negative however they were typed; masterwork lessens each by 1 */
  function acpOf(x,m){ var a=-Math.abs(n0(x.acp)); if(a>=0) return 0; var less=(m.acp||0)+((x.mw||m.mw)?1:0); /* masterwork (mithral, adamantine…) adds its 1 */ return Math.min(0,a+less); }
  var loadAcp=ld==='medium'?-3:ld==='heavy'||ld==='overloaded'?-6:0;
  D.acp=Math.min(acpOf(ar,MA)+acpOf(sh,MS),loadAcp);
  D.asf=Math.max(0,n0(ar.asf)-(MA.asf||0))+Math.max(0,n0(sh.asf)-(MS.asf||0));
  var armCat=ar.type||'none'; if(MA.lighter) armCat=armCat==='heavy'?'medium':armCat==='medium'?'light':armCat;
  /* saves */
  var savAb={fort:(ch.hpAb==='cha'?'cha':'con'),ref:'dex',will:'wis'};
  ['fort','ref','will'].forEach(function(s){ var hs=H&&s!=='will', hb=hs?H[s]-(s==='fort'?H.mod.con:H.mod.dex):0;
    D[s]=tot(s,{fort:'Fortitude',ref:'Reflex',will:'Will'}[s],[{src:hs?'Host body: '+(H.c.name||'host')+' (base save)':'Base save',v:hs?hb:base[s],type:'base'},{src:ABS[hs?(s==='fort'?'con':'dex'):savAb[s]],v:D.mod[hs?(s==='fort'?'con':'dex'):savAb[s]],type:'base'}],chain(s)); });
  if(R.srSave){ D.sr0=modsFor(ch,['sr'],V); var srv=bestOf(D.sr0); if(srv>=5) ['fort','ref','will'].forEach(function(s){ (D.sit[s]=D.sit[s]||[]).push({src:'Spell resistance '+srv+' (house rule)',v:Math.floor(srv/5),type:'vs magic'}); }); }
  D.bd.sr={lines:modsFor(ch,['sr'],V),label:'Spell resistance'}; D.sr=D.bd.sr.total=bestOf(D.bd.sr.lines);
  /* damage reduction: the best value for each bypass; DR/— also takes modifiers */
  D.dr={}; (ch.dr||[]).concat(apropDR(ch)).concat(MA.dr&&MA.dr[armCat]?[{src:MA.n+' armor',val:String(MA.dr[ar.type]||MA.dr[armCat]),bypass:''}]:[]).forEach(function(d){ if(d.group){ var g=(ch.groups||[]).filter(function(x){return x.id===d.group;})[0]||(ch.customRules||[]).filter(function(r){return r.id===d.group;})[0]; if(!g||!g.on) return; } var v=evalF(d.val,V); if(isNaN(v)||v<=0) return; var bp=String(d.bypass==null?'':d.bypass).trim()||'—'; if(!D.dr[bp]||D.dr[bp].v<v) D.dr[bp]={v:v,src:d.src==null?'':String(d.src)}; });
  var drm=bestOf(modsFor(ch,['dr'],V)); if(drm>0&&(!D.dr['—']||D.dr['—'].v<drm)) D.dr['—']={v:drm,src:'Modifiers'};
  D.hardness=stackLines(modsFor(ch,['hardness'],V)); D.bd.hardness={lines:modsFor(ch,['hardness'],V),total:D.hardness,label:'Hardness'}; stackLines(D.bd.hardness.lines);
  D.resist={}; [['fire','Fire'],['cold','Cold'],['acid','Acid'],['elec','Electricity'],['sonic','Sonic']].forEach(function(r){ var l=modsFor(ch,['resist.'+r[0]],V), v=0, bi=-1; l.forEach(function(x,i){ if(x.v>v){ v=x.v; bi=i; } }); l.forEach(function(x,i){ x.counts=i===bi; }); /* resistances never stack: the best one counts */ if(v>0){ D.resist[r[0]]=v; D.bd['resist.'+r[0]]={lines:l,total:v,label:r[1]+' resistance'}; } });
  D.init=tot('init','Initiative',[{src:'Dex',v:D.mod.dex,type:'base'}],['init']);
  var sizeCM=SZ[2], cmbAb=SZ[2]<=-2?'dex':'str';
  D.cmb=tot('cmb','CMB',[{src:'BAB',v:bab,type:'base'},{src:ABS[cmbAb]+(cmbAb==='dex'?' (Tiny or smaller)':''),v:D.mod[cmbAb],type:'base'}].concat(sizeCM?[{src:'Size',v:sizeCM,type:'base'}]:[]),['cmb'].concat(chain('atk.melee')));
  var cmdAC=acMods.filter(function(l){return l.counts&&(l.v<0||CMD_TYPES[l.type]&&!(loseDex&&l.type==='dodge'));}).reduce(function(s,l){return s+l.v;},0);
  var cmdOwn=(ch.mods||[]).filter(function(m){return m.target==='cmd'&&activeMod(ch,m);}).map(function(m){return String(m.src||'').trim().toLowerCase();});
  var cmdOut=acMods.filter(function(l){return l.counts&&l.v>0&&!CMD_TYPES[l.type]&&cmdOwn.indexOf(String(l.src||'').trim().toLowerCase())<0;}).map(function(l){return l.src;}).filter(function(x,i,a){return a.indexOf(x)===i;});
  D.cmd=tot('cmd','CMD',[{src:'10 + BAB',v:10+bab,type:'base'},{src:'Str',v:D.mod.str,type:'base'},{src:'Dex',v:loseDex?Math.min(0,D.mod.dex):D.mod.dex,type:'base'}].concat(sizeCM?[{src:'Size',v:sizeCM,type:'base'}]:[]).concat(cmdAC?[{src:'AC bonuses and penalties that apply to CMD',v:cmdAC,type:'base'}]:[]),['cmd']);
  if(cmdOut.length) D.bd.cmd.lines.push({src:'Not counted: '+cmdOut.join(', '),v:0,type:'base',counts:false,why:'AC bonuses other than circumstance, deflection, dodge, insight, luck, morale, profane and sacred don’t add to CMD. If a feature says it adds to AC and CMD (a Striker’s or monk’s AC bonus), add a CMD modifier for it.'});
  /* speed */
  var bs=n0(ch.baseSpeed,30), ign=ch.armorSpeed||'none';
  var slow=(armCat==='medium'&&ign==='none')||(armCat==='heavy'&&ign!=='all'&&ign!=='allload')||ld==='medium'||ld==='heavy';
  var red={5:5,10:5,15:10,20:15,30:20,40:30,50:35,60:40,70:50,80:55,90:60,100:70,110:75,120:80}[bs]||(bs>0?Math.max(5,Math.round(bs*2/3/5)*5):bs);
  var spLines=[{src:'Base'+(slow?' (slowed by '+(ld==='medium'||ld==='heavy'?ld+' load':armCat+' armor')+')':(ar.type==='medium'||ar.type==='heavy')&&!slow?' (armor doesn’t slow you)':''),v:ld==='overloaded'?0:slow?red:bs,type:'base'}];
  V.basespeed=spLines[0].v; D.speed=tot('speed','Speed',spLines,['speed']);
  var cm=condExtra(ch,'speed'); D.speedMult=cm.reduce(function(m,x){ return Math.min(m,x[1]); },1);
  if(D.speedMult<1){ var was=D.speed; D.speed=Math.floor(D.speed*D.speedMult/5)*5; D.bd.speed.lines.push({src:cm.filter(function(x){return x[1]===D.speedMult;}).map(function(x){return x[0];}).join(', ')+(D.speedMult?' (half speed)':' (can’t move)'),v:D.speed-was,type:'untyped',counts:true,cond:true}); D.bd.speed.total=D.speed; }
  /* other movement */
  var mv=ch.move||{}; D.moves={}; D.flyMan=mv.flyMan||'average';
  ['climb','swim','fly','burrow'].forEach(function(m){ var b0=n0(mv[m]); var t2=tot('speed.'+m,{climb:'Climb',swim:'Swim',fly:'Fly',burrow:'Burrow'}[m]+' speed',[{src:'Base',v:b0,type:'base'}],['speed.'+m]); if(D.speedMult<1) t2=Math.floor(t2*D.speedMult/5)*5; if(t2>0) D.moves[m]=t2; });
  var heavyish=(armCat==='heavy'&&ign!=='all'&&ign!=='allload')||ld==='heavy';
  var runX=(heavyish?3:4)+stackLines(modsFor(ch,['run'],V));
  D.run=D.speed*runX; D.runX=runX; D.charge=D.speed*2+stackLines(modsFor(ch,['charge'],V));
  /* skills */
  D.skills={}; var spent=0, SR=sphRanks(ch); D.sphSk=SR; D.skRetrain=[];
  /* bought ranks + free sphere ranks, together never above your Hit Dice; bought ranks past that must be retrained */
  function skR(id,name,bought){ var src=SR[id]||[], raw=src.reduce(function(a,x){ return Math.max(a,x.v); },0), sp=Math.min(raw,L), use=Math.min(bought,Math.max(0,L-sp)), o={sp:sp,use:use,retrain:bought-use,lines:[{src:'Ranks',v:use,type:'base'}],extra:[]};
    /* several spheres or packages with the same associated skill: the highest one's ranks count, the rest give the competence
       bonus "instead of gaining additional ranks" (Tinker's wording; core rule: no more ranks than the usual maximum). 2026-11-08 */
    if(sp){ var top=src.slice().sort(function(a,b){ return b.v-a.v; })[0]; var nms=src.map(function(x){ return x.sphere; }).filter(function(x,i,a){ return a.indexOf(x)===i; }); o.lines.push({src:'Ranks from the '+top.sphere+' sphere'+(nms.length>1?' (the highest of '+nms.join(', ')+')':''),v:sp,type:'base'}); }
    if(src.length>1){ var nm=src.map(function(x){ return x.sphere; }).filter(function(x,i,a){ return a.indexOf(x)===i; }); o.extra.push({src:'Shared associated skill ('+(nm.length>1?nm.join(', '):nm[0]+', two packages')+')',v:Math.max(1,Math.floor(L/2)),type:'competence'}); }
    if(o.retrain>0) D.skRetrain.push({id:id,name:name,n:o.retrain,sp:sp});
    return o; }
  SKILLS.forEach(function(s){ var id=s[0], b0=n0((ch.skillRanks||{})[id]); spent+=b0; var K=skR(id,s[1],b0), r=K.use+K.sp;
    var AO=skAbOf(ch,id), ab=AO&&!AO.sit?AO.a:s[2];
    var lines=K.lines.concat([{src:skAbSrc(ab,s[2],AO),v:D.mod[ab],type:'base'}]);
    if(cs[id]&&r>0) lines.push(cs4[id]?{src:'Class skill (trade overlap)',v:4,type:'base'}:{src:'Class skill',v:3,type:'base'});
    if(s[4]&&D.acp) lines.push({src:'Armor check penalty',v:D.acp,type:'base'});
    if(id==='stealth'&&SZ[3]) lines.push({src:'Size',v:SZ[3],type:'base'});
    if(id==='fly'&&SZ[4]) lines.push({src:'Size',v:SZ[4],type:'base'});
    if(id==='fly'&&D.moves&&D.moves.fly){ var mvn={clumsy:-8,poor:-4,average:0,good:4,perfect:8}[(ch.move||{}).flyMan||'average']||0; if(mvn) lines.push({src:'Maneuverability ('+(ch.move||{}).flyMan+')',v:mvn,type:'base'}); }
    var t=tot('skill.'+id,s[1]+((ch.skillLabel||{})[id]?' ('+ch.skillLabel[id]+')':''),lines,chain('skill.'+id),K.extra);
    skAbSit(D,'skill.'+id,s[2],AO);
    D.skills[id]={ranks:r,bought:b0,sph:K.sp,retrain:K.retrain,total:t,cls:!!cs[id],abil:ab,usable:!(s[3]&&r===0)};
  });
  /* extra Craft/Perform/Profession/Artistry/Lore entries and custom skills; ranks live in skillRanks under their own id */
  (ch.extraSkills||[]).forEach(function(e){ var bs=SKN[e.base], ab=e.base==='custom'?(e.abil||'int'):bs?bs[2]:'int', tr=e.base==='custom'?!!e.trained:bs?!!bs[3]:false, ap=e.base==='custom'?!!e.acp:bs?!!bs[4]:false;
    var b0=n0((ch.skillRanks||{})[e.id]); spent+=b0; var isCls=(e.base!=='custom'&&cs[e.base])||!!(ch.skillClass||{})[e.id], K=skR(e.id,xsName(e),b0), r=K.use+K.sp;
    var std=ab, AO=e.base==='custom'?null:skAbOf(ch,e.id); if(AO&&!AO.sit) ab=AO.a; var c4=e.base!=='custom'&&cs4[e.base]&&cs[e.base];
    var lines=K.lines.concat([{src:skAbSrc(ab,std,AO),v:D.mod[ab],type:'base'}]); if(isCls&&r>0) lines.push(c4?{src:'Class skill (trade overlap)',v:4,type:'base'}:{src:'Class skill',v:3,type:'base'}); if(ap&&D.acp) lines.push({src:'Armor check penalty',v:D.acp,type:'base'});
    var t=tot('skill.'+e.id,xsName(e),lines,e.base==='custom'?['skills']:chain('skill.'+e.base),K.extra); skAbSit(D,'skill.'+e.id,std,AO); D.skills[e.id]={ranks:r,bought:b0,sph:K.sp,retrain:K.retrain,total:t,cls:isCls,usable:!(tr&&r===0),abil:ab}; });
  D.skSpent=spent;
  /* skill ranks for formulas: ranks.diplomacy, ranks.knowledgearcana…; Craft/Profession/… lines also by their label (ranks.alchemy) and in full (ranks.craftalchemy) */
  var rkey=function(t){ return String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,''); }, rset=function(k,v){ if(k&&k!=='ranks.') V[k]=Math.max(n0(V[k]),v); };
  SKILLS.forEach(function(s){ var x=D.skills[s[0]]; if(x) rset('ranks.'+rkey(s[1]),x.ranks); });
  (ch.extraSkills||[]).forEach(function(e){ var x=D.skills[e.id]; if(!x) return; var bn=e.base==='custom'?'':rkey((SKN[e.base]||[])[1]); rset('ranks.'+rkey(e.label),x.ranks); if(bn) rset('ranks.'+bn+rkey(e.label),x.ranks); });
  /* ranks come from permanent Int: buffs switched on with a toggle don't add ranks */
  var intPerm=n0(ch.abil.int,10)+n0((ch.racial||{}).int)+(inc.int||0)-n0((ch.abilDrain||{}).int)+stackLines(modsFor(ch,['int'],V).filter(function(l){ return l.perm&&!l.cond; }));
  var budget=0, intM=amod(intPerm); D.intPermMod=intM;
  (ch.levels||[]).forEach(function(l){ var k=ch.classes[l.cls], cr=k?n0(k.skills):0; if(R.min4) cr=Math.max(4,cr); budget+=Math.max(1,cr+intM)+n0(ch.skillPerLevel)+(l.fcb==='skill'?1:0); });
  budget+=n0(ch.bonusRanks); D.skBudget=budget;
  /* attacks */
  var sizeAtk=SZ[1], CO=ch.combat||{}, offW=(ch.weapons||[]).filter(function(w){ return w.hand==='off'&&(w.kind||'melee')!=='nat1'&&w.kind!=='nat2'; });
  var twf=!!CO.twfOn&&offW.length>0, feat=CO.twfFeat||'none', lightOff=offW.some(function(w){ return w.light; });
  var twfMain=(feat!=='none'?-4:-6)+(lightOff?2:0), twfOff=(feat!=='none'?-4:-10)+(lightOff?2:0);
  var natCount=(ch.weapons||[]).reduce(function(s2,w){ return s2+((w.kind==='nat1'||w.kind==='nat2')?natN(w):0); },0);
  var firstA=stackLines(modsFor(ch,['atk.first'],V)), firstD=stackLines(modsFor(ch,['dmg.first'],V));
  function natN(w){ var m2=/^\s*(\d+)\s/.exec(w.name||''); return Math.max(1,n0(w.count)||(m2?+m2[1]:1)); }
  function abMod(a){ return a==='none'?0:a==='castmod'?D.cam:D.mod[a||'str']; }
  function abName(a){ return a==='castmod'?'Casting mod':ABS[a]||'—'; }
  D.atk={};
  (ch.weapons||[]).forEach(function(w){
    var kind=w.kind||'melee', nat=kind==='nat1'||kind==='nat2', k=kind==='ranged'?'ranged':'melee', off=twf&&w.hand==='off'&&!nat, lines, at;
    var base=w.base==='cl'?D.clEff:kind==='flurry'?(function(){ var f=evalF(w.flv||'lvl',V); return isNaN(f)?bab:f; })():bab;
    if(kind==='cmb'){
      lines=[{src:'CMB',v:D.cmb,type:'base'}]; var xc=evalF(w.atk,V); if(xc) lines.push({src:'Weapon misc',v:isNaN(xc)?0:xc,type:'base'});
      at=tot('atk:'+w.id,w.name||'Maneuver',lines,[]);
    } else {
      lines=[{src:w.base==='cl'?'Caster level (instead of BAB)':kind==='flurry'?'Flurry BAB (monk level)':'BAB',v:base,type:'base'},{src:abName(w.abil||'str'),v:abMod(w.abil||'str'),type:'base'}];
      if(sizeAtk) lines.push({src:'Size',v:sizeAtk,type:'base'});
      var eb=n0(w.enh)>0?n0(w.enh):(w.mw?1:0); if(eb) lines.push({src:n0(w.enh)>0?'Enhancement':'Masterwork',v:eb,type:'base'});
      (w.props||[]).forEach(function(x){ if(x.on!==false&&(x.when||'always')==='always'&&n0(x.atk)) lines.push({src:x.name||'Special ability',v:n0(x.atk),type:'base'}); });
      if(kind==='nat2') lines.push({src:'Secondary natural attack'+(CO.multiattack?' (Multiattack)':''),v:CO.multiattack?-2:-5,type:'base'});
      if(kind==='flurry') lines.push({src:'Flurry of blows',v:-2,type:'base'});
      if(twf&&!nat&&kind!=='flurry') lines.push({src:off?'Off hand (two-weapon fighting)':'Main hand (two-weapon fighting)',v:off?twfOff:twfMain,type:'base'});
      var xa=evalF(w.atk,V); if(xa) lines.push({src:'Weapon misc',v:isNaN(xa)?0:xa,type:'base'});
      at=tot('atk:'+w.id,w.name||'Weapon',lines,chain('atk.'+k));
    }
    /* how many attacks, at what bonus */
    var its;
    if(nat){ its=[]; for(var q=0;q<natN(w);q++) its.push(at); }
    else if(kind==='cmb'||w.base==='cl') its=[at];
    else if(off){ its=[at]; if(feat==='itwf'||feat==='gtwf') its.push(at-5); if(feat==='gtwf') its.push(at-10); }
    else {
      its=[at]; for(var b2=base-5;base>=6&&b2>0&&its.length<4;b2-=5) its.push(at-(base-b2));
      if(kind==='flurry'){ its.push(at); if(base>=8) its.push(at-5); if(base>=15) its.push(at-10); its.sort(function(x,y){ return y-x; }); }
      var ex=stackLines(modsFor(ch,chain('extra.'+k),V)); for(var e2=0;e2<ex;e2++) its.splice(1,0,at);
    }
    if(firstA&&its.length){ its[0]+=firstA; D.bd['atk:'+w.id].lines.push({src:'First attack only (in the first number)',v:firstA,type:'first',counts:false}); }
    /* damage */
    var da=w.dmgAbil||'str', dm=abMod(da);
    var mult=nat?(kind==='nat2'?0.5:(natCount===1?1.5:1)):off?(CO.doubleSlice?1:0.5):w.mult==='custom'?(parseFloat(w.multC)||1):(+w.mult||1);
    var db=dm>0?Math.floor(dm*mult):dm;
    var dl=da==='none'?[]:[{src:abName(da)+(mult!==1&&dm>0?' × '+mult:'')+(off?' (off hand)':''),v:db,type:'base'}];
    if(n0(w.enh)) dl.push({src:'Enhancement',v:n0(w.enh),type:'base'});
    var xd=evalF(w.dmg,V); if(xd) dl.push({src:'Weapon misc',v:isNaN(xd)?0:xd,type:'base'});
    var dt=kind==='cmb'&&!w.dice?0:tot('dmg:'+w.id,(w.name||'Weapon')+' damage',dl,chain('dmg.'+k));
    if(firstD&&D.bd['dmg:'+w.id]) D.bd['dmg:'+w.id].lines.push({src:'First attack only',v:firstD,type:'first',counts:false});
    var dice=w.noScale?(w.dice||''):scaleDice(w.dice||'',bIdx,D.sizeSteps);
    if(dice!==(w.dice||'')&&D.bd['dmg:'+w.id]) D.bd['dmg:'+w.id].lines.unshift({src:'Dice '+w.dice+' → '+dice+' ('+SIZES[D.size][0]+')',v:0,type:'first',counts:false});
    D.atk[w.id]={hit:at,its:its,dmg:dt,dice:dice,first:firstD,kind:kind,off:off};
  });
  /* resources */
  D.res={}; (ch.resources||[]).forEach(function(r){ var m=evalF(r.max,V); D.res[r.id]={max:isNaN(m)?0:Math.max(0,m),bad:isNaN(m)}; });
  /* counts */
  var picks=allPicks(ch); D.featsHave=pSum(picks.filter(function(p){return p.kind==='feat';})); var paid=picks.filter(talentCosts), uUsed=pSum(paid.filter(function(p){ return roleOf(p)==='utility'; }));
  D.utilHave=Math.min(uUsed,D.utilExpected); D.talentsHave=pSum(paid)-D.utilHave;
  D.situation=Object.keys(D.sit);
  D.wLvl=String(ch.possessLvl||'').trim()?Math.max(0,evalF(ch.possessLvl,V)||0):D.wLvlAuto; V.wlvl=D.wLvl||L;
  D.possDC=10+Math.floor(D.wLvl/2)+D.cam;
  if(H){ D.speedText=H.c.speed||''; D.hostHands=!!slotsFor(compBody(H.c),H.c.slotExtra||{}).hands&&!(H.form&&!H.form.hands); var cAtk=stackLines(modsFor(ch,['atk','atk.melee'],V).filter(function(l){ return l.cond; }));
    D.hostAtk=H.attacks.map(function(a){ return Object.assign({},a,{its:a.its.map(function(x){ return x+cAtk; })}); }); }
  return D;
}
/* Extra Magic Talent, Extra Combat Talent, Extra Skill Talent: "Gain an additional sphere or a talent ... You may take this feat
   multiple times. The effects stack." Matched by name on feat picks; [{name, n}] grouped by kind */
function xtalFeats(c){ var m={}; allPicks(c).forEach(function(p){ if(p.kind!=='feat') return; var x=/^\s*extra\s+(magic|combat|skill)\s+talents?\b/i.exec(String(p.name||'')); if(!x) return; var k=x[1].toLowerCase(); m[k]=(m[k]||0)+pN(p); });
  return ['magic','combat','skill'].filter(function(k){ return m[k]; }).map(function(k){ return {name:'Extra '+k.charAt(0).toUpperCase()+k.slice(1)+' Talent',kind:k,n:m[k]}; }); }
/* talents marked free (Bonus talent, free base sphere) that say they came from an Extra Talent feat: the old workaround */
function xtalFree(){ return pickRefs().filter(function(r){ var p=r.p, ro=roleOf(p); return !r.trad&&p.kind==='talent'&&(ro==='bonus'||ro==='basefree')&&/extra\s+(magic|combat|skill)\s+talents?/i.test((p.name||'')+' '+(p.notes||'')); }); }
function xtalNote(){ var L=D.xtal?xtalFree():[]; if(!L.length) return '';
  return '<p class="note warn">Extra Talent feats now count toward your talents on their own. '+esc(L.map(function(r){ return r.p.name; }).join(', '))+(L.length>1?' are':' is')+' marked free but came from one, so '+(L.length>1?'they’re':'it’s')+' not counted against your talents. <button class="link" data-a="xtalFree">Count '+(L.length>1?'them':'it')+' as normal talents</button></p>'; }
function allPicks(ch){ var out=[]; (ch.levels||[]).forEach(function(l,i){ (l.picks||[]).forEach(function(p){ out.push(Object.assign({lvl:i+1},p)); }); }); (ch.extraPicks||[]).forEach(function(p){ out.push(Object.assign({lvl:0},p)); });
  ['casting','martial','trade'].forEach(function(k){ tradGrants(ch,k).forEach(function(g){ out.push(Object.assign({lvl:0,trad:k,tradPaid:tradPays(ch,k)},g)); }); }); return out.filter(function(p){ return tempOn(ch,p); }); }
function own(o,k){ return !!o&&Object.prototype.hasOwnProperty.call(o,k); }
/* the four casting house rules became one, "Divided casting scores" (2026-11-08): any of them on turns it on */
function rulesFix(r){ if(!r||typeof r!=='object') return r; if(r.intPool||r.wisConc||r.wisDur||r.highDC) r.divCast=true; ['intPool','wisConc','wisDur','highDC'].forEach(function(k){ delete r[k]; }); return r; }
function sanitizeChar(o){
  var b=blankChar(); if(!o||typeof o!=='object') return b;
  Object.keys(b).forEach(function(k){ if(o[k]===undefined||o[k]===null) return; if(typeof b[k]==='object'&&!Array.isArray(b[k])&&b[k]!==null){ if(typeof o[k]==='object'&&!Array.isArray(o[k])) b[k]=Object.assign(b[k],o[k]); } else if(Array.isArray(b[k])){ if(Array.isArray(o[k])) b[k]=o[k]; } else if(typeof b[k]==='string'){ if(typeof o[k]==='string') b[k]=o[k]; else if(typeof o[k]==='number'||typeof o[k]==='boolean') b[k]=String(o[k]); } else if(typeof b[k]==='number'||typeof b[k]==='boolean'){ if(typeof o[k]!=='object') b[k]=o[k]; } else b[k]=o[k]; });
  if(typeof b.id!=='string'||!/^[A-Za-z0-9_-]{1,96}$/.test(b.id)) b.id=uidG();
  /* when it was last saved: without it, a copy loaded after a reload looked older than any account copy (and replaced unsent edits) */
  if(typeof o.savedAt==='number'&&isFinite(o.savedAt)&&o.savedAt>0) b.savedAt=o.savedAt;
  /* class ids end up inside attributes and formulas (lvl.<id>): an imported one that isn't plain letters, digits, - or _ gets a new id */
  var cRe={}; Object.keys(b.classes).forEach(function(id){ if(/^[A-Za-z0-9_-]{1,60}$/.test(id)) return; var nid='c'+uidG().slice(1); while(own(b.classes,nid)) nid+='x'; b.classes[nid]=b.classes[id]; delete b.classes[id]; cRe[id]=nid; });
  Object.keys(b.classes).forEach(function(id){ var chk0=!!(b.classes[id]&&b.classes[id].castChk); var k=b.classes[id]=Object.assign(blankClass(),b.classes[id]&&typeof b.classes[id]==='object'&&!Array.isArray(b.classes[id])?b.classes[id]:{}); k.talents=own(TALP_OLD,k.talents)?TALP_OLD[k.talents]:own(TALP,k.talents)?k.talents:'auto';
    if(!Array.isArray(k.classSkills)) k.classSkills=[]; k.classSkills=k.classSkills.filter(function(x){ return typeof x==='string'; }); if(!Array.isArray(k.good)) k.good=[]; k.name=String(k.name==null?'':k.name); if(!own(TALX,k.talx)) k.talx=''; k.wiki=typeof k.wiki==='string'&&/^(-|[a-z0-9-]{1,80})?$/.test(k.wiki)?k.wiki:''; ['scl','bs','rs'].forEach(function(f){ k[f]=typeof k[f]==='string'?k[f].slice(0,200):null; });
    k.paths=(Array.isArray(k.paths)?k.paths:[]).filter(function(x){ return typeof x==='string'&&x.trim(); }).slice(0,3);
    k.pathSph=k.pathSph&&typeof k.pathSph==='object'&&!Array.isArray(k.pathSph)?(function(o){ var r={}; Object.keys(o).forEach(function(x){ if(typeof o[x]==='string') r[x.slice(0,120)]=o[x].slice(0,60); }); return r; })(k.pathSph):{};
    var pa=k.pathAdd; if(pa&&typeof pa==='object'&&Array.isArray(pa.cs)&&Array.isArray(pa.pk)) k.pathAdd={cs:pa.cs.filter(function(x){ return typeof x==='string'; }),scl0:typeof pa.scl0==='string'?pa.scl0:null,bs0:typeof pa.bs0==='string'?pa.bs0:null,pk:pa.pk.filter(function(x){ return typeof x==='string'; }),fk:(Array.isArray(pa.fk)?pa.fk:[]).filter(function(x){ return typeof x==='string'; })}; else delete k.pathAdd; k.arch=(Array.isArray(k.arch)?k.arch:[]).filter(function(x){ return typeof x==='string'&&x.trim(); }).map(function(x){ return x.slice(0,120); }).slice(0,6);
    var ab=k.archBase; if(ab&&typeof ab==='object'&&Array.isArray(ab.good)&&own(BABP,ab.bab)&&Array.isArray(ab.classSkills)) k.archBase={good:ab.good.filter(function(x){ return ['fort','ref','will'].indexOf(x)>=0; }),bab:ab.bab,hd:Math.max(4,Math.min(12,n0(ab.hd,8))),skills:Math.max(0,Math.min(20,n0(ab.skills,2))),classSkills:ab.classSkills.filter(function(x){ return typeof x==='string'; })}; else delete k.archBase; if(k.archBase&&own(CASTP,ab.cast)) k.archBase.cast=ab.cast; /* none on older saves: archBaseOf takes the class's */
    /* classes saved before 2026-11-27 (no castChk): a Paizo class came from the class list as "Not a casting class"; once, it gets its
       Sphere conversion's casting and the Spell points resource. castChk then keeps a later "Not a casting class" as chosen. */
    if(!chk0&&k.cast==='none'){ var sl0=k.wiki&&k.wiki!=='-'?k.wiki:clsSlug(k.name); if(own(SPH_CAST,sl0)){ k.cast=SPH_CAST[sl0];
      if(Array.isArray(b.resources)&&!b.resources.some(function(r){ return r&&r.max==='spmax'; })) b.resources.push({id:'r'+uidG().slice(1),name:'Spell points',max:'spmax',cur:0,reset:'long'}); } }
    k.castChk=1; });
  Object.keys(b.conds).forEach(function(k){ if(!own(CONDM,k)||!b.conds[k]) delete b.conds[k]; });
  if(!own(SIZES,b.size)) b.size='M';
  var t0=o.traditions&&typeof o.traditions==='object'?o.traditions:{}; b.traditions=Object.assign(blankTrads(),t0);
  ['casting','martial','trade'].forEach(function(k){ var x=b.traditions[k]=Object.assign(blankTrad(k),t0[k]&&typeof t0[k]==='object'?t0[k]:{});
    Object.keys(blankTrad(k)).forEach(function(f){ if(Array.isArray(blankTrad(k)[f])&&!Array.isArray(x[f])) x[f]=[]; }); });
  b.levels=b.levels.filter(function(l){ return l&&typeof l==='object'; }).map(function(l){ l=Object.assign({cls:'',hp:0,fcb:'none',inc:'',ranks:{},picks:[],note:''},l);
    l.picks=(Array.isArray(l.picks)?l.picks:[]).filter(function(x){ return x&&typeof x==='object'; }); if(!l.ranks||typeof l.ranks!=='object'||Array.isArray(l.ranks)) l.ranks={};
    ['cls','fcb','inc','note'].forEach(function(f){ if(l[f]!=null&&typeof l[f]!=='string') l[f]=String(l[f]); }); if(own(cRe,l.cls)) l.cls=cRe[l.cls]; return l; });
  var rows=function(a){ return (Array.isArray(a)?a:[]).filter(function(x){ return x&&typeof x==='object'; }); };
  ['mods','weapons','resources','actions','groups','gear','containers','dr','extraSkills','companions','customRules','rulings','extraPicks','forms','history'].forEach(function(k){ b[k]=rows(b[k]); });
  if(b.history.length>20000) b.history=b.history.slice(-20000);
  b.forms.forEach(function(f){ f.traits=rows(f.traits); if(!own(TF,f.tf)) f.tf='blank'; });
  /* nested lists and fields that other code reads without checking: one bad row mustn't stop the sheet from opening */
  var str=function(v){ return v==null?'':typeof v==='string'?v:String(v); };
  ['casting','martial','trade'].forEach(function(k){ var T=b.traditions[k]; ['drawbacks','boons'].forEach(function(f){ if(T[f]!=null) T[f]=rows(T[f]); }); });
  b.log=(Array.isArray(b.log)?b.log.slice(0,200):[]).filter(function(x){ return x&&typeof x==='object'; }).map(function(x){ return {t:str(x.t),at:n0(x.at)}; });
  b.companions.forEach(function(c){ var bc=blankComp(c.kind||'conj'); c.abil=Object.assign({},bc.abil,c.abil&&typeof c.abil==='object'?c.abil:{}); c.inc=Object.assign({},bc.inc,c.inc&&typeof c.inc==='object'?c.inc:{});
    ['attacks','mods','traits'].forEach(function(f){ c[f]=rows(c[f]); }); if(!Array.isArray(c.good)) c.good=[];
    if(['auto','yes','no'].indexOf(c.talents)<0) delete c.talents; if(c.free!=null) c.free=!!c.free; if(c.freeWhy!=null) c.freeWhy=str(c.freeWhy).slice(0,120); if(typeof c.pack!=='string'||!/^p\d{1,3}$/.test(c.pack)) delete c.pack;
    if(c.grp!=null){ c.grp=typeof c.grp==='string'?c.grp.replace(/\s+/g,' ').trim().slice(0,40):''; if(!c.grp) delete c.grp; }
    if(c.coh!=null){ if(typeof c.coh!=='object'||Array.isArray(c.coh)) delete c.coh; else c.coh={prof:own(COH_P,c.coh.prof)?c.coh.prof:'',troop:!!c.coh.troop}; }
    if(c.rean!=null){ if(typeof c.rean!=='object'||Array.isArray(c.rean)) delete c.rean; else { var R=Object.assign(reanBlank(),c.rean), num=function(v,d){ v=Number(v); return isFinite(v)?v:d; };
      R.tmpl=R.tmpl==='skeleton'||R.tmpl==='none'?R.tmpl:'zombie'; R.vars=(Array.isArray(R.vars)?R.vars:[]).filter(function(v){ return typeof v==='string'&&RN_VARS[R.tmpl==='none'?'zombie':R.tmpl].concat(R.tmpl==='none'?RN_VARS.skeleton:[]).some(function(x){ return x[0]===v; }); }); R.v2=!!c.rean.v2;
      var L0=c.rean; if(!L0.v3){ if(R.tmpl!=='none'&&(L0.hd!=null||L0.str!=null||L0.dex!=null||L0.spd!=null)){ c.hd=String(Math.max(1,Math.floor(num(L0.hd,1)))); c.abil.str=num(L0.str,10); c.abil.dex=num(L0.dex,10);
          var fl=num(L0.fly,0); c.speed=Math.max(0,num(L0.spd,30))+' ft.'+(String(L0.other||'').trim()?', '+String(L0.other).trim():'')+(fl>0?', fly '+fl+' ft.':''); } R.v3=true; }
      ['hd','str','dex','spd','fly','other'].forEach(function(k){ delete R[k]; }); ['what','ex'].forEach(function(k){ R[k]=str(R[k]); });
      R.housed=!!R.housed; R.int=str(R.int).slice(0,40); R.flysrc=R.flysrc==='magic'?'magic':'wings'; R.energy=own(RN_EN,R.energy)?R.energy:'acid'; R.hands=!!R.hands; R.dur=['timed','conc','perm'].indexOf(R.dur)>=0?R.dur:'timed';
      R.left=R.left==null?null:Math.max(0,num(R.left,0)); R.total=R.total==null?null:Math.max(0,num(R.total,0)); c.rean=R; if(!R.v2&&R.tmpl!=='none') reanClean(c); else R.v2=true; } } });
  b.tempSrc=(Array.isArray(b.tempSrc)?b.tempSrc:[]).filter(function(x){ return x&&typeof x==='object'&&!Array.isArray(x); });
  b.tempSrc.forEach(function(x){ x.id=str(x.id)||'t'+uidG().slice(1); ['name','slots','excl','notes','act','uses'].forEach(function(k){ x[k]=str(x[k]); }); x.used=Math.max(0,Math.floor(Number(x.used))||0); x.on=x.on!==false; x.rest=x.rest==='off'?'off':'keep'; });
  var tIds={}; b.tempSrc.forEach(function(x){ tIds[x.id]=1; }); var tFix=function(q){ if(q&&q.n!=null){ var qn=Math.floor(Number(q.n)); if(isFinite(qn)&&qn>1) q.n=Math.min(qn,50); else delete q.n; } if(q&&q.temp!=null){ if(typeof q.temp!=='string'||!own(tIds,q.temp)) delete q.temp; } };
  (b.levels||[]).forEach(function(l){ ((l&&l.picks)||[]).forEach(tFix); }); (b.extraPicks||[]).forEach(tFix);
  ['casting','martial','trade'].forEach(function(k){ var T=b.traditions[k]; (T&&Array.isArray(T.grants)?T.grants:[]).forEach(function(q){ if(q&&typeof q==='object'&&q.n!=null){ var qn=Math.floor(Number(q.n)); if(isFinite(qn)&&qn>1) q.n=Math.min(qn,50); else delete q.n; } }); });
  b.seq={n:Math.max(0,Math.floor(Number(b.seq&&b.seq.n))||0)}; if(!b.loreOpt||typeof b.loreOpt!=='object'||Array.isArray(b.loreOpt)) b.loreOpt={}; ['bonus','chance'].forEach(function(k){ if(b.loreOpt[k]!=null) b.loreOpt[k]=str(b.loreOpt[k]); });
  b.deck=deckClean(o.deck);
  var P0=b.pers&&typeof b.pers==='object'&&!Array.isArray(b.pers)?b.pers:{}, TK={}; PERSLIB.forEach(function(x){ TK[x.k]=1; });
  b.pers={list:rows(P0.list).map(function(p){ return {id:str(p.id)||'q'+uidG().slice(1),name:str(p.name),look:str(p.look),notes:str(p.notes),tropes:rows(p.tropes).map(function(x){ return {k:own(TK,x.k)?x.k:'',alt:!!x.alt}; }),quirks:rows(p.quirks).map(function(q){ return {k:str(q.k),n:str(q.n)}; }).filter(function(q){ return q.n; })}; }),
    active:str(P0.active),qc:Math.max(0,Math.floor(Number(P0.qc))||0),borrow:(Array.isArray(P0.borrow)?P0.borrow:[]).map(function(k){ return own(TK,k)?k:''; }).slice(0,2)};
  if(b.pers.active&&!b.pers.list.some(function(p){ return p.id===b.pers.active; })) b.pers.active='';
  (b.tempSrc||[]).forEach(function(x){ if(x&&x.pers) x.on=b.pers.active===x.pers; }); (b.groups||[]).forEach(function(g){ if(/^pg-/.test(g.id||'')) g.on=b.pers.active===g.id.slice(3); });
  var WB=wsBlank(), w0=b.ws&&typeof b.ws==='object'&&!Array.isArray(b.ws)?b.ws:{}; b.ws={}; Object.keys(WB).forEach(function(k){ b.ws[k]=Object.assign(WB[k],w0[k]&&typeof w0[k]==='object'&&!Array.isArray(w0[k])?w0[k]:{}); b.ws[k].ranks=str(b.ws[k].ranks); });
  ['alch','herb','tech'].forEach(function(k){ var W=b.ws[k]; W.pkg=str(W.pkg); W.made=rows(W.made).map(function(m){ return {id:str(m.id)||'w'+uidG().slice(1),name:str(m.name),n:Math.max(0,Math.floor(Number(m.n))||0)}; }).filter(function(m){ return m.n>0; }); });
  var WH=b.ws.herb; WH.om=own(ABS,WH.om)?WH.om:''; WH.types=(Array.isArray(WH.types)?WH.types:[]).filter(function(t){ return typeof t==='string'&&WSLIB.herbs.some(function(x){ return x.k===t; }); });
  var hh={}; if(WH.herbs&&typeof WH.herbs==='object') Object.keys(WH.herbs).forEach(function(t){ if(WSLIB.herbs.some(function(x){ return x.k===t; })) hh[t]=Math.max(0,Math.floor(Number(WH.herbs[t]))||0); }); WH.herbs=hh; WH.batches=Math.max(0,Math.floor(Number(WH.batches))||0);
  b.ws.tech.charges=Math.max(0,Math.floor(Number(b.ws.tech.charges))||0);
  b.ws.tink.gizmos=rows(b.ws.tink.gizmos).map(function(g){ return {id:str(g.id)||'g'+uidG().slice(1),name:str(g.name),lvl:g.lvl==null||g.lvl===''?'':Math.max(0,Math.floor(Number(g.lvl))||0),bat:!!g.bat,dep:!!g.dep}; });
  b.ws.trap.placed=rows(b.ws.trap.placed).map(function(t){ return {id:str(t.id)||'p'+uidG().slice(1),kind:str(t.kind),left:Math.max(0,Math.floor(Number(t.left))||0)}; }).filter(function(t){ return t.left>0; });
  if(!b.leadOpt||typeof b.leadOpt!=='object'||Array.isArray(b.leadOpt)) b.leadOpt={}; if(!b.leadOpt.tal||typeof b.leadOpt.tal!=='object') b.leadOpt.tal={};
  Object.keys(b.leadOpt.tal).forEach(function(k){ if(!LEAD_TAL.some(function(t){ return t[0]===k; })) delete b.leadOpt.tal[k]; else b.leadOpt.tal[k]=!!b.leadOpt.tal[k]; }); ['greater','talented'].forEach(function(k){ if(b.leadOpt[k]!=null) b.leadOpt[k]=str(b.leadOpt[k]); });
  if(!b.deathOpt||typeof b.deathOpt!=='object'||Array.isArray(b.deathOpt)) b.deathOpt={};
  if(!b.deathOpt.tal||typeof b.deathOpt.tal!=='object') b.deathOpt.tal={}; Object.keys(b.deathOpt.tal).forEach(function(k){ if(!DEATH_TAL.some(function(t){ return t[0]===k; })) delete b.deathOpt.tal[k]; else b.deathOpt.tal[k]=!!b.deathOpt.tal[k]; });
  ['greater','ranged','warriors','sup','wtxt','cl'].forEach(function(k){ if(b.deathOpt[k]!=null) b.deathOpt[k]=str(b.deathOpt[k]); });
  b.weapons.forEach(function(w){ if(w.props!=null) w.props=rows(w.props); });
  b.resources.forEach(function(r){ if(['long','short','none','short0','long0'].indexOf(r.reset)<0) r.reset='long'; r.name=str(r.name); });
  b.groups.forEach(function(g){ g.name=str(g.name); });
  b.mods.forEach(function(m){ m.src=str(m.src); m.target=str(m.target); });
  b.dr.forEach(function(d){ ['src','val','bypass','group'].forEach(function(f){ if(d[f]!=null) d[f]=str(d[f]); }); });
  b.actions.forEach(function(a){ ['name','save','text','sphere','range','dur','unit','cost','dc'].forEach(function(f){ if(a[f]!=null&&typeof a[f]!=='string') a[f]=String(a[f]); }); });
  b.actions.forEach(function(a){ if(a.fx!=null&&(typeof a.fx!=='object'||Array.isArray(a.fx))) delete a.fx; if(a.aug!=null) a.aug=rows(a.aug); fxMigrate(a); });
  if(b.shape&&(typeof b.shape!=='object'||!b.forms.some(function(f){ return f.id===b.shape.form; }))) b.shape=null;
  b.companions.forEach(function(c){ if(c.shape&&(typeof c.shape!=='object'||!b.forms.some(function(f){ return f.id===c.shape.form; }))) c.shape=null; });
  b.levels.forEach(function(l){ l.picks=rows(l.picks); });
  ['casting','martial','trade'].forEach(function(k){ b.traditions[k].grants=rows(b.traditions[k].grants); });
  b.levels.forEach(function(l){ l.picks.forEach(function(p){ p.name=str(p.name); if(p.sphere!=null) p.sphere=str(p.sphere); }); }); b.extraPicks.forEach(function(p){ p.name=str(p.name); if(p.sphere!=null) p.sphere=str(p.sphere); });
  ['casting','martial','trade'].forEach(function(k){ b.traditions[k].grants.forEach(function(p){ p.name=str(p.name); if(p.sphere!=null) p.sphere=str(p.sphere); }); (b.traditions[k].drawbacks||[]).forEach(function(d){ d.name=str(d.name); if(d.sphere!=null) d.sphere=str(d.sphere); }); });
  var refOk=function(x){ if(!x||typeof x!=='object'||x.ref==null) return; var r=x.ref; if(typeof r!=='object'||typeof r.s!=='string'||typeof r.n!=='string'||!r.s||!r.n){ delete x.ref; return; } x.ref={s:r.s.slice(0,80),n:r.n.slice(0,200)}; if(typeof r.k==='string'&&r.k) x.ref.k=r.k.slice(0,80); };
  b.levels.forEach(function(l){ l.picks.forEach(refOk); }); b.extraPicks.forEach(refOk); rulesFix(b.rules);
  var advOk=function(x){ if(x&&typeof x==='object'&&x.adv!=null&&x.adv!=='yes'&&x.adv!=='no'&&x.adv!=='') delete x.adv; };
  b.levels.forEach(function(l){ l.picks.forEach(advOk); }); b.extraPicks.forEach(advOk); ['casting','martial','trade'].forEach(function(k){ ((b.traditions[k]||{}).grants||[]).forEach(advOk); });
  var sab=o.skillAbil; b.skillAbil={}; if(sab&&typeof sab==='object'&&!Array.isArray(sab)) Object.keys(sab).forEach(function(k){ var v=sab[k]; if(v&&typeof v==='object'&&own(ABS,v.a)&&typeof k==='string'&&k.length<80) b.skillAbil[k]={a:v.a,why:String(v.why==null?'':v.why).slice(0,200),sit:!!v.sit}; });
  var tr4=b.traditions.trade; if(tr4){ if(tr4.plus4!=null&&!Array.isArray(tr4.plus4)) delete tr4.plus4; else if(tr4.plus4) tr4.plus4=tr4.plus4.filter(function(x){ return typeof x==='string'; }); }
  ['casting','martial','trade'].forEach(function(k){ var T=b.traditions[k]; (T.grants||[]).forEach(refOk); (T.drawbacks||[]).forEach(refOk); (T.boons||[]).forEach(refOk); });
  if(b.rules.hpMethod&&!HPM.some(function(x){ return x[0]===b.rules.hpMethod; })) delete b.rules.hpMethod;
  var ss=o.sphSkills; b.sphSkills={}; if(ss&&typeof ss==='object'&&!Array.isArray(ss)) Object.keys(ss).forEach(function(k){ if(Array.isArray(ss[k])) b.sphSkills[k]=ss[k].filter(function(x){ return typeof x==='string'&&x; }); });
  b.theme=themeClean(o.theme); if(!b.theme) delete b.theme;
  b.sphDrawbacks=(Array.isArray(o.sphDrawbacks)?o.sphDrawbacks:[]).filter(function(d){ return d&&typeof d==='object'&&typeof d.sphere==='string'; }).map(function(d){ return {id:typeof d.id==='string'?d.id:uidG(),name:String(d.name||''),sphere:d.sphere,weight:Math.max(1,Math.min(9,n0(d.weight,1))),notes:String(d.notes||''),tk:d.tk==='skill'?'skill':'combat',ref:d.ref}; }); b.sphDrawbacks.forEach(function(d){ if(d.ref==null) delete d.ref; else refOk(d); });
  var sh=o.share; if(sh&&typeof sh==='object'&&/^[A-Za-z0-9_-]{16,96}$/.test(sh.id)&&typeof sh.uid==='string') b.share={id:sh.id,uid:sh.uid};
  b.parties=(Array.isArray(o.parties)?o.parties:[]).filter(function(x){ return x&&typeof x.pid==='string'&&typeof x.code==='string'&&typeof x.uid==='string'; }).map(function(x){ return {pid:x.pid,code:x.code,name:String(x.name||'').slice(0,80),uid:x.uid}; });
  if(['int','wis','cha','highest'].indexOf(b.castAbil)<0) b.castAbil='wis';
  if(AB.indexOf(b.pracAbil)<0) b.pracAbil='wis';
  /* base-sphere abilities saved without their library text (cloudPack): the text comes back from the library */
  abilWalk(b,abilRefill);
  /* portrait: both pictures valid, or none */
  /* portrait: the thumbnail, the picture's id in the store, ids replaced this session; an older save's card (img) or a file's
     parts (pics) stay until artAdopt moves them into the store. No thumbnail, no picture. */
  (function(){ var A=b.art&&typeof b.art==='object'&&!Array.isArray(b.art)?b.art:{}, n={th:artOk(A.th,ART_TMAX)?A.th:'',p:typeof A.p==='string'&&PIC_ID.test(A.p)?A.p:'',old:[]};
    n.old=(Array.isArray(A.old)?A.old:[]).filter(function(x,i,a){ return typeof x==='string'&&PIC_ID.test(x)&&x!==n.p&&a.indexOf(x)===i; }).slice(0,20);
    if(n.th){ if(artOk(A.img,ART_MAX)) n.img=A.img; var P=picClean(A.pics); if(P.c) n.pics=P; } else n.p='';
    if(!n.p&&!n.img&&!n.pics) n.th='';
    b.art=n; })();
  /* Play page layout: known cards only, each once across both columns and the hidden list */
  (function(){ var P=b.play&&typeof b.play==='object'&&!Array.isArray(b.play)?b.play:{}, seen={}, pk=function(a){ return (Array.isArray(a)?a:[]).filter(function(k){ if(typeof k!=='string'||!own(PLAY_N,k)||seen[k]) return false; seen[k]=1; return true; }); };
    b.play={L:pk(P.L),R:pk(P.R),hide:pk(P.hide)}; })();
  b.pracMore=(Array.isArray(b.pracMore)?b.pracMore:[]).filter(function(a,i,arr){ return AB.indexOf(a)>=0&&a!==b.pracAbil&&arr.indexOf(a)===i; });
  if(['int','wis','cha'].indexOf(b.opAbil)<0) b.opAbil='';
  if(['con','cha','none'].indexOf(b.hpAb)<0) b.hpAb='con';
  /* the level plan: entries of the right shape only (the dialog fills them again when you edit one) */
  b.plan=(Array.isArray(o.plan)?o.plan:[]).filter(function(e){ return e&&typeof e==='object'&&typeof e.cls==='string'&&(own(b.classes,e.cls)||e.newClass&&typeof e.newClass==='object'); }).slice(0,60).map(function(e){
    return {cls:e.cls,newClass:e.newClass&&typeof e.newClass==='object'?Object.assign(blankClass(),e.newClass):undefined,fcb:['hp','skill','other','none'].indexOf(e.fcb)>=0?e.fcb:'none',inc:own(ABN,e.inc)?e.inc:'',hp:n0(e.hp)||0,
      ranks:(function(r){ var o2={}; if(r&&typeof r==='object') Object.keys(r).forEach(function(k){ if(SKN[k]||/^x/.test(k)) o2[k]=Math.max(0,Math.floor(n0(r[k]))); }); return o2; })(e.ranks),
      feats:str(e.feats),talents:str(e.talents),features:str(e.features),picks:rows(e.picks)}; });
  /* the feat and feature rows (2026-11-12); older entries have only the text above */
  (Array.isArray(o.plan)?o.plan:[]).filter(function(e){ return e&&typeof e==='object'&&typeof e.cls==='string'&&(own(b.classes,e.cls)||e.newClass&&typeof e.newClass==='object'); }).slice(0,60).forEach(function(e,i){ var t=b.plan[i]; if(!t) return; if(Array.isArray(e.fr)) t.fr=luRowsClean(e.fr,false); if(Array.isArray(e.xr)) t.xr=luRowsClean(e.xr,true); });
  b.plan.forEach(function(e){ if(!e.newClass) delete e.newClass; }); if(!b.plan.length) delete b.plan;
  var mt=o.mount; if(mt&&typeof mt==='object'&&typeof mt.id==='string'&&b.companions.some(function(c){ return c.id===mt.id&&c.kind!=='host'; })) b.mount={id:mt.id,on:!!mt.on,frenzy:!!mt.on&&!!mt.frenzy}; else delete b.mount;
  var ps=b.possess; b.possess=ps&&typeof ps==='object'&&b.companions.some(function(c){ return c.id===ps.host; })?Object.assign({mode:'active',willing:false,lengthen:false,held:{}},ps):null;
  if(b.possess&&b.possess.mode!=='passive') b.possess.mode='active';
  return b;
}
/* a side-by-side summary of two or more copies of a character (name, saved, level and class, hit points, log size),
   so choosing between them isn't a guess between two times. Differences are in bold. */
function copySum(c){ var o={name:c.name||'Unnamed',saved:c.savedAt?new Date(c.savedAt).toLocaleString():'unknown',cls:'',hp:'',log:''};
  try{ var x=safeChar(c); if(!x) return o; o.cls=((x.levels||[]).length?'Level '+x.levels.length+' · ':'')+(classLineOf(x)||'no class yet'); var Dx=derive(x); o.hp=(Dx.hpMax-n0((x.hp||{}).dmg))+' / '+Dx.hpMax+' hp';
    o.log=x.log&&x.log[0]?String(x.log[0].t).slice(0,80):''; }catch(e){} return o; }
function copyCompare(list){ var S=list.map(function(x){ return copySum(x[1]); }), rows=[['name','Name'],['saved','Saved'],['cls','Level'],['hp','Hit points'],['log','Last log entry']];
  return '<table class="cmp" style="width:100%;border-collapse:collapse;margin:8px 0;font-size:13px"><tr><th></th>'+list.map(function(x){ return '<th style="text-align:left">'+esc(x[0])+'</th>'; }).join('')+'</tr>'+
    rows.map(function(r){ var vals=S.map(function(o){ return o[r[0]]; }), diff=vals.some(function(v){ return v!==vals[0]; }); if(vals.every(function(v){ return !v; })) return '';
      return '<tr><td class="note" style="padding:2px 8px 2px 0">'+r[1]+'</td>'+vals.map(function(v){ return '<td style="padding:2px 8px 2px 0">'+(diff&&r[0]!=='saved'?'<b>'+esc(v||'—')+'</b>':esc(v||'—'))+'</td>'; }).join('')+'</tr>'; }).join('')+'</table>'; }
/* sanitizeChar for data from outside (a file, a backup, a share link, the account): null instead of an error if
   the data is too damaged to clean, so callers can say so instead of leaving a blank page. Never saves anything. */
function safeChar(o){ safeChar.err=''; try{ return sanitizeChar(o); }catch(e){ safeChar.err=String(e&&e.message||e).slice(0,200); try{ console.error(e); }catch(x){} return null; } }
var DAMAGED='Part of that character is damaged, so the sheet can’t open it. Nothing was changed; the original file or saved copy is untouched.';
var _exp={evalF:evalF,safeChar:safeChar,derive:derive,blankChar:blankChar,blankClass:blankClass,sanitizeChar:sanitizeChar,stackLines:stackLines};

/* ===================== EXAMPLE CHARACTERS ===================== */
function tidyTalents(c,tk){ c.levels.forEach(function(l){ (l.picks||[]).forEach(function(p){ if(p.kind!=='talent') return; if(p.sphere) p.name=p.name.replace(/^[^:]+:\s*/,''); if(!p.tkind) p.tkind=p.sphere==='Equipment'?'combat':tk; }); }); }
function baseAb(sp){ var L=libFor(sp); return L?L.a.map(function(a){ return {name:a[0],text:a[1]}; }):[]; }
function sph(name,lvlNote,tk,extra){ return Object.assign({kind:'talent',name:name+' sphere',sphere:name,role:'sphere',tkind:tk,abilities:baseAb(name),notes:lvlNote||''},extra||{}); }
function tal(name,sphere,tk,extra){ return Object.assign({kind:'talent',name:name,sphere:sphere,tkind:tk,notes:''},extra||{}); }
/* Example 1: a high caster. Shows a casting tradition (drawbacks, a boon, a sphere drawback), sphere specialization (+1 CL and +1 DC on one sphere),
   spell points, blast actions, a Conjuration companion, shapeshift forms, aegis toggles that don't stack with worn items, magic item slots,
   charged items, a container, and a theme of its own. */
function exampleIncanter(){
  var c=blankChar();
  Object.assign(c,{name:'Ilyra Voss',race:'Human',alignment:'NG',pronouns:'she',deity:'',languages:'Common, Draconic, Elven, Ignan, Infernal, Sylvan, Terran',
    abil:{str:8,dex:14,con:14,int:17,wis:12,cha:10},racial:{str:0,dex:0,con:0,int:2,wis:0,cha:0},castAbil:'int',pracAbil:'int',
    bonusFeats:4,skillPerLevel:1,meta:{campaign:'Examples',status:'active',pin:false}});
  c.classes={inc:Object.assign(blankClass('Incanter'),{hd:6,bab:'1/2',good:['will'],skills:4,cast:'high',martial:'none',skill:'none',talents:'auto',bonusTalents:0,talx:'odd',
    classSkills:['appr','craft','fly','karc','kdun','keng','kgeo','khis','kloc','knat','knob','kpla','krel','ling','prof','spell'],
    features:'Bonus talents: 1 at every odd level (6 by 12th, set as “More talents from class features: 1 at every odd level”). Bonus feats at 1st, 2nd and every even level; the 3-point Destruction sphere specialization costs the ones at 1st, 2nd, 6th and 10th, leaving 4th, 8th and 12th (counted in “Bonus feats” on the Build tab, with the human feat). Specialization: Destruction sphere as a bonus sphere, +1 caster level with it, Intense Magic (+½ incanter level blast damage), Penetrating Blast (8th).'})};
  var hp=[6,4,3,5,4,3,4,5,3,4,4,5];
  c.levels=hp.map(function(h,i){ return {cls:'inc',hp:h,fcb:'hp',inc:(i+1)%4===0?'int':'',ranks:{},picks:[],note:''}; });
  var L=function(n){ return c.levels[n-1].picks; };
  L(1).push({kind:'feat',name:'Sphere Focus (Destruction)',notes:'+1 DC on Destruction abilities (a modifier on “Sphere DC: Destruction”).'},{kind:'feat',name:'Extra Spell Points',notes:'Human bonus feat. +2 spell points.'},
    {kind:'feature',name:'Specialization: Destruction sphere (3 points)',notes:'Intense Magic at 3rd, Penetrating Blast at 8th, Indestructible at 20th.'},
    sph('Destruction','Bonus sphere from the sphere specialization','magic',{role:'basefree'}),
    tal('Fire Blast','Destruction','magic',{notes:'(blast type, fire) The talent the Energy Focus drawback pays for.'}),sph('Conjuration','','magic'),sph('Alteration','','magic'));
  L(2).push(tal('Explosive Orb','Destruction','magic',{notes:'(blast shape)'}));
  L(3).push({kind:'feat',name:'Point-Blank Shot'},tal('Powerful Companion','Conjuration','magic',{notes:'(form) Ember: +2 Str, +1 per 2 Hit Dice.'}),tal('Avian Transformation','Alteration','magic',{notes:'(transformation)'}));
  L(4).push({kind:'feat',name:'Craft Wondrous Item',notes:'Incanter bonus feat'},tal('Searing Blast','Destruction','magic',{notes:'(blast type, fire) d8 damage dice. Same blast type group as Fire Blast, so Energy Focus allows it.'}));
  L(5).push({kind:'feat',name:'Precise Shot'},tal('Armored Companion','Conjuration','magic',{notes:'(form) Ember: +2 armor, +1 at every odd Hit Die beyond 1st.'}),tal('Lingering Transformation','Alteration','magic'));
  L(6).push(tal('Extended Range','Destruction','magic',{notes:'[range] Blasts reach medium range.'}));
  L(7).push({kind:'feat',name:'Empower Spell',notes:'Metamagic, +2 spell points'},tal('Size Change','Alteration','magic'),tal('Energy Resistance','Protection','magic',{notes:'(aegis, ward)'}));
  L(8).push({kind:'feat',name:'Reach Spell',notes:'Incanter bonus feat. Metamagic, +2 spell points'},tal('Selective Blast','Destruction','magic'));
  L(9).push({kind:'feat',name:'Quicken Spell',notes:'Metamagic, +4 spell points'},tal('Ranged Summoning','Conjuration','magic',{notes:'[range]'}),tal('Mass Aegis','Protection','magic',{notes:'[mass]'}));
  L(10).push(tal('Mass Alteration','Alteration','magic',{notes:'[mass] Tick several targets when taking a form on the Shapeshift tab.'}));
  L(11).push({kind:'feat',name:'Toughness'},tal('Energy Sphere','Destruction','magic',{notes:'(blast shape)'}),tal('Distant Protection','Protection','magic',{notes:'[range]'}));
  L(12).push({kind:'feat',name:'Extra Spell Points',notes:'Incanter bonus feat. +2 more (4 in all).'},tal('Link','Conjuration','magic',{notes:'[utility] Telepathic link with Ember.'}));
  c.traditions=blankTrads();
  Object.assign(c.traditions.casting,{on:true,name:'Ashwright Academy',notes:'Academy-trained pyromancers: loud, showy, staff in hand.',
    drawbacks:[{name:'Verbal Casting',kind:'general',weight:1,sphere:'',notes:'Can’t cast in silence; breaks stealth.'},{name:'Somatic Casting',kind:'general',weight:1,sphere:'',notes:'A free hand; spell failure in armor heavier than light.'},
      {name:'Focus Casting',kind:'general',weight:1,sphere:'',notes:'Her ashwood staff. Without it: concentration DC 20 + ½ CL.'},{name:'Magical Signs',kind:'general',weight:1,sphere:'',notes:'Sparks and the smell of smoke.'},
      {name:'Energy Focus',kind:'sphere',weight:1,sphere:'Destruction',notes:'Fire blasts only (and the fire blast type group).'}],
    boons:[{name:'Easy Focus',notes:'Concentration on a sphere ability is a move action.'}],
    grants:[{kind:'talent',name:'Protection sphere',sphere:'Protection',tkind:'magic',role:'sphere',notes:'',abilities:baseAb('Protection')},{kind:'talent',name:'Armored Magic',sphere:'Protection',tkind:'magic',notes:'(aegis)'}]});
  tidyTalents(c,'magic');
  c.skillRanks={spell:12,karc:12,kpla:12,knat:12,krel:12,fly:12,perc:12,khis:6,kloc:6,kdun:6,keng:6,kgeo:6,ling:6,knob:4,appr:4};
  c.groups=[{id:'g-aeg',name:'Aegis: Armored Magic + Deflection',on:true,kind:'buff',notes:'Two aegises (2 spell points), 1 hour per caster level. The deflection aegis is better than her ring, so the ring stops counting while it’s on.'},
    {id:'g-er',name:'Aegis: fire resistance',on:false,kind:'buff',notes:'Energy Resistance aegis.'},
    {id:'g-has',name:'Haste',on:false,kind:'buff',body:true,notes:'From an ally.'}];
  c.mods=[
    {id:'m1',src:'Headband of vast intelligence +4',target:'int',val:'4',type:'enhancement',when:'always'},
    {id:'m2',src:'Cloak of resistance +3',target:'saves',val:'3',type:'resistance',when:'always'},
    {id:'m3',src:'Ring of protection +2',target:'ac',val:'2',type:'deflection',when:'always'},
    {id:'m4',src:'Amulet of natural armor +1',target:'ac',val:'1',type:'natural armor',when:'always'},
    {id:'m5',src:'Sphere specialization (Destruction)',target:'cl.sphere.destruction',val:'1',type:'untyped',when:'always'},
    {id:'m6',src:'Sphere Focus (Destruction)',target:'dc.sphere.destruction',val:'1',type:'untyped',when:'always'},
    {id:'m7',src:'Extra Spell Points (taken twice)',target:'sp',val:'4',type:'untyped',when:'always'},
    {id:'m8',src:'Armored Magic',target:'ac',val:'3+floor(cl/5)',type:'armor',when:'toggle',group:'g-aeg'},
    {id:'m9',src:'Deflection',target:'ac',val:'1+floor(cl/5)',type:'deflection',when:'toggle',group:'g-aeg'},
    {id:'m10',src:'Energy Resistance',target:'resist.fire',val:'10+cl',type:'untyped',when:'toggle',group:'g-er'},
    {id:'m11',src:'Haste',target:'atk',val:'1',type:'untyped',when:'toggle',group:'g-has'},{id:'m12',src:'Haste',target:'ac',val:'1',type:'dodge',when:'toggle',group:'g-has'},
    {id:'m13',src:'Haste',target:'ref',val:'1',type:'dodge',when:'toggle',group:'g-has'},{id:'m14',src:'Haste',target:'speed',val:'min(30, basespeed)',type:'enhancement',when:'toggle',group:'g-has'},
    {id:'m15',src:'Point-Blank Shot',target:'atk.ranged',val:'1',type:'untyped',when:'sit',note:'within 30 ft. (blasts are ranged touch attacks)'},
    {id:'m16',src:'Toughness',target:'hp',val:'max(3, hd)',type:'untyped',when:'always'}];
  c.resources=[{id:'r1',name:'Spell points',max:'spmax',cur:23,reset:'long'},{id:'r2',name:'Penetrating Blast',max:'1+floor((lvl-8)/6)',cur:1,reset:'long'}];
  var blastDice='1d6 per odd caster level';
  c.actions=[
    {id:'a1',name:'Destructive blast',act:'standard',res:'r1',cost:'0',dcBase:'magic',dc:'',save:'',range:'medium',dur:'',unit:'',group:'',sphere:'Destruction',freq:'atwill',
      text:'Intense Magic adds half her incanter level to the damage. Energy Focus: only fire blast types.',
      fx:{atk:'rtouch',dmg:'ceil(cl/2)d6+max(1, floor(lvl/2))',dtype:'bludgeoning',area:''},
      aug:[Object.assign(augFrom(FXAUGN['fire blast']),{id:'au1',on:true}),Object.assign(augFrom(FXAUGN['searing blast']),{id:'au2'}),
        Object.assign(augFrom(FXAUGN['explosive orb']),{id:'au3',note:'Selective Blast: leave allies out of the burst.'}),Object.assign(augFrom(FXAUGN['energy sphere']),{id:'au4'}),
        Object.assign(augFrom(FXAUGN['spell point: 1 die per caster level']),{id:'au5'})]},
    {id:'a5',name:'Summon Ember',act:'standard',res:'r1',cost:'1',dcBase:'none',dc:'',save:'',range:'close',dur:'',unit:'',group:'',sphere:'Conjuration',freq:'res',
      text:'Concentration (a move action with Easy Focus).',aug:[{id:'au6',name:'Lasts without concentration',grp:'',on:false,cost:'1',n:'',die:'',add:'',addType:'',dtype:'',area:'',save:'',atk:'',note:'Ember stays {cl} minutes.'}]},
    {id:'a6',name:'Aegis',act:'standard',res:'r1',cost:'1',dcBase:'none',dc:'',save:'',range:'close',dur:'cl',unit:'hours',group:'g-aeg',sphere:'Protection',freq:'res',
      text:'Touch, or close range with Distant Protection. One aegis per spell point; Mass Aegis covers more creatures.'},
    {id:'a7',name:'Penetrating Blast',act:'free',res:'r2',cost:'1',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'',group:'',sphere:'Destruction',freq:'day1',
      text:'Roll twice to beat spell resistance with a blast; take the better.'}];
  c.companions=[(function(){ var k=blankComp('conj'); applyForm(k,'quadruped');
    return Object.assign(k,{id:'k-ember',name:'Ember',inc:{str:1,dex:1,con:0,int:0,wis:0,cha:0},
      mods:[{src:'Powerful Companion',target:'str',val:'2+floor(chd/2)',type:'untyped',on:true},{src:'Armored Companion',target:'ac',val:'2+floor((chd-1)/2)',type:'armor',on:true}],
      notes:'A hound of living cinders. Hit Dice follow her caster level (CL − ¼ CL). Its starting form talent is Powerful Companion; Armored Companion came later.'}); })()];
  c.forms=[{id:'f-hawk',name:'Hawk shape',tf:'avian',traits:[{k:'maneuver',p:'',legs:false,free:false,name:'',notes:'',group:''}],meld:'',group:'',notes:'Scouting from the air.'},
    {id:'f-big',name:'Towering form',tf:'blank',traits:[{k:'size',p:'1',legs:false,free:false,name:'',notes:'',group:''}],meld:'',group:'',notes:'Her own shape, one size larger (Size Change).'}];
  c.shapeOpt={lingT:true,massT:true};
  c.containers=[{id:'k-hav',name:'Handy haversack',wt:5,cap:120,extradim:true,price:2000,strBonus:0,where:''}];
  c.gear=[
    {id:'gi1',name:'Headband of vast intelligence +4',cat:'worn',slot:'headband',qty:1,wt:1,price:16000,where:'',notes:'Skills: Knowledge (planes), Spellcraft.'},
    {id:'gi2',name:'Cloak of resistance +3',cat:'worn',slot:'shoulders',qty:1,wt:1,price:9000,where:'',notes:''},
    {id:'gi3',name:'Ring of protection +2',cat:'worn',slot:'ring',qty:1,wt:0,price:8000,where:'',notes:''},
    {id:'gi4',name:'Ring of sustenance',cat:'worn',slot:'ring',qty:1,wt:0,price:2500,where:'',notes:''},
    {id:'gi5',name:'Amulet of natural armor +1',cat:'worn',slot:'neck',qty:1,wt:0,price:2000,where:'',notes:''},
    {id:'gi6',name:'Ashwood staff (casting focus)',cat:'gear',qty:1,wt:4,price:5,where:'',notes:'Focus Casting drawback.'},
    {id:'gi7',name:'Wand of cure light wounds',cat:'consumable',qty:1,wt:0,price:750,uses:37,usesMax:50,where:'',notes:''},
    {id:'gi8',name:'Potion of fly',cat:'consumable',qty:2,wt:0,price:750,where:'',notes:''},
    {id:'gi9',name:'Spellbook of notes and diagrams',cat:'gear',qty:1,wt:3,price:15,where:'k:k-hav',notes:''},
    {id:'gi10',name:'Rations (days)',cat:'gear',qty:6,wt:1,price:0.5,where:'k:k-hav',notes:''},
    {id:'gi11',name:'Bedroll',cat:'gear',qty:1,wt:5,price:0.1,where:'k:k-hav',notes:''}];
  c.money={pp:12,gp:3410,sp:6,cp:0};
  c.theme={preset:'ember',c:{}};
  c.notes.story='Example character: a 12th-level incanter. Things to look at: the Traditions tab (drawbacks paying for a boon and bonus spell points), the Talents tab (21 magic talents, with Protection paid by her tradition), Destruction’s own caster level and DC on its card, the Destructive blast action on the Sheet (switch its blast type, shape and extra spell point; the damage, area and cost follow), the Aegis toggle (its deflection beats her ring, so the ring stops counting), Ember on the Companions tab, two forms on the Shapeshift tab, and the ◐ Theme button (she uses Ember).';
  return c;
}
/* Example 2: a martial character. Shows an expert martial progression with a free bonus sphere, a martial tradition, Con as practitioner modifier,
   Unarmored Training and the class AC bonus, free skill ranks from Athletics and Bluster (a skill sphere through the Extra Skill Talent feat),
   a tension resource, stance-like toggles, a weapon with a special ability, a combat maneuver row, and a backpack. */
function exampleStriker(){
  var c=blankChar();
  Object.assign(c,{name:'Tova Rask',race:'Half-orc',alignment:'CG',pronouns:'she',languages:'Common, Orc',
    abil:{str:16,dex:14,con:15,int:10,wis:12,cha:8},racial:{str:0,dex:0,con:2,int:0,wis:0,cha:0},castAbil:'wis',pracAbil:'con',
    bonusFeats:0,skillPerLevel:0,meta:{campaign:'Examples',status:'active',pin:false}});
  c.classes={str:Object.assign(blankClass('Striker'),{hd:10,bab:'full',good:['fort','ref'],skills:4,cast:'none',martial:'expert',skill:'none',talents:'auto',bonusTalents:0,
    classSkills:['acro','climb','craft','escape','fly','heal','intim','knat','perc','perform','prof','ride','sense','sleight','stealth','surv','swim'],
    features:'Combat training (expert, Con), AC bonus, bare knuckles (Boxing), tension and tension techniques, striker arts (2nd, 5th, 8th, 11th), drill knuckle (ignores 5 DR or hardness at 12th), uncanny dodge, desperate tension, tension training, pummeling punisher, rising tension, improved uncanny dodge.'})};
  var hp=[10,7,8,6,9,7,8,6,7,9,8,7];
  c.levels=hp.map(function(h,i){ return {cls:'str',hp:h,fcb:'hp',inc:(i+1)%4===0?'con':'',ranks:{},picks:[],note:''}; });
  var L=function(n){ return c.levels[n-1].picks; };
  L(1).push({kind:'feat',name:'Extra Skill Talent',notes:'Gave the Bluster sphere.'},sph('Bluster','From Extra Skill Talent (the feat counts it)','skill'),
    {kind:'feature',name:'Bare Knuckles',notes:'Boxing as a bonus sphere.'},sph('Boxing','Bare Knuckles','combat',{role:'basefree'}),sph('Athletics','Run package (Acrobatics)','combat',{abilities:baseAb('Athletics').filter(function(a){ return !/\(package\)$/.test(a.name)||/^Run/.test(a.name); })}));
  L(2).push({kind:'feature',name:'Striker art: Adrenaline Surge',notes:'[Tension] Temporary hp equal to her Con modifier per tension spent.'},tal('Tight Guard','Boxing','combat'));
  L(3).push({kind:'feat',name:'Extra Skill Talent',notes:'Gave Frightening Threat.'},tal('Frightening Threat','Bluster','skill',{notes:'(quip) From Extra Skill Talent (the feat counts it)'}),tal('Heavy Counter','Boxing','combat'));
  L(4).push(tal('Greater Brute','Brute','combat'));
  L(5).push({kind:'feat',name:'Power Attack'},{kind:'feature',name:'Striker art: High Tension',notes:'+1 maximum tension.'},tal('Haymaker','Boxing','combat',{notes:'(counter)'}));
  L(6).push(tal('Mobile Striker','Athletics','combat'));
  L(7).push({kind:'feat',name:'Improved Initiative'},tal('Liver Shot','Boxing','combat',{notes:'(counter)'}));
  L(8).push({kind:'feature',name:'Striker art: Lightning Dodge',notes:'[Tension] +3 circumstance AC per 2 tension.'},tal('Takedown','Brute','combat',{notes:'(manhandle)'}));
  L(9).push({kind:'feat',name:'Dodge'},tal('Shoulder Roll','Boxing','combat'));
  L(10).push(tal('Violent Pressure','Boxing','combat'));
  L(11).push({kind:'feat',name:'Toughness'},{kind:'feature',name:'Striker art: High Tension',notes:'Taken again at 11th: +1 more maximum tension.'},tal('KO Focus','Boxing','combat'));
  L(12).push(tal('Smash','Brute','combat'));
  c.traditions=blankTrads();
  Object.assign(c.traditions.martial,{on:true,name:'Ironhand Pit',notes:'Pit fighters from the river docks. Proficient with simple weapons, light armor and bucklers (striker), and unarmed strikes.',
    grants:[{kind:'talent',name:'Brute sphere',sphere:'Brute',tkind:'combat',role:'sphere',notes:'',abilities:baseAb('Brute')},{kind:'talent',name:'Unarmored Training',sphere:'Equipment',tkind:'combat',notes:'+3 armor bonus, +1 per 3 base attack bonus, while unarmored and unencumbered.'}]});
  tidyTalents(c,'combat');
  c.sphSkills={Athletics:['acro'],Bluster:['intim']};
  c.skillRanks={perc:12,stealth:8,climb:6,sense:6,swim:4,surv:4,heal:4,acro:2,intim:2};
  c.weapons=[
    {id:'w1',name:'Unarmed strike',kind:'melee',abil:'str',dmgAbil:'str',mult:1,dice:'2d6',crit:'×2',dtype:'bludgeoning',range:'',enh:1,mw:false,atk:'',dmg:'',
      notes:'2d6 from 12 talents in unarmed spheres (Boxing and Brute).\nAmulet of mighty fists +1 flaming. Drill knuckle: ignores 5 points of DR or hardness.',
      props:[{id:'wp1',name:'Flaming',dmg:'1d6',dtype:'fire',when:'always',crit:'',atk:'',on:true,res:'',cost:'1',notes:''}]},
    {id:'w2',name:'Shove (Brute)',kind:'cmb',abil:'str',dmgAbil:'str',mult:1,dice:'',crit:'',range:'',enh:0,mw:false,atk:'',dmg:'',notes:'Push the target 5 ft., +5 ft. per 5 points it fails by.'}];
  c.groups=[{id:'g-pa',name:'Power Attack',on:false,kind:'option',notes:''},
    {id:'g-tg',name:'Tight Guard',on:false,kind:'option',notes:'After readying an action, total defense, or attacking with a light weapon (her unarmed strike counts).'},
    {id:'g-fo',name:'Fiery Offense (3 tension)',on:false,kind:'buff',notes:'Until the start of her next turn. Spend more or less tension: change the numbers.'},
    {id:'g-ld',name:'Lightning Dodge (4 tension)',on:false,kind:'buff',notes:'+3 AC per 2 tension, until the start of her next turn.'},
    {id:'g-has',name:'Haste',on:false,kind:'buff',body:true,notes:'From an ally.'}];
  c.mods=[
    {id:'m1',src:'Belt of physical might +2',target:'str',val:'2',type:'enhancement',when:'always'},{id:'m2',src:'Belt of physical might +2',target:'con',val:'2',type:'enhancement',when:'always'},
    {id:'m3',src:'Cloak of resistance +3',target:'saves',val:'3',type:'resistance',when:'always'},
    {id:'m4',src:'Ring of protection +2',target:'ac',val:'2',type:'deflection',when:'always'},
    {id:'m5',src:'Eyes of the eagle',target:'skill.perc',val:'5',type:'competence',when:'always'},
    {id:'m6',src:'Boots of striding and springing',target:'speed',val:'10',type:'enhancement',when:'always'},
    {id:'m7',src:'Boots of striding and springing',target:'skill.acro',val:'5',type:'competence',when:'sit',note:'jumping'},
    {id:'m8',src:'AC bonus (striker)',target:'ac',val:'min(con, lvl)',type:'untyped',when:'always',note:''}, /* the class feature adds to AC and CMD: a CMD row of its own */
    {id:'m28',src:'AC bonus (striker)',target:'cmd',val:'min(con, lvl)',type:'untyped',when:'always',note:'The class feature adds to CMD as well as AC.'},
    {id:'m10',src:'Counter Punch',target:'dmg.melee',val:'2+2*floor(bab/4)',type:'competence',when:'sit',note:'on a counter punch'},
    {id:'m11',src:'Unarmored Training',target:'ac',val:'3+floor(bab/3)',type:'armor',when:'always'},
    {id:'m12',src:'Power Attack',target:'atk.melee',val:'-(1+floor(bab/4))',type:'untyped',when:'toggle',group:'g-pa'},{id:'m13',src:'Power Attack',target:'dmg.melee',val:'2*(1+floor(bab/4))',type:'untyped',when:'toggle',group:'g-pa'},
    {id:'m14',src:'Tight Guard',target:'ac',val:'1+floor(bab/4)',type:'shield',when:'toggle',group:'g-tg'},{id:'m15',src:'Tight Guard',target:'cmd',val:'1+floor(bab/4)',type:'untyped',when:'toggle',group:'g-tg'},
    {id:'m16',src:'Fiery Offense',target:'atk.melee',val:'3',type:'circumstance',when:'toggle',group:'g-fo'},{id:'m17',src:'Fiery Offense',target:'dmg.melee',val:'3',type:'circumstance',when:'toggle',group:'g-fo'},
    {id:'m18',src:'Lightning Dodge',target:'ac',val:'6',type:'circumstance',when:'toggle',group:'g-ld'},
    {id:'m19',src:'Haste',target:'atk',val:'1',type:'untyped',when:'toggle',group:'g-has'},{id:'m20',src:'Haste',target:'ac',val:'1',type:'dodge',when:'toggle',group:'g-has'},
    {id:'m21',src:'Haste',target:'ref',val:'1',type:'dodge',when:'toggle',group:'g-has'},{id:'m22',src:'Haste',target:'speed',val:'min(30, basespeed)',type:'enhancement',when:'toggle',group:'g-has'},
    {id:'m23',src:'Haste',target:'extra.melee',val:'1',type:'untyped',when:'toggle',group:'g-has'},
    {id:'m24',src:'Dodge',target:'ac',val:'1',type:'dodge',when:'always'},
    {id:'m25',src:'Toughness',target:'hp',val:'max(3, hd)',type:'untyped',when:'always'},
    {id:'m26',src:'Improved Initiative',target:'init',val:'4',type:'untyped',when:'always'},
    {id:'m27',src:'Intimidating (half-orc)',target:'skill.intim',val:'2',type:'racial',when:'always'}];
  c.resources=[{id:'r1',name:'Tension',max:'con+floor(lvl/3)+2',cur:0,reset:'short0'},{id:'r2',name:'Martial focus',max:'1',cur:1,reset:'short'}];
  c.actions=[
    {id:'a1',name:'Counter Punch',act:'standard',res:'',cost:'0',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'',group:'',sphere:'Boxing',freq:'atwill',
      text:'Ready an attack against the next enemy that attacks her (or another trigger: 3 triggers at BAB 12). +8 competence damage. One (counter) talent: Haymaker or Liver Shot.'},
    {id:'a2',name:'Rapid Pummel',act:'swift',res:'r1',cost:'3',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'',group:'',sphere:'',freq:'res',
      text:'After an attack action or a combat maneuver: one more unarmed strike at −2. Pummeling Punisher: 2 more tension for two attacks at −4.'},
    {id:'a3',name:'Fiery Offense',act:'free',res:'r1',cost:'3',dcBase:'none',dc:'',save:'',range:'',dur:'1',unit:'round',group:'g-fo',sphere:'',freq:'res',
      text:'+1 circumstance on unarmed attack and damage rolls per tension.'},
    {id:'a4',name:'Lightning Dodge',act:'free',res:'r1',cost:'4',dcBase:'none',dc:'',save:'',range:'',dur:'1',unit:'round',group:'g-ld',sphere:'',freq:'res',
      text:'+3 circumstance AC per 2 tension.'},
    {id:'a5',name:'Adrenaline Surge',act:'free',res:'r1',cost:'1',dcBase:'none',dc:'',save:'',range:'',dur:'1',unit:'minute',group:'',sphere:'',freq:'res',
      text:'Temporary hp equal to her Con modifier per tension spent; they stack.'},
    {id:'a6',name:'Swift Focus',act:'swift',res:'r1',cost:'2',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'',group:'',sphere:'',freq:'res',text:'Regain martial focus.'},
    {id:'a7',name:'Frightening Threat',act:'standard',res:'',cost:'0',dcBase:'none',dc:'',save:'Will negates',range:'25+5*floor(lvl/2)',dur:'',unit:'',group:'',sphere:'Bluster',freq:'atwill',
      text:'Quip: demoralize with Intimidate; on a failed Will save the target is frightened until her next turn. Range: 25 ft. + 5 ft. per 2 Intimidate ranks.'},
    {id:'a8',name:'Takedown',act:'standard',res:'',cost:'0',dcBase:'none',dc:'',save:'',range:'',dur:'',unit:'',group:'',sphere:'Brute',freq:'atwill',text:'(manhandle) Knock a creature you shove prone.'}];
  c.containers=[{id:'k-bp',name:'Backpack (masterwork)',wt:4,cap:0,extradim:false,price:50,strBonus:1,where:''}];
  c.gear=[
    {id:'gi1',name:'Belt of physical might +2 (Str, Con)',cat:'worn',slot:'belt',qty:1,wt:1,price:10000,where:'',notes:''},
    {id:'gi2',name:'Amulet of mighty fists +1 flaming',cat:'worn',slot:'neck',qty:1,wt:0,price:8000,where:'',notes:'On the Unarmed strike row (enhancement 1, Flaming).'},
    {id:'gi3',name:'Cloak of resistance +3',cat:'worn',slot:'shoulders',qty:1,wt:1,price:9000,where:'',notes:''},
    {id:'gi4',name:'Ring of protection +2',cat:'worn',slot:'ring',qty:1,wt:0,price:8000,where:'',notes:''},
    {id:'gi5',name:'Eyes of the eagle',cat:'worn',slot:'eyes',qty:1,wt:0,price:2500,where:'',notes:''},
    {id:'gi6',name:'Boots of striding and springing',cat:'worn',slot:'feet',qty:1,wt:1,price:5500,where:'',notes:''},
    {id:'gi7',name:'Potion of cure moderate wounds',cat:'consumable',qty:3,wt:0,price:300,where:'',notes:'2d8+3'},
    {id:'gi8',name:'Potion of enlarge person',cat:'consumable',qty:1,wt:0,price:250,where:'',notes:''},
    {id:'gi9',name:'Climber’s kit',cat:'gear',qty:1,wt:5,price:80,where:'k:k-bp',notes:''},
    {id:'gi10',name:'Rations (days)',cat:'gear',qty:5,wt:1,price:0.5,where:'k:k-bp',notes:''},
    {id:'gi11',name:'Silk rope (50 ft.)',cat:'gear',qty:1,wt:5,price:10,where:'k:k-bp',notes:''}];
  c.money={pp:0,gp:2860,sp:14,cp:0};
  c.notes.story='Example character: a 12th-level striker. Things to look at: the Talents tab (12 expert talents, Boxing free from Bare Knuckles, Brute and Unarmored Training from her tradition), free skill ranks from Athletics (Acrobatics) and Bluster (Intimidate) on the Skills tab, Con as her practitioner modifier, her AC (the class bonus and Unarmored Training both count), tension as a resource the actions spend, and the Flaming unarmed strike.';
  return c;
}
