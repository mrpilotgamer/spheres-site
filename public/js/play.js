/* Spheres Character Sheet: js/play.js. Drawing the page: the header and tabs, the Play page (Sheet & Combat), sphere effects on actions, Workshop, Personas,
   the Card Deck, cohorts and Leadership, Sequence and Forbidden Lore.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== RENDER ===================== */
function firstName(u){ return String(u.name||'').split(' ')[0]||u.email||'your Google account'; }
/* Google refuses sign-in inside apps' built-in browsers (Discord, Messenger, Instagram…) */
var INAPP=/FBAN|FBAV|Instagram|Discord|Line\/|Snapchat|; ?wv\)|GSA\//.test(navigator.userAgent||'');
function acctHTML(){
  var h='';
  if(CL.user) h='<span class="acct" title="Signed in as '+esc(CL.user.name||'')+(CL.user.email?' ('+esc(CL.user.email)+')':'')+'">'+(CL.user.photo?'<img src="'+esc(CL.user.photo)+'" alt="" referrerpolicy="no-referrer">':'')+'<span><span class="acct-who">Signed in as <b>'+esc(firstName(CL.user))+'</b></span><br><span id="cloudStat" class="cstat'+(CL.bad?' bad':'')+'">'+esc(CL.status||'')+'</span> <button class="link" data-a="cloudRetry" id="cloudRetry"'+(CL.bad?'':' hidden')+'>Retry</button></span></span>';
  else if(CL.ready) h='<button data-a="signIn">Sign in with Google</button>';
  return h+(ch&&!UI.home?'<button data-a="home">Characters</button>':'');
}
function renderTop(){
  if(UI.party&&!UI.ro){ var P0=partyOf(UI.party.id)||{}; $('cname').textContent='Party: '+(P0.name||''); $('subline').textContent='GM view · updates live'; $('quick').innerHTML=acctHTML()+'<button data-a="partyClose">Back to characters</button>'; $('tabs').innerHTML=''; $('tabbar').hidden=true; return; }
  if(!ch||UI.home){ $('cname').textContent=UI.home?'Your characters':'Spheres character sheet'; $('subline').textContent='Pathfinder 1e with Spheres of Power, Might and Guile'; $('quick').innerHTML=acctHTML(); $('tabs').innerHTML=''; $('tabbar').hidden=true; return; }
  $('cname').innerHTML=UI.ro?esc(ch.name||'Unnamed character'):'<button class="namebtn" data-a="editName" title="Rename (Build tab)">'+esc(ch.name||'Unnamed character')+'</button>';
  $('subline').textContent=[classLine(),ch.race,ch.alignment,ch.pronouns].filter(Boolean).join(' · ');
  var HP=hpObj(), cur=D.hpMax-n0(HP.dmg), pct=D.hpMax?Math.max(0,Math.min(100,cur/D.hpMax*100)):0, PH=possHost();
  $('quick').innerHTML=(D.form?'<span class="tag gold">In form: '+esc(D.form.name)+'</span>':'')+(PH?'<span class="tag gold">Possessing '+esc(PH.name||'a host')+' ('+(possActive()?'active':'passive')+')</span>':'')+'<div class="minihp"><span class="note">HP <b style="color:var(--ink)">'+cur+'</b> / '+D.hpMax+(n0(HP.temp)?' · temp '+n0(HP.temp):'')+(n0(HP.non)?' · nonlethal '+n0(HP.non):'')+'</span><div class="bar"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></div></div>'+
    (UI.ro?'<span class="tag gold">Read-only</span><span class="note">'+esc(UI.ro.label||'')+'</span><button data-a="roCopy" title="Make your own copy of this character, to change as you like. The original isn’t affected.">Save a copy to my characters</button><button class="primary" data-a="roExit">'+esc(UI.ro.back||'Close')+'</button>':
    (ch.rules.xp&&xpInfo().ready?'<span class="tag gold">Can level up</span>':'')+'<button class="primary" data-a="levelUp">Level Up</button>'+(CL.user?'':'<button data-a="saveFile">Save file</button>')+'<button data-a="undo" id="undoBtn"'+(hist.length?' title="Undo ('+hist.length+' step'+(hist.length>1?'s':'')+' back; Ctrl+Z)"':' disabled')+'>Undo'+(hist.length?' <span class="note">'+hist.length+'</span>':'')+'</button>'+(redoH.length?'<button data-a="redo" id="redoBtn" title="Redo ('+redoH.length+'; Ctrl+Shift+Z or Ctrl+Y)">Redo <span class="note">'+redoH.length+'</span></button>':'')+acctHTML());
  var g=groupOf(UI.tab), G=TGROUPS.filter(function(x){ return x[0]===g; })[0];
  $('tabbar').hidden=false;
  $('tabs').innerHTML='<div class="tabgroups">'+TGROUPS.filter(function(x){ return tabsShown(x).length; }).map(function(x){ return '<button data-tgrp="'+x[0]+'" aria-pressed="'+(x[0]===g)+'">'+x[1]+'</button>'; }).join('')+'</div>'+
    '<div class="tabs" role="tablist" aria-label="'+esc(G[1])+'">'+tabsShown(G).map(function(k){ var on=UI.tab===k, hid=!tabOn(k); return '<button role="tab" id="tab-'+k+'" data-tab="'+k+'" aria-selected="'+on+'" aria-controls="main" tabindex="'+(on?0:-1)+'"'+(hid?' class="tabhid" title="Hidden tab: showing while you’re here"':'')+'>'+esc(TABN[k])+'</button>'; }).join('')+'</div>'+
    '<button class="mini tabcfg" data-a="tabsCfg" aria-label="Choose which tabs show" title="Choose which tabs show">⚙<span class="tc-t"> Tabs</span></button>'+
    '<button class="mini tabcfg" data-a="themeCfg" aria-label="Colors for this character" title="Colors for this character">◐<span class="tc-t"> Theme</span></button>'+
    '<span class="tabhp">HP <b>'+cur+'</b> / '+D.hpMax+(n0(HP.temp)?' +'+n0(HP.temp):'')+'</span>'; roLock($('tabs'));
  /* keep the selected tab in view on narrow screens (the strip scrolls sideways) */
  var st=$('tabs').querySelector('.tabs'), sel=st&&st.querySelector('[aria-selected=true]');
  if(sel&&st.scrollWidth>st.clientWidth) st.scrollLeft=Math.max(0,sel.offsetLeft-st.offsetLeft-(st.clientWidth-sel.offsetWidth)/2);
}
/* "athletics" and "Athletics" are one sphere: use the first spelling everywhere */
function normSph(c){ var canon={}, fix=function(v){ var t=String(v||'').trim(), k=sphKey(t); if(!k) return v; if(!canon[k]) canon[k]=t; return canon[k]; };
  pickRefsOf(c).forEach(function(p){ if(p.kind==='talent'&&String(p.sphere||'').trim()) p.sphere=fix(p.sphere); });
  ((c.traditions.casting||{}).drawbacks||[]).forEach(function(d){ if(d.kind==='sphere'&&String(d.sphere||'').trim()) d.sphere=fix(d.sphere); });
  (c.sphDrawbacks||[]).forEach(function(d){ d.sphere=fix(d.sphere); });
  if(c.sphSkills) Object.keys(c.sphSkills).forEach(function(k){ var to=fix(k); if(to!==k){ if(!c.sphSkills[to]) c.sphSkills[to]=c.sphSkills[k]; delete c.sphSkills[k]; } });
  if(c.sphOrder) c.sphOrder=c.sphOrder.map(fix).filter(function(v,i,a){ return a.indexOf(v)===i; }); }
function pickRefsOf(c){ var o=[]; (c.levels||[]).forEach(function(l){ (l.picks||[]).forEach(function(p){ o.push(p); }); }); (c.extraPicks||[]).forEach(function(p){ o.push(p); }); ['casting','martial','trade'].forEach(function(k){ ((c.traditions[k]||{}).grants||[]).forEach(function(g){ o.push(g); }); }); return o; }
function render(){
  if(ch&&!UI.ro) normSph(ch);
  if(ch){ ensureIds(ch); D=derive(ch); }
  if(!UI.themeDlg) applyTheme(ch&&!UI.home&&(!UI.party||UI.ro)?ch.theme:null);
  renderTop();
  var m=$('main');
  if(UI.party&&!UI.ro){ m.removeAttribute('role'); m.removeAttribute('aria-labelledby'); m.innerHTML=partyHTML(); return; }
  if(!ch||UI.home){ m.removeAttribute('role'); m.removeAttribute('aria-labelledby'); m.innerHTML=homeHTML(); homeFilter(); return; }
  var f={deck:rDeck,pers:rPers,ws:rWs,hist:rHist,shape:rShape,poss:rPoss,sheet:rSheet,build:rBuild,trad:rTrad,comp:rComp,skills:rSkills,picks:rPicks,talents:rTalents,mods:rMods,acts:rActs,gear:rGear,notes:rNotes,rules:rRules,save:rSave,plan:rPlan}[UI.tab]||rSheet;
  m.setAttribute('aria-labelledby','tab-'+UI.tab);
  m.innerHTML=f(); UI.lastOpen=UI.openNew; UI.openNew=null; roLock(m);
}
/* signed in, on this device and in the account, and this device's copy is newer: 'saving' while a save is on its way, else true */
function charUnsent(x){ if(!CL.user||!CL.list||!x.cloud||!x.local||x.locAt<=x.cloudAt) return false; return ch&&ch.id===x.id&&(pushT||pushing||pushQ.some(function(q){ return q.id===x.id; }))?'saving':true; }
function charRow(x){ var cur=ch&&ch.id===x.id, m=x.meta, unsent=charUnsent(x), find=[x.name,x.summary,m.campaign,STATN[m.status]].join(' ').toLowerCase();
  return '<div class="charrow'+(cur?' cur':'')+'" data-find="'+esc(find)+'"><button class="pin'+(m.pin?' on':'')+'" data-a="pinChar" data-id="'+esc(x.id)+'" aria-pressed="'+m.pin+'" title="'+(m.pin?'Unpin':'Pin to the top')+'" aria-label="'+(m.pin?'Unpin ':'Pin ')+esc(x.name||'character')+'">'+(m.pin?'★':'☆')+'</button>'+artThumb(x.pic,'','')+
    '<span style="flex:1 1 220px"><b style="font-size:16px">'+esc(x.name||'Unnamed character')+'</b>'+(cur?' <span class="tag gold">open</span>':'')+(m.status!=='active'?' <span class="tag">'+esc(STATN[m.status])+'</span>':'')+'<br><span class="note">'+esc(x.summary||'No levels yet')+(x.savedAt?' · saved '+esc(new Date(x.savedAt).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})):'')+'</span><br>'+
      (m.pin&&m.campaign?'<span class="tag">'+esc(m.campaign)+'</span> ':'')+(x.cloud?'<span class="tag">In your account</span> ':'')+(x.local?'<span class="tag">On this device</span>':'')+
      (unsent==='saving'?' <span class="tag">Saving…</span>':unsent?' <span class="tag bad" title="This device has changes your account doesn’t have yet">Not yet in your account</span>':'')+'</span>'+
    '<span class="row" style="margin:0"><button class="mini primary" data-a="openChar" data-id="'+esc(x.id)+'">'+(cur?'Back to it':'Open')+'</button>'+
      '<button class="mini" data-a="orgChar" data-id="'+esc(x.id)+'">Organize…</button><button class="mini" data-a="dupChar" data-id="'+esc(x.id)+'">Duplicate</button>'+
      (CL.user&&!x.cloud?'<button class="mini" data-a="uploadChar" data-id="'+esc(x.id)+'">Save to account</button>':'')+(unsent===true?'<button class="mini primary" data-a="uploadChar" data-id="'+esc(x.id)+'">Send now</button>':'')+
      '<button class="mini danger" data-a="removeChar" data-id="'+esc(x.id)+'" data-c="'+(x.cloud?1:0)+'">Delete</button></span></div>'; }
/* live search on the Characters screen: hide rows, open groups that match */
function homeFilter(){ var q=String(UI.homeQ||'').trim().toLowerCase(), m=$('main'), any=false; if(!m) return;
  m.querySelectorAll('.charrow[data-find]').forEach(function(r){ var hit=!q||r.dataset.find.indexOf(q)>=0; r.hidden=!hit; if(hit) any=true; });
  m.querySelectorAll('.campgrp,details.arch').forEach(function(g){ var n=[].filter.call(g.querySelectorAll('.charrow'),function(r){ return !r.hidden; }).length; g.hidden=!!q&&!n; if(q&&n&&g.tagName==='DETAILS') g.open=true; });
  var none=$('homeNone'); if(none) none.hidden=!q||any; }
function homeHTML(){
  var h='<div class="start" style="max-width:760px">';
  /* account */
  h+='<section class="card">';
  if(CL.user) h+='<div class="cardhead"><h2>Signed in as '+esc(firstName(CL.user))+'</h2><button class="mini" data-a="signOut">Sign out</button></div><p class="note">'+esc(CL.user.name)+(CL.user.email?' · '+esc(CL.user.email):'')+'. Your characters save to your Google account as you play and open on any device you sign in on.</p>';
  else if(CL.ready) h+='<h2>Keep your characters in your Google account</h2><p class="note">Sign in and every change saves to your account, so your characters follow you to any phone or computer. Without signing in they save in this browser only.</p>'+(INAPP?'<p class="note warn">You seem to be in an app’s built-in browser (Discord, Messenger…). Google doesn’t allow signing in there: open this page in Chrome or Safari.</p>':'')+'<div class="row"><button class="primary" data-a="signIn">Sign in with Google</button></div>';
  else if(HOSTED&&!CL.failed) h+='<h2>Connecting…</h2><p class="note">Getting Google sign-in ready. You can start right away: everything saves in this browser meanwhile.</p>';
  else h+='<h2>Saving</h2><p class="note">'+(CL.failed?'Couldn’t reach Google just now, so sign-in is off. ':'Opened as a file, the sheet saves in this browser. ')+'“Save file” downloads a copy with the character inside, to keep anywhere.</p>';
  h+='</section>';
  /* characters: account + this device, merged by id, grouped by campaign */
  var list=homeList(), so=UI.homeSort||'recent', q=String(UI.homeQ||'').trim().toLowerCase();
  list.sort(so==='name'?function(a,b){ return String(a.name||'').localeCompare(String(b.name||'')); }:so==='level'?function(a,b){ return b.level-a.level||b.savedAt-a.savedAt; }:function(a,b){ return b.savedAt-a.savedAt; });
  h+='<section class="card"><div class="cardhead"><h2>Characters</h2><span class="row" style="margin:0"><button class="mini primary" data-a="newChar">New character</button><button class="mini" data-a="importJson">Import…</button></span></div>';
  if(CL.user&&!CL.list) h+='<p class="note">Loading your characters…</p>';
  if(!list.length) h+='<p class="empty">No characters yet. Start a new one, import a save, or try an example below.</p>';
  else {
    h+='<div class="row hometools"><input type="search" id="homeQ" placeholder="Search name, class, campaign…" aria-label="Search characters" value="'+esc(UI.homeQ||'')+'" style="flex:1 1 200px">'+
      '<span class="row seg" style="margin:0" role="group" aria-label="Sort">'+[['recent','Recent'],['name','Name'],['level','Level']].map(function(x){ return '<button class="mini" data-a="homeSort" data-k="'+x[0]+'" aria-pressed="'+(so===x[0])+'">'+x[1]+'</button>'; }).join('')+'</span></div>';
    var pins=list.filter(function(x){ return x.meta.pin; }), rest=list.filter(function(x){ return !x.meta.pin; }), groups={};
    rest.forEach(function(x){ var k=x.meta.campaign||''; (groups[k]=groups[k]||[]).push(x); });
    var keys=Object.keys(groups).sort(function(a,b){ return !a?1:!b?-1:a.localeCompare(b); });
    var multi=keys.length>1||!!keys[0]||pins.length;
    if(pins.length) h+='<div class="campgrp"><h3 class="camph">★ Pinned</h3>'+pins.map(charRow).join('')+'</div>';
    keys.forEach(function(k){ var g=groups[k], act=g.filter(function(x){ return !ARCHIVED[x.meta.status]; }), arc=g.filter(function(x){ return ARCHIVED[x.meta.status]; });
      var body=act.map(charRow).join('')+(arc.length?'<details class="arch" data-keep="arch-'+esc(slug(k||'unsorted'))+'"><summary>Archived ('+arc.length+')</summary>'+arc.map(charRow).join('')+'</details>':'');
      if(!multi){ h+=body; return; }
      h+='<details class="campgrp" data-keep="camp-'+esc(slug(k||'unsorted'))+'" data-camp="'+esc(k)+'" open><summary class="camph"><span>'+esc(k||'Unsorted')+'</span> <span class="tag">'+g.length+'</span>'+(k?'<button class="link" data-a="campRename" data-k="'+esc(k)+'" style="font-size:12.5px;margin-left:auto">Rename</button>':'')+'</summary>'+body+'</details>'; });
    h+='<p class="empty" id="homeNone" hidden>No characters match.</p>';
  }
  h+='<div class="row" style="margin-top:12px">'+(list.length?'<button class="mini" data-a="backupAll">Back up all characters</button>':'')+'<span class="note">'+(list.length?'One file with every character; restore it with Import.':'')+'</span></div>';
  h+='</section>';
  h+=partiesInCard()+partiesCard();
  h+='<section class="card"><h2>Try an Example</h2><p class="note">Two 12th-level characters that show what the sheet does. Each opens as a new character you can change.</p><div class="row"><button data-a="example" data-k="incanter">Ilyra Voss (caster, Incanter 12)</button><button data-a="example" data-k="striker">Tova Rask (martial, Striker 12)</button></div></section>';
  return h+'</div>';
}
function startHTML(){
  return '<div class="start"><section class="card"><h2>Start a Character</h2><p class="note">One file holds one character. Everything you enter is saved in this browser as you go, and “Save file” downloads a copy of this sheet with the character inside, to keep in Drive or anywhere.</p>'+
    '<div class="row"><button class="primary" data-a="newChar">New character</button><button data-a="importJson">Import a save…</button></div></section>'+
    '<section class="card"><h2>Or look around with an example</h2><p class="note">Two 12th-level characters that show what the sheet does. Change anything; it’s yours to play with.</p><div class="row"><button data-a="example" data-k="incanter">Ilyra Voss (caster, Incanter 12)</button><button data-a="example" data-k="striker">Tova Rask (martial, Striker 12)</button></div></section></div>';
}

/* ---------- arranging the Play page (Sheet & Combat) ----------
   ch.play = {L:[keys], R:[keys], hide:[keys]}: the two columns top to bottom, and the cards taken off the page. Empty L and R
   mean the standard layout (PLAY_L, PLAY_R), so old saves need no conversion. A card missing from the saved lists (one added
   in a later version, or one just shown again) goes back into its standard column, after the card it follows there. On a
   phone the columns stack: left, then right. Possession and a form's strip stay pinned at the top of the right column.
   UI.playArr: the Arrange view (handles, ↑ ↓ ⇄, Hide, Reset), never saved; there a card that isn't drawn now (no companions,
   no potions) shows as a stub so it can be placed. Folded cards are per browser and character, like the companion cards
   (UI.playFold, localStorage 'spheres-play-fold:<id>'), so read-only viewers can fold too. */
var PLAY_L=['hp','abil','def','sph','mount','comp'], PLAY_R=['art','pers','seq','buffs','atk','res','cons','acts','log'];
var PLAY_N={art:'Portrait',hp:'Hit Points',abil:'Ability Scores',def:'Defense',sph:'Spheres',mount:'Mount',comp:'Companions',pers:'Persona',seq:'Sequence',buffs:'Buffs, Stances & Conditions',atk:'Attacks',res:'Resources',cons:'Potions, Scrolls & Wands',acts:'Actions',log:'Log'};
/* cards any character can come to have get a stub in the Arrange view; Persona and Sequence (class features) only show when drawn */
var PLAY_WHEN={art:'once you add a picture on the Notes tab',sph:'once you have a caster level, martial talents or a tradition',mount:'while a companion is your mount',comp:'while a companion is present',cons:'while you carry potions, scrolls or wands'};
/* the cards drawn in each column (UI.playShown, from the last paint): ↑ ↓ step over the ones that aren't */
function playStep(col,k,d){ var sh=UI.playShown||{}, i=col.indexOf(k); for(var j=i+d;j>=0&&j<col.length;j+=d) if(sh[col[j]]) return j; return -1; }
function playLay(){ var P=ch.play||{}, hide=(P.hide||[]).slice(), L, R;
  if(!(P.L||[]).length&&!(P.R||[]).length){ L=PLAY_L.slice(); R=PLAY_R.slice(); }
  else { L=(P.L||[]).slice(); R=(P.R||[]).slice();
    [[PLAY_L,L],[PLAY_R,R]].forEach(function(x){ x[0].forEach(function(k,i){ if(L.indexOf(k)>=0||R.indexOf(k)>=0) return;
      var prev=x[0].slice(0,i).reverse().filter(function(p){ return x[1].indexOf(p)>=0; })[0]; x[1].splice(prev?x[1].indexOf(prev)+1:0,0,k); }); }); }
  var on=function(k){ return hide.indexOf(k)<0; };
  return {L:L.filter(on),R:R.filter(on),hide:hide}; }
function playSet(Y){ var same=Y.L.join()===PLAY_L.filter(function(k){ return Y.hide.indexOf(k)<0; }).join()&&Y.R.join()===PLAY_R.filter(function(k){ return Y.hide.indexOf(k)<0; }).join();
  ch.play={L:same?[]:Y.L.slice(),R:same?[]:Y.R.slice(),hide:Y.hide.slice()}; }
function playFoldMap(){ if(!UI.playFold||UI.playFold.id!==ch.id){ var m=lsGet('spheres-play-fold:'+ch.id); UI.playFold={id:ch.id,m:m&&typeof m==='object'&&!Array.isArray(m)?m:{}}; } return UI.playFold.m; }
function playCard(k,html,Y,sum){ var arr=!!UI.playArr&&!UI.ro, col=Y.L.indexOf(k)>=0?Y.L:Y.R, left=col===Y.L, fold=!arr&&!!own(playFoldMap(),k), nm=PLAY_N[k];
  if(!html){ if(!arr||!PLAY_WHEN[k]) return ''; html='<section class="card"><div class="cardhead"><h2>'+esc(nm)+'</h2></div><p class="note" style="margin:0">Not on the page right now: it shows '+esc(PLAY_WHEN[k]||'when it has something to show')+'.</p></section>'; }
  var ctl=arr?'<span class="row pctl" style="margin:0">'+dragH('play',k)+
      '<button class="mini" data-a="pMv" data-k="'+k+'" data-d="-1" title="Move up" aria-label="Move '+esc(nm)+' up"'+(playStep(col,k,-1)<0?' disabled':'')+'>↑</button>'+
      '<button class="mini" data-a="pMv" data-k="'+k+'" data-d="1" title="Move down" aria-label="Move '+esc(nm)+' down"'+(playStep(col,k,1)<0?' disabled':'')+'>↓</button>'+
      '<button class="mini" data-a="pSide" data-k="'+k+'" title="To the '+(left?'right':'left')+'-hand column" aria-label="Move '+esc(nm)+' to the '+(left?'right':'left')+'-hand column">'+(left?'→':'←')+'</button>'+
      '<button class="mini" data-a="pHide" data-k="'+k+'" title="Take it off the page (bring it back from Hidden cards)">Hide</button></span>'
    :'<button class="mini pfold" data-a="pFold" data-k="'+k+'" aria-expanded="'+!fold+'" title="'+(fold?'Show the whole card':'Fold to its heading')+'" aria-label="'+(fold?'Unfold':'Fold')+' '+esc(nm)+'">'+(fold?'▸':'▾')+'</button>';
  html=html.replace('<section class="card"',function(){ return '<section class="card pcard'+(fold?' folded':'')+'" id="play-'+k+'"'+(arr?' data-drop="play" data-id="'+k+'"':''); });
  if(html.indexOf('<div class="cardhead"><h2>')<0) return html;
  return html.replace('<div class="cardhead"><h2>',function(){ return '<div class="cardhead"><span class="phead">'+(arr?'':ctl)+'<h2>'; })
    .replace('</h2>',function(){ return '</h2>'+(fold&&sum?'<span class="note">'+sum+'</span>':'')+(arr?ctl:'')+'</span>'; }); }
function playPage(C,pinned,S){ var Y=playLay(), arr=!!UI.playArr&&!UI.ro, H={}; UI.playShown={};
  Y.L.concat(Y.R).forEach(function(k){ H[k]=C[k]?C[k]():''; if(H[k]||(arr&&PLAY_WHEN[k])) UI.playShown[k]=1; });
  var col=function(L,side){ return L.map(function(k){ return playCard(k,H[k],Y,S[k]); }).join('')+(arr?'<div class="pend" data-drop="play" data-id="@'+side+'">Drop here for the bottom of this column</div>':''); };
  var bar=UI.ro?'':arr?'<section class="card parrbar"><div class="cardhead"><h2>Arrange This Page</h2><span class="row" style="margin:0"><button class="mini" data-a="pReset"'+(!(ch.play.L||[]).length&&!(ch.play.R||[]).length&&!(ch.play.hide||[]).length?' disabled':'')+'>Reset layout</button><button data-a="pArr">Done</button></span></div>'+
      '<p class="note" style="margin:0">'+(FINE?'Drag a card by ⠿, or move it with':'Move a card with')+' ↑ ↓ within its column, and with → ← to the other one. On a phone the two columns stack, left first. Hide takes a card off this page only: what it adds to your numbers still counts. Saved with the character.</p>'+
      (Y.hide.length?'<div class="row" style="margin:8px 0 0"><span class="note">Hidden cards:</span>'+Y.hide.map(function(k){ return '<button class="mini" data-a="pShow" data-k="'+k+'" title="Put it back on the page">+ '+esc(PLAY_N[k])+'</button>'; }).join('')+'</div>':'')+'</section>'
    :'<div class="row parr"><button class="mini" data-a="pArr" title="Move, hide or bring back the cards on this page">Arrange</button></div>';
  return bar+'<div class="cols'+(arr?' arranging':'')+'"><div class="col">'+col(Y.L,'L')+'</div><div class="col">'+pinned+col(Y.R,'R')+'</div></div>'; }
/* ---------- SHEET & COMBAT ---------- */
function rSheet(){
  var HP=hpObj(), PH=possActive()?possHost():null, cur=D.hpMax-n0(HP.dmg), C={};
  /* each card of the Play page draws itself; playPage puts them in the player's order (ch.play) */
  C.hp=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Hit Points'+(PH?': '+esc(PH.name||'host'):'')+'</h2><span class="note">'+(cur<=0?(cur<=-D.score.con?'<span class="bad">Dead</span>':cur===0?'<span class="warn">Disabled</span>':HP.stable?'<span class="warn">Stable (unconscious)</span>':'<span class="bad">Dying: Con check each round</span>'):(n0(HP.non)>=cur?'<span class="warn">Staggered or unconscious (nonlethal)</span>':''))+'</span></div>'+
    '<div class="row" style="justify-content:space-between"><span><span class="big">'+cur+'</span> / '+D.hpMax+(n0(HP.temp)?' <span class="tag gold">+'+n0(HP.temp)+' temp</span>':'')+(n0(HP.non)?' <span class="tag">'+n0(HP.non)+' nonlethal</span>':'')+'</span>'+
    '<button class="link" data-a="why" data-k="hp">How it adds up</button></div>'+
    '<div class="bar"><i class="'+(cur<=D.hpMax/4?'crit':cur<=D.hpMax/2?'low':'')+'" style="width:'+(D.hpMax?Math.max(0,Math.min(100,cur/D.hpMax*100)):0)+'%"></i></div>'+
    '<div class="row"><input type="number" id="amt" min="0" value="'+UI.amt+'" aria-label="Amount"><button data-a="hpDo" data-k="dmg">Damage</button><button data-a="hpDo" data-k="heal">Heal</button><button data-a="hpDo" data-k="temp">Temp hp</button><button data-a="hpDo" data-k="non">Nonlethal</button><button data-a="hpFull"'+(n0(HP.dmg)||n0(HP.non)?'':' disabled')+'>Heal to full</button></div>'+(PH?'<p class="note" style="margin:0">Damage and healing go to the host body. Your own body: '+(D.ownHpMax-n0(ch.hp.dmg))+' / '+D.ownHpMax+' hp.</p>':'')+
    (cur<0&&cur>-D.score.con?'<div class="row">'+fC(PH?'companions.'+ch.companions.indexOf(PH)+'.stable':'hp.stable','Stable (stops the Con checks; no more hp lost)')+'</div>':'')+
    '<div class="row"><span class="note">Negative levels</span><button class="mini" data-a="negAdj" data-n="-1" aria-label="One fewer">−</button><b>'+n0(ch.negLevels)+'</b><button class="mini" data-a="negAdj" data-n="1" aria-label="One more">+</button></div></section>';
  return h; };
  /* abilities */
  C.abil=function(){ return '<section class="card"><div class="cardhead"><h2>Ability Scores</h2></div><div class="tiles abil">'+AB.map(function(a){ return tileB(a,ABS[a],scTxt(a),mdTxt(a),trend(a)); }).join('')+'</div></section>'; };
  /* defence */
  C.def=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Defense</h2></div><div class="tiles">'+
    tileB('ac','AC',D.ac,'touch '+D.touch+' · flat-footed '+D.ff,trend('ac'))+tileB('fort','Fortitude',sgn(D.fort),'',trend('fort'))+tileB('ref','Reflex',sgn(D.ref),'',trend('ref'))+tileB('will','Will',sgn(D.will),'',trend('will'))+
    tileB('cmd','CMD',D.cmd,'',trend('cmd'))+tileB('init','Initiative',sgn(D.init),'',trend('init'))+tileB('speed','Speed',D.speed+' ft',(D.speed?'run '+D.run+' · charge '+D.charge:Object.keys(D.moves).length?'no land speed':'can’t move'),trend('speed'))+
      Object.keys(D.moves).map(function(m){ return tileB('speed.'+m,{climb:'Climb',swim:'Swim',fly:'Fly',burrow:'Burrow'}[m],D.moves[m]+' ft',m==='fly'?(D.flyMan||'average'):''); }).join('')+
      (Object.keys(D.dr).length?tile('DR',Object.keys(D.dr).map(function(b){ return esc(D.dr[b].v+'/'+b); }).join(', '),Object.keys(D.dr).map(function(b){return D.dr[b].src;}).filter(Boolean).map(esc).join(', ')):'')+
      (D.hardness>0?tileB('hardness','Hardness',D.hardness,'subtract from each hit'):'')+
      Object.keys(D.resist).map(function(r){ return tileB('resist.'+r,'Resist '+{fire:'fire',cold:'cold',acid:'acid',elec:'electricity',sonic:'sonic'}[r],D.resist[r]); }).join('')+(D.sr?tileB('sr','SR',D.sr,R_note()):'')+'</div>';
  var sits=['ac','fort','ref','will'].map(function(k){ return D.sit[k]?'<div><b>'+({ac:'AC',fort:'Fort',ref:'Ref',will:'Will'})[k]+':</b> '+sitNote(k)+'</div>':''; }).join('');
  if(sits) h+='<div class="note" style="margin-top:8px">'+sits+'</div>';
  if(!D.host&&!(D.form&&D.form.meld)) h+=apropLine(ch);
  h+=cardNote('defence','Defense notes')+'</section>';
  return h; };
  /* spheres */
  C.sph=function(){ var h='';
  var casting=D.castLv>0, martial=clsList().some(function(x){ return x[1].martial!=='none'&&D.cc[x[0]]; })||allPicks(ch).some(function(p){ return p.kind==='talent'&&p.tkind==='combat'; });
  var tl=['casting','martial','trade'].filter(function(k){ return tradOn(ch,k)&&!(k==='martial'&&ch.traditions.mode==='unified'); }).map(function(k){ return (ch.traditions.mode==='unified'&&k==='casting'?'Unified':TRADK[k])+': '+(tradName(ch,k)||'unnamed'); });
  if(casting||martial||tl.length||allPicks(ch).some(function(p){ return p.kind==='talent'&&p.tkind==='skill'; })){
    h+='<section class="card"><div class="cardhead"><h2>Spheres</h2>'+(tl.length?'<button class="link" data-tab="trad">'+esc(tl.join(' · '))+'</button>':'')+'</div><div class="tiles" style="margin-top:10px">';
    if(casting) h+=tileB('cl','Caster level',D.cl+(D.clEff!==D.cl?' <span class="note">(counts as '+D.clEff+')</span>':''))+tileB('dc','Magic DC',D.dc,(ch.rules.divCast?'highest mental':'casting mod')+' '+sgn(D.dcAbil))+tileB('msb','MSB / MSD',sgn(D.msb)+' / '+D.msd)+tileB('conc','Concentration',sgn(D.conc))+(D.spMax?tileB('sp','Spell points',D.spMax,'max'):'');
    if(casting&&D.asf) h+=tile('Spell failure',D.asf+'%','only if your tradition has somatic components');
    if(martial) h+=tileB('mdc','Martial DC',D.mdc,'practitioner '+sgn(D.pm)+(D.pmAll.length>1?' ('+ABS[D.pmAb]+')':''));
    if(allPicks(ch).some(function(p){ return p.kind==='talent'&&p.tkind==='skill'; })) h+=tile('Operative',sgn(D.om),ch.opAbil?ABN[ch.opAbil]:'not chosen: highest mental');
    h+='</div>'+loreLine()+cardNote('spheres','Spellcasting and sphere notes')+'</section>';
  }
  return h; };
  /* the mount, then the other companions present */
  C.mount=function(){ var MNT=mountOf(); return MNT?mountCard(MNT,(ch.companions||[]).indexOf(MNT)):''; };
  C.comp=function(){ var h='';
  var MNT=mountOf(), cps=(ch.companions||[]).map(function(c,i){ return {c:c,i:i}; }).filter(function(x){ return x.c.on!==false&&x.c.kind!=='host'&&!(ch.possess&&ch.possess.host===x.c.id)&&!(MNT&&x.c===MNT); });
  var LIM=compLimits(), packsDone={};
  if(cps.length) h+='<section class="card"><div class="cardhead"><h2>Companions</h2>'+(LIM?'<span class="tag'+(LIM.over?' bad':'')+'" title="Companion limits (house rule)">'+LIM.active+' / '+LIM.cap+' active · '+LIM.tal+' / '+LIM.talCap+' with talents</span>':'')+'<button class="link" data-tab="comp">Open Companions</button></div>'+cps.map(function(x){
      /* a pack (house rule): one block for all its members, drawn where its first member is */
      if(LIM&&x.c.pack&&!compTalented(x.c)){ if(packsDone[x.c.pack]) return ''; packsDone[x.c.pack]=1; return packBlock(x.c.pack); }
      return '<div style="padding:6px 0;border-bottom:1px solid var(--soft)"><b>'+esc(x.c.name||'Unnamed')+'</b> <span class="note">'+esc(CKN[x.c.kind]||'')+'</span>'+(x.c.shape&&compStats(x.c).form?' <span class="tag gold">In form: '+esc(compStats(x.c).form.name)+'</span>':'')+(reanOn(x.c)&&x.c.rean.left!=null?' <span class="tag">'+esc(shapeLeft(x.c.rean))+' left</span>':'')+compSummary(x.c,x.i,true)+'</div>'; }).join('')+'</section>';
  return h; };
  C.pers=persStrip; C.seq=seqCard;
  C.art=function(){ var A=ch.art||{}; return artHas(A)?'<section class="card"><div class="cardhead"><h2>Portrait</h2><button class="link" data-tab="notes">Change</button></div>'+artZoom(A,'')+'</section>':''; };
  /* toggles */
  C.buffs=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Buffs, Stances & Conditions</h2><button class="link" data-tab="mods">Edit</button></div>';
  if((ch.groups||[]).length) h+='<div class="chips">'+ch.groups.filter(function(g){ return !/^pg-/.test(g.id); }).map(function(g){ var n=(ch.mods||[]).filter(function(m){return m.group===g.id&&m.when==='toggle';}).length; return '<button data-a="grp" data-id="'+esc(g.id)+'" aria-pressed="'+!!g.on+'"'+(g.notes?' title="'+esc(g.notes)+'"':'')+'>'+esc(g.name)+(g.notes?' <span aria-hidden="true" style="color:var(--faint)">✎</span>':'')+'<small>'+(g.kind==='stance'?'stance · ':'')+plural(n,'modifier')+'</small></button>'; }).join('')+'</div>'+
    (function(){ var on=ch.groups.filter(function(g){ return g.on&&String(g.notes||'').trim(); }); return on.length?'<p class="note">'+on.map(function(g){ return '<b>'+esc(g.name)+':</b> '+esc(String(g.notes).trim()).replace(/\n+/g,' · '); }).join('<br>')+'</p>':''; })();
  else h+='<p class="empty">No buffs yet. Make one on the Modifiers tab: a group of modifiers you switch on together (Heroism, Rage, a stance, Power Attack).</p>';
  var onC=Object.keys(ch.conds).filter(function(k){return ch.conds[k]&&CONDM[k];}), cq=String(UI.condQ||'').toLowerCase();
  var chip=function(c){ var on=!!ch.conds[c[0]]; return '<button class="cond" data-a="cond" data-k="'+esc(c[0])+'" aria-pressed="'+on+'" title="'+esc(c[2])+'"'+(!on&&cq&&c[0].toLowerCase().indexOf(cq)<0?' hidden':'')+'>'+esc(c[0])+'</button>'; };
  h+=tempChips();
  h+='<h3>Conditions</h3>'+(onC.length?'<div class="chips">'+CONDS.filter(function(c){ return ch.conds[c[0]]; }).map(chip).join('')+'</div>':'<p class="note" style="margin:0">None.</p>')+
    '<details class="condpick" data-keep="condpick"><summary>Add a condition…</summary><input type="text" id="condQ" placeholder="Filter (e.g. shak)" aria-label="Filter conditions" value="'+esc(UI.condQ||'')+'"><div class="chips">'+CONDS.filter(function(c){ return !ch.conds[c[0]]; }).map(chip).join('')+'</div></details>';
  if(onC.length) h+='<p class="note">'+onC.map(function(k){ return '<b>'+esc(k)+':</b> '+esc(CONDM[k][2]); }).join(' ')+'</p>';
  h+='</section>';
  return h; };
  /* offence */
  C.atk=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Attacks</h2><span class="note">BAB '+sgn(D.bab)+' · <button class="link" data-a="why" data-k="cmb">CMB '+sgn(D.cmb)+'</button>'+(D.sizeSteps?' · <button class="link" data-a="why" data-k="size">'+esc(SIZES[D.size][0])+'</button>':'')+((ch.weapons||[]).some(function(w){return w.hand==='off';})?' · <button class="mini" data-a="twfToggle" aria-pressed="'+!!(ch.combat||{}).twfOn+'">Two weapons</button>':'')+' · <button class="link" data-tab="gear">Edit</button></span></div>';
  if(D.form&&!D.form.hands&&(ch.weapons||[]).some(function(w){ return w.kind!=='nat1'&&w.kind!=='nat2'&&!D.form.replaced[w.id]; })) h+='<p class="note" style="margin:0 0 6px">This form has no hands: weapons can’t be wielded (Gift of Hands fixes this).</p>';
  if(D.host&&!D.hostHands&&(ch.weapons||[]).length) h+='<p class="note" style="margin:0 0 6px">This body has no hands: your own weapons can’t be used while you’re in it (set its body type on its card if that’s wrong).</p>';
  if((ch.weapons||[]).length||(D.formW||[]).length) h+=ch.weapons.concat(D.formW||[]).map(function(w){ var a=D.atk[w.id]; if(!a) return ''; var dm=a.dmg, nat=w.kind==='nat1'||w.kind==='nat2';
    return '<div class="atk"'+((D.host&&!D.hostHands)||(D.form&&!D.form.hands&&!nat&&!w._form&&!D.form.replaced[w.id])?' style="opacity:.5"':'')+'><b class="nm">'+esc(w.name||'Weapon')+'</b><button class="link hit '+trend('atk:'+w.id)+'" data-a="why" data-k="atk:'+esc(w.id)+'" style="font-size:19px;font-weight:700;color:'+(trend('atk:'+w.id)==='down'?'var(--bad)':trend('atk:'+w.id)==='up'?'var(--gold)':'var(--ink)')+';text-decoration:none">'+a.its.map(sgn).join('/')+'</button>'+
      (a.dice||dm||(wpropText(w)||{}).always||a.first?'<button class="link" data-a="why" data-k="dmg:'+esc(w.id)+'" style="color:var(--ink);text-decoration:none;font-weight:600">'+esc(a.dice||'')+(dm?sgn(dm):'')+esc((wpropText(w)||{}).always||'')+(a.first?' <span class="note">(first '+esc(a.dice||'')+sgn(dm+a.first)+')</span>':'')+'</button>':'')/* none when there's no damage (a combat maneuver): it was an empty, focusable button */+((wpropText(w)||{}).extra?'<span class="note" style="color:var(--gold)">'+esc(wpropText(w).extra)+'</span>':'')+wpropUse(w)+'<span class="note">'+esc([WKIND[a.kind]&&a.kind!=='melee'&&a.kind!=='ranged'?WKIND[a.kind]:'',a.off?'off hand':'',w.dtype,w.crit,w.range].filter(Boolean).join(' · '))+'</span>'+(w.notes?longNote(w.notes):'')+'</div>'; }).join('');
  else h+='<p class="empty">No weapons yet: add them on the Gear tab.</p>';
  if(ch.profs) h+='<p class="note"><b>Proficiencies:</b> '+esc(ch.profs)+'</p>';
  h+=cardNote('attacks','Attack notes')+'</section>';
  return h; };
  /* resources */
  C.res=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Resources</h2><span class="row" style="margin:0"><button class="mini" data-a="rest" data-k="short">Short rest</button><button class="mini" data-a="rest" data-k="long">Long rest</button></span></div>';
  if((ch.resources||[]).length) h+='<div class="list">'+ch.resources.map(function(r,i){ var m=D.res[r.id]; var rc=Math.min(n0(r.cur),m.max); return '<div class="li" style="flex-wrap:nowrap"><span style="flex:1 1 auto;min-width:0"><b>'+esc(r.name)+'</b><br><span class="note">'+({long:'resets on a long rest',short:'resets on a short rest',none:'doesn’t reset',short0:'empties on a short or long rest',long0:'empties on a long rest'})[r.reset||'long']+'</span></span>'+
    '<span class="stepper"><button class="mini" data-a="resAdj" data-id="'+esc(r.id)+'" data-n="-1" aria-label="Spend one '+esc(r.name)+'">−</button><input type="number" min="0" max="'+m.max+'" data-f="resources.'+i+'.cur" data-num="1" value="'+rc+'" aria-label="'+esc(r.name)+' now"><span class="note">/ '+m.max+'</span><button class="mini" data-a="resAdj" data-id="'+esc(r.id)+'" data-n="1" aria-label="Regain one '+esc(r.name)+'">+</button></span></div>'; }).join('')+'</div>';
  else h+='<p class="empty">No resources yet: spell points, martial focus, uses per day. Add them on the Actions & Resources tab.</p>';
  h+='</section>';
  return h; };
  /* potions, scrolls, wands */
  C.cons=function(){ var h='';
  var cons=(ch.gear||[]).map(function(g,i){ return {g:g,i:i}; }).filter(function(x){ return gCat(x.g)==='consumable'&&(x.g.where||'')!=='stored'; });
  if(cons.length) h+='<section class="card"><div class="cardhead"><h2>Potions, Scrolls & Wands</h2><button class="link" data-tab="gear">Edit</button></div><div class="list">'+cons.map(function(x){ var g=x.g, mx=n0(g.usesMax), left=mx?n0(g.uses):n0(g.qty,1);
    return '<div class="li" style="flex-wrap:nowrap"><span style="flex:1 1 auto;min-width:0"><b>'+esc(g.name||'(unnamed)')+'</b><br><span class="note">'+(mx?left+' / '+mx+' charges':left+' left')+(g.dc?' · DC '+esc(g.dc):'')+(g.where?' · '+esc(whereName(g.where)):'')+'</span></span><button class="mini" data-a="gUse" data-i="'+x.i+'"'+(left>0?'':' disabled')+'>Use</button></div>'; }).join('')+'</div></section>';
  return h; };
  /* actions */
  C.acts=function(){ var h='';
  h+='<section class="card"><div class="cardhead"><h2>Actions</h2><button class="link" data-tab="acts">Edit</button></div>';
  var actCard=function(a){ var x=actInfo(a), toff=tempPaused({src:a.name}); if(toff) x.can=false; return '<div class="act"'+(toff?' style="opacity:.55" title="Its temporary talent isn’t active"':'')+'><div class="row" style="margin:0;justify-content:space-between"><b>'+esc(a.name)+'</b><span class="tag">'+esc(a.act||'')+'</span></div>'+
      (x.fx&&x.fx.line?'<span class="fxline">'+esc(x.fx.line)+'</span>':'')+'<span class="note">'+esc(x.bits.join(' · '))+'</span>'+augChips(a)+(x.fx&&x.fx.notes.length?'<span class="note" style="color:var(--gold)">'+esc(x.fx.notes.join(' '))+'</span>':'')+(a.text?'<span class="note">'+esc(a.text)+'</span>':'')+'<div><button class="mini'+(x.can?'':' ')+'" data-a="useAct" data-id="'+esc(a.id)+'"'+(x.can?'':' disabled title="'+(toff?'Its temporary talent isn’t active':'Not enough '+esc(x.resName))+'"')+'>Use</button>'+(toff?' <span class="note">temporary talent not active</span>':'')+'</div></div>'; };
  if((ch.actions||[]).length){ var fr=FREQ.slice(1).concat([['','Other actions']]), any=(ch.actions||[]).some(function(a){return a.freq;});
    h+=fr.map(function(f){ var l=ch.actions.filter(function(a){ return (a.freq||'')===f[0]; }); return l.length?(any?'<h3>'+esc(hCase(f[0]===''?(any?'Other actions':''):f[1]))+'</h3>':'')+'<div class="actgrid">'+l.map(actCard).join('')+'</div>':''; }).join(''); }
  else h+='<p class="empty">No actions yet. An action is anything you click in a fight: a charm, a stance, a special attack. Build them on the Actions & Resources tab.</p>';
  h+='</section>';
  return h; };
  C.log=function(){ return '<section class="card"><div class="cardhead"><h2>Log</h2>'+(ch.log.length?'<button class="mini" data-a="clearLog">Clear</button>':'')+'</div><div class="log">'+(ch.log.length?ch.log.slice(0,40).map(function(l){ return '<div><b>'+new Date(l.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'</b>'+esc(l.t)+'</div>'; }).join(''):'<p class="empty">Nothing yet.</p>')+'</div></section>'; };
  /* possession and a shapeshift form stay at the top of the right-hand column: they change what everything else means */
  return playPage(C,(possHost()?possStrip():'')+(D.form?formStrip():''),{hp:'<b>'+cur+'</b> / '+D.hpMax});
}
function R_note(){ return ch.rules.srDmg?'reduces magic damage':''; }
/* ---------- sphere effects on actions (optional) ----------
   a.fx  = {atk: '' | rtouch | mtouch | ranged | melee, n: dice count (formula), die: '6', flat: extra damage (formula), dtype, area}
   a.aug = [{id, name, grp, on, cost (extra, formula), n (replaces the dice count), nAdd (more dice), die (replaces), flat (adds),
            dtype, area, save (replace), atk ('' keeps it, 'none' drops the roll, or a kind), note}]
   One augment per group can be on (a Destruction blast takes one blast type and one blast shape). In Area and Note,
   formulas go in braces: "{10+5*floor(cl/5)}-ft. burst". When the action names a magic sphere, cl is that sphere's caster level. */
var FX_ATK=[['','No attack roll'],['rtouch','Ranged touch attack'],['mtouch','Melee touch attack'],['ranged','Ranged attack'],['melee','Melee attack']];
var FX_ATKN={rtouch:'Ranged touch',mtouch:'Melee touch',ranged:'Ranged',melee:'Melee'};
/* presets from the Destruction sphere (wiki): [name, group, fields] */
var FXAUG=[
  ['Spell point: 1 die per caster level','',{cost:'1',n:'max(2, cl)'}],
  ['Fire Blast','Blast type',{dtype:'fire',note:'Struck creatures catch fire: Reflex save or 1d6 a round until put out.'}],
  ['Frost Blast','Blast type',{dtype:'cold',note:'Struck creatures: Fortitude save or staggered for 1 round.'}],
  ['Electric Blast','Blast type',{dtype:'electricity',note:'Targets in metal armor or made of metal take −3 to AC and saves against it.'}],
  ['Acid Blast','Blast type',{dtype:'acid',note:'1 acid damage per damage die the following round.'}],
  ['Thunder Blast','Blast type',{dtype:'sonic',note:'Damaged creatures: Fortitude save or deafened for 2d4 rounds.'}],
  ['Force Blast','Blast type',{dtype:'force',cost:'1',note:'Struck creatures: Reflex save or fall prone.'}],
  ['Searing Blast','Blast type',{dtype:'fire',die:'8'}],
  ['Explosive Orb','Blast shape',{cost:'1',atk:'none',save:'Reflex half',area:'{10+5*floor(cl/5)}-ft.-radius burst'}],
  ['Energy Sphere','Blast shape',{atk:'none',save:'Reflex negates',area:'5-ft. sphere that flies {20+5*floor(cl/2)} ft. (perfect)',note:'Concentration, or 1 spell point for 1 round per caster level.'}],
  ['Chain Blast','Blast shape',{cost:'1',area:'up to {max(2, 1+floor(cl/2))} targets, each within {10+5*floor(cl/5)} ft. of the last',note:'A ranged touch attack against each in turn; the chain stops at the first that takes no damage.'}],
  ['Energy Wall','Blast shape',{atk:'none',area:'5-ft. cube wall (concentration)',note:'1 spell point: a wall {20*cl} ft. long or a hemisphere of {max(5, 5*floor(cl/2))} ft., for 1 round per caster level.'}]];
var FXAUGN={}; FXAUG.forEach(function(x){ FXAUGN[x[0].toLowerCase()]=x; });
function augFrom(P){ return Object.assign({id:newId(),name:P[0],grp:P[1],on:false,cost:'',n:'',die:'',add:'',addType:'',dtype:'',area:'',save:'',atk:'',note:''},P[2]); }
/* a typed-dice field with its result under it */
function fDice(path,label,ai,ph,w){ var v=getPath(ch,path), V=ch.actions[ai]?actVars(ch.actions[ai]):D.V; return '<div class="fld"><span>'+label+'</span><input type="text" data-f="'+path+'" data-fv="'+ai+'" data-dice="1" value="'+esc(v==null?'':v)+'" style="width:'+(w||'14rem')+'" placeholder="'+esc(ph||'')+'" aria-label="'+esc(label)+'"><span class="dres" aria-live="polite">'+dicePrev(v,V)+'</span></div>'; }
/* the Effect section of an action's editor (Actions & Resources tab) */
function fxEditor(a,i){ var p='actions.'+i+'.', f=a.fx, n=(a.aug||[]).length, V=actVars(a), x=fxCalc(a,V);
  var h='<details class="wprops" data-keep="fx-'+esc(a.id)+'"'+(f||n?' open':'')+'><summary style="font-size:13px">Effect'+(f||n?': '+esc(x&&x.line||(n?plural(n,'augment'):'')):' (optional: damage that grows with caster level, attack roll, area, augments)')+'</summary>';
  if(f) h+='<div class="fields">'+fS(p+'fx.atk','Attack roll',FX_ATK)+fDice(p+'fx.dmg','Damage',i,'1d8, or ceil(cl/2)d6+floor(lvl/2)','16rem')+fT(p+'fx.dtype','Damage type',' style="width:8rem" placeholder="fire"')+fT(p+'fx.area','Area',' style="width:14rem" placeholder="{10+5*floor(cl/5)}-ft. burst"')+'<button class="mini danger" data-a="fxDel" data-i="'+i+'" style="align-self:flex-end">Remove effect</button></div>';
  else h+='<div class="row"><select id="fxbase-'+esc(a.id)+'" aria-label="Kind of effect">'+FXBASE.map(function(b){ return '<option>'+esc(b[0])+'</option>'; }).join('')+'</select><button class="mini" data-a="fxAdd" data-i="'+i+'">Add damage</button></div>';
  var noDice=f&&!diceEval(f.dmg,V).terms.length&&(a.aug||[]).some(function(g){ return g.n||g.nAdd||g.die; });
  if(noDice) h+='<p class="warn" style="margin:4px 0">Some augments change the main damage’s dice, but it has none: give it dice (like 1d6) for them to work.</p>';
  h+='<h3 style="font-size:13.5px">Augments</h3>'+(n?'':'<p class="note" style="margin:0">Optional add-ons you switch on from the Sheet: blast types, blast shapes, an extra spell point for more dice.</p>');
  h+='<datalist id="augGrps">'+['Blast type','Blast shape'].concat((a.aug||[]).map(function(g){ return g.grp; })).filter(function(v,k,arr){ return v&&arr.indexOf(v)===k; }).map(function(v){ return '<option value="'+esc(v)+'">'; }).join('')+'</datalist>';
  h+=(a.aug||[]).map(function(g,j){ var b=p+'aug.'+j+'.', c=evalF(g.cost||'0',V), sm=[g.grp,g.n?'dice '+g.n:'',g.die?'d'+String(g.die).replace(/^\s*d/i,''):'',String(g.add||'').trim()?'+'+g.add+(g.addType?' '+g.addType:''):'',g.dtype,g.area?fxFill(g.area,V):'',g.save].filter(Boolean).join(' · ');
    return itemD('au-'+(g.id||j),'<span class="nm">'+esc(g.name||'Augment')+'</span>'+(g.on?'<span class="tag gold">on</span>':'')+(c&&!isNaN(c)?'<span class="tag">+'+c+' cost</span>':'')+'<span class="snip">'+esc(sm)+'</span>','<div class="edit" style="margin:6px 0"><div class="fields">'+fC(b+'on','On')+fT(b+'name','Augment','',' wide')+'<label class="fld"><span>Group (one at a time)</span><input type="text" data-f="'+b+'grp" value="'+esc(g.grp||'')+'" list="augGrps" style="width:8rem"></label>'+fF(b+'cost','Extra cost',false,i)+
      '</div><div class="fields">'+fDice(b+'add','Extra damage',i,'5d4, or floor(lvl/2)d4','11rem')+fT(b+'addType','Its damage type',' style="width:9rem" placeholder="blank = same roll"')+'</div>'+notesBox(b+'note',g.note)+
      (function(){ var set=['n','nAdd','die','dtype','atk','save','area'].filter(function(k){ return g[k]; }).length;
        return '<details data-keep="aum-'+esc(g.id||j)+'" style="margin-top:4px"><summary class="note" style="font-size:12.5px">More: replace the dice, damage type, attack roll, save or area'+(set?' ('+set+' set)':'')+'</summary>'; })()+
      '<div class="fields">'+fF(b+'n','Dice count (replaces)',false,i)+fF(b+'nAdd','More dice (of the main die)',false,i)+fT(b+'die','Die size (replaces)',' style="width:6rem" placeholder="d8"')+fT(b+'dtype','Damage type (replaces)',' style="width:8rem"')+
      selF(b+'atk','Attack roll',[['','(same)'],['none','No attack roll']].concat(FX_ATK.slice(1)),g.atk||'')+fT(b+'save','Save (replaces)',' style="width:8rem"')+fT(b+'area','Area (replaces)',' style="width:12rem"')+'</div></details>'+
      '<div class="row" style="margin-bottom:0;justify-content:flex-end"><button class="mini danger" data-a="augDel" data-i="'+i+'" data-j="'+j+'">Remove</button></div></div>'); }).join('');
  h+='<div class="row"><select id="augadd-'+esc(a.id)+'" aria-label="Augment to add"><option value="">Custom augment</option>'+FXAUG.map(function(x){ return '<option value="'+esc(x[0])+'">'+esc(x[0])+(x[1]?' ('+x[1].toLowerCase()+')':'')+'</option>'; }).join('')+'</select><button class="mini" data-a="augAdd" data-i="'+i+'">Add augment</button></div>'+
    '<p class="note">With a magic sphere named above, <i>cl</i> is that sphere’s caster level (and so are close, medium and long). Type dice as you would say them (<i>1d8</i>, <i>5d4+2</i>, <i>2d6+1d4</i>), with formulas where numbers grow: <i>ceil(cl/2)d6+floor(lvl/2)</i>, or <i>(hd)d6</i> when a name comes right before the d. In Area and notes, which are mostly words, put formulas in braces: <i>{10+5*floor(cl/5)}-ft. burst</i>. Extra damage with a different damage type is rolled and listed separately (<i>1d8 fire + 5d4 acid</i>). “Dice count” and “Die size” change the first dice of the main damage. Augments in the same group replace each other; their extra costs add to “How many”.</p></details>';
  return h; }
var FXBASE=[['Destructive blast',{atk:'rtouch',dmg:'ceil(cl/2)d6',dtype:'bludgeoning',area:''},'Destruction'],['Damage (blank)',{atk:'',dmg:'1d6',dtype:'',area:''},'']];
/* formula variables for an action: a magic sphere's own caster level (and ranges and durations from it) */
/* ---------- WORKSHOP (optional tab): Alchemy, Herbalism, Tech, Tinker, Trap ----------
   The spheres that make things. Their numbers come from the associated skill's ranks: the skill linked to the sphere on its card
   (Talents tab), else a Craft/Profession entry with the right label, else 0; a formula in ch.ws.<card>.ranks overrides it.
   ch.ws = {alch:{ranks, pkg, made:[{id,name,n}]}, herb:{ranks, pkg, om, types:[], herbs:{type:n}, batches, made:[]},
   tech:{ranks, charges}, tink:{ranks, gizmos:[{id,name,lvl,bat,dep}]}, trap:{ranks, placed:[{id,kind,left}]}}.
   A long rest clears what expires after 24 hours (formulae, herbs, concoctions) and placed traps; charges and gizmos stay.
   Rules: the wiki's Alchemy, Herbalism, Tech, Tinker (Ultimate Engineering basics) and Trap pages. WSLIB (#wsLib) holds the
   formulae (with Craft DC), toxins/mutagens, herb types and concoctions (with herb cost), pulled from the wiki. */
var WSLIB=libData('wsLib',null)||{form:[],tox:[],herbs:[],conc:[],rem:[],gad:[]};
var WS_SK={alch:{sph:'Alchemy',base:'craft',re:/alchem/i,lbl:'Craft (alchemy)'},herb:{sph:'Herbalism',base:'prof',re:/herb/i,lbl:'Profession (herbalist)'},tech:{sph:'Tech',base:'craft',re:/mechan/i,lbl:'Craft (mechanical)'},
  tink:{sph:'Tinker',base:'craft',re:/mechan/i,lbl:'Craft (mechanical)'},trap:{sph:'Trap',base:'craft',re:/trap/i,lbl:'Craft (traps)'}};
function wsBlank(){ return {alch:{ranks:'',pkg:'',made:[]},herb:{ranks:'',pkg:'',om:'',types:[],herbs:{},batches:0,made:[]},tech:{ranks:'',charges:0,made:[]},tink:{ranks:'',gizmos:[]},trap:{ranks:'',placed:[]}}; }
function wsHas(k){ return !!ownedSpheres(ch)[sphKey(WS_SK[k].sph)]; }
function wsAny(){ return !!ch&&Object.keys(WS_SK).some(wsHas); }
/* the sphere's talents you have now (temporary ones only while active) */
function wsTals(k){ var key=sphKey(WS_SK[k].sph); return pickRefs().filter(function(r){ return r.p.kind==='talent'&&sphKey(r.p.sphere)===key&&tempOn(ch,r.p); }).map(function(r){ return r.p; }); }
function wsSkill(k){ var d=WS_SK[k], W=(ch.ws||{})[k]||{}, o=String(W.ranks==null?'':W.ranks).trim();
  if(o){ var v=evalF(o,D.V); return {r:isNaN(v)?0:Math.max(0,Math.floor(v)),tot:null,src:'set by hand'}; }
  var nm=Object.keys(talBySphere(ch)).filter(function(n){ return sphKey(n)===sphKey(d.sph); })[0], ids=nm?sphAssocBase(ch,nm):[];
  var xs=(ch.extraSkills||[]).filter(function(e){ return e.base===d.base&&d.re.test(e.label||''); }).map(function(e){ return e.id; });
  var best=null; ids.concat(xs).forEach(function(id){ var x=D.skills[id]; if(x&&(!best||x.ranks>best.ranks)) best={ranks:x.ranks,total:x.total,id:id}; });
  return best?{r:best.ranks,tot:best.total,src:''}:{r:0,tot:null,src:'add a '+d.lbl+' line on Skills (or link it on the sphere’s card) to count ranks'}; }
function wsDC(k,R){ return 10+Math.floor(R/2)+D.pm+stackLines(modsFor(ch,['dc.sphere.'+slug(WS_SK[k].sph)],D.V)); }
function wsLibHit(list,p){ var t=talNorm(p.name); return list.filter(function(x){ return talNorm(x.n)===t; })[0]||null; }
/* how many can be prepared at once, and how many you have: Alchemy formulae and Tech gadgets */
function wsCount(k){ return (((ch.ws||{})[k]||{}).made||[]).reduce(function(a,m){ return a+n0(m.n); },0); }
function wsLimit(k){ var R=wsSkill(k).r, tals=wsTals(k), half=Math.max(1,Math.floor(R/2));
  if(k==='alch') return half+tals.filter(function(p){ return !!wsLibHit(WSLIB.form,p); }).length;
  if(k==='tech') return half+tals.filter(function(p){ return (WSLIB.gad||[]).some(function(g){ return talNorm(g)===talNorm(p.name); }); }).reduce(function(a,p){ return a+pN(p); },0)+2*wsExtraGad();
  return null; }
function wsExtraGad(){ return wsTals('tech').filter(function(p){ return talNorm(p.name)===talNorm('Extra Gadgets'); }).reduce(function(a,p){ return a+pN(p); },0); }
function wsMadeList(k,use){ var L=((ch.ws||{})[k]||{}).made||[];
  return (L.length?'<div class="list">'+L.map(function(m){ return '<div class="li"><span style="flex:1">'+esc(m.name)+' <b>×'+n0(m.n)+'</b></span><button class="mini" data-a="wsUse" data-k="'+k+'" data-id="'+esc(m.id)+'">'+(use||'Use')+'</button><button class="mini" data-a="wsDel" data-k="'+k+'" data-id="'+esc(m.id)+'" aria-label="Remove">×</button></div>'; }).join('')+'</div>':'<p class="empty" style="margin:4px 0">Nothing made yet today.</p>')+
    '<div class="row" style="margin:6px 0 0"><input type="text" id="ws-other-'+k+'" placeholder="Something else you made" aria-label="Item name" style="flex:1 1 160px"><button class="mini" data-a="wsOther" data-k="'+k+'">Add</button></div>'; }
function wsRanksTile(k,S){ return tile(WS_SK[k].lbl,S.r+' ranks',S.tot!=null?'check '+sgn(S.tot):esc(S.src)); }
function wsSet(k,extra){ return '<details data-keep="ws-set-'+k+'" style="margin-top:8px"><summary style="font-size:13px">Settings</summary><div class="fields">'+fF('ws.'+k+'.ranks',WS_SK[k].lbl+' ranks (blank = from Skills)')+(extra||'')+'</div></details>'; }
/* ----- Alchemy ----- */
function wsAlch(){ var S=wsSkill('alch'), R=S.r, dc=wsDC('alch',R), W=ch.ws.alch, tals=wsTals('alch'), F=[], T=[], other=[];
  tals.forEach(function(p){ var f=wsLibHit(WSLIB.form,p), t=f?null:wsLibHit(WSLIB.tox,p); if(f) F.push(f); else if(t) T.push(t); else if(!isBase(p)) other.push(p.name); });
  var pk=W.pkg||(F.length&&T.length?'both':T.length?'poison':'formulae'), showF=pk==='formulae'||pk==='both', showP=pk==='poison'||pk==='both';
  var h='<section class="card"><div class="cardhead"><h2>Alchemy</h2><span class="note">'+esc({formulae:'Formulae package',poison:'Poison package',both:'Formulae and poison'}[pk])+'</span></div>'+
    '<div class="tiles">'+wsRanksTile('alch',S)+tile('Alchemy DC',dc,'10 + ½ ranks + practitioner')+(showF?tile('Formulae prepared',wsCount('alch')+' / '+wsLimit('alch'),'½ ranks (min 1) + formulae talents'):'')+'</div>';
  if(showP){ h+='<h3>Poison</h3><p class="note">Create as a standard action (a move action with an alchemist’s lab or kit). Fort <b>DC '+dc+'</b> or fatigued for 1 minute. Potent for <b>'+plural(1+Math.floor(R/4),'round')+'</b> (1 + 1 per 4 ranks) or until used. Contact, ingested, inhaled (fills a 10-ft. cube) or injury; thrown, 10-ft. increment. One toxin per poison.</p>'+
    (T.length?'<div class="chips">'+T.map(function(t){ return '<span class="tag" title="'+esc(t.d)+'">'+esc(t.n)+(t.m?' · mutagen':'')+'</span>'; }).join('')+'</div>'+(T.some(function(t){ return t.m; })?'<p class="note">Mutagens: a benefit for 1 minute unless noted, then a Fort save against its toxicity; not the same mutagen again for 1 hour.</p>':''):'<p class="note">No toxins yet. Toxin talents you take in Alchemy show here.</p>'); }
  var full=wsCount('alch')>=wsLimit('alch');
  if(showF){ h+='<h3>Formulae</h3><p class="note">Craft <b>'+(1+Math.floor(R/4))+'</b> in 30 minutes (15 with a lab or kit; 1 + 1 per 4 ranks), no cost. At most <b>'+wsLimit('alch')+'</b> prepared at one time. Save DCs <b>'+dc+'</b>. Missing the Craft DC still makes it, at minimum potency. They expire after 24 hours: a long rest clears them. Raising the Craft DC by 10 improves many of them (see the talent).</p>'+
    (F.length?'<div class="list">'+F.map(function(f){ return '<div class="li" style="align-items:flex-start"><span style="flex:1"><b>'+esc(f.n)+'</b> <span class="tag">Craft DC '+(f.dc||'varies')+'</span><br><span class="note">'+esc(f.d)+'</span></span><button class="mini" data-a="wsMake" data-k="alch" data-n="'+esc(f.n)+'"'+(full?' disabled title="At your limit of '+wsLimit('alch')+' prepared"':'')+'>Make</button></div>'; }).join('')+'</div>':'<p class="note">No formulae yet. Formula talents you take in Alchemy show here.</p>'); }
  if(other.length) h+='<p class="note"><b>Other Alchemy talents:</b> '+esc(other.join(', '))+'</p>';
  h+='<h3>Prepared</h3>'+wsMadeList('alch')+(wsCount('alch')>wsLimit('alch')?'<p class="warn" style="margin:4px 0 0">More formulae than you can have prepared at one time ('+wsLimit('alch')+').</p>':'');
  return h+wsSet('alch',fS('ws.alch.pkg','Package',[['','From your talents'],['formulae','Formulae'],['poison','Poison'],['both','Both']]))+'</section>'; }
/* ----- Herbalism ----- */
var HERB_STEPS=['10 minutes','1 minute','full-round','standard','move','swift'];
function wsHerb(){ var S=wsSkill('herb'), R=S.r, W=ch.ws.herb, oa=W.om&&ABS[W.om]?W.om:null, om=oa?D.mod[oa]:D.om, tals=wsTals('herb'), C=[], other=[];
  tals.forEach(function(p){ var c=wsLibHit(WSLIB.conc,p); if(c) C.push(c); else if(!isBase(p)) other.push(p.name); });
  var pk=W.pkg||'herbal', herbal=pk!=='remedy', rem=pk!=='herbal', types=W.types||[], hb=W.herbs||{}, tot=types.reduce(function(a,t){ return a+n0(hb[t]); },0), perDay=Math.max(0,om);
  var h='<section class="card"><div class="cardhead"><h2>Herbalism</h2><span class="note">'+esc({herbal:'Herbal package',remedy:'Remedy package',both:'Herbal and remedy'}[pk])+'</span></div>';
  if(herbal){ h+='<div class="tiles">'+wsRanksTile('herb',S)+tile('Operative',sgn(om),oa?ABS[oa]+' (this card)':ch.opAbil?ABN[ch.opAbil]:'not chosen (Build)')+tile('A batch',plural(Math.max(0,R+om),'herb'),'ranks + operative')+tile('Batches today',n0(W.batches)+' / '+perDay,'1 hour each')+tile('Herb lasts',plural(Math.max(0,Math.floor(R/2)+om),'round'),'once eaten (standard action)')+'</div>'+
      '<h3>Herbs You Know</h3><p class="note">Pick three, plus any talents add. Gathered herbs lose potency after 24 hours: a long rest clears them.</p><div class="chips">'+WSLIB.herbs.map(function(x){ return '<label class="ck" title="'+esc(x.d)+'"><input type="checkbox" data-in="ws.herb.types" data-v="'+x.k+'"'+(types.indexOf(x.k)>=0?' checked':'')+'> '+esc(x.n)+'</label>'; }).join(' ')+'</div>'+
      (types.length?'<div class="list" style="margin-top:6px">'+types.map(function(t){ var x=WSLIB.herbs.filter(function(y){ return y.k===t; })[0]||{n:t,d:''}; return '<div class="li" style="align-items:flex-start"><span style="flex:1"><b>'+esc(x.n)+'</b><br><span class="note">'+esc(x.d)+'</span></span><button class="mini" data-a="herbAdj" data-t="'+t+'" data-n="-1" aria-label="One fewer">−</button><b style="min-width:2ch;text-align:center">'+n0(hb[t])+'</b><button class="mini" data-a="herbAdj" data-t="'+t+'" data-n="1" aria-label="One more">+</button></div>'; }).join('')+'</div>':'')+
      '<div class="row" style="margin:6px 0 0"><button class="mini" data-a="herbBatch"'+(n0(W.batches)>=perDay?' disabled title="No more batches today"':'')+'>Gather a batch (1 hour, '+plural(Math.max(0,R+om),'herb')+')</button><span class="note">'+plural(tot,'herb')+' on hand</span></div>';
    h+='<h3>Concoctions</h3><p class="note">Make '+(1+Math.floor(R/4))+' in 15 minutes (1 + 1 per 4 ranks), paying their herbs from any type. They last 24 hours. Tonics last '+plural(Math.max(1,Math.floor(R/2)),'hour')+'; a creature benefits from 1 tonic +1 per 4 Hit Dice.</p>'+
      (C.length?'<div class="list">'+C.map(function(c){ return '<div class="li" style="align-items:flex-start"><span style="flex:1"><b>'+esc(c.n)+'</b> <span class="tag">'+esc(c.t)+'</span>'+(c.c?' <span class="tag">'+esc(c.c.replace(/\.$/,''))+'</span>':'')+'<br><span class="note">'+esc(c.d)+'</span></span><button class="mini" data-a="wsMake" data-k="herb" data-n="'+esc(c.n)+'">Make</button></div>'; }).join('')+'</div>':'<p class="note">No concoctions yet. Tincture, tonic and aroma talents you take show here.</p>')+
      '<h3>Made Today</h3>'+wsMadeList('herb'); }
  if(rem){ var hr=(D.skills.heal||{}).ranks||0, st=Math.min(HERB_STEPS.length-1,Math.floor(hr/5)), rt=tals.filter(function(p){ var x=wsLibHit(WSLIB.rem||[],p); return x&&!x.u; }).length; /* non-utility (remedy) talents */
    h+='<h3>Remedy</h3><p class="note">Heal '+hr+' ranks. Treat deadly wounds in <b>'+HERB_STEPS[st]+'</b> (one step faster per 5 ranks; full-round or faster provokes), once more per day, adding '+sgn(Math.max(1,om))+' instead of Wis when you beat the DC by 5. Physician’s Efficacy (swift): +'+(2+Math.floor(hr/4))+' insight on Heal.'+(rt?' Remedy talents: +'+rt*Math.max(1,om)+' hp healed when treating deadly wounds.':'')+'</p>'; }
  if(other.length) h+='<p class="note"><b>Other Herbalism talents:</b> '+esc(other.join(', '))+'</p>';
  return h+wsSet('herb',fS('ws.herb.pkg','Package',[['','Herbal'],['remedy','Remedy'],['both','Both']])+fS('ws.herb.om','Operative modifier',[['','From Build (operative ability)']].concat(AB.map(function(a){ return [a,ABN[a]]; }))))+'</section>'; }
/* ----- Tech ----- */
function wsTech(){ var S=wsSkill('tech'), R=S.r, W=ch.ws.tech, tals=wsTals('tech'), xg=wsExtraGad(), mx=Math.max(4,R+tals.length)+xg, add=1+Math.floor(R/2), cur=Math.min(n0(W.charges),mx), lim=wsLimit('tech'), have=wsCount('tech'), full=have>=lim;
  var G=tals.filter(function(p){ return (WSLIB.gad||[]).some(function(g){ return talNorm(g)===talNorm(p.name); }); }), other=tals.filter(function(p){ return !isBase(p)&&G.indexOf(p)<0; }).map(function(p){ return p.name; });
  return '<section class="card"><div class="cardhead"><h2>Tech</h2><span class="note">'+plural(tals.length,'Tech talent')+'</span></div><div class="tiles">'+wsRanksTile('tech',S)+tile('Charges',cur+' / '+mx,'max ranks + Tech talents (min 4)'+(xg?' + '+xg+' Extra Gadgets':''))+tile('Gadgets prepared',have+' / '+lim,'½ ranks (min 1) + gadget talents'+(xg?' + '+2*xg+' Extra Gadgets':''))+tile('A gadget','hardness '+R,(5+5*Math.floor(R/2))+' hp · saves +'+(Math.floor(R/2)+D.pm))+'</div>'+
    '<div class="row" style="margin:6px 0 0"><button class="mini" data-a="techCh" data-n="'+add+'"'+(cur>=mx?' disabled':'')+'>Work 30 min (15 with a kit): +'+add+' charges</button><button class="mini" data-a="techCh" data-n="-1"'+(cur?'':' disabled')+'>Spend 1</button><button class="mini" data-a="techCh" data-n="1"'+(cur>=mx?' disabled':'')+'>+1</button></div>'+
    '<p class="note">After about 8 hours of rest you choose whether each charge stays or dissipates. Charges stored in gadgets and drones count toward the maximum.</p>'+
    '<h3>Gadgets</h3><p class="note">Craft one in 30 minutes (15 with an engineering kit), no cost. At most <b>'+lim+'</b> prepared at one time; making another past that means disassembling one (or abandoning it during a crafting period). Gadgets are made without charges. Drones’ innate gadgets and routine storage devices don’t count.</p>'+
    (G.length?'<div class="list">'+G.map(function(p){ return '<div class="li"><span style="flex:1"><b>'+esc(p.name)+'</b>'+(pN(p)>1?' ×'+pN(p):'')+'</span><button class="mini" data-a="wsMake" data-k="tech" data-n="'+esc(p.name)+'"'+(full?' disabled title="At your limit of '+lim+' prepared"':'')+'>Make</button></div>'; }).join('')+'</div>':'<p class="note">No gadget talents yet. Tech talents tagged (gadget) show here.</p>')+
    '<h3>Prepared</h3>'+wsMadeList('tech','Disassemble')+(have>lim?'<p class="warn" style="margin:4px 0 0">More gadgets than you can have prepared ('+lim+').</p>':'')+
    (other.length?'<p class="note"><b>Other Tech talents:</b> '+esc(other.join(', '))+'</p>':'')+wsSet('tech')+'</section>'; }
/* ----- Tinker ----- */
function wsTink(){ var S=wsSkill('tink'), R=S.r, W=ch.ws.tink, tals=wsTals('tink'), lim=R+tals.length, G=W.gizmos||[];
  return '<section class="card"><div class="cardhead"><h2>Tinker</h2><span class="note">'+plural(tals.length,'Tinker talent')+'</span></div><div class="tiles">'+wsRanksTile('tink',S)+tile('Gizmos',G.length+' / '+lim,'limit = ranks + Tinker talents')+tile('Gizmo DC',10+Math.floor(R/2)+D.pm,'at level '+R+': 10 + ½ level + practitioner')+'</div>'+
    (G.length?'<div class="list">'+G.map(function(g,i){ var lv=String(g.lvl==null?'':g.lvl).trim()===''?R:Math.max(0,Math.floor(n0(g.lvl))); return '<div class="li" style="flex-wrap:wrap'+(g.dep?';opacity:.6':'')+'"><input type="text" data-f="ws.tink.gizmos.'+i+'.name" value="'+esc(g.name||'')+'" aria-label="Gizmo name" style="flex:1 1 140px"><label class="fld" style="margin:0"><span>Level</span><input type="number" data-f="ws.tink.gizmos.'+i+'.lvl" data-num="1" min="0" value="'+esc(g.lvl==null?'':g.lvl)+'" placeholder="'+R+'" style="width:4.5rem"></label><span class="note">DC '+(10+Math.floor(lv/2)+D.pm)+'</span>'+fC('ws.tink.gizmos.'+i+'.bat','Battery')+'<button class="mini" data-a="tinkDep" data-i="'+i+'" aria-pressed="'+!!g.dep+'">'+(g.dep?'Depleted':'Ready')+'</button><button class="mini" data-a="tinkDel" data-i="'+i+'" aria-label="Remove">×</button></div>'; }).join('')+'</div>':'<p class="empty" style="margin:4px 0">No gizmos yet.</p>')+
    '<div class="row" style="margin:6px 0 0"><input type="text" id="ws-gizmo" placeholder="Gizmo name (e.g. Battery)" aria-label="Gizmo name" style="flex:1 1 160px"><button class="mini" data-a="tinkAdd">Add a gizmo</button><button class="mini" data-a="tinkMaint"'+(G.some(function(g){ return g.dep; })?'':' disabled')+'>Maintain (30 min, 15 with a kit): restore all</button></div>'+
    (G.length>lim?'<p class="warn" style="margin:4px 0 0">More gizmos than your limit ('+lim+').</p>':'')+(tals.length?'<p class="note"><b>Your Tinker talents:</b> '+esc(tals.map(function(p){ return p.name; }).join(', '))+'</p>':'')+wsSet('tink')+'</section>'; }
/* ----- Trap ----- */
function wsTrap(){ var S=wsSkill('trap'), R=S.r, W=ch.ws.trap, dc=wsDC('trap',R), tals=wsTals('trap'), snares=['Tripwire'].concat(tals.filter(function(p){ return /\(snare\)/i.test(p.name||'')||/snare/i.test(p.notes||''); }).map(function(p){ return String(p.name).replace(/\s*\(.*$/,''); })), P=W.placed||[];
  var dice=1+(R>=3?1+Math.floor((R-3)/2):0), atk=Math.max(R+D.mod.int,D.bab+D.mod.dex), tot=S.tot!=null?S.tot:R;
  return '<section class="card"><div class="cardhead"><h2>Trap</h2><span class="note">'+plural(tals.length,'Trap talent')+'</span></div><div class="tiles">'+wsRanksTile('trap',S)+tile('Trap DC',dc,'10 + ½ ranks + practitioner')+tile('A trap','AC '+(10+R),'hardness '+R+' · '+(5+5*Math.floor(R/2))+' hp')+tile('Dart',sgn(atk)+' · '+dice+'d6','close '+(25+5*Math.floor(R/2))+' ft. · 20/×3')+'</div>'+
    '<p class="note">Place: Craft (traps) DC 5, a full-round action (standard with martial focus); it lasts 1 round per point over 5. Covers '+plural(1+Math.floor(R/5),'square')+'. Others remove it with Disable Device DC '+(tot+10)+'. Snares: Reflex DC '+dc+' avoids.</p>'+
    '<div class="row" style="margin:6px 0 0"><select id="trap-kind" aria-label="Kind of trap"><option>Dart</option>'+snares.map(function(n){ return '<option>'+esc(n)+' snare</option>'; }).join('')+'</select><input type="number" id="trap-check" placeholder="Check result" aria-label="Craft (traps) check result" style="width:8rem"><button class="mini" data-a="trapPlace">Place</button></div>'+
    (P.length?'<div class="list" style="margin-top:6px">'+P.map(function(t){ return '<div class="li"><span style="flex:1">'+esc(t.kind)+'</span><span class="tag gold">'+plural(n0(t.left),'round')+' left</span><button class="mini" data-a="trapTick" data-id="'+esc(t.id)+'">−1 rd</button><button class="mini" data-a="trapDel" data-id="'+esc(t.id)+'" aria-label="Remove">×</button></div>'; }).join('')+'</div>':'')+wsSet('trap')+'</section>'; }
function rWs(){ ch.ws=ch.ws||wsBlank(); var B=wsBlank(); Object.keys(B).forEach(function(k){ ch.ws[k]=Object.assign(B[k],ch.ws[k]||{}); });
  var on=Object.keys(WS_SK).filter(function(k){ return wsHas(k)||UI.wsAll; });
  var h='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Workshop</h2><button class="link" data-a="wsAll">'+(UI.wsAll?'Show only my spheres':'Show every card')+'</button></div><p class="note">What your crafting spheres make, with DCs and stats from your skill ranks. A long rest clears formulae, herbs, concoctions and placed traps (they expire after 24 hours); charges, gadgets and gizmos stay.</p></section>';
  if(!on.length) return h+'<section class="card" style="margin-top:var(--gap)"><p class="empty">None of Alchemy, Herbalism, Tech, Tinker or Trap yet. Take one of these spheres, or tap “Show every card”.</p></section>';
  var L=on.filter(function(k){ return k==='alch'||k==='herb'; }), Rt=on.filter(function(k){ return k!=='alch'&&k!=='herb'; }), f={alch:wsAlch,herb:wsHerb,tech:wsTech,tink:wsTink,trap:wsTrap};
  if(!L.length||!Rt.length) return h+'<div class="cols"><div class="col">'+on.filter(function(k,i){ return i%2===0; }).map(function(k){ return f[k](); }).join('')+'</div><div class="col">'+on.filter(function(k,i){ return i%2===1; }).map(function(k){ return f[k](); }).join('')+'</div></div>';
  return h+'<div class="cols"><div class="col">'+L.map(function(k){ return f[k](); }).join('')+'</div><div class="col">'+Rt.map(function(k){ return f[k](); }).join('')+'</div></div>'; }
/* ---------- PERSONAS (Troubadour; optional tab) ----------
   ch.pers = {list:[{id, name, look, tropes:[{k, alt}], quirks:[{k, n}], notes}], active ('' = the base persona, your true self), qc (Quick
   Changes used today), borrow:[trope keys] (Performer's Synergy at 10th/20th)}. Each persona owns a hidden temporary-talent source
   ('ps-'+id: its feats and talents count only while it's the active persona) and a toggle group ('pg-'+id: its modifiers).
   Rules (wiki, Troubadour): your base persona + 2, +1 per 5 levels; 1 trope (2 at 7th, 3 at 15th) with its benefit (or the alternate),
   1 persona quirk at 3rd and every 2 levels after; preparing a persona takes 10 minutes, Quick Change does it as a move action 1/day
   (+1 at 6th and every 4 levels); the base persona gets +1 morale on saves (+1 at 5th and every 4 levels).
   Applied automatically: Hero (Troubadour levels give full BAB), Mentor (full caster level), the base persona's save bonus. */
var PERSLIB=libData('persLib',[]);
var PERSX={t:0,base:true,tropes:{}};
function trLvl(c){ var cc=classCounts(c), n=0; Object.keys(cc).forEach(function(id){ if(/troubadour/i.test(((c.classes||{})[id]||{}).name||'')) n+=cc[id]; }); return n; }
function persOf(c,id){ return (((c||ch).pers||{}).list||[]).filter(function(p){ return p.id===id; })[0]||null; }
/* what the active persona brings: its tropes (normal benefits), or the base persona's borrowed ones */
function persState(c){ var t=trLvl(c), P=c.pers||{}, a=P.active?persOf(c,P.active):null, tr={};
  if(a) (a.tropes||[]).forEach(function(x){ if(x&&x.k&&!x.alt) tr[x.k]=1; }); else if(t>=10) (P.borrow||[]).slice(0,t>=20?2:1).forEach(function(k){ if(k) tr[k]=1; });
  return {t:t,base:!a,tropes:tr}; }
function persMax(t){ return 2+Math.floor(t/5); }
function persTropeN(t){ return t>=15?3:t>=7?2:1; }
function persQuirkN(t){ return t>=3?1+Math.floor((t-3)/2):0; }
function persQC(t){ return t>=2?1+Math.floor((t-2)/4):0; }
function persSave(t){ return t<1?0:1+(t>=5?1+Math.floor((t-5)/4):0); }
function tropeLib(k){ return PERSLIB.filter(function(x){ return x.k===k; })[0]||null; }
/* numbers some trope benefits give, worked out */
function tropeNote(k,t){ var c=ch, im=D.mod.int;
  if(k==='hero') return 'Applied: your Troubadour levels give full BAB while this persona is active.';
  if(k==='mentor') return 'Applied: your Troubadour levels give full caster level while this persona is active.';
  if(k==='cunningservant') return 'Inspiration pool: '+Math.max(1,im+Math.floor(t/2))+' (Int + ½ level).';
  if(k==='scoundrel') return 'Sneak attack: '+(t<3?'+1d4':'+'+Math.floor(t/3)+'d6')+'.';
  return ''; }
/* keep each persona's talent source and toggle group in step with the active persona */
function persSync(){ var P=ch.pers||{}; (P.list||[]).forEach(function(p){ var on=P.active===p.id, s=tempSrc(ch,'ps-'+p.id), g=(ch.groups||[]).filter(function(x){ return x.id==='pg-'+p.id; })[0];
  if(s){ s.on=on; s.name='Persona: '+(p.name||'unnamed'); } if(g){ g.on=on; g.name='Persona: '+(p.name||'unnamed'); } }); }
function persSwitch(id,how){ var P=ch.pers, nm=id?((persOf(ch,id)||{}).name||'the persona'):'your true self (base persona)'; P.active=id||''; persSync();
  return nm.charAt(0).toUpperCase()+nm.slice(1)+(how==='quick'?' (Quick Change, a move action)':' (prepared: 10 minutes)')+'.'; }
function persCard(p,i,t){ var b='pers.list.'+i+'.', src='ps-'+p.id, tN=persTropeN(t), qN=persQuirkN(t), on=ch.pers.active===p.id;
  var tro=(p.tropes||[]).slice(0,Math.max(tN,(p.tropes||[]).length)), opts=[['','(choose)']].concat(PERSLIB.map(function(x){ return [x.k,x.n]; }));
  var quirkOpts=[]; tro.forEach(function(x){ var L=tropeLib(x&&x.k); if(L) L.q.forEach(function(q){ quirkOpts.push({k:L.k,n:q.n,d:q.d,tn:L.n}); }); });
  var picks=tempPicks(src), mods=(ch.mods||[]).filter(function(m){ return m.when==='toggle'&&m.group==='pg-'+p.id; });
  var h='<section class="card"'+(on?' style="border-color:var(--gold)"':'')+'><div class="cardhead"><input type="text" data-f="'+b+'name" value="'+esc(p.name||'')+'" placeholder="Persona name" aria-label="Persona name" style="font-family:var(--f-display);font-size:20px;font-weight:700;flex:1 1 200px">'+
    '<span class="row" style="margin:0">'+(on?'<span class="tag gold">Active</span>':'<button class="mini" data-a="persPrep" data-id="'+esc(p.id)+'">Prepare (10 min)</button><button class="mini" data-a="persQuick" data-id="'+esc(p.id)+'"'+(n0(ch.pers.qc)>=persQC(t)?' disabled title="No Quick Changes left today"':'')+'>Quick Change</button>')+'</span></div>'+
    fT(b+'look','Appearance, race shown, alignment','  placeholder="e.g. elf bard, chaotic good (within 1 step of yours)"',' wide');
  h+='<h3>Tropes <span class="note" style="font-weight:400">('+tN+' at your level)</span></h3>';
  for(var j=0;j<Math.max(tN,tro.length);j++){ var x=tro[j]||{k:'',alt:false}, L=tropeLib(x.k), tb=b+'tropes.'+j+'.';
    h+='<div style="margin:6px 0">'+'<div class="row" style="margin:0">'+selF(tb+'k','Trope '+(j+1),opts,x.k||'')+(L&&L.a?fC(tb+'alt','Alternate benefit'):'')+(j>=tN?'<span class="warn">More tropes than your level allows.</span>':'')+'</div>'+
      (L?'<p class="note" style="margin:2px 0">'+esc(x.alt&&L.a?L.a:L.b)+'</p>'+(!x.alt&&tropeNote(L.k,t)?'<p class="note" style="margin:2px 0;color:var(--gold)">'+esc(tropeNote(L.k,t))+'</p>':''):'')+'</div>'; }
  var Q=p.quirks||[];
  h+='<h3>Persona Quirks <span class="note" style="font-weight:400">('+Q.length+' of '+qN+')</span></h3>'+(Q.length?'<div class="list">'+Q.map(function(q,j){ var L=tropeLib(q.k), d=L?(L.q.filter(function(y){ return y.n===q.n; })[0]||{}).d:''; return '<div class="li" style="align-items:flex-start"><span style="flex:1"><b>'+esc(q.n)+'</b>'+(L?' <span class="tag">'+esc(L.n)+'</span>':'')+(d?'<br><span class="note">'+esc(d)+'</span>':'')+'</span><button class="mini" data-a="persQDel" data-i="'+i+'" data-j="'+j+'" aria-label="Remove">×</button></div>'; }).join('')+'</div>':'')+
    (quirkOpts.length?'<div class="row" style="margin:6px 0 0"><select id="pq-'+esc(p.id)+'" aria-label="Quirk to add" style="flex:1 1 200px">'+quirkOpts.map(function(q){ return '<option value="'+esc(q.k+'|'+q.n)+'" title="'+esc(q.d)+'">'+esc(q.n)+' ('+esc(q.tn)+')</option>'; }).join('')+'</select><button class="mini" data-a="persQAdd" data-i="'+i+'"'+(Q.length>=qN?' title="You’re at your number of quirks"':'')+'>Add quirk</button></div>':'<p class="note">Choose a trope to see its quirks.</p>')+
    (Q.length>qN?'<p class="warn" style="margin:4px 0 0">More quirks than your level allows ('+qN+').</p>':'');
  h+='<h3>Its feats and talents</h3><p class="note">Only while it’s the active persona (quirks like Martial Prowess, persona-only picks). They don’t use your talent budget.</p>'+
    (picks.length?'<div class="chips">'+picks.map(function(r){ return '<span class="tag">'+esc(r.p.name||'(unnamed)')+(r.p.kind==='feat'?' · feat':r.p.sphere?' · '+esc(r.p.sphere):'')+' <button class="link" data-a="persPickDel" data-id="'+esc(r.p.id)+'" aria-label="Remove">×</button></span>'; }).join(' ')+'</div>':'')+
    '<div class="row" style="margin:6px 0 0"><input type="text" id="ppn-'+esc(p.id)+'" placeholder="Feat or talent name" aria-label="Feat or talent name" style="flex:1 1 160px"><select id="ppk-'+esc(p.id)+'" aria-label="Kind"><option value="talent">Talent</option><option value="feat">Feat</option></select><input type="text" id="pps-'+esc(p.id)+'" placeholder="Sphere (talents)" list="spheresList" aria-label="Sphere" style="width:9rem"><button class="mini" data-a="persPickAdd" data-id="'+esc(p.id)+'">Add</button></div>';
  h+='<h3>Its Modifiers</h3><p class="note">'+(mods.length?plural(mods.length,'modifier')+' (on while active): '+esc(mods.map(function(m){ return (m.src||'Modifier')+' '+(TNAME[m.target]||m.target); }).join(', ')):'None yet: for numbers its trope or quirks give (Resolute +Fort, Paragon…).')+'</p><button class="mini" data-a="persMod" data-id="'+esc(p.id)+'">Add a modifier</button>';
  return h+notesBox(b+'notes',p.notes)+'<div class="row" style="margin:6px 0 0"><span class="spacer"></span><button class="mini danger" data-a="persDel" data-id="'+esc(p.id)+'">Remove persona</button></div></section>'; }
/* ===================== CARD DECK (2026-11-13, owner) =====================
   For the Card Casting drawback (and Wildcard, Cartomancer or any deck): a card list, piles, and the rules as text. The sheet
   shuffles, draws and moves cards; it doesn't play them for you (spell points, mana and damage stay with the player: the rules
   panel says what applies). ch.deck = {cards: [{id, name, cost, color, notes, n: copies, mana: Mana Point card, act: action id}],
   piles: {deck, hand, table, discard, stun, wounds, death, <custom id>: [copy ids "cardid.k"]}, custom: [{id, name}],
   opt: {cooldown, mana, graveyard, stagnant, ramp, colored 0/3/5, bleeding 0/1/2, deckout, exposed, lifebound, singleton,
   strikable, tight, handPlus (old Loaded Hand count, moved into man)}, draw: the draw box's number (blank = 1 + casting modifier,
   minimum 2, +2 per Loaded Hand), man: the deck manipulations taken [{n: name, c: times}]}. The hand is not hidden.
   Deck feats (2026-11-14, owner): classes/_cards.json holds the wiki's deck feats and deck manipulations (Ante and Saga feats
   left out); the rules panel shows the deck feats you have (matched by name on the Feats tab), the manipulations you picked
   (one per deck feat, plus one per Card Shark) and what they need. Loaded Hand, Extra Deck, Sideboard, Fresh Hand, Read the
   Cards and Mulligan change the deck's buttons and piles; Lifebound, Exposed Grip and Strikable Assets add a reminder to Damage. */
var DECK_OPT=[['cooldown','Cooldown',''],['mana','Mana Pool',''],['graveyard','Mana Graveyard','cooldown,mana'],['bleeding','Bleeding Hand',''],['colored','Colored Mana','mana'],['deckout','Deckout','cooldown'],
  ['exposed','Exposed Grip','cooldown'],['ramp','Gradual Ramp','mana'],['lifebound','Lifebound Deck',''],['singleton','Singleton','cooldown'],['stagnant','Stagnant Pool','mana'],['strikable','Strikable Assets',''],['tight','Tight Hand','']];
var DECK_SUM={cooldown:'Played cards go to a discard pile, not the deck. A full-round action shuffles the discard pile back; when the deck runs out you may do it as a free action. End of combat: hand and discard pile go back into the deck.',
  mana:'Add Mana Point cards (they count toward the 20). A drawn Mana Point card goes straight to the table. To cast a card you need at least its spell point cost in Mana Point cards on the table.',
  graveyard:'Casting a card also discards Mana Point cards from the table equal to the spell points spent.',
  bleeding:'A standard or full-round action that doesn’t play or discard a card makes you discard a card (taken twice: also move, swift and immediate actions).',
  colored:'Every Mana Point card and effect card has a color (3 or 5 colors); a Mana Point card only pays for effects of its color. 3 colors: no color over half the effects; 5: no color over a quarter; at least one effect of each color.',
  deckout:'You can’t shuffle the discard pile back. Every turn your deck is empty you take 4 Constitution burn (Charisma without Constitution); 0 kills you.',
  exposed:'No draw at the start of your turn: a move, swift or standard action draws a card. When an attack hits you or you fail a save, discard a card (none to discard: 4 Constitution burn).',
  ramp:'You may play only one Mana Point card from your hand per round.',
  lifebound:'Three more piles: Stun, Wounds, Death. Each time you lose your Lifebound value in hit points: Wounds→Death, else Stun→Wounds, else top of deck→Stun, else a card from hand→Stun. Healing moves them back the other way. Resting clears them.',
  singleton:'Only one copy of each effect card (Mana Point cards are exempt).',
  stagnant:'The Mana Point cards in play are your spell points for the round: turn one sideways per spell point spent; they straighten at the start of your turn.',
  strikable:'Your hand, deck and discard pile can be attacked as worn items (damage goes to you). A hit or failed save reveals at random: a card from your hand, the top of your deck, or your discard pile.',
  tight:'Hand size 3 (+1 per Loaded Hand). At the limit you can’t draw more.'};
function cardCaster(c){ var T=((c.traditions||{}).casting)||{}; return tradOn(c,'casting')&&(T.drawbacks||[]).some(function(d){ return d.kind!=='sphere'&&/card\s*casting/i.test(d.name||''); }); }
function deckClean(o){ o=o&&typeof o==='object'&&!Array.isArray(o)?o:{}; var str0=function(x,n){ return typeof x==='string'?x.slice(0,n):''; };
  var cards=(Array.isArray(o.cards)?o.cards:[]).filter(function(x){ return x&&typeof x==='object'; }).slice(0,200).map(function(x){ return {id:/^[a-z0-9]{1,30}$/i.test(x.id||'')?x.id:'k'+uidG().slice(1),name:str0(x.name,120),cost:str0(String(x.cost==null?'':x.cost),20),color:str0(x.color,20),notes:str0(x.notes,2000),n:Math.max(0,Math.min(60,Math.floor(n0(x.n,1)))),mana:!!x.mana,act:str0(x.act,40)}; });
  var custom=(Array.isArray(o.custom)?o.custom:[]).filter(function(x){ return x&&/^[a-z0-9]{1,30}$/i.test(x.id||''); }).slice(0,8).map(function(x){ return {id:x.id,name:str0(x.name,40)||'Pile'}; });
  var op=o.opt&&typeof o.opt==='object'?o.opt:{}, opt={}; DECK_OPT.forEach(function(x){ opt[x[0]]=x[0]==='colored'?([3,5].indexOf(+op.colored)>=0?+op.colored:0):x[0]==='bleeding'?Math.max(0,Math.min(2,Math.floor(n0(op.bleeding)))):!!op[x[0]]; });
  opt.handPlus=Math.max(0,Math.min(10,Math.floor(n0(op.handPlus))));
  var man=[]; (Array.isArray(o.man)?o.man:[]).forEach(function(x){ if(!x||typeof x!=='object'||man.length>=30) return; var nm=str0(x.n,60).trim(); if(!nm||man.some(function(y){ return y.n===nm; })) return; man.push({n:nm,c:Math.max(1,Math.min(10,Math.floor(n0(x.c,1))))}); });
  if(opt.handPlus&&!man.some(function(y){ return wkNorm(y.n)==='loadedhand'; })) man.push({n:'Loaded Hand',c:opt.handPlus}); opt.handPlus=0;
  var piles={}, P=o.piles&&typeof o.piles==='object'?o.piles:{}; deckPileIds({custom:custom}).forEach(function(k){ piles[k]=(Array.isArray(P[k])?P[k]:[]).filter(function(x){ return typeof x==='string'; }); });
  var d={cards:cards,custom:custom,opt:opt,piles:piles,man:man,draw:o.draw===''||o.draw==null?'':Math.max(0,Math.min(60,Math.floor(n0(o.draw))))}; deckSync(d); return d; }
function deckPileIds(d){ return ['deck','hand','table','discard','stun','wounds','death','extra','side'].concat((d.custom||[]).map(function(x){ return x.id; })); }
function deckPileName(d,k){ return ({deck:'Deck',hand:'Hand',table:'Table',discard:'Discard Pile',stun:'Stun',wounds:'Wounds',death:'Death',extra:'Extra Deck',side:'Sideboard'})[k]||((d.custom||[]).filter(function(x){ return x.id===k; })[0]||{}).name||k; }
/* the piles in play: Discard with Cooldown, Stun/Wounds/Death with Lifebound Deck (or when they hold cards), and your own */
function deckPilesShown(d){ var o=d.opt||{}; return deckPileIds(d).filter(function(k){ return ['deck','hand','table'].indexOf(k)>=0||k==='discard'&&o.cooldown||/^(stun|wounds|death)$/.test(k)&&o.lifebound||k==='extra'&&deckMan(d,'Extra Deck')||k==='side'&&deckMan(d,'Sideboard')||(d.custom||[]).some(function(x){ return x.id===k; })||((d.piles||{})[k]||[]).length; }); }
/* every copy of every card is in exactly one pile: new copies join the bottom of the deck, removed ones leave wherever they are */
function deckSync(d){ var want={}; (d.cards||[]).forEach(function(c){ for(var i=0;i<c.n;i++) want[c.id+'.'+i]=1; }); var seen={};
  deckPileIds(d).forEach(function(k){ d.piles[k]=(d.piles[k]||[]).filter(function(x){ if(!want[x]||seen[x]) return false; seen[x]=1; return true; }); });
  Object.keys(want).forEach(function(x){ if(!seen[x]) d.piles.deck.push(x); }); }
function deckCard(d,cid){ var id=String(cid).split('.')[0]; return (d.cards||[]).filter(function(c){ return c.id===id; })[0]||null; }
function deckShuffle(a){ for(var i=a.length-1;i>0;i--){ var r; try{ var u=new Uint32Array(1); crypto.getRandomValues(u); r=u[0]%(i+1); }catch(e){ r=Math.floor(Math.random()*(i+1)); } var t=a[i]; a[i]=a[r]; a[r]=t; } return a; }
function deckHandMax(d){ return d.opt&&d.opt.tight?3+deckMan(d,'Loaded Hand'):Infinity; }
/* times deck manipulation nm was taken */
function deckMan(d,nm){ var k=wkNorm(nm), n=0; ((d&&d.man)||[]).forEach(function(x){ if(wkNorm(x.n)===k) n+=x.c; }); return n; }
/* draw up to n cards (stops at the hand limit or an empty deck); Mana Point cards go to the table */
function deckDrawCards(d,n){ var got=0; for(var i=0;i<n;i++){ if(!d.piles.deck.length||d.piles.hand.length>=deckHandMax(d)) break; var x=d.piles.deck.shift(), c=deckCard(d,x); (c&&c.mana&&d.opt.mana?d.piles.table:d.piles.hand).push(x); got++; } return got; }
function deckDrewMsg(d,got,n){ return got?'Drew '+plural(got,'card')+(got<n?(d.piles.deck.length?' (hand limit)':' (the deck is empty)'):'')+'.':(d.piles.deck.length?'Your hand is at its limit.':'The deck is empty.'); }
/* the wiki's deck feats and manipulations (classes/_cards.json), or null while loading */
function deckData(){ return cwState('_cards')==='ok'?CW.f._cards:null; }
/* deck feats you have: [{f: [name, text, prereq], n: times}] */
function deckFeatsHave(cd){ var have={}; allPicks(ch).forEach(function(p){ if(p.kind!=='feat'&&p.kind!=='bonus') return; var k=wkNorm(p.name); have[k]=(have[k]||0)+pN(p); });
  return ((cd&&cd.feats)||[]).filter(function(f){ return have[wkNorm(f[0])]; }).map(function(f){ return {f:f,n:have[wkNorm(f[0])]}; }); }
/* what a prerequisite or requirement names that you don't have: Card Casting and its options, deck feats, manipulations, spheres, Charged Spells */
function deckNeed(txt,cd,self){ txt=String(txt||''); var d=ch.deck, o=d.opt||{}, miss=[], low=txt.toLowerCase(), alt=/or|not possess/i.test(txt);
  if(/card casting/i.test(txt)&&!alt&&!cardCaster(ch)) miss.push('the Card Casting drawback');
  DECK_OPT.forEach(function(x){ if(low.indexOf(x[1].toLowerCase())>=0&&!o[x[0]]) miss.push(x[1]); });
  if(/bleeding hand x2/i.test(txt)&&o.bleeding===1) miss.push('Bleeding Hand twice');
  var hv={}; deckFeatsHave(cd).forEach(function(h){ hv[h.f[0]]=1; });
  ((cd&&cd.feats)||[]).forEach(function(f){ if(f[0]!==self&&!hv[f[0]]&&new RegExp('(^|[^\\w])'+f[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\w])','i').test(txt)&&!(f[0].indexOf(',')<0&&low.indexOf(f[0].toLowerCase()+', improved')>=0)) miss.push(f[0]); });
  ((cd&&cd.man)||[]).forEach(function(m){ if(m[0]!==self&&low.indexOf(m[0].toLowerCase())>=0&&!deckMan(d,m[0])) miss.push(m[0]+' (manipulation)'); });
  var sp={}; allPicks(ch).forEach(function(p){ var k=String(p.sphere||'').trim().toLowerCase(); if(k) sp[k]=1; });
  if(!alt) (txt.match(/\b[A-Z][a-z]+ [Ss]phere\b/g)||[]).forEach(function(m){ var k=m.split(' ')[0].toLowerCase(); if(!sp[k]&&miss.indexOf(m)<0) miss.push(m.replace(/ s/,' S')); });
  if(/charged spells/i.test(txt)&&!alt&&!((((ch.traditions||{}).casting||{}).drawbacks)||[]).some(function(x){ return /charged spells/i.test(x.name||''); })) miss.push('the Charged Spells drawback');
  return miss; }
/* the deck feats and manipulations card in the rules */
function deckFeatsCard(d){ var cd=deckData(), st=cwState('_cards');
  var h='<section class="card"><div class="cardhead"><h2>Deck Feats and Manipulations</h2><span class="note">Matched by name with your Feats tab</span></div>';
  if(!cd) return h+(st==='err'?'<p class="note">Couldn’t load the deck feats (offline?).</p>':'<p class="note" data-cwneed="_cards">Loading the deck feats…</p>')+'</section>';
  var hv=deckFeatsHave(cd), nF=hv.reduce(function(s0,x){ return s0+x.n; },0), nS=hv.filter(function(x){ return wkNorm(x.f[0])==='cardshark'; }).reduce(function(s0,x){ return s0+x.n; },0), cap=nF+nS, used=(d.man||[]).reduce(function(s0,x){ return s0+x.c; },0);
  var warn=function(L){ return L.length?'<p class="note warn" style="margin:2px 0">Needs: '+L.map(esc).join(', ')+'.</p>':''; };
  h+='<h3 style="margin:6px 0 2px">Your Deck Feats <span class="note">('+nF+')</span></h3>'+(hv.map(function(x){ return '<details data-keep="deckf-'+esc(wkNorm(x.f[0]))+'"><summary><b>'+esc(x.f[0])+'</b>'+(x.n>1?' ×'+x.n:'')+'</summary><div class="wkt" style="font-size:14px">'+mdLite(x.f[1])+'</div></details>'+warn(deckNeed(x.f[2],cd,x.f[0])); }).join('')||'<p class="empty">None yet: add deck feats on the Feats tab (each gives one deck manipulation).</p>');
  h+='<h3 style="margin:10px 0 2px">Deck Manipulations <span class="note">('+used+' of '+cap+': one per deck feat'+(nS?', plus '+nS+' from Card Shark':', plus one per Card Shark')+')</span></h3>';
  if(used>cap) h+='<p class="note warn">'+plural(used,'manipulation')+' picked, your deck feats give '+cap+'.</p>';
  h+=(d.man||[]).map(function(x,i){ var m=(cd.man||[]).filter(function(y){ return wkNorm(y[0])===wkNorm(x.n); })[0];
      return '<div class="li" style="gap:6px;align-items:flex-start;border-top:1px solid var(--soft);padding:4px 0"><span style="flex:1 1 220px">'+(m?'<details data-keep="deckm-'+esc(wkNorm(x.n))+'"><summary><b>'+esc(x.n)+'</b></summary><div class="wkt" style="font-size:14px">'+mdLite(m[1])+'</div></details>'+warn(deckNeed(m[2],cd,m[0])):'<b>'+esc(x.n)+'</b>')+'</span>'+
        fN('deck.man.'+i+'.c','Times',' min="1" max="10" style="width:4rem"')+'<button class="mini danger" data-a="deckManDel" data-i="'+i+'" aria-label="Remove '+esc(x.n)+'" style="align-self:flex-end">×</button></div>'; }).join('');
  h+='<div class="row" style="margin-top:6px"><select data-dman="1" aria-label="Add a deck manipulation"><option value="">Add a manipulation…</option>'+(cd.man||[]).map(function(m){ var n0m=deckMan(d,m[0]); return '<option value="'+esc(m[0])+'">'+esc(m[0])+(m[2]?' (requires '+esc(m[2])+')':'')+(n0m?' · have '+n0m:'')+'</option>'; }).join('')+'</select></div>';
  h+='<details data-keep="deck-allfeats" style="margin-top:8px"><summary>All deck feats ('+(cd.feats||[]).length+')</summary>'+(cd.feats||[]).map(function(f){ return '<details><summary>'+esc(f[0])+(f[2]?' <span class="note">· '+esc(f[2])+'</span>':'')+'</summary><div class="wkt" style="font-size:14px">'+mdLite(f[1])+'</div></details>'; }).join('')+'</details>';
  return h+'</section>'; }
/* a reminder for Damage and Heal on the Sheet when the deck has Lifebound, Exposed Grip or Strikable Assets */
function deckHpNote(k,n){ var d=ch&&ch.deck, o=d&&d.opt; if(!o||!(cardCaster(ch)||(d.cards||[]).length)) return ''; var out=[];
  var tot=(d.cards||[]).reduce(function(s0,c){ return s0+c.n; },0), v=Math.max(1,Math.floor(D.hpMax/3/Math.max(1,tot))), m=Math.floor(n/v);
  if(o.lifebound&&n>0){ if(k==='dmg') out.push(m?'Lifebound: '+n+' damage = '+m+' × '+v+': move '+plural(m,'card')+' (Wounds→Death first, then Stun→Wounds, then deck→Stun).':'Lifebound: under your value of '+v+', no card moves.');
    else if(k==='heal'&&m) out.push('Lifebound: healed '+n+' = '+m+' × '+v+': move '+plural(m,'card')+' back the other way.'); }
  if(k==='dmg'){ if(o.exposed) out.push('Exposed Grip: if an attack hit you, discard a card (none: 4 Constitution burn).'); if(o.strikable) out.push('Strikable Assets: if an attack hit you, reveal a card at random (hand, top of deck or discard pile).'); }
  return out.length?' '+out.join(' '):''; }
/* how many drawbacks Card Casting counts as for boons: 1, +1 each for Cooldown, Mana Pool, Mana Graveyard and each modification
   (Bleeding Hand taken twice counts twice; five Colored Mana colors count two) */
function deckWeight(d){ var o=d.opt||{}, n=1; DECK_OPT.forEach(function(x){ var v=o[x[0]]; if(x[0]==='colored') n+=v===5?2:v===3?1:0; else if(x[0]==='bleeding') n+=v; else if(v) n+=1; }); return n; }
function deckWeightSync(){ var T=((ch.traditions||{}).casting)||{}; (T.drawbacks||[]).forEach(function(db){ if(db.kind!=='sphere'&&/card\s*casting/i.test(db.name||'')) db.weight=deckWeight(ch.deck); }); }
/* what's off with the deck: warnings, never blocks */
function deckWarn(d){ var o=d.opt||{}, W0=[], eff=(d.cards||[]).filter(function(c){ return !c.mana&&c.n>0; }), tot=(d.cards||[]).reduce(function(s0,c){ return s0+c.n; },0), cam=D.cam||0;
  if(tot<20) W0.push('The deck has '+plural(tot,'card')+': it needs at least 20.');
  if(eff.length>1){ var mx=Math.max.apply(null,eff.map(function(c){ return c.n; })), mn=Math.min.apply(null,eff.map(function(c){ return c.n; })); if(mx-mn>Math.max(0,cam)) W0.push('Copies of one effect can be at most '+Math.max(0,cam)+' (your casting modifier) more than the rarest effect: you have '+mx+' and '+mn+'.'); }
  if(o.singleton&&eff.some(function(c){ return c.n>1; })) W0.push('Singleton: only one copy of each effect card ('+eff.filter(function(c){ return c.n>1; }).map(function(c){ return c.name||'unnamed'; }).join(', ')+').');
  if(o.colored){ var col={}; eff.forEach(function(c){ var k=String(c.color||'').trim().toLowerCase(); col[k]=(col[k]||0)+c.n; }); var nE=eff.reduce(function(s0,c){ return s0+c.n; },0), ks=Object.keys(col).filter(Boolean);
    if(col['']) W0.push('Colored Mana: '+plural(col[''],'effect card')+' without a color.'); if(ks.length!==o.colored) W0.push('Colored Mana: you chose '+o.colored+' colors and the effect cards use '+ks.length+'.');
    ks.forEach(function(k){ if(col[k]>nE/(o.colored===5?4:2)) W0.push('Colored Mana: '+k+' has '+col[k]+' of '+nE+' effect cards (at most '+(o.colored===5?'a quarter':'half')+').'); });
    if((d.cards||[]).some(function(c){ return c.mana&&c.n>0&&!String(c.color||'').trim(); })) W0.push('Colored Mana: give each Mana Point card a color.'); }
  if(!o.mana&&(d.cards||[]).some(function(c){ return c.mana&&c.n>0; })) W0.push('You have Mana Point cards but not Mana Pool.');
  DECK_OPT.forEach(function(x){ if(o[x[0]]&&x[2]) x[2].split(',').forEach(function(q){ if(!o[q]) W0.push((x[1])+' needs '+DECK_OPT.filter(function(y){ return y[0]===q; })[0][1]+'.'); }); });
  if(o.stagnant&&o.graveyard) W0.push('Stagnant Pool and Mana Graveyard can’t be taken together.');
  if((d.piles.hand||[]).length>deckHandMax(d)) W0.push('Tight Hand: '+(d.piles.hand||[]).length+' cards in hand, the limit is '+deckHandMax(d)+'.');
  return W0; }
function deckDrawN(d){ return d.draw===''||d.draw==null?Math.max(2,1+(D.cam||0))+2*deckMan(d,'Loaded Hand'):d.draw; }
function rDeck(){ var d=ch.deck||(ch.deck=deckClean({})), o=d.opt, shown=deckPilesShown(d), W0=deckWarn(d), cc=cardCaster(ch), wt=deckWeight(d), acts=(ch.actions||[]);
  var cardLine=function(cid,from){ var c=deckCard(d,cid); if(!c) return ''; return '<div class="li" style="gap:6px;align-items:flex-start;border-top:1px solid var(--soft);padding:4px 0"><span style="flex:1 1 180px"><b>'+esc(c.name||'Unnamed card')+'</b>'+
      (c.mana?' <span class="tag gold">Mana Point</span>':'')+(String(c.cost).trim()?' <span class="tag">'+esc(c.cost)+' sp</span>':'')+(o.colored&&c.color?' <span class="tag">'+esc(c.color)+'</span>':'')+(c.notes?'<br><span class="note">'+esc(c.notes)+'</span>':'')+'</span>'+
      (from==='hand'?'<button class="mini primary" data-a="deckMove" data-c="'+esc(cid)+'" data-to="table">Play</button>':'')+
      (from==='table'?'<button class="mini" data-a="deckMove" data-c="'+esc(cid)+'" data-to="'+(o.cooldown?'discard':'deck')+'" title="'+(o.cooldown?'To the discard pile':'Shuffled back into the deck')+'">Done</button>':'')+
      '<select data-dmove="'+esc(cid)+'" aria-label="Move '+esc(c.name||'card')+'"><option value="">Move to…</option>'+shown.filter(function(k){ return k!==from; }).map(function(k){ return '<option value="'+k+'">'+esc(k==='deck'?'Deck (shuffled in)':k==='decktop'?'':deckPileName(d,k))+'</option>'; }).join('')+(from!=='deck'?'<option value="decktop">Top of the deck</option>':'')+'</select></div>'; };
  var h='<section class="card"><div class="cardhead"><h2>Card Deck</h2><span class="note">'+(cc?'Card Casting drawback · counts as '+plural(wt,'drawback')+' for boons':'No Card Casting drawback on your casting tradition (a deck for anything else works too)')+'</span></div>';
  /* the piles */
  h+='<div class="tiles">'+shown.map(function(k){ return tile(deckPileName(d,k),(d.piles[k]||[]).length+(k==='hand'&&o.tight?' / '+deckHandMax(d):''),''); }).join('')+'</div>';
  h+='<div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0"><button class="mini primary" data-a="deckDraw">Draw</button><input type="number" data-f="deck.draw" data-num="1" min="0" max="60" value="'+esc(d.draw===''?'':d.draw)+'" placeholder="'+deckDrawN(d)+'" aria-label="How many cards to draw" style="width:4rem">'+
    '<button class="mini" data-a="deckDraw" data-n="1">Draw 1</button>'+(deckMan(d,'Fresh Hand')?'<button class="mini" data-a="deckFresh" title="Fresh Hand: the hand shuffles into the deck, then draw '+deckDrawN(d)+'">Fresh Hand</button>':'')+
    (deckMan(d,'Read the Cards')?'<button class="mini" data-a="deckPeek" title="Read the Cards: look at the top card">Peek at the top</button><button class="mini" data-a="deckBottom" title="Read the Cards: 1 spell point">Top card to the bottom</button>':'')+'<button class="mini" data-a="deckShuffle">Shuffle the deck</button><button class="mini" data-a="deckReset">Reset: all cards back, shuffled</button></div>'+
    '<p class="note" style="margin:0 0 6px">The draw box starts at your starting hand: 1 + casting modifier, minimum 2'+(o.tight?' (Tight Hand stops at the limit)':'')+'. Mulligan: “Reset”, then draw one fewer.</p>';
  shown.filter(function(k){ return k!=='deck'; }).forEach(function(k){ var L=d.piles[k]||[]; h+='<h3 style="margin:10px 0 2px">'+esc(deckPileName(d,k))+' <span class="note">('+L.length+')</span>'+(L.length?' <button class="mini" data-a="deckBack" data-k="'+k+'">Shuffle '+(k==='hand'?'the hand':'it')+' into the deck</button>':'')+'</h3>'+
    (L.length?L.map(function(x){ return cardLine(x,k); }).join(''):'<p class="empty" style="margin:2px 0">Empty.</p>'); });
  h+='<details data-keep="deck-pile" style="margin-top:8px"><summary>The deck, in order ('+(d.piles.deck||[]).length+')</summary>'+((d.piles.deck||[]).map(function(x){ return cardLine(x,'deck'); }).join('')||'<p class="empty">Empty.</p>')+
    '<p class="note">For searching it out of combat (adds 1 minute to the casting time) or an effect that looks at the top cards. Order is the draw order.</p></details>';
  h+='<div class="row" style="margin-top:8px"><button class="mini" data-a="deckPile">Add a pile</button>'+(d.custom||[]).map(function(x,i){ return '<label class="fld"><span>Pile</span><input type="text" data-f="deck.custom.'+i+'.name" value="'+esc(x.name)+'" style="width:8rem"></label><button class="mini danger" data-a="deckPileDel" data-i="'+i+'" aria-label="Remove '+esc(x.name)+'">×</button>'; }).join('')+'</div>';
  if(W0.length) h+='<p class="note warn" style="margin-top:8px">'+W0.map(esc).join('<br>')+'</p>';
  h+='</section>';
  /* the card list */
  var tot=(d.cards||[]).reduce(function(s0,c){ return s0+c.n; },0);
  h+='<section class="card"><div class="cardhead"><h2>Cards ('+tot+')</h2><span class="row" style="margin:0"><button class="mini primary" data-a="deckAdd">Add a card</button>'+(o.mana?'<button class="mini" data-a="deckAdd" data-mana="1">Add Mana Point cards</button>':'')+
    (acts.length?'<select data-dadd="1" aria-label="Add a card from your actions"><option value="">From an action…</option>'+acts.map(function(a){ return '<option value="'+esc(a.id)+'">'+esc(a.name||'Action')+'</option>'; }).join('')+'</select>':'')+'</span></div>'+
    '<p class="note">One row per effect, with how many copies. Each effect costs spell points (write the cost, or a range like 1–3); talents that only change range, duration or spell points spent don’t make a new card, metamagic does. You can change the cards when you rest to regain spell points.</p>';
  h+=(d.cards||[]).map(function(c,i){ var b='deck.cards.'+i+'.'; return '<div class="edit" style="margin:6px 0"><div class="fields">'+fT(b+'name',c.mana?'Mana Point card':'Effect','',' wide')+fN(b+'n','Copies',' min="0" max="60" style="width:5rem"')+(c.mana?'':fT(b+'cost','Spell points',' style="width:5rem"'))+(o.colored?fT(b+'color','Color',' style="width:7rem"'):'')+
      '<button class="mini danger" data-a="deckDel" data-i="'+i+'" aria-label="Remove '+esc(c.name||'card')+'" style="align-self:flex-end">×</button></div>'+
      '<label class="fld" style="margin-top:4px"><span>Notes (talents, metamagic, DCs…)</span><textarea data-f="'+b+'notes" rows="1">'+esc(c.notes||'')+'</textarea></label></div>'; }).join('')||'<p class="empty">No cards yet.</p>';
  h+='</section>';
  /* the rules */
  h+='<section class="card"><div class="cardhead"><h2>Rules</h2><span class="note">What you took</span></div><div class="fields">'+DECK_OPT.map(function(x){ var k=x[0];
      if(k==='colored') return '<label class="fld"><span>Colored Mana</span><select data-f="deck.opt.colored" data-num="1"><option value="0"'+(!o.colored?' selected':'')+'>No</option><option value="3"'+(o.colored===3?' selected':'')+'>3 colors</option><option value="5"'+(o.colored===5?' selected':'')+'>5 colors (counts 2)</option></select></label>';
      if(k==='bleeding') return '<label class="fld"><span>Bleeding Hand</span><select data-f="deck.opt.bleeding" data-num="1"><option value="0"'+(!o.bleeding?' selected':'')+'>No</option><option value="1"'+(o.bleeding===1?' selected':'')+'>Once</option><option value="2"'+(o.bleeding===2?' selected':'')+'>Twice</option></select></label>';
      return fC('deck.opt.'+k,x[1]); }).join('')+'</div>'+
    '<p class="note">Counts as '+plural(wt,'drawback')+(cc?' (your Card Casting drawback is set to that, so your boons follow)':'')+'.'+(o.lifebound?' Lifebound value: '+Math.max(1,Math.floor(D.hpMax/3/Math.max(1,tot)))+' (⅓ of '+D.hpMax+' hp ÷ '+tot+' cards).':'')+'</p>'+
    '<ul class="note" style="margin:4px 0 0 1.2rem;padding:0"><li><b>Card Casting:</b> you can only create effects that cost spell points from cards. Rest: build the deck (20+ cards). Initiative: draw 1 + casting modifier (minimum 2)'+(deckMan(d,'Loaded Hand')?', +'+2*deckMan(d,'Loaded Hand')+' for Loaded Hand':'')+'; you may shuffle the hand back and redraw one fewer, any number of times'+(deckMan(d,'Mulligan')?' (Mulligan: the first redraw each encounter draws the same number)':'')+'. Start of each later round: draw one'+(o.exposed?' (Exposed Grip: not automatically)':'')+'. Play a card from your hand (normal action and spell points); an ongoing effect stays on the table until it ends, then goes back'+(o.cooldown?' to the discard pile':' into the deck')+'. End of combat: the hand goes back into the deck. Out of combat: no hand; search the deck and cast a card with 1 more minute of casting time.</li>'+
    DECK_OPT.filter(function(x){ return o[x[0]]; }).map(function(x){ return '<li><b>'+esc(x[1])+':</b> '+esc(DECK_SUM[x[0]])+'</li>'; }).join('')+'</ul>'+
    '<details data-keep="deck-wiki" style="margin-top:6px"><summary>The full wiki text</summary><div data-deckwiki="1">'+deckWikiText()+'</div></details></section>';
  return h+deckFeatsCard(d); }
/* the drawback's wiki text (talents/drawbacks.json, loaded when the section opens) */
function deckWikiText(){ var st=wkState('drawbacks'); if(st!=='ok') return st==='err'?'<p class="note">Couldn’t load the wiki text (offline?).</p>':'<p class="note" data-wkneed="drawbacks">Loading the wiki text…</p>';
  var e=(WK.f.drawbacks.d||[]).filter(function(x){ return /^card\s*casting$/i.test(x[0]); })[0]; return e?'<div class="wkt" style="font-size:14px">'+mdLite(e[3])+'</div>':'<p class="note">Not found in the wiki file.</p>'; }
function rPers(){ var P=ch.pers||(ch.pers={list:[],active:'',qc:0,borrow:[]}), t=trLvl(ch), L=P.list||[], qcN=persQC(t), act=P.active?persOf(ch,P.active):null, sv=persSave(t);
  var owned={}; L.forEach(function(p){ (p.tropes||[]).forEach(function(x){ if(x&&x.k) owned[x.k]=1; }); });
  var h='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>Personas</h2><span class="note">Troubadour '+t+' · '+L.length+' of '+persMax(t)+' personas</span></div>'+
    '<div class="tiles">'+tile('Now',esc(act?(act.name||'Unnamed persona'):'True self'),act?'a persona':'base persona')+tile('Quick Change',Math.max(0,qcN-n0(P.qc))+' / '+qcN,'left today (move action)')+(sv?tile('Base persona',sgn(sv)+' saves','morale, only as your true self'):'')+'</div>'+
    '<div class="row" style="margin:6px 0 0">'+(act?'<button class="mini" data-a="persPrep" data-id="">Back to true self (10 min)</button><button class="mini" data-a="persQuick" data-id=""'+(n0(P.qc)>=qcN?' disabled':'')+'>Quick Change to true self</button>':'')+'<button class="mini" data-a="persNew"'+(L.length>=persMax(t)?' title="You already have your number of personas"':'')+'>New persona</button>'+(n0(P.qc)?'<button class="link" data-a="persQcReset">reset Quick Changes</button>':'')+'</div>'+
    '<p class="note">Preparing a persona takes 10 minutes (makeup, lines, mindset); Quick Change does it as a move action. A long rest refills Quick Changes. While you’re a persona, its feats, talents and modifiers count; as your true self you get the base persona’s save bonus'+(t>=10?' and the trope you borrow with Performer’s Synergy':'')+'.</p>';
  if(t>=10){ var bn=t>=20?2:1, B=P.borrow||[], bo=[['','(none)']].concat(PERSLIB.filter(function(x){ return owned[x.k]; }).map(function(x){ return [x.k,x.n]; }));
    h+='<div class="fields">'; for(var j=0;j<bn;j++) h+=selF('pers.borrow.'+j,'Performer’s Synergy: trope for your true self',bo,B[j]||''); h+='</div>'; }
  h+='</section>';
  if(!L.length) return h+'<section class="card" style="margin-top:var(--gap)"><p class="empty">No personas yet. A Troubadour starts with two besides their true self.</p></section>';
  return h+'<div class="cols"><div class="col">'+L.map(function(p,i){ return i%2===0?persCard(p,i,t):''; }).join('')+'</div><div class="col">'+L.map(function(p,i){ return i%2===1?persCard(p,i,t):''; }).join('')+'</div></div>'; }
/* Sheet: who you are right now */
function persStrip(){ var P=ch.pers||{}, L=P.list||[]; if(!L.length||!tabOn('pers')) return ''; var t=trLvl(ch), act=P.active?persOf(ch,P.active):null, qcN=persQC(t);
  return '<section class="card"'+(act?' style="border-color:var(--gold)"':'')+'><div class="cardhead"><h2>Persona: '+esc(act?(act.name||'Unnamed'):'true self')+'</h2><button class="link" data-tab="pers">Details</button></div>'+
    (act?'<p class="note" style="margin:0 0 6px">'+esc((act.tropes||[]).map(function(x){ var L2=tropeLib(x&&x.k); return L2?L2.n+(x.alt?' (alternate)':''):''; }).filter(Boolean).join(', ')||'No trope yet')+'</p>':(persSave(t)?'<p class="note" style="margin:0 0 6px">Base persona: '+sgn(persSave(t))+' morale on saves.</p>':''))+
    /* two ways to switch: Quick Change (a move action, limited per day) or Prepare (10 minutes, no limit) */
    [['persQuick','Quick Change',' (move action)'],['persPrep','Prepare',' (10 min)']].map(function(w){ var qk=w[0]==='persQuick';
      return '<div class="chips" style="margin-top:4px"><span class="note" style="align-self:center;min-width:11.5rem">'+w[1]+w[2]+':</span>'+[{id:'',name:'True self'}].concat(L).map(function(p){ var on=(P.active||'')===p.id;
        return '<button class="mini" data-a="'+w[0]+'" data-id="'+esc(p.id)+'" aria-pressed="'+on+'"'+(on||qk&&n0(P.qc)>=qcN?' disabled':'')+' title="'+w[1]+w[2]+'">'+esc(p.name||'Unnamed')+'</button>'; }).join('')+
        (qk?'<span class="note" style="align-self:center">'+Math.max(0,qcN-n0(P.qc))+' left today</span>':'')+'</div>'; }).join('')+'</section>'; }
/* ---------- Cohort professions (Leadership sphere, "Building a Cohort"; Magic Cohort; Squad) ----------
   c.coh = {prof, troop}. A profession sets the Hit Die, good saves and practitioner (or casting) ability, and fills the base ability
   scores when picked (race, ability increases and enhancements go in the Bonus column). From the cohort's Hit Dice: BAB = HD (½ HD for
   casters), 1 feat + 1 per odd Hit Die, combat talents on the proficient progression (½ per HD; casters get magic talents instead, +2
   bonus, caster level ½ HD, spell pool HD + casting modifier), +1 ability score per 4 HD, enhancements at 5, 9 and 13 HD.
   Troop (Squad talent): troop subtype, damage 1 die (+1 at 3 Diplomacy ranks and every 3 after; magical at 5), the profession's ability. */
var COH_P={
  student:{n:'Student',d:6,g:['ref','will'],a:[11,12,13,16,9,10],pm:'int',sk:'2 (+4 for Int-based skills)',cs:'Appraise, Knowledge (all), Use Magic Device',ab:function(h){ return 'Magic Scholar: the Alchemy sphere as a bonus talent; +'+Math.max(1,Math.floor(h/2))+' on Use Magic Device, using Int for it. Budding Academic: +4 skill points per Hit Die for Int-based skills.'; },td:6,ta:'bomb'},
  thief:{n:'Thief',d:8,g:['ref','will'],a:[12,16,13,11,9,10],pm:'int',sk:'4',cs:'Appraise, Disguise, Disable Device, Perception, Sleight of Hand, Stealth',ab:function(h){ return 'Rogue Training: may take rogue talents in place of feats. Trapfinding: +'+Math.max(1,Math.floor(h/2))+' on Perception to find traps and on Disable Device; can disarm magic traps.'; },td:8,ta:'lowblow'},
  warrior:{n:'Warrior',d:10,g:['fort','will'],a:[16,12,13,9,10,11],pm:'con',sk:'4',cs:'Intimidate, Knowledge (dungeoneering), Knowledge (local), Knowledge (nobility), Perception, Swim',ab:function(h){ return 'Athlete: +'+Math.floor(h/2)+' on Climb and Swim checks and on Constitution-based ability checks.'; },td:10,ta:'batter'},
  woodsman:{n:'Woodsman',d:10,g:['fort','ref'],a:[12,16,13,9,11,10],pm:'wis',sk:'4',cs:'Knowledge (geography), Knowledge (nature), Perception, Sense Motive, Stealth, Swim',ab:function(h){ return 'Survivalist: +'+Math.floor(h/2)+' on Survival checks.'; },td:6,ta:'volley'},
  acolyte:{n:'Acolyte (Magic Cohort)',d:6,g:['fort','will'],a:[11,12,13,10,16,8],cast:'wis',sk:'4',cs:'Diplomacy, Heal, Knowledge (nobility), Knowledge (religion), Knowledge (planes), Sense Motive',td:4,ta:'magic'},
  mage:{n:'Mage (Magic Cohort)',d:6,g:['ref','will'],a:[11,12,13,16,8,10],cast:'int',sk:'2',cs:'Appraise, Knowledge (all), Spellcraft',td:4,ta:'magic'},
  pact:{n:'Pact-bound (Magic Cohort)',d:6,g:['fort','will'],a:[11,12,13,10,8,16],cast:'cha',sk:'4',cs:'Bluff, Intimidate, Knowledge (arcana), Knowledge (dungeoneering), Knowledge (planes), Use Magic Device',td:4,ta:'magic'}};
var TROOP_TRAITS='Troop: a 20-ft. square (its creatures’ own size); never staggered or dying from damage; can’t be flanked, tripped, grappled or bull rushed (except by area effects); immune to effects that target a set number of creatures; takes +50% damage from area effects; casting or concentrating in its area or reach needs a caster level check (DC 20 + spell level).';
function cohOn(c){ return !!(c&&c.kind==='cohort'&&c.coh&&typeof c.coh==='object'&&own(COH_P,c.coh.prof)); }
function cohView(c){ var P=COH_P[c.coh.prof]; var x=Object.assign({},c,{die:P.d,bab:P.cast?'1/2':'full',good:P.g.slice(),hpAb:'con'}); if(c.coh.troop) x.attacks=[]; x._coh={P:P}; return x; }
function cohDC(){ var st=sphereStats('Leadership'); return st&&st.dc!=null?st.dc:D.mdc; }
function cohInfo(x,o){ var P=x._coh.P, h=o.hd, sp=[], r=leadRanks(), cast=!!P.cast, am=cast?o.mod[P.cast]:0;
  var enh=h>=13?'+6, +4 and +2':h>=9?'+4 and +2':h>=5?'+2':'';
  sp.push(cast?'Casting tradition; caster level '+Math.floor(h/2)+', spell pool '+(h+am)+' ('+ABS[P.cast]+' casting), '+plural(Math.floor(h/2)+2,'magic talent')+' (including the 2 bonus talents)':'Martial tradition (practitioner: '+ABS[P.pm]+' '+sgn(o.mod[P.pm])+'); '+plural(Math.floor(h/2),'combat talent'));
  sp.push(plural(1+Math.floor((h-1)/2),'feat')+(P.n==='Thief'?' (rogue talents allowed in their place)':'')+' · skill points '+P.sk+' per Hit Die');
  if(Math.floor(h/4)||enh) sp.push((Math.floor(h/4)?plural(Math.floor(h/4),'ability score increase')+(enh?'; ':''):'')+(enh?'enhancement '+enh+' to different abilities':'')+' (put them in the Bonus column)');
  if(P.ab) sp.push(P.ab(h));
  sp.push('Class skills: '+P.cs+', plus Climb, Craft, Handle Animal, Heal, Profession, Ride and Survival for humanoids');
  if(x.coh.troop){ var n=1+Math.floor(r/3), dmg=n+'d'+P.td+(r>=5?' (magical)':''), dc=cohDC(), big=5*Math.floor(r/5);
    sp.push('Troop damage '+dmg+': a standard action, to every creature in its space or reach (no attack roll)');
    if(P.ta==='bomb') sp.push('Bomb (standard): '+(1+Math.floor(h/3))+'d6 acid or fire in a '+(10+big)+'-ft. radius within '+(30+big)+' ft., Reflex DC '+dc+' half (dice read as 1d6 + 1d6 per 3 of the cohort’s Hit Dice; check with your GM)');
    if(P.ta==='volley') sp.push('Volley (standard): '+(1+Math.floor(h/3))+'d6 piercing in a '+(10+big)+'-ft. radius within 100 ft., Reflex DC '+dc+' half (dice read as 1d6 + 1d6 per 3 of the cohort’s Hit Dice; check with your GM)');
    if(P.ta==='lowblow') sp.push('Low Blow: creatures it damages must make a Reflex save (DC '+dc+') or be staggered until the end of their next turn');
    if(P.ta==='batter') sp.push('Batter: creatures it damages are battered until the end of the troop’s next turn');
    if(P.ta==='magic') sp.push('Spellcaster troop abilities, by what it has: Channel (Spell Attack feat), Healing (cure: a spell point for fast healing '+h+' for 1 minute), Spell Bombardment (destructive blast: troop damage with d6s in a 10-ft. radius + 5 ft. per 5 ranks, with one blast type)');
    sp.push(TROOP_TRAITS); }
  return {special:sp,n:P.n}; }
/* ---------- Leadership sphere (cohort package) ----------
   Recruit: total Hit Dice of recruited creatures ≤ Diplomacy ranks; one cohort ≤ Table: Cohort's maximum for your ranks.
   Greater Recruitment: +1 per Diplomacy rank to the total, up to 3 times. Advanced Cohorts: CR ≤ ½ Diplomacy ranks, counts CR × 2
   (+ cohort Hit Dice added) against the pool. Other talents are listed for reference. ch.leadOpt = {tal:{key:bool}, greater, talented}. */
var COHORT_T=[[1,1,'+1',1,2,0,0,'martial tradition'],[2,2,'+2',1,3,0,1,''],[3,3,'+3',2,3,1,1,''],[4,3,'+3',2,3,1,1,''],[5,4,'+4',2,4,1,2,'ability score increase'],[6,5,'+5',3,4,1,2,'+2 enhancement'],
  [7,6,'+6/+1',3,5,2,3,''],[8,6,'+6/+1',3,5,2,3,''],[9,7,'+7/+2',4,5,2,3,''],[10,8,'+8/+3',4,6,2,4,'ability score increase'],[11,9,'+9/+4',5,6,3,4,'+4/+2 enhancement'],[12,9,'+9/+4',5,6,3,4,''],
  [13,10,'+10/+5',5,7,3,5,''],[14,11,'+11/+6/+1',6,7,3,5,''],[15,12,'+12/+7/+2',6,8,4,6,'ability score increase'],[16,12,'+12/+7/+2',6,8,4,6,''],[17,13,'+13/+8/+3',7,8,4,6,'+6/+4/+2 enhancement'],
  [18,14,'+14/+9/+4',7,9,4,7,''],[19,15,'+15/+10/+5',8,9,5,7,''],[20,15,'+15/+10/+5',8,9,5,7,''],[21,16,'+16/+11/+6/+1',8,10,5,8,'ability score increase']];
var LEAD_TAL=[['advanced','Advanced Cohorts','Intelligent creatures of any type; CR up to ½ Diplomacy ranks, counting CR × 2 against your Hit Dice'],['drill','Drill Sergeant','Train a cohort up 1 Hit Die an hour (Diplomacy DC 10 + its new Hit Dice), within the table’s maximum; retrain feats and skills'],
  ['squad','Squad','Recruit a troop in place of one creature'],['dead','Master of the Dead','Undead cohorts (+1 natural armor, DR 5/bludgeoning or slashing; mindless unless taken twice)'],['construct','Constructor','Construct cohorts, no Diplomacy check (mindless unless taken twice)'],
  ['magic','Magic Cohort','Acolyte and mage professions'],['brainwash','Brainwash','Cohorts obey harmful orders; no recruit penalty for dead cohorts']];
var LEAD_NAMES={advanced:['advanced-cohorts'],drill:['drill-sergeant'],squad:['squad'],dead:['master-of-the-dead'],construct:['constructor'],magic:['magic-cohort'],brainwash:['brainwash'],greater:['greater-recruitment'],talented:['talented']};
function leadAuto(){ var n={}; if(!ch) return n; allPicks(ch).forEach(function(p){ if(p.kind==='talent'&&p.sphere&&sphKey(p.sphere)!==sphKey('Leadership')) return; var k=talNorm(p.name); Object.keys(LEAD_NAMES).forEach(function(t){ if(LEAD_NAMES[t].indexOf(k)>=0) n[t]=(n[t]||0)+pN(p); }); }); return n; }
function leadTal(){ var O=ch.leadOpt||{}, T=O.tal||{}, a=leadAuto(), o={auto:a}; LEAD_TAL.forEach(function(t){ o[t[0]]=own(T,t[0])?!!T[t[0]]:!!a[t[0]]; });
  ['greater','talented'].forEach(function(k){ var v=String(O[k]==null?'':O[k]).trim(); o[k]=v===''?(a[k]||0):Math.max(0,parseInt(v,10)||0); }); o.greater=Math.min(3,o.greater); return o; }
function leadOn(){ return !!ch&&!!ownedSpheres(ch)[sphKey('Leadership')]; }
function leadRanks(){ return (D.skills.diplo||{}).ranks||0; }
function cohortRow(r){ return r<1?null:COHORT_T[Math.min(r,21)-1]; }
/* what one cohort takes from the pool: its Hit Dice, or CR × 2 (+ added Hit Dice) for an advanced cohort */
function cohortCost(c){ var o=compStats(c); if(c.adv){ var cr=crVal(c); return Math.max(0,Math.round(cr*2))+n0(c.advHd); } return o.hd; }
function crVal(c){ var t=String(c.cr==null?'':c.cr).trim(), m=/^(\d+)\s*\/\s*(\d+)$/.exec(t); if(m) return +m[1]/+m[2]; var v=parseFloat(t); return isNaN(v)?Math.max(0,compStats(c).hd-2):v; }
function leadPool(){ var r=leadRanks(), lt=leadTal(), L=(ch.companions||[]).filter(function(c){ return c.kind==='cohort'; });
  var F=L.filter(compFree); L=L.filter(function(c){ return !compFree(c); });
  return {used:L.reduce(function(a,c){ return a+cohortCost(c); },0),cap:r*(1+lt.greater),ranks:r,lt:lt,n:L.length,freeN:F.length,free:F.reduce(function(a,c){ return a+compStats(c).hd; },0)}; }
/* the line on a cohort's card: what it counts, the table's maximum, the recruit DC */
function cohortStrip(c,i){ if(!leadOn()) return ''; var r=leadRanks(), row=cohortRow(r), lt=leadTal(), o=compStats(c), cost=cohortCost(c), w=[];
  if(c.adv){ var cr=crVal(c); if(cr>Math.floor(r/2)) w.push('An advanced cohort’s CR can be at most '+Math.floor(r/2)+' (½ your Diplomacy ranks).'); }
  else if(row&&o.hd>row[1]) w.push('More Hit Dice than Table: Cohort allows at '+r+' Diplomacy ranks (max '+row[1]+').');
  if(!row) w.push('You need at least 1 rank in Diplomacy to recruit.');
  var CP=(c.coh&&c.coh.prof)||'', prof='<div class="row" style="margin:4px 0 6px"><label class="fld" style="margin:0"><span>Profession</span><select data-cohprof="'+i+'" aria-label="Profession"><option value=""'+(CP?'':' selected')+'>Manual (type its stats)</option>'+Object.keys(COH_P).filter(function(k){ return !COH_P[k].cast||lt.magic||CP===k; }).map(function(k){ return '<option value="'+k+'"'+(CP===k?' selected':'')+'>'+esc(COH_P[k].n)+'</option>'; }).join('')+'</select></label>'+(lt.squad||(c.coh&&c.coh.troop)?fC('companions.'+i+'.coh.troop','Troop (Squad talent)'):'')+'</div>';
  return '<div style="border:1px solid var(--soft);border-radius:var(--r);padding:8px 10px;margin:6px 0">'+prof+'<span class="note">Recruited cohort · '+(compFree(c)?'<b>doesn’t count</b> ('+esc(String(c.freeWhy||'').trim()||'marked')+'), would be '+cost+' HD':'counts <b>'+cost+'</b> HD')+' of your '+leadPool().cap+(c.adv?' (CR × 2)':'')+(row&&!c.adv?' · up to '+row[1]+' HD at your ranks':'')+' · recruit DC '+(10+o.hd)+' + settlement</span>'+
    (lt.advanced?'<div class="row" style="margin:4px 0 0">'+fC('companions.'+i+'.adv','Advanced cohort (counts CR × 2)')+(c.adv?fT('companions.'+i+'.cr','CR',' style="width:5rem" placeholder="'+Math.max(0,o.hd-2)+'"')+fN('companions.'+i+'.advHd','Cohort Hit Dice added',' min="0" style="width:5rem"'):'')+'</div>':'')+
    (w.length?'<p class="warn" style="margin:4px 0 0;font-size:13.5px">'+w.map(esc).join(' ')+'</p>':'')+'</div>'; }
function leadCard(){ var P=leadPool(), lt=P.lt, a=lt.auto, row=cohortRow(P.ranks), on=LEAD_TAL.filter(function(t){ return lt[t[0]]; }).map(function(t){ return t[1]; });
  if(lt.greater) on.push('Greater Recruitment'+(lt.greater>1?' ×'+lt.greater:'')); if(lt.talented) on.push('Talented ×'+lt.talented);
  var cnt=function(k,lbl,opts){ return fS('leadOpt.'+k,lbl,[['','From your talents ('+(a[k]||0)+')']].concat(opts)); };
  return '<details class="card" data-keep="leadopt" style="margin-top:var(--gap)"><summary><b>Leadership</b> <span class="note">'+P.ranks+' Diplomacy ranks · '+P.used+' of '+P.cap+' HD recruited'+(on.length?' · '+esc(on.join(', ')):'')+'</span></summary>'+
    (row?'<p class="note"><b>Table: Cohort at '+P.ranks+' ranks:</b> up to '+row[1]+' Hit Dice each · BAB '+row[2]+' · '+plural(row[3],'feat')+' · good saves +'+row[4]+', bad +'+row[5]+' · '+plural(row[6],'combat talent')+(row[7]?' · '+row[7]:'')+(P.ranks>21?' (the table stops at 21 ranks)':'')+'.</p>':'<p class="note">You need at least 1 rank in Diplomacy to recruit.</p>')+
    '<p class="note">Total recruited Hit Dice can’t exceed your Diplomacy ranks'+(lt.greater?', +'+P.ranks+' per Greater Recruitment':'')+'. Recruit DC = 10 + the cohort’s Hit Dice, plus the settlement and other modifiers.'+(lt.talented?' Talented: '+plural(lt.talented,'extra combat talent')+' to give your cohorts.':'')+'</p>'+
    '<p class="note">Talents are read from your Leadership picks by name. Tick or untick one here if the sheet got it wrong.</p>'+
    LEAD_TAL.map(function(t){ return '<div><label class="ck"><input type="checkbox" data-lead="'+t[0]+'"'+(lt[t[0]]?' checked':'')+'> <span><b>'+t[1]+'</b>'+(a[t[0]]?' <span class="tag">from your picks</span>':'')+' <span class="note">'+esc(t[2])+'</span></span></label></div>'; }).join('')+
    '<div class="fields" style="margin-top:8px">'+cnt('greater','Greater Recruitment',[['0','Not taken'],['1','×1'],['2','×2'],['3','×3']])+cnt('talented','Talented',[['0','Not taken'],['1','×1'],['2','×2'],['3','×3'],['4','×4'],['5','×5'],['6','×6']])+'</div></details>'; }
/* ---------- Prodigy: Sequence ----------
   Max 4 links + 1 per 3 prodigy levels. An opener starts it at 1 link; each link component adds 1 (once per turn each); starting a turn
   without adding a link since the last one loses a link, and 0 ends it; dazed, dead, helpless, paralyzed, stunned or unconscious end it.
   A finisher ends it. ch.seq = {n}. */
var SEQ_FIN=[[0,'Adroit Momentum, Ironhide, Penetrating Magic'],[3,'Certain Strike, Doombringer, Focus, Prodigy’s Reflexes'],[5,'Arcane Apocalypse, Executioner, Resilience (and the 5-link versions)'],[7,'7-link versions'],[9,'9-link versions']];
var SEQ_STOP=['Dazed','Dead','Helpless','Paralyzed','Stunned','Unconscious'];
function seqMax(){ return 4+Math.floor(classLvl(/prodigy/i)/3); }
function seqCard(){ var n=n0((ch.seq||{}).n), pl=classLvl(/prodigy/i); if(!pl&&!n) return ''; var mx=seqMax(), stop=SEQ_STOP.filter(function(k){ return (ch.conds||{})[k]; });
  return '<section class="card"><div class="cardhead"><h2>Sequence</h2><span class="note">'+(n?'<b class="big">'+n+'</b> / '+mx+' links':'not started (max '+mx+' links)')+'</span></div>'+
    '<div class="row" style="margin:6px 0 0">'+(n?'<button class="mini" data-a="seqAdd" data-n="1"'+(n>=mx?' disabled title="At its maximum length"':'')+'>+1 link</button><button class="mini" data-a="seqAdd" data-n="-1" title="Your turn started without a link added since your last turn">Turn without a link (−1)</button><button class="mini" data-a="seqEnd">Finish / end</button>'
      :'<button class="mini primary" data-a="seqAdd" data-n="1">Opener: start a sequence</button>')+'</div>'+
    (n?'<p class="note" style="margin:6px 0 0"><b>Finishers ready:</b> '+SEQ_FIN.filter(function(f){ return n>=f[0]; }).map(function(f){ return (f[0]?f[0]+'+: ':'any: ')+f[1]; }).join(' · ')+'</p>':'')+
    (n&&stop.length?'<p class="bad" style="margin:6px 0 0">'+esc(stop.join(', '))+': your sequence ends. <button class="link" data-a="seqEnd">End it</button></p>':'')+'</section>'; }
/* ---------- Forbidden Lore (Thaumaturge) ----------
   "As part of the action required to use a spell or sphere effect, increase his caster level by 2 for that effect" (+1 at 5th and every
   4 levels after, max +6 at 17th). It counts for that casting only (damage, duration, targets), not your caster level with the sphere.
   15% backlash: the effect fails and the spell points are lost, and a cumulative −1 to attack rolls, saving throws, skill checks and
   caster level (minimum 1) until you rest to regain spell points. The table rolls the backlash (the action's Roll20 macro includes the d100; players add the −1 as a modifier). ch.loreOpt = {bonus (formula), chance (% shown in the macro)};
   an action's a.lore = use it on that action. */
function classLvl(re){ var n=0; Object.keys((D&&D.cc)||{}).forEach(function(id){ if(re.test(((ch.classes||{})[id]||{}).name||'')) n+=D.cc[id]; }); return n; }
function loreBonus(){ if(!ch) return 0; var o=String((ch.loreOpt||{}).bonus||'').trim(); if(o){ var v=evalF(o,D.V); return isNaN(v)?0:Math.max(0,Math.floor(v)); }
  var t=classLvl(/thaumaturge/i); return t<1?0:Math.min(6,2+(t>=5?1+Math.floor((t-5)/4):0)); }
function loreChance(){ var c=Number((ch.loreOpt||{}).chance); return String((ch.loreOpt||{}).chance==null?'':ch.loreOpt.chance).trim()!==''&&isFinite(c)?Math.max(0,Math.min(100,c)):15; }
function loreFits(a){ if(!loreBonus()) return false; var sn=String(a.sphere||'').trim(); return sn?sphereKind(sn)==='magic':a.dcBase==='magic'; }
function loreChip(a){ return loreFits(a)?'<button class="mini" data-a="loreTog" data-id="'+esc(a.id)+'" aria-pressed="'+!!a.lore+'" title="+'+loreBonus()+' caster level for this use; '+loreChance()+'% backlash, rolled at the table">Forbidden lore <small>+'+loreBonus()+' CL</small></button>':''; }
function loreLine(){ var b=loreBonus(); if(!b) return '';
  return '<div class="note" style="margin-top:8px"><b>Forbidden lore:</b> +'+b+' caster level on one effect (tap the chip on an action). Backlash ('+loreChance()+'%) is rolled at the table: the Roll20 macro of an action with it on includes the d100. On a backlash, add a −1 modifier (attacks, saves, skills, caster level) until you rest.'+
    '<details data-keep="loreopt" style="margin-top:4px"><summary style="font-size:13px">Forbidden Lore Settings</summary><div class="fields">'+fF('loreOpt.bonus','Bonus (blank = from Thaumaturge level)')+fN('loreOpt.chance','Backlash chance % (for the macro)',' min="0" max="100" placeholder="15"')+'</div></details></div>'; }
/* an action's formula variables: its sphere's caster level and DC, and forbidden lore when it's on for that action */
function actVars(a){ var V=actVars0(a), lb=a&&a.lore&&loreFits(a)?loreBonus():0; if(lb){ V.durcl=V.durcl+lb; V.cl=V.cl+lb; V.close=25+5*Math.floor(V.cl/2); V.medium=100+10*V.cl; V.long=400+40*V.cl; } return V; }
function actVars0(a){ var V=Object.assign({},D.V), sn=String(a.sphere||'').trim(); if(!sn) return V; var st=sphereStats(sn);
  if(st&&st.dc!=null){ if(st.kind==='combat') V.mdc=st.dc; else V.dc=st.dc; }
  if(st&&st.cl!=null&&st.cl!==V.cl){ var c=st.cl; V.durcl=V.durcl-V.cl+c; V.cl=c; V.close=25+5*Math.floor(c/2); V.medium=100+10*c; V.long=400+40*c; }
  return V; }
function fxFill(t,V){ return String(t||'').replace(/\{([^}]+)\}/g,function(m,f){ var v=evalF(f,V); return isNaN(v)?m:String(Math.floor(v)); }); }
/* the effect with the augments that are on: {hit, atk, dice, dmg (text), dtype, area, save, notes, cost, names} */
/* typed dice: "1d8", "5d4+2", "2d6+1d4", and formulas like any other field: "ceil(cl/2)d6+floor(lvl/2)", "(hd)d6".
   A d is a die when it starts a term or follows a number or ")" and is followed by a number or "(" (so dc, dex, medium stay names).
   Braces still work: "{ceil(cl/2)}d6". */
function diceParse(t,V){ t=String(t||'').replace(/[−–]/g,'-').trim(); var P={terms:[],flat:0,ok:true}; if(!t) return P;
  var parts=[], depth=0, cur='', sign=1, i, c;
  for(i=0;i<t.length;i++){ c=t.charAt(i); if(c==='(') depth++; else if(c===')') depth--;
    if(depth===0&&(c==='+'||c==='-')){ var prev=cur.replace(/\s+$/,''), last=prev.slice(-1);
      if(prev===''){ if(c==='-') sign=-sign; continue; }
      if('*/,('.indexOf(last)<0){ parts.push({s:sign,x:cur}); cur=''; sign=c==='-'?-1:1; continue; } }
    cur+=c; }
  if(depth!==0||!cur.trim()){ P.ok=false; return P; } parts.push({s:sign,x:cur});
  parts.forEach(function(pt){ if(!P.ok) return; var x=pt.x.trim(), k=-1, dp=0;
    for(var j=0;j<x.length;j++){ var ch2=x.charAt(j); if(ch2==='(') dp++; else if(ch2===')') dp--;
      else if(dp===0&&(ch2==='d'||ch2==='D')&&/[0-9(]/.test(x.charAt(j+1)||'')){ var pv=x.slice(0,j).replace(/\s+$/,''); if(pv===''||/[0-9)]$/.test(pv)){ k=j; break; } } }
    if(k>=0){ var l=x.slice(0,k).trim(), r=x.slice(k+1).trim();
      /* "1d6 per caster level" or "1d6*2" would otherwise change the die size: only a number, (formula) or one name may follow the d */
      if(!/^(\d+|\([\s\S]*\)|[A-Za-z_]\w*)$/.test(r)||(r.charAt(0)==='('&&!dieParen(r))){ P.ok=false; return; }
      var n=l===''?1:evalF(l,V), d=evalF(r,V); if(isNaN(n)||isNaN(d)||d<1||n>500){ P.ok=false; return; } P.terms.push({n:Math.max(0,Math.floor(n)),d:Math.floor(d),neg:pt.s<0}); }
    else { var v=evalF(x,V); if(isNaN(v)){ P.ok=false; return; } P.flat+=pt.s*Math.floor(v); } });
  return P; }
/* "(…)" is one bracketed group from start to end, not "(a)*(b)" */
function dieParen(r){ var dp=0; for(var i=0;i<r.length;i++){ if(r.charAt(i)==='(') dp++; else if(r.charAt(i)===')'){ dp--; if(dp===0&&i<r.length-1) return false; } } return dp===0; }
function diceText(P){ var t=P.terms.filter(function(x){ return x.n>0&&x.d>0; }).map(function(x,i){ return (x.neg?'-':i?'+':'')+x.n+'d'+x.d; }).join('');
  return t?t+(P.flat?(P.flat>0?'+':'')+P.flat:''):(P.flat?String(P.flat):''); }
function diceEval(x,V){ return diceParse(fxFill(x,V),V); }
function dicePrev(x,V){ if(!String(x||'').trim()) return '&nbsp;'; var P=diceEval(x,V); return P.ok?'<span class="formula-ok">= '+esc(diceText(P)||'0')+'</span>':'<span class="formula-bad">✕ can’t read this: write dice like 1d8+2, and put formulas before the d: (cl)d6, floor(lvl/2)d6</span>'; }
/* old saves: fx {n, die, flat} and augments {nAdd, flat} become typed dice (fx.dmg, aug.add) */
function fxMigrate(a){ var f=a.fx, br=function(x){ x=String(x==null?'':x).trim(); return /^\d+$/.test(x)?x:'{'+x+'}'; }, die=f&&f.die||'6';
  if(f&&f.dmg==null){ var n=String(f.n==null?'':f.n).trim(), fl=String(f.flat==null?'':f.flat).trim(), ps=[]; if(n&&n!=='0') ps.push(br(n)+'d'+die); if(fl&&fl!=='0') ps.push(br(fl)); f.dmg=ps.join('+'); }
  if(f){ delete f.n; delete f.die; delete f.flat; }
  /* old "more dice" (nAdd) stays: it adds to the main dice, whatever die size they end up with, as it always did */
  (a.aug||[]).forEach(function(g){ if(g.add==null){ g.add=String(g.flat||'').trim()&&String(g.flat).trim()!=='0'?br(g.flat):''; }
    delete g.flat; if(g.addType==null) g.addType=''; }); }
/* the effect with the augments that are on: {hit, pools [{text, type}], dmg (text), area, save, notes, cost, names, line} */
function fxCalc(a,V){ if(!a.fx&&!(a.aug||[]).length) return null; var f=a.fx||{}, num=function(x,d){ var v=evalF(x,V); return x===''||x==null||isNaN(v)?d:v; };
  var main=a.fx?diceEval(f.dmg,V):{terms:[],flat:0,ok:true}, extra=[];
  var o={atk:a.fx?(f.atk||''):'',dtype:f.dtype||'',area:f.area||'',save:'',notes:[],cost:0,names:[],bad:!main.ok};
  if(!main.ok) main={terms:[],flat:0,ok:false};
  (a.aug||[]).forEach(function(g){ if(!g.on) return; o.names.push(g.name||'Augment'); var t0=main.terms[0];
    if(g.n&&t0){ var v=num(g.n,null); if(v!=null) t0.n=Math.max(0,Math.floor(v)); }
    if(g.nAdd&&t0){ var va=num(g.nAdd,null); if(va!=null) t0.n=Math.max(0,t0.n+Math.floor(va)); }
    if(g.die&&t0){ var dv=Math.floor(evalF(String(fxFill(g.die,V)).replace(/^\s*d/i,''),V)); if(dv>0) t0.d=dv; }
    if(String(g.add||'').trim()){ var P=diceEval(g.add,V); if(!P.ok) o.bad=true; else extra.push({P:P,type:String(g.addType||'').trim()}); }
    if(g.dtype) o.dtype=g.dtype; if(g.area) o.area=g.area; if(g.save) o.save=g.save; if(g.atk) o.atk=g.atk==='none'?'':g.atk;
    if(g.note) o.notes.push(fxFill(g.note,V)); o.cost+=num(g.cost,0); });
  var pools=[]; extra.forEach(function(x){ if(!x.type||x.type===o.dtype){ main.terms=main.terms.concat(x.P.terms); main.flat+=x.P.flat; } else pools.push({text:diceText(x.P),type:x.type}); });
  o.pools=[{text:diceText(main),type:o.dtype}].concat(pools).filter(function(x){ return x.text; });
  o.dmg=o.pools.map(function(x){ return x.text+(x.type?' '+x.type:''); }).join(' + ');
  o.area=fxFill(o.area,V);
  if(o.atk){ var rng=o.atk==='rtouch'||o.atk==='ranged', ab=rng?'dex':'str'; o.hit=D.bab+D.mod[ab]+SIZES[D.size][1]+stackLines(modsFor(ch,rng?['atk.ranged','atk']:['atk.melee','atk'],D.V)); }
  o.line=[o.atk?FX_ATKN[o.atk]+' '+sgn(o.hit):'',o.dmg,o.area].filter(Boolean).join(' · ');
  return o; }
function actInfo(a){
  var V=actVars(a), fx=fxCalc(a,V), bits=[], r=(ch.resources||[]).filter(function(x){return x.id===a.res;})[0], cost=evalF(a.cost,V); cost=Math.max(0,(isNaN(cost)?0:cost)+(fx?fx.cost:0));
  var rcur=r?Math.min(n0(r.cur),D.res[r.id]?D.res[r.id].max:n0(r.cur)):0;
  if(r&&cost) bits.push(r.name+' −'+cost);
  var sst=a.sphere&&(a.dcBase==='magic'||a.dcBase==='martial')?sphereStats(a.sphere.trim()):null, save=fx&&fx.save||a.save;
  var dc=sst&&sst.dc!=null?sst.dc:a.dcBase==='magic'?D.dc:a.dcBase==='martial'?D.mdc:a.dcBase==='custom'?evalF(a.dc,V):null;
  if(dc!=null&&!isNaN(dc)) bits.push((save?save+' ':'')+'DC '+dc+(sst&&(sst.dcm||sst.clm)?' ('+a.sphere+')':'')); else if(save) bits.push(save);
  if(a.range){ var rg=evalF(a.range,V); bits.push(isNaN(rg)?a.range:rg+' ft'); }
  if(a.dur){ var du=evalF(a.dur,V); bits.push(isNaN(du)?a.dur:(du+' '+(a.unit||'')).trim()); }
  var g=a.group?grp(a.group):null; if(g) bits.push('turns on '+g.name);
  return {bits:bits,can:!r||!cost||rcur>=cost,rcur:rcur,cost:cost,res:r,resName:r?r.name:'',dc:dc,save:save,fx:fx,V:V};
}
/* augment chips on an action card (Sheet tab): one per group can be on */
function augChips(a){ var lc=loreChip(a); if(!(a.aug||[]).length&&!lc) return ''; var V=actVars(a);
  return '<div class="chips augs">'+lc+(a.aug||[]).map(function(g,j){ var c=evalF(g.cost||'0',V); return '<button class="mini" data-a="augTog" data-id="'+esc(a.id)+'" data-j="'+j+'" aria-pressed="'+!!g.on+'"'+(g.grp?' title="'+esc(g.grp)+': one at a time"':'')+'>'+esc(g.name||'Augment')+(c&&!isNaN(c)?' <small>+'+c+'</small>':'')+'</button>'; }).join('')+'</div>'; }

