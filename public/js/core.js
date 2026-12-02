/* Spheres Character Sheet: js/core.js. Dialogs, state (the open character, undo), themes, the History record, cloud saving and the Characters list, share
   links and parties, and the field helpers every screen uses.
   One of the page’s scripts (2026-12-02: split out of index.html). index.html loads them in this order: engine, core, play, build, companions, talents, gear, actions, levelup, boot.
   They share one scope: every top-level name is visible to all of them. A file’s start-up code (outside functions) can only
   use names from itself and the files before it. Saved pages (Save file) carry the scripts inside. */
"use strict";
/* ===================== DIALOG ===================== */
var openDlg=null;
function modal(o){
  return new Promise(function(resolve){
    if(openDlg) openDlg(null);
    var prev=document.activeElement, back=document.createElement('div'); back.className='dlg-back';
    var bs=o.buttons||[{label:'Cancel',value:null},{label:'OK',value:'ok',primary:true}];
    back.innerHTML='<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><h2 id="dlgT">'+esc(o.title||'')+'</h2><div class="dlg-body">'+(o.html||'')+'</div><div class="dlg-actions">'+
      bs.map(function(b,i){return '<button type="button" data-dlg="'+i+'"'+(b.primary?' class="primary"':b.danger?' class="danger"':'')+'>'+esc(b.label)+'</button>';}).join('')+'</div></div>';
    back.querySelector('.dlg-actions').insertAdjacentHTML('beforebegin','<p class="dlg-err bad" role="alert" hidden></p>');
    document.body.appendChild(back);
    var root=back.querySelector('.dlg');
    function done(v){
      if(v!==null&&o.check){ var er=o.check(root,v); if(er){ var ee=root.querySelector('.dlg-err'); ee.textContent=er; ee.hidden=false; return; } } /* stay open and say what's missing */
      var data=(v!==null&&o.read)?o.read(root):null;
      openDlg=null; document.removeEventListener('keydown',key,true); back.remove();
      try{ if(prev&&prev.focus) prev.focus(); }catch(e){}
      resolve({value:v,data:data});
    }
    function key(e){
      if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); done(null); }
      else if(e.key==='Enter'&&e.target&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'&&e.target.type!=='radio'){ e.preventDefault(); var p=bs.filter(function(b){return b.primary;})[0]; if(p) done(p.value); }
      else if(e.key==='Tab'){ var f=root.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea'); if(!f.length) return; var a=f[0],z=f[f.length-1]; if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();} else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();} }
    }
    document.addEventListener('keydown',key,true);
    back.addEventListener('click',function(e){ var t=e.target.closest('[data-dlg]'); if(t){ e.stopPropagation(); done(bs[+t.getAttribute('data-dlg')].value); } else if(e.target===back) done(null); });
    openDlg=done;
    if(o.onOpen) o.onOpen(root);
    var first=root.querySelector('input:not([type=radio]):not([type=checkbox]):not([disabled]),select')||root.querySelector('button.primary')||root.querySelector('button');
    if(first){ first.focus(); if(first.select) first.select(); }
  });
}
function rd(root){
  return {
    n:function(name){ var el=root.querySelector('[name="'+name+'"]'); var v=el?parseInt(el.value,10):NaN; return isNaN(v)?null:v; },
    s:function(name){ var el=root.querySelector('[name="'+name+'"]'); return el?el.value:''; },
    c:function(name){ var el=root.querySelector('[name="'+name+'"]'); return !!(el&&el.checked&&!el.disabled); },
    r:function(name){ var el=root.querySelector('[name="'+name+'"]:checked:not(:disabled)'); return el?el.value:''; }
  };
}
function fRadio(name,opts){ return opts.map(function(o){ return '<label class="opt"><input type="radio" name="'+name+'" value="'+esc(o[0])+'"'+(o[2]?' checked':'')+(o[3]?' disabled':'')+'><span>'+o[1]+'</span></label>'; }).join(''); }
function fCheck(name,label,on,dis){ return '<label class="opt"><input type="checkbox" name="'+name+'"'+(on?' checked':'')+(dis?' disabled':'')+'><span>'+label+'</span></label>'; }
function fNum(name,label,val,min,max){ return '<label class="opt" style="align-items:center"><span>'+label+'</span> <input type="number" name="'+name+'" value="'+(val==null?'':val)+'"'+(min!=null?' min="'+min+'"':'')+(max!=null?' max="'+max+'"':'')+'></label>'; }
function fSel(name,label,opts,cur){ return '<label class="opt" style="align-items:center"><span>'+label+'</span> <select name="'+name+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select></label>'; }
function confirmBox(title,msg,ok,danger){ return modal({title:title,html:'<p class="dlg-msg">'+esc(msg)+'</p>',buttons:[{label:'Cancel',value:null},{label:ok||'OK',value:'ok',primary:!danger,danger:!!danger}]}).then(function(r){return r.value==='ok';}); }


/* ===================== STATE ===================== */
var KEY='spheres-sheet-v1', HISTMAX=40;
/* the page's own source, for "Save file" (2026-12-02: built when saving, now that the scripts are files). PAGE0, taken here
   while the page loads, keeps what the sheet later changes: the <html> and <body> attributes (the theme sets some) and the
   parts it draws into (header, tab bar, main, toast, print view), as they were before anything was drawn. pageSrc() then
   copies the page as it is, puts those back, keeps only the sheet's own parts (anything a browser extension added to the head
   or body is left out) and replaces each of the sheet's script files (js/*.js) with its text, marked data-sheet="js/…", so the
   saved file needs nothing next to it. In a saved file the scripts are already inside (data-sheet) and are kept as they are.
   The files are read with fetch, which works on the website (from the browser's cache: the same files the page is running) but
   not in a page opened straight from a folder (file://); that case is refused with err.local. lib/libs.js is left out:
   saveFileFlow puts the libraries into #sheetLibs. */
var PAGE0=null; try{ (function(){ var at=function(e){ return e?Array.prototype.map.call(e.attributes,function(a){ return [a.name,a.value]; }):[]; }, keep={};
  [['header.top','top'],['#tabbar','tabbar'],['#main','main'],['#toast','toast'],['#printView','printView']].forEach(function(x){ var e=document.querySelector(x[0]); if(e) keep[x[1]]=e.outerHTML; });
  PAGE0={html:at(document.documentElement),body:at(document.body),keep:keep}; })(); }catch(e){ PAGE0=null; }
function sheetScriptSrc(e){ var s=e.getAttribute('src')||''; return /^js\/[a-z0-9-]+\.js$/.test(s)?s:''; }
function pageSrc(){ return new Promise(function(res,rej){
  var R=document.documentElement.cloneNode(true), H=R.querySelector('head'), B=R.querySelector('body'), setAt=function(e,list){ if(!e) return; Array.prototype.slice.call(e.attributes).forEach(function(a){ e.removeAttribute(a.name); }); list.forEach(function(a){ e.setAttribute(a[0],a[1]); }); };
  setAt(R,PAGE0.html); setAt(B,PAGE0.body);
  if(H) Array.prototype.slice.call(H.children).forEach(function(e){ var t=e.tagName; if(t==='META'||t==='TITLE'||t==='STYLE'&&!e.id&&!e.className||t==='LINK'&&/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(e.getAttribute('href')||'')) return; e.remove(); });
  var files=[];
  if(B) Array.prototype.slice.call(B.children).forEach(function(e){ var k=e.tagName==='HEADER'&&e.classList.contains('top')?'top':e.id;
    if(e.tagName!=='SCRIPT'&&own(PAGE0.keep,k)){ var t=document.createElement('template'); t.innerHTML=PAGE0.keep[k]; e.replaceWith(t.content.firstElementChild); return; }
    if(e.tagName==='SCRIPT'){ if(e.getAttribute('type')==='application/json'&&(e.id==='savedState'||e.id==='sheetLibs')) return; if(e.hasAttribute('data-sheet')&&!e.hasAttribute('src')) return;
      if(sheetScriptSrc(e)){ files.push(e); return; } }
    e.remove(); });
  if(!files.length){ res('<!DOCTYPE html>\n'+R.outerHTML); return; }
  if(!/^https?:$/.test(location.protocol)){ rej(Object.assign(new Error('opened from a folder'),{local:true})); return; }
  Promise.all(files.map(function(e){ var src=sheetScriptSrc(e); return fetch(src,{cache:'force-cache'}).then(function(r){ if(!r.ok) throw new Error(src+': '+r.status); return r.text(); }); })).then(function(texts){
    files.forEach(function(e,i){ var src=sheetScriptSrc(e);
      if(/<\/script/i.test(texts[i])) throw new Error(src+' has “<\/script” in it, so it can’t go inside a page');
      var s=document.createElement('script'); s.setAttribute('data-sheet',src); s.textContent='\n'+texts[i]; e.replaceWith(s); });
    res('<!DOCTYPE html>\n'+R.outerHTML); }).catch(rej); }); }
var ch=null, D=null, hist=[], redoH=[]; /* undo steps (JSON before each edit) and the steps undone, for redo */
var UI={tab:'sheet',amt:5,allSk:false,sphOpen:{},home:false,lastIn:{play:'sheet',char:'build',adv:'mods'},condQ:'',openNew:null,toast:null};
var TABS=[['sheet','Sheet & Combat'],['build','Build'],['trad','Traditions'],['skills','Skills'],['talents','Talents'],['picks','Feats & Features'],['comp','Companions'],['gear','Gear'],['notes','Notes'],['mods','Modifiers'],['acts','Actions & Resources'],['rules','House Rules'],['save','Save & Print'],['poss','Possession'],['shape','Shapeshift'],['ws','Workshop'],['pers','Personas'],['deck','Card Deck'],['hist','History'],['plan','Level Plan']];
/* the tabs come in three groups; each group remembers the tab you last had open in it */
var TGROUPS=[['play','Play',['sheet','poss','shape','ws','pers','deck']],['char','Character',['build','trad','skills','talents','picks','comp','gear','notes']],['adv','Advanced',['mods','acts','rules','plan','save','hist']]];
var TABN={temp:'Temporary Talents'}; TABS.forEach(function(x){ TABN[x[0]]=x[1]; });
function groupOf(tab){ for(var i=0;i<TGROUPS.length;i++) if(TGROUPS[i][2].indexOf(tab)>=0) return TGROUPS[i][0]; return 'play'; }
/* tabs a character can hide (per character, saved with it); Sheet, Build and Save & Print always show */
var TAB_LOCKED={sheet:1,build:1,save:1};
var TAB_DEFAULT={deck:function(){ return !!ch&&(cardCaster(ch)||!!((ch.deck||{}).cards||[]).length); },pers:function(){ return !!ch&&(trLvl(ch)>0||!!((ch.pers||{}).list||[]).length); },ws:function(){ return wsAny(); },temp:function(){ return !!ch&&((ch.tempSrc||[]).some(function(x){ return !x.pers; })||clsList().some(function(x){ return /armiger|mastermind|bravo/i.test(x[1].name||''); })); },poss:function(){ return hasWraith()||!!(ch&&ch.possess); },shape:function(){ return !!ch&&(hasAlteration()||!!ch.shape||(ch.forms||[]).length>0); }};
function tabOn(k){ if(TAB_LOCKED[k]) return true; var off=ch&&ch.tabsOff||{}; if(TAB_DEFAULT[k]&&off[k]==null) return !!(ch&&TAB_DEFAULT[k]()); return !off[k]; }
/* a hidden tab still shows while you're on it (a link took you there) */
function tabsShown(G){ return G[2].filter(function(k){ return tabOn(k)||UI.tab===k; }); }
function goTab(tab){ histNow(); UI.tab=tab; UI.lastIn[groupOf(tab)]=tab; try{ sessionStorage.setItem(KEY+':tab',tab); }catch(x){} }
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function plural(n,w,pl){ return n+' '+(n===1?w:pl||w+'s'); }
function lsGet(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }
/* ===================== THEME: each character can have its own colors (ch.theme = {preset, c: {token: '#rrggbb'}}) ===================== */
var THEME_KEYS=[['ground','Page background','bg'],['top','Header and tab bar','bg'],['panel','Cards','bg'],['raised','Tiles and buttons','bg'],['sunken','Input fields','bg'],
  ['rule','Borders','line'],['rule2','Strong borders','line'],['soft','Faint dividers','line'],
  ['ink','Text','text'],['muted','Secondary text','text'],['faint','Hints and labels','text'],
  ['gold','Accent: active, boosted, links','acc'],['gold-deep','Accent background','acc'],['gold-ink','Text on accent buttons','acc'],
  ['blue','Information','state'],['ok','Good: healthy, ready','state'],['bad','Bad: damage, errors','state'],['bad-deep','Bad background: active conditions','state'],['warn','Warning','state']];
var THEME_GROUPS=[['bg','Backgrounds'],['line','Lines'],['text','Text'],['acc','Accent'],['state','Status']];
function hexRGB(h){ h=String(h||'').replace('#',''); return [0,2,4].map(function(i){ return parseInt(h.substr(i,2),16)||0; }); }
function rgbHex(c){ return '#'+c.map(function(v){ return ('0'+Math.max(0,Math.min(255,Math.round(v))).toString(16)).slice(-2); }).join(''); }
function mixC(a,b,t){ var x=hexRGB(a), y=hexRGB(b); return rgbHex(x.map(function(v,i){ return v+(y[i]-v)*t; })); }
function lumC(h){ var c=hexRGB(h).map(function(v){ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); }); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }
function contrastC(a,b){ var x=lumC(a), y=lumC(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
var HEX6=/^#[0-9a-f]{6}$/i;
/* a whole palette from three colors: background, text and accent */
function themeFrom(bg,ink,acc){ var dark=lumC(bg)<0.2, t=dark?
    {top:mixC(bg,ink,.025),panel:mixC(bg,ink,.05),raised:mixC(bg,ink,.09),sunken:mixC(bg,'#000000',.3),blue:'#8fb8e8',ok:'#8cc79a',bad:'#f08a9a',warn:'#e8b860'}:
    {top:mixC(bg,'#ffffff',.45),panel:mixC(bg,'#ffffff',.7),raised:mixC(bg,ink,.04),sunken:'#ffffff',blue:'#2c64a8',ok:'#2d7a45',bad:'#b8324a',warn:'#8a5d00'};
  t.ground=bg; t.ink=ink; t.rule=mixC(bg,ink,.16); t.rule2=mixC(bg,ink,.3); t.soft=mixC(bg,ink,.1); t.muted=mixC(ink,bg,.3); t.faint=mixC(ink,bg,.42);
  t.gold=acc; t['gold-deep']=mixC(bg,acc,dark?.2:.15); t['gold-ink']=contrastC(acc,'#141210')>=contrastC(acc,'#ffffff')?'#141210':'#ffffff'; t['bad-deep']=mixC(bg,t.bad,dark?.2:.14);
  return t; }
var THEMES={
  dark:{n:'Dark (standard)',c:{ground:'#121118',top:'#17161d',panel:'#1b1a22',raised:'#23222c',sunken:'#0e0d13',rule:'#34323f',rule2:'#4a4757',soft:'#2a2933',ink:'#ece9f2',muted:'#a7a3b5',faint:'#8a8698',gold:'#e0b25a','gold-deep':'#3a3020','gold-ink':'#1a1610',blue:'#8fb8e8',ok:'#8cc79a',bad:'#f08a9a','bad-deep':'#3a1f26',warn:'#e8b860'}},
  light:{n:'Light',c:{ground:'#f1efea',top:'#faf9f6',panel:'#ffffff',raised:'#f6f4ef',sunken:'#ffffff',rule:'#d8d4ca',rule2:'#aaa59a',soft:'#e9e6df',ink:'#1d1b22',muted:'#55515d',faint:'#6b6773',gold:'#8a5a00','gold-deep':'#f5e8cc','gold-ink':'#ffffff',blue:'#2c64a8',ok:'#2d7a45',bad:'#b8324a','bad-deep':'#f8dfe3',warn:'#8a5d00'}},
  contrast:{n:'High contrast',c:Object.assign(themeFrom('#000000','#ffffff','#ffd23f'),{muted:'#d6d6d6',faint:'#bcbcbc',rule:'#6a6a6a',rule2:'#9a9a9a'})},
  parchment:{n:'Parchment',c:themeFrom('#efe3c6','#2b2116','#8b2a1b')},
  midnight:{n:'Midnight',c:themeFrom('#0d1422','#e4eaf4','#6fb3ff')},
  forest:{n:'Forest',c:themeFrom('#0f1712','#e3eee5','#7fcf8a')},
  ember:{n:'Ember',c:themeFrom('#181010','#f3e8e4','#ff8a5c')},
  violet:{n:'Violet',c:themeFrom('#140f1d','#ece6f6','#c08cff')}
};
function themePal(t){ var p=THEMES[(t&&t.preset)||'dark']||THEMES.dark, c=(t&&t.c)||{}, out=Object.assign({},p.c); Object.keys(c).forEach(function(k){ if(HEX6.test(c[k])&&out[k]) out[k]=c[k]; }); return out; }
function themeName(t){ return !t?THEMES.dark.n:t.name||(THEMES[t.preset]||THEMES.dark).n+(t.c&&Object.keys(t.c).length?' (customized)':''); }
/* null = the standard dark colors from the style sheet */
function applyTheme(t){ var st=document.documentElement.style, pal=t?themePal(t):null;
  THEME_KEYS.forEach(function(k){ if(pal) st.setProperty('--'+k[0],pal[k[0]]); else st.removeProperty('--'+k[0]); });
  st.colorScheme=pal?(lumC(pal.ground)<0.2?'dark':'light'):''; }
/* readability: text needs 4.5:1 against what it sits on, large or decorative marks 3:1 (WCAG) */
function themeWarn(pal){ var out=[], chk=function(f,b,min,what){ var r=contrastC(pal[f],pal[b]); if(r<min) out.push(what+' ('+r.toFixed(1)+':1; aim for '+min+':1)'); };
  chk('ink','panel',4.5,'Text on cards'); chk('ink','ground',4.5,'Text on the page background'); chk('ink','sunken',4.5,'Text in input fields'); chk('ink','raised',4.5,'Text on tiles and buttons');
  chk('muted','panel',4.5,'Secondary text on cards'); chk('faint','panel',3,'Hints and labels on cards'); chk('gold','panel',3,'Accent on cards (headings, links)');
  chk('gold-ink','gold',4.5,'Text on accent buttons'); chk('ink','gold-deep',4.5,'Text on accent backgrounds'); chk('bad','panel',3,'“Bad” color on cards'); chk('ok','panel',3,'“Good” color on cards'); chk('warn','panel',3,'Warning color on cards');
  chk('rule','panel',1.25,'Borders against cards');
  return out; }
function themeClean(o){ if(!o||typeof o!=='object') return null; var t={preset:Object.prototype.hasOwnProperty.call(THEMES,o.preset)?o.preset:'dark',c:{}}; if(o.c&&typeof o.c==='object') THEME_KEYS.forEach(function(k){ if(HEX6.test(o.c[k[0]])) t.c[k[0]]=o.c[k[0]].toLowerCase(); }); if(typeof o.name==='string'&&o.name.trim()) t.name=o.name.trim().slice(0,60); return t; }
/* ===================== HISTORY: a permanent record of what changed, when and at what level ===================== */
var KINDN={feat:'Feat',trait:'Trait',feature:'Class feature',bonus:'Bonus feat',talent:'Talent',drawback:'Drawback',other:'Other'};
function histKeys(c){ var o={}, put=function(k,cat,name){ name=String(name||'').trim(); if(name) o[k]={c:cat,n:name}; };
  (c.levels||[]).forEach(function(l,li){ (l.picks||[]).forEach(function(p){ put('p:'+p.id,KINDN[p.kind]||'Feat',(p.kind==='talent'&&p.sphere?p.sphere+': ':'')+p.name); }); });
  (c.extraPicks||[]).forEach(function(p){ put('p:'+p.id,KINDN[p.kind]||'Feat',(p.kind==='talent'&&p.sphere?p.sphere+': ':'')+p.name); });
  ['casting','martial','trade'].forEach(function(k){ (((c.traditions||{})[k]||{}).grants||[]).forEach(function(g){ put('p:'+g.id,'Tradition '+(KINDN[g.kind]||'grant').toLowerCase(),g.name); }); });
  Object.keys(c.classes||{}).forEach(function(id){ put('k:'+id,'Class',(c.classes[id]||{}).name); });
  [['weapons','Weapon'],['gear','Item'],['containers','Container'],['groups','Toggle'],['resources','Resource'],['actions','Action'],['companions','Companion'],['forms','Shapeshift form']].forEach(function(x){ (c[x[0]]||[]).forEach(function(it){ if(it&&it.id) put(x[0].charAt(0)+':'+it.id,x[1],it.name); }); });
  (c.mods||[]).forEach(function(m){ if(m.id) put('m:'+m.id,'Modifier',m.src); });
  /* drawbacks and boons (2026-11-08) */
  ['casting','martial','trade'].forEach(function(k){ var T=(c.traditions||{})[k]||{}; (T.drawbacks||[]).forEach(function(d){ if(d&&d.id) put('db:'+d.id,'Drawback',(d.kind==='sphere'&&d.sphere?d.sphere+': ':'')+d.name); }); (T.boons||[]).forEach(function(d){ if(d&&d.id) put('bn:'+d.id,'Boon',d.name); }); });
  (c.sphDrawbacks||[]).forEach(function(d){ if(d&&d.id) put('db:'+d.id,'Drawback',(d.sphere?d.sphere+': ':'')+d.name); });
  if(c.armor&&n0(c.armor.bonus)) put('armor','Armor',c.armor.name||'Armor'); if(c.shield&&n0(c.shield.bonus)) put('shield','Shield',c.shield.name||'Shield');
  return o; }
function histPush(c,e){ e.at=e.at||Date.now(); e.lvl=e.lvl!=null?e.lvl:(c.levels||[]).length; (c.history=c.history||[]).push(e); }
/* compare with the last recorded state; a fresh item renamed within the hour is recorded once, under its final name */
function histSync(c){ c=c||ch; if(!c) return false; ensureIds(c); var now=histKeys(c), old=c.histSnap, n=0;
  if(!old){ c.histSnap=now; c.histDb=1; histPush(c,{t:'start',text:'History started'}); return true; }
  /* a history started before drawbacks and boons were tracked: take the ones already there as known, without "added" lines */
  if(!c.histDb){ Object.keys(now).forEach(function(k){ if(/^(db|bn):/.test(k)&&!old[k]) old[k]=now[k]; }); c.histDb=1; }
  Object.keys(now).forEach(function(k){ var a=now[k], b=old[k];
    if(!b){ histPush(c,{t:'add',k:k,cat:a.c,text:a.n}); n++; }
    else if(a.n!==b.n){ var last=null; for(var i=c.history.length-1;i>=0;i--){ if(c.history[i].k===k){ last=c.history[i]; break; } }
      if(last&&last.t==='add'&&Date.now()-last.at<3600000) last.text=a.n; else histPush(c,{t:'rename',k:k,cat:a.c,text:b.n+' → '+a.n}); n++; } });
  Object.keys(old).forEach(function(k){ if(!now[k]){ histPush(c,{t:'remove',k:k,cat:old[k].c,text:old[k].n}); n++; } });
  c.histSnap=now; return n>0; }
var histT=null;
function histSoon(){ var c=ch; clearTimeout(histT); histT=setTimeout(function(){ histT=null; if(!c||UI.ro&&ch===c) return; if(histSync(c)){ lsSet(KEY+':'+c.id,c); if(c===ch&&!UI.ro){ cloudSoon(); if(UI.tab==='hist'&&!UI.home) paintSoon(); } else cloudPush(c); } },4000); }
function histNow(){ if(UI.ro||UI.planning) return; if(histT){ clearTimeout(histT); histT=null; } if(ch&&histSync(ch)){ lsSet(KEY+':'+ch.id,ch); cloudSoon(); } }
var lsWarned=false;
function save(){ if(!ch||UI.ro||UI.planning) return; histSoon(); ch.savedAt=Date.now(); var okL=lsSet(KEY+':'+ch.id,ch); lsSet(KEY+':last',ch.id); if(!okL&&!lsWarned){ lsWarned=true; toast('This browser’s storage for the sheet is full or blocked, so this device isn’t keeping a copy.'+(CL.user?' Your account still has it.':' Sign in or use Save file to keep it.')); } cloudSoon(); }
/* ===================== CLOUD (Google account) ===================== */
var HOSTED=/^https?:$/.test(location.protocol);
var CL={ready:false,failed:false,user:null,list:null,status:'',bad:false,sent:{},hiddenAt:0}, pushT=null, pushing=false, pushQ=[];
function classLineOf(c){ var cc=classCounts(c); return Object.keys(cc).map(function(id){ return ((c.classes[id]||{}).name||id)+' '+cc[id]; }).join(' / '); }
function metaOf(c){ var m=(c&&c.meta)||{}; return {campaign:String(m.campaign||'').trim(),status:STATN[m.status]?m.status:'active',pin:!!m.pin}; }
function partyNames(c){ return (c&&Array.isArray(c.parties)?c.parties:[]).filter(function(x){ return x&&(!CL.user||x.uid===CL.user.uid); }).map(function(x){ return {pid:String(x.pid||''),name:String(x.name||'').slice(0,80)}; }); }
/* what the account last received for each character (per signed-in user), ignoring savedAt: a save that changes nothing else isn't sent */
/* when this device and the account last held the same copy of each character (its savedAt), by account and character id:
   a newer account copy only replaces this device's copy without asking if this device hasn't changed since */
var SYNCK='spheres-sheet-sync';
function syncedAt(id){ var m=lsGet(SYNCK)||{}; var v=m[(CL.user&&CL.user.uid||'')+'/'+id]; return typeof v==='number'?v:null; }
function setSynced(id,t){ if(!CL.user||typeof t!=='number') return; var m=lsGet(SYNCK); if(!m||typeof m!=='object'||Array.isArray(m)) m={}; m[CL.user.uid+'/'+id]=t; lsSet(SYNCK,m); }
/* both copies changed since they were last the same: this device has edits the account never got, and the account has newer ones */
function syncConflict(loc,cl){ if(!loc||!cl) return false; var t=syncedAt(loc.id); return t!=null&&(cl.savedAt||0)>(loc.savedAt||0)&&(loc.savedAt||0)>t&&(cl.savedAt||0)>t; }
function sentSig(c){ return {k:(CL.user&&CL.user.uid||'')+'/'+c.id, v:JSON.stringify(Object.assign({},c,{savedAt:0}))}; }
/* what goes to the database (account, share link, party sheet) is smaller than the character in memory (2026-11-22):
   - a base-sphere ability whose text is exactly the library's (#baseLib, via libText) is sent as {name} alone, and
     sanitizeChar puts the text back (abilRefill). Edited abilities keep their own text.
   - the portrait (art.img) leaves the JSON and travels beside it as raw bytes (rec.img → SheetCloud's 'img' field),
     about a quarter smaller than base64 inside gzip; SheetCloud puts it back into the JSON when reading.
   The device copy (localStorage) and Save file keep the whole character. */
function abilWalk(o,fn){ if(Array.isArray(o)) o.forEach(function(x){ abilWalk(x,fn); }); else if(o&&typeof o==='object'){ if(Array.isArray(o.abilities)&&typeof o.sphere==='string') fn(o); Object.keys(o).forEach(function(k){ var v=o[k]; if(v&&typeof v==='object') abilWalk(v,fn); }); } }
function abilTrim(p){ p.abilities=p.abilities.map(function(a){ if(!a||typeof a!=='object'||typeof a.text!=='string'||!a.text||a.text!==libText(p.sphere,a.name)) return a; var b=Object.assign({},a); delete b.text; return b; }); }
function abilRefill(p){ p.abilities.forEach(function(a){ if(a&&typeof a==='object'&&!Array.isArray(a)&&a.text===undefined&&typeof a.name==='string') a.text=libText(p.sphere,a.name); }); }
function cloudPack(c){ var x=JSON.parse(JSON.stringify(c)); abilWalk(x,abilTrim); if(x.art&&typeof x.art==='object') delete x.art.img; return x; }
function cloudRec(c){ var img=artOk((c.art||{}).img,ART_MAX)&&artOk((c.art||{}).th,ART_TMAX)?c.art.img:'';
  return {app:'spheres-sheet',v:1,json:JSON.stringify(cloudPack(c)),img:img,name:c.name||'',summary:[classLineOf(c),c.race].filter(Boolean).join(' · '),pic:artOk((c.art||{}).th,ART_TMAX)?c.art.th:'',savedAt:c.savedAt||Date.now(),meta:metaOf(c),level:(c.levels||[]).length,parties:partyNames(c)}; }
function listRec(c,rec){ return {id:c.id,name:rec.name,summary:rec.summary,pic:rec.pic||'',savedAt:rec.savedAt,meta:rec.meta,level:rec.level,parties:rec.parties||[]}; }
function kb(n){ return Math.round(n/1024)+' KB'; }
var SIZE_WARN=750000, SIZE_MAX=990000; CL.size={}; CL.warned={};
/* a plain-language reason when the account refuses a character */
function cloudErrMsg(e,c){ if(e&&e.code==='sheet/too-big') return 'This character is too big to save to your account ('+kb(e.size)+' of '+kb(e.limit)+(e.size!==e.raw?' compressed':'')+'). It’s safe on this device: use Save file to keep a copy, or Archive old history on the History tab.';
  var raw=c?JSON.stringify(c).length:0; return 'Couldn’t save to your account ('+(e&&e.code||'offline')+').'+(e&&e.code==='permission-denied'&&raw>SIZE_WARN?' The character may be too big ('+kb(raw)+'): try Archive old history on the History tab.':' It’s safe on this device.'); }
function sizeNote(c,res){ if(!res) return; CL.size[c.id]=res; if(res.size>=SIZE_WARN&&!CL.warned[c.id]){ CL.warned[c.id]=1; toast((c.name||'This character')+' is getting big for your account ('+kb(res.size)+' of '+kb(SIZE_MAX)+'). Archive old history on the History tab to make room.'); } }
function setStat(t,bad){ CL.status=t; CL.bad=!!bad; var el=$('cloudStat'); if(el){ el.textContent=t; el.className='cstat'+(bad?' bad':''); } var rb=$('cloudRetry'); if(rb) rb.hidden=!bad; }
/* account saves wait until there have been no changes for 8 s (SAVE_WAIT), but never longer than 30 s after the first unsaved
   change (SAVE_MAX), so a busy fight still saves. The device copy is written at once either way, and hiding or closing the tab
   sends a waiting save straight away. */
var SAVE_WAIT=8000, SAVE_MAX=30000, pushFirst=0;
function cloudSoon(){ if(!CL.user||!ch||UI.ro||UI.planning) return; setStat('Saving…'); if(!pushT) pushFirst=Date.now(); clearTimeout(pushT); pushT=setTimeout(cloudPush,Math.max(0,Math.min(SAVE_WAIT,pushFirst+SAVE_MAX-Date.now()))); }
/* c: the character to send (default: the open one). A push asked for while another is running waits in pushQ,
   one entry per character, so switching characters mid-push still sends the one that was edited. */
function cloudPush(c){
  if(!c&&UI.planning) return; /* the open "character" is a planned future copy: nothing to send */
  if(!c||c===ch){ clearTimeout(pushT); pushT=null; } c=c||(UI.ro?null:ch); if(!CL.user||!c) return;
  if(pushing){ pushQ=pushQ.filter(function(x){ return x.id!==c.id; }).concat([c]); return; }
  var sig=sentSig(c); if(CL.sent[sig.k]===sig.v){ setStat('Saved to your account'); pushNext(); return; }
  pushing=true; var rec=cloudRec(c);
  window.SheetCloud.put(c.id,rec).then(function(res){ CL.sent[sig.k]=sig.v; setSynced(c.id,rec.savedAt); sizeNote(c,res); setStat('Saved to your account'); try{ publishCopies(c); }catch(e){} picSync(); if(CL.list){ CL.list=CL.list.filter(function(x){return x.id!==c.id;}).concat([listRec(c,rec)]); } })
    .catch(function(e){ setStat(cloudErrMsg(e,c),true); if(e&&e.code==='sheet/too-big'&&!CL.warned['big'+c.id]){ CL.warned['big'+c.id]=1; alertBox(cloudErrMsg(e,c)); } })
    .then(function(){ pushing=false; pushNext(); if(UI.home) paintSoon(); /* the Characters screen's "not yet in your account" tags */ });
}
function pushNext(){ var nx=pushQ.shift(); if(!nx) return; if(ch&&!UI.ro&&nx.id===ch.id) nx=ch; cloudPush(nx); }
function refreshList(){ if(!CL.user) return; window.SheetCloud.list().then(function(l){ CL.list=l; if(UI.home||!ch) paint(); }).catch(function(e){ CL.list=[]; setStat('Couldn’t load your characters ('+(e&&e.code||'offline')+')',true); if(UI.home||!ch) paint(); }); }
/* the open character: take the account's copy if it's newer (edited on another device), otherwise send ours */
function syncOpen(){
  if(!CL.user||!ch||pushT||pushing||UI.ro||UI.planning) return; var id=ch.id;
  window.SheetCloud.get(id).then(function(r){ if(!ch||ch.id!==id) return;
    if(r&&r.json&&(r.savedAt||0)>(ch.savedAt||0)){ var c=null; try{ c=safeChar(JSON.parse(r.json)); }catch(e){} if(!c) return; c.savedAt=r.savedAt;
      var take=function(){ ch=c; hist=[]; redoH=[]; log('Loaded the newer copy from your account.'); lsSet(KEY+':'+ch.id,ch); setSynced(ch.id,r.savedAt); setStat('Up to date with your account'); paint(); };
      if(!syncConflict(ch,c)){ take(); return; }
      syncAsk(ch,c).then(function(v){ if(!ch||ch.id!==id) return;
        if(v==='acct') take();
        else if(v==='both'){ var mine0=JSON.parse(JSON.stringify(ch)); mine0.id=uidG(); mine0.name=(mine0.name||'Character')+' (this device)'; delete mine0.share; mine0.parties=[]; mine0.savedAt=Date.now(); lsSet(KEY+':'+mine0.id,mine0); cloudPush(mine0); take(); toast('Kept both: this device’s version is now “'+mine0.name+'”.'); }
        else { ch.savedAt=Date.now(); save(); cloudPush(); setStat('Saving this device’s copy…'); } }); }
    else if(!r||(r.savedAt||0)<(ch.savedAt||0)) cloudPush();
    else { if(r) setSynced(id,r.savedAt); setStat('Saved to your account'); }
  }).catch(function(e){ setStat(e&&e.code==='sheet/too-big'?'Your account’s copy is too big to open here. Saving on this device.':'Couldn’t reach your account ('+(e&&e.code||'offline')+'). Saving on this device.',true); });
}
function localChars(){ var out=[]; try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k.indexOf(KEY+':')!==0||/:(last|tab)$/.test(k)) continue; var o=lsGet(k); if(o&&o.app==='spheres-sheet'&&o.id) out.push({id:o.id,name:o.name||'',summary:[classLineOf(sanitizeChar(o)),o.race].filter(Boolean).join(' · '),pic:o.art&&artOk(o.art.th,ART_TMAX)?o.art.th:'',savedAt:o.savedAt||0,meta:metaOf(o),level:(o.levels||[]).length,parties:partyNames(o)}); } }catch(e){} return out; }
/* ---------- organizing characters: campaign, status, pin (stored on the character as ch.meta and beside it in the account) ---------- */
var STATUSES=[['active','Active'],['npc','NPC'],['concept','Concept'],['retired','Retired'],['dead','Dead']], STATN={}; STATUSES.forEach(function(x){ STATN[x[0]]=x[1]; });
var ARCHIVED={retired:1,dead:1};
/* the newest full copy of a character: this device's or the account's */
function syncAsk(loc,cl){ var d=function(t){ return esc(new Date(t||0).toLocaleString()); };
  return modal({title:'Changed in two places',html:'<p class="dlg-msg">'+esc(loc.name||'This character')+' was changed on this device ('+d(loc.savedAt)+') and, separately, in your account from another device ('+d(cl.savedAt)+'). Which should stay?</p>'+copyCompare([['This device',loc],['Your account',cl]])+'<p class="note">“Keep both” makes this device’s version a separate character.</p>',
    buttons:[{label:'This device’s',value:'dev'},{label:'Keep both',value:'both'},{label:'Your account’s (newer)',value:'acct',primary:true}]}).then(function(r){ return r&&r.value||'both'; }); }
function charFull(id){ if(ch&&ch.id===id) return Promise.resolve(JSON.parse(JSON.stringify(ch))); var loc=lsGet(KEY+':'+id);
  if(CL.user&&(CL.list||[]).some(function(x){ return x.id===id; })) return window.SheetCloud.get(id).then(function(r){ var cl=null; try{ cl=r&&r.json?JSON.parse(r.json):null; if(cl) cl.savedAt=r.savedAt; }catch(e){} return loc&&(!cl||(loc.savedAt||0)>=(cl.savedAt||0))?loc:cl; }).catch(function(){ return loc; });
  return Promise.resolve(loc); }
/* write a changed character back where it lives (this device and/or the account) */
function charStore(c,where){ c.savedAt=Date.now(); artAdopt(c); if(ch&&ch.id===c.id){ ch=sanitizeChar(c); save(); return Promise.resolve(); }
  var hadLoc=!!lsGet(KEY+':'+c.id), inCl=(CL.list||[]).some(function(x){ return x.id===c.id; });
  if(hadLoc||where==='local'||where==='both') lsSet(KEY+':'+c.id,c);
  if(CL.user&&(inCl||where==='both')){ var rec=cloudRec(c); return window.SheetCloud.put(c.id,rec).then(function(){ CL.list=(CL.list||[]).filter(function(x){ return x.id!==c.id; }).concat([listRec(c,rec)]); }); }
  return Promise.resolve(); }
function setMeta(ids,patch){ return Promise.all(ids.map(function(id){ return charFull(id).then(function(c){ if(!c) return; c.meta=Object.assign(metaOf(c),patch); return charStore(c); }); }))
  .catch(function(e){ alertBox(cloudErrMsg(e)); }).then(function(){ paint(); }); }
/* locAt / cloudAt: when this device's copy and the account's copy were saved (to show "not yet in your account") */
function homeList(){ var map={}, add=function(x,where){ var m=map[x.id]||(map[x.id]={id:x.id,name:x.name,summary:x.summary,pic:x.pic||'',savedAt:-1,cloud:false,local:false,meta:{},level:0,parties:[],locAt:0,cloudAt:0}); m[where]=true; m[where==='cloud'?'cloudAt':'locAt']=Math.max(m[where==='cloud'?'cloudAt':'locAt'],x.savedAt||0); if((x.savedAt||0)>m.savedAt){ m.savedAt=x.savedAt||0; m.name=x.name; m.summary=x.summary; m.pic=x.pic||''; m.meta=metaOf(x); m.level=x.level||0; m.parties=x.parties||[]; } };
  /* the account list's savedAt can lag a few minutes (SheetCloud's index), but this device knows when it last saved there */
  if(CL.user&&CL.list) CL.list.forEach(function(x){ var t=syncedAt(x.id); add(t!=null&&t>(x.savedAt||0)?Object.assign({},x,{savedAt:t}):x,'cloud'); });
  localChars().forEach(function(x){ add(x,'local'); });
  if(ch&&!UI.ro&&!map[ch.id]&&(ch.levels||[]).length) add({id:ch.id,name:ch.name,summary:[classLineOf(ch),ch.race].filter(Boolean).join(' · '),pic:artOk((ch.art||{}).th,ART_TMAX)?ch.art.th:'',savedAt:ch.savedAt||0,meta:metaOf(ch),level:ch.levels.length,parties:partyNames(ch)},'local');
  return Object.keys(map).map(function(k){ var m=map[k]; if(m.savedAt<0) m.savedAt=0; return m; }); }
function campaigns(list){ var o={}; (list||homeList()).forEach(function(x){ if(x.meta.campaign) o[x.meta.campaign]=1; }); return Object.keys(o).sort(function(a,b){ return a.localeCompare(b); }); }
function openChar(c,push){ var c1=safeChar(c); if(!c1){ alertBox(DAMAGED); return; } histNow(); if(pushT&&ch&&ch.id!==c.id) cloudPush(); ch=c1; hist=[]; redoH=[]; UI.home=false; UI.tab='sheet'; lsSet(KEY+':'+ch.id,ch); lsSet(KEY+':last',ch.id); if(push) cloudPush(); else if(CL.user) setStat('Saved to your account'); paint(); window.scrollTo(0,0); }
window.addEventListener('sheet-cloud-ready',function(){ CL.ready=true; if(LINK&&LINK.kind==='share') linkGo();
  var redir=false; try{ redir=sessionStorage.getItem('sheetAuthRedirect')==='1'; sessionStorage.removeItem('sheetAuthRedirect'); }catch(e){}
  var rr=window.SheetCloud.redirectResult?window.SheetCloud.redirectResult():Promise.resolve(null);
  rr.catch(function(e){ alertBox('Google sign-in didn’t finish ('+(e&&e.code||'unknown error')+').'+(INAPP?' You’re in an app’s built-in browser, which Google blocks: open the sheet in Chrome or Safari and sign in there.':'')); return null; })
    .then(function(){ window.SheetCloud.onUser(function(u){ var was=CL.user; CL.user=u; CL.list=null;
      if(!u&&was&&!CL.signingOut&&Date.now()-(CL.inAt||0)<20000) alertBox('Your browser signed you straight back out: it didn’t keep the sign-in in this site’s storage. In your browser’s site settings for this page, allow cookies and site data (and check you’re not in a private window), then sign in again.');
      if(u&&!was) CL.inAt=Date.now(); if(!u) CL.signingOut=false;
      if(u){ refreshList(); syncOpen(); picSync(); CL.parties=null; if(BETA) loadParties(); if(LINK&&LINK.kind!=='share') setTimeout(linkGo,0); if(!was&&(CL.signingIn||redir)){ CL.signingIn=false; redir=false; toast('Signed in as '+(u.name||u.email)+(u.name&&u.email?' ('+u.email+')':'')+'. Your characters now save to your account.'); } }
      else { setStat(''); CL.parties=null; CL.partyErr=''; if(UI.party){ if(UI.partyUnsub){ UI.partyUnsub(); UI.partyUnsub=null; } UI.party=null; UI.home=true; } if(redir){ redir=false; alertBox('Google sent you back without signing you in. This usually means the browser blocked the sign-in'+(INAPP?': you’re in an app’s built-in browser, which Google doesn’t allow. Open the sheet in Chrome or Safari and sign in there.':'. Try again; if it keeps happening, allow pop-ups for this site, or try another browser.')); } }
      paint(); }); }); });
window.addEventListener('sheet-cloud-failed',function(){ CL.failed=true; if(LINK){ LINK=null; alertBox('Couldn’t reach the server to open that link. Check your connection and open the link again.'); } paint(); });
window.addEventListener('focus',function(){ if(CL.ready&&!CL.user&&window.SheetCloud&&window.SheetCloud.current){ var u=window.SheetCloud.current(); if(u){ CL.user=u; CL.list=null; refreshList(); syncOpen(); paint(); } } });
/* coming back to the tab re-checks the account (1 read) only after a minute or more away (SYNC_AWAY): long enough to have edited
   on another device. A quick look at Roll20 and back costs nothing. Sign-in and opening a character always check. */
var SYNC_AWAY=60000;
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden'){ CL.hiddenAt=Date.now(); histNow(); if(pushT) cloudPush(); pubFlush(); } else if(Date.now()-(CL.hiddenAt||0)>=SYNC_AWAY) syncOpen(); });
window.addEventListener('beforeunload',function(e){ if(pushT){ cloudPush(); } if(pushing||pushT||pushQ.length){ e.preventDefault(); e.returnValue=''; } });
/* ===================== SHARING AND PARTIES (beta) =====================
   Share links: a read-only copy of one character (shares/{id}) that anyone with the link can open.
   Parties: a GM's live dashboard of the characters that joined (parties/{id}/members), each with a read-only copy (sheets/).
   Copies are written after a successful account save; a failure there never stops the save itself.
   While being tested, the features only show with ?beta in the address (remembered on this device; ?beta=0 turns it off).
   Set BETA_ALL to true to show them to everyone. Share links and invite links work either way. */
var BETA_ALL=true; /* released to everyone 2026-11-02 */
var BETA=(function(){ try{ var q=new URLSearchParams(location.search); if(q.has('beta')){ if(q.get('beta')==='0') localStorage.removeItem('spheres-beta'); else localStorage.setItem('spheres-beta','1'); } return BETA_ALL||localStorage.getItem('spheres-beta')==='1'; }catch(e){ return BETA_ALL; } })();
/* a link that opens something: ?share=ID, ?join=PARTY&code=CODE&n=NAME, ?gmjoin=PARTY&code=CODE&n=NAME (taken out of the address once read) */
var LINK=(function(){ try{ var q=new URLSearchParams(location.search), o=null;
  if(q.get('share')) o={kind:'share',id:q.get('share')};
  else if(q.get('join')) o={kind:'join',pid:q.get('join'),code:q.get('code')||'',name:q.get('n')||'a party'};
  else if(q.get('gmjoin')) o={kind:'gmjoin',pid:q.get('gmjoin'),code:q.get('code')||'',name:q.get('n')||'a party'};
  if(o&&!/^[A-Za-z0-9_-]{6,96}$/.test(o.id||o.pid)) o=null;
  if(o&&o.code&&!/^[A-Za-z0-9_-]{6,64}$/.test(o.code)) o=null;
  if((q.has('share')||q.has('join')||q.has('gmjoin')||q.has('beta'))&&history.replaceState) history.replaceState(null,'',location.pathname+(q.has('emu')?'?emu':'')+location.hash);
  return o; }catch(e){ return null; } })();
var EMU_Q=/[?&]emu\b/.test(location.search)?'&emu':'';
function shareURL(id){ return location.origin+location.pathname+'?share='+id+EMU_Q; }
function inviteURL(P,gm){ return location.origin+location.pathname+'?'+(gm?'gmjoin=':'join=')+P.id+'&code='+encodeURIComponent(gm?P.gmCode:P.code)+'&n='+encodeURIComponent(P.name||'')+(BETA_ALL?'':'&beta=1')+EMU_Q; }
function mine(x){ return !!(x&&CL.user&&x.uid===CL.user.uid); }
/* a deleted character's share link and party copies: stop anything still waiting to be sent, then delete them */
function unlinkChar(id,copies,inCloud){ var acct=inCloud?window.SheetCloud.get(id).then(function(r){ try{ return r&&r.json?JSON.parse(r.json):null; }catch(e){ return null; } },function(){ return null; }):Promise.resolve(null);
  return acct.then(function(cc){ var sh={}, pt={}, key=CL.user.uid+'_'+id;
    copies.concat([cc]).forEach(function(c){ if(!c||typeof c!=='object') return; if(c.share&&mine(c.share)&&typeof c.share.id==='string') sh[c.share.id]=1; (Array.isArray(c.parties)?c.parties:[]).forEach(function(p){ if(mine(p)&&typeof p.pid==='string') pt[p.pid]=1; }); });
    Object.keys(PUB.timer).forEach(function(k){ var hit=Object.keys(sh).some(function(s){ return k==='sh:'+s; })||Object.keys(pt).some(function(p){ return k.slice(k.indexOf(':')+1)===p+'/'+key; }); if(hit){ clearTimeout(PUB.timer[k]); PUB.timer[k]=null; PUB.job[k]=null; } });
    return Promise.all(Object.keys(sh).map(function(s){ return window.SheetCloud.shareDel(s).catch(function(){}); })
      .concat(Object.keys(pt).map(function(p){ delete PUB.last[p+'/'+key]; return Promise.all([window.SheetCloud.memberDel(p,key).catch(function(){}),window.SheetCloud.sheetDel(p,key).catch(function(){})]); }))); }); }
function memberKey(c){ return CL.user.uid+'_'+c.id; }
function ago(ms){ var s=Math.max(0,Math.round((Date.now()-ms)/1000)); return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(ms).toLocaleDateString(); }
/* the copy others see: without share and party details (no invite codes leave the player's own save) */
function copyRec(c){ var x=Object.assign({},c); delete x.share; delete x.parties; if(x.art) x.art=Object.assign({},x.art,{old:[]}); return cloudRec(x); }
/* ---------- publishing copies after an account save ---------- */
/* party summaries (the GM dashboard) go out at most every 12 s per party; the latest one always gets there, and hiding the tab sends it at once */
var MEMBER_WAIT=12000;
var PUB={last:{},at:{},timer:{},job:{},warned:{},mp:{}};
function pubThrottle(k,ms,fn){ PUB.job[k]=fn; if(PUB.timer[k]) return; var wait=Math.max(0,(PUB.at[k]||0)+ms-Date.now());
  PUB.timer[k]=setTimeout(function(){ PUB.timer[k]=null; PUB.at[k]=Date.now(); var f=PUB.job[k]; PUB.job[k]=null; if(f) f(); },wait); }
function pubFlush(){ Object.keys(PUB.timer).forEach(function(k){ if(!PUB.timer[k]) return; clearTimeout(PUB.timer[k]); PUB.timer[k]=null; PUB.at[k]=Date.now(); var f=PUB.job[k]; PUB.job[k]=null; if(f) f(); }); }
function pubWarn(k,msg){ if(PUB.warned[k]) return; PUB.warned[k]=1; toast(msg); }
/* what a GM sees on the party dashboard (the open character only: it uses the numbers worked out for it) */
function partySummary(){ var HP=hpObj(), PH=possHost(), cut=function(v,n){ return String(v==null?'':v).slice(0,n); };
  return {name:cut(ch.name||'Unnamed',200),player:cut(String(CL.user.name||'').split(' ')[0]||'A player',100),cls:cut(classLine(),300),lvl:D.lvl,race:cut(ch.race,100),
    hp:{cur:D.hpMax-n0(HP.dmg),max:D.hpMax,temp:n0(HP.temp),non:n0(HP.non)},ac:D.ac,touch:D.touch,ff:D.ff,cmd:D.cmd,fort:D.fort,ref:D.ref,will:D.will,init:D.init,perc:(D.skills.perc||{}).total||0,
    conds:Object.keys(ch.conds||{}).filter(function(k){ return ch.conds[k]; }),buffs:(ch.groups||[]).filter(function(g){ return g.on; }).map(function(g){ return g.name; }),
    res:(ch.resources||[]).map(function(r){ var mx=D.res[r.id]?D.res[r.id].max:0; return {n:r.name,cur:Math.min(n0(r.cur),mx),max:mx}; }),
    form:cut(D.form?D.form.name:'',200),host:cut(PH?(PH.name||'a host'):'',200),neg:n0(ch.negLevels),accent:cut(themePal(ch.theme).gold,20),pic:artOk((ch.art||{}).th,ART_TMAX)?ch.art.th:''}; }
function publishCopies(c){ if(!CL.user||!window.SheetCloud||!window.SheetCloud.sharePut||UI.ro) return; var rec=null, R=function(){ return rec||(rec=copyRec(c)); };
  if(c.share&&mine(c.share)) pubThrottle('sh:'+c.share.id,60000,function(){ window.SheetCloud.sharePut(c.share.id,R()).catch(function(e){ pubWarn('sh'+c.id,'Couldn’t update the share link for '+(c.name||'this character')+' ('+(e&&e.code||'offline')+'). The character itself is saved.'); }); });
  if(c!==ch) return; var sm=null, key=memberKey(c);
  (c.parties||[]).forEach(function(p){ if(!mine(p)) return; if(!sm) sm=partySummary(); var js=JSON.stringify(sm), lk=p.pid+'/'+key;
    if(PUB.last[lk]!==js) pubThrottle('m:'+lk,MEMBER_WAIT,function(){ if(PUB.last[lk]===js) return; PUB.last[lk]=js; PUB.mp[lk]=window.SheetCloud.memberPut(p.pid,key,Object.assign({},sm,{code:p.code,charId:c.id})).catch(function(e){ PUB.last[lk]=null;
      if(e&&e.code==='permission-denied'&&ch===c){ c.parties=(c.parties||[]).filter(function(x){ return x.pid!==p.pid; }); save(); paint(); toast((c.name||'This character')+' isn’t in the party “'+p.name+'” any more (its GM removed it or deleted the party). Your character itself is saved.'); throw e; }
      pubWarn('m'+lk,'Couldn’t update '+(c.name||'this character')+' in the party “'+p.name+'” ('+(e&&e.code||'offline')+'). The character itself is saved.'); throw e; }); PUB.mp[lk].catch(function(){}); });
    pubThrottle('sp:'+lk,30000,function(){ (PUB.mp[lk]||Promise.resolve()).then(function(){ return window.SheetCloud.sheetPut(p.pid,key,R()); }).catch(function(){}); }); }); }
/* ---------- read-only viewer (a share link, or a GM opening a party member) ---------- */
var RO_OK={why:1,sphToggle:1,allSk:1,fhelp:1,roExit:1,signIn:1,roCopy:1,cFold:1,cFoldAll:1,cFilterOff:1,cExport:1,cMore:1,pFold:1,artView:1};
function roOpen(c,info){ var c1=safeChar(c); if(!c1){ alertBox(DAMAGED); return; } histNow(); if(pushT&&!UI.ro) cloudPush(); if(!UI.ro) UI.roPrev={ch:ch,hist:hist,tab:UI.tab,home:UI.home}; ch=c1; hist=[]; redoH=[]; UI.ro=info; UI.home=false; UI.tab='sheet'; paint(); window.scrollTo(0,0); }
function roExit(){ var p=UI.roPrev||{}; UI.ro=null; UI.roPrev=null; ch=p.ch||null; hist=p.hist||[]; redoH=[]; UI.tab=p.tab||'sheet'; UI.home=!ch||!!p.home; paint(); window.scrollTo(0,0); }
/* nothing in a viewed sheet can be changed: fields off, buttons other than looking (breakdowns, folding) off */
function roLock(root){ if(!UI.ro||!root) return; root.querySelectorAll('[draggable]').forEach(function(e){ e.removeAttribute('draggable'); }); root.querySelectorAll('input,select,textarea').forEach(function(e){ e.disabled=true; }); root.querySelectorAll('[data-a]').forEach(function(b){ if(!RO_OK[b.dataset.a]) b.disabled=true; }); }
/* ---------- links: a share link opens the viewer; invite links ask which character joins (after signing in) ---------- */
function linkGo(){ if(!LINK||!window.SheetCloud) return; var L=LINK;
  if(L.kind==='share'){ LINK=null; window.SheetCloud.shareGet(L.id).then(function(r){ if(!r||!r.json){ alertBox('This share link doesn’t work anymore: its player stopped sharing the character.'); return; }
      var c=JSON.parse(r.json); roOpen(c,{kind:'share',label:'A shared copy'+(r.savedAt?', updated '+new Date(r.savedAt).toLocaleString():''),back:'Close'}); })
    .catch(function(e){ alertBox('Couldn’t open the shared character ('+(e&&e.code||'offline')+').'); }); return; }
  if(!CL.user){ modal({title:L.kind==='join'?'Join “'+L.name+'”':'Become a GM of “'+L.name+'”',html:'<p class="dlg-msg">Sign in with Google first'+(L.kind==='join'?', then pick the character that joins.':'.')+'</p>',buttons:[{label:'Not now',value:null},{label:'Sign in with Google',value:'in',primary:true}]})
      .then(function(r){ if(r.value==='in') A.signIn(); else LINK=null; }); return; }
  LINK=null; if(!BETA){ BETA=true; try{ localStorage.setItem('spheres-beta','1'); }catch(e){} }
  if(L.kind==='gmjoin') return confirmBox('Become a GM of “'+L.name+'”?','You’ll see this party’s live dashboard: a summary of each character in it, and their sheets read-only. Players won’t see the dashboard.','Join as GM').then(function(ok){ if(!ok) return;
    window.SheetCloud.partyJoinGM(L.pid,L.code).then(function(){ CL.parties=null; toast('You’re now a GM of “'+L.name+'”.'); openParty(L.pid); })
      .catch(function(e){ alertBox(e&&e.code==='permission-denied'?'This GM link doesn’t work anymore. Ask the party’s GM for a new one.':'Couldn’t join as GM ('+(e&&e.code||'offline')+').'); }); });
  (CL.list?Promise.resolve():window.SheetCloud.list().then(function(l){ CL.list=l; },function(){})).then(function(){ var list=homeList();
    if(!list.length){ alertBox('You don’t have a character yet. Make one, then open the invite link again.'); return; }
    modal({title:'Join “'+L.name+'”',html:'<p class="note">Pick the character that joins. The party’s GMs will see a summary of it (hit points, defenses, conditions, buffs, resources) and can open its sheet read-only. Nothing they do changes your character. You can leave anytime on its Save & Print tab.</p><label class="fld"><span>Character</span><select name="c">'+list.map(function(x){ return '<option value="'+esc(x.id)+'">'+esc((x.name||'Unnamed')+(x.summary?' · '+x.summary:''))+'</option>'; }).join('')+'</select></label>',
      buttons:[{label:'Cancel',value:null},{label:'Join',value:'ok',primary:true}],read:function(root){ return rd(root).s('c'); }})
    .then(function(r){ if(r.value!=='ok') return; charFull(r.data).then(function(c){ if(!c){ alertBox('Couldn’t read that character.'); return; }
      c.parties=(c.parties||[]).filter(function(p){ return p.pid!==L.pid; }).concat([{pid:L.pid,code:L.code,name:L.name,uid:CL.user.uid}]); openChar(c,false);
      var jc=ch, key=memberKey(jc), sm=partySummary(), lk=L.pid+'/'+key;
      /* the database only takes a party member for a character saved in the player's account, so save it there first */
      window.SheetCloud.put(jc.id,cloudRec(jc)).then(function(){ return window.SheetCloud.memberPut(L.pid,key,Object.assign({},sm,{code:L.code,charId:jc.id})); }).then(function(){ PUB.last[lk]=JSON.stringify(sm); PUB.at['sp:'+lk]=Date.now(); return window.SheetCloud.sheetPut(L.pid,key,copyRec(jc)); })
        .then(function(){ if(ch===jc) save(); else { jc.savedAt=Date.now(); lsSet(KEY+':'+jc.id,jc); } toast('Joined “'+L.name+'” with '+(jc.name||'this character')+'. Its GMs can see it now.'); })
        .catch(function(e){ jc.parties=(jc.parties||[]).filter(function(p){ return p.pid!==L.pid; }); if(ch===jc) save(); else { jc.savedAt=Date.now(); lsSet(KEY+':'+jc.id,jc); cloudPush(jc); } paint();
          alertBox(e&&e.code==='permission-denied'?'This invite link doesn’t work anymore (the GM may have made a new one). Ask your GM for the current link.':'Couldn’t join ('+(e&&e.code||'offline')+'). Try the link again.'); }); }); }); }); }
/* ---------- the GM's dashboard ---------- */
function loadParties(){ if(!BETA||!CL.user||CL.partiesLoading) return; CL.partiesLoading=true;
  window.SheetCloud.partiesMine().then(function(l){ CL.partyErr=''; CL.parties=l.sort(function(a,b){ return String(a.name).localeCompare(String(b.name)); }); },function(e){ CL.parties=[]; CL.partyErr='Couldn’t load your parties ('+(e&&e.code||'offline')+').'; })
    .then(function(){ CL.partiesLoading=false; if(UI.home||!ch||UI.party) paint(); }); }
/* the creator deletes a party; any GM can once the creator has stopped being one (or for an older party with no owner) */
function partyCanDelete(P){ var o=P&&P.owner||'', g=P&&P.gms||[]; return !!(CL.user&&P&&(CL.user.uid===o||g.indexOf(o)<0)); }
function partyOf(pid){ return (CL.parties||[]).filter(function(x){ return x.id===pid; })[0]||null; }
var partyReq=0;
function openParty(pid){ if(UI.partyUnsub){ UI.partyUnsub(); UI.partyUnsub=null; } var req=++partyReq;
  var go=function(){ if(req!==partyReq) return; if(UI.partyUnsub){ UI.partyUnsub(); UI.partyUnsub=null; } var P=partyOf(pid); if(!P){ alertBox('Couldn’t open that party: you’re not one of its GMs, or it was deleted.'); return; }
    UI.party={id:pid,members:[],loaded:false,err:''}; UI.home=false; paint(); window.scrollTo(0,0);
    UI.partyUnsub=window.SheetCloud.watchMembers(pid,function(list){ if(!UI.party||UI.party.id!==pid) return; UI.party.members=list; UI.party.loaded=true; UI.party.err=''; if(!UI.ro) paint(); },
      function(e){ if(!UI.party||UI.party.id!==pid) return; UI.party.loaded=true; UI.party.err='Live updates stopped ('+(e&&e.code||'offline')+'). Reload the page to try again.'; if(!UI.ro) paint(); }); };
  if(partyOf(pid)) go(); else window.SheetCloud.partiesMine().then(function(l){ CL.parties=l; go(); },function(e){ alertBox('Couldn’t load your parties ('+(e&&e.code||'offline')+').'); }); }
/* "3 min ago" and the "not live" mark age even when nothing arrives: redraw the dashboard once a minute (not under a dialog) */
setInterval(function(){ if(UI.party&&!UI.ro&&!UI.home&&document.visibilityState==='visible'&&!document.querySelector('.dlg-back')) paint(); },60000);
function closeParty(){ partyReq++; if(UI.partyUnsub){ UI.partyUnsub(); UI.partyUnsub=null; } UI.party=null; UI.home=true; loadParties(); paint(); window.scrollTo(0,0); }
/* a member who hasn't updated for this long is probably not playing right now (signed out, tab closed): marked, so the
   GM doesn't trust old numbers. Players' sheets send an update at most every 12 s while they change things. */
var STALE_MS=10*60000;
function memberCard(m,compact){ var L=function(x){ return Array.isArray(x)?x.slice(0,60):[]; }; m=Object.assign({},m,{conds:L(m.conds),buffs:L(m.buffs),res:L(m.res).filter(function(r){ return r&&typeof r==='object'; })}); ['name','player','cls','race','form','host','key'].forEach(function(k){ m[k]=m[k]==null?'':String(m[k]).slice(0,200); }); var hp=m.hp&&typeof m.hp==='object'?m.hp:{}, cur=n0(hp.cur), mx=n0(hp.max), pct=mx?Math.max(0,Math.min(100,cur/mx*100)):0, acc=HEX6.test(m.accent||'')?m.accent:'var(--gold)', t=function(k,v,n){ return '<div class="tile"><span class="k">'+k+'</span><span class="v">'+esc(v)+'</span>'+(n?'<span class="n">'+esc(n)+'</span>':'')+'</div>'; };
  var stale=Date.now()-n0(m.updatedAt)>STALE_MS, when='<span class="note">'+esc(m.player||'')+' · '+esc(ago(m.updatedAt))+'</span>'+(stale?' <span class="tag" title="No update from this sheet for a while: the player may be offline, so the numbers may be old">not live</span>':'');
  if(compact) return '<section class="card pcard compact'+(stale?' stale':'')+'" style="border-left:3px solid '+acc+'"><div class="row" style="margin:0;justify-content:space-between;align-items:center"><span class="row" style="margin:0;gap:8px">'+artThumb(m.pic,'sm','')+'<b>'+esc(m.name||'Unnamed')+'</b></span>'+when+'</div>'+
    '<div class="row" style="margin:2px 0 0;justify-content:space-between"><span><b>'+cur+'</b> / '+mx+' hp'+(n0(hp.temp)?' <span class="tag gold">+'+n0(hp.temp)+'</span>':'')+(cur<=0?' <span class="'+(cur<0?'bad':'warn')+'">'+(cur<0?'Dying':'Disabled')+'</span>':'')+'</span><span class="note">AC '+n0(m.ac)+' · Init '+sgn(n0(m.init))+' · Perc '+sgn(n0(m.perc))+'</span></div>'+
    '<div class="bar"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></div>'+
    ((m.conds||[]).length?'<div class="chips" style="margin-top:4px">'+m.conds.map(function(c){ return '<span class="tag pcond">'+esc(c)+'</span>'; }).join('')+'</div>':'')+
    '<div class="row" style="margin:4px 0 0;justify-content:flex-end"><button class="mini" data-a="partyView" data-k="'+esc(m.key)+'">Open sheet</button></div></section>';
  return '<section class="card pcard'+(stale?' stale':'')+'" style="border-top:3px solid '+acc+'"><div class="cardhead" style="margin-bottom:2px;align-items:center"><span class="row" style="margin:0;gap:10px">'+artThumb(m.pic,'','')+'<h2>'+esc(m.name||'Unnamed')+'</h2></span><span>'+when+'</span></div>'+
    '<p class="note" style="margin:0 0 6px">'+esc([m.cls,m.race].filter(Boolean).join(' · '))+'</p>'+
    '<div class="row" style="margin:0;justify-content:space-between"><span><span class="big">'+cur+'</span> / '+mx+' hp'+(n0(hp.temp)?' <span class="tag gold">+'+n0(hp.temp)+' temp</span>':'')+(n0(hp.non)?' <span class="tag">'+n0(hp.non)+' nonlethal</span>':'')+'</span>'+(cur<=0?'<span class="'+(cur<0?'bad':'warn')+'">'+(cur<0?'Dying':'Disabled')+'</span>':'')+'</div>'+
    '<div class="bar"><i class="'+(pct<=25?'crit':pct<=50?'low':'')+'" style="width:'+pct+'%"></i></div>'+
    '<div class="tiles ptiles">'+t('AC',n0(m.ac),'touch '+n0(m.touch)+' · ff '+n0(m.ff))+t('CMD',n0(m.cmd))+t('Fort',sgn(n0(m.fort)))+t('Ref',sgn(n0(m.ref)))+t('Will',sgn(n0(m.will)))+t('Init',sgn(n0(m.init)))+t('Perception',sgn(n0(m.perc)))+'</div>'+
    ((m.form||m.host||n0(m.neg))?'<div class="row" style="margin:6px 0 0">'+(m.form?'<span class="tag gold">In form: '+esc(m.form)+'</span>':'')+(m.host?'<span class="tag gold">Possessing '+esc(m.host)+'</span>':'')+(n0(m.neg)?'<span class="tag">'+n0(m.neg)+' negative level'+(n0(m.neg)>1?'s':'')+'</span>':'')+'</div>':'')+
    ((m.conds||[]).length?'<div class="chips" style="margin-top:6px">'+m.conds.map(function(c){ return '<span class="tag pcond">'+esc(c)+'</span>'; }).join('')+'</div>':'')+
    ((m.buffs||[]).length?'<div class="chips" style="margin-top:6px">'+m.buffs.map(function(b){ return '<span class="tag gold">'+esc(b)+'</span>'; }).join('')+'</div>':'')+
    ((m.res||[]).length?'<div class="list" style="margin-top:6px">'+m.res.map(function(r){ return '<div class="li" style="padding:3px 0"><span style="flex:1">'+esc(r.n)+'</span><b>'+n0(r.cur)+'</b><span class="note">/ '+n0(r.max)+'</span></div>'; }).join('')+'</div>':'')+
    '<div class="row" style="margin:8px 0 0;justify-content:flex-end"><button class="mini" data-a="partyView" data-k="'+esc(m.key)+'">Open sheet</button><button class="mini danger" data-a="partyKick" data-k="'+esc(m.key)+'">Remove</button></div></section>'; }
/* the GM's choices on the dashboard, kept in this browser */
var PSORT=[['name','Name'],['hp','Most hurt'],['init','Initiative'],['live','Recently updated']];
function partyPref(k,v){ var o; try{ o=JSON.parse(localStorage.getItem('spheres-party-view'))||{}; }catch(e){ o={}; } if(v===undefined) return o[k]; o[k]=v; try{ localStorage.setItem('spheres-party-view',JSON.stringify(o)); }catch(e){} }
function memberSort(by){ var hpPct=function(m){ var h=m.hp&&typeof m.hp==='object'?m.hp:{}; return n0(h.max)?n0(h.cur)/n0(h.max):1; }, nm=function(a,b){ return String(a.name).localeCompare(String(b.name)); };
  return by==='hp'?function(a,b){ return hpPct(a)-hpPct(b)||nm(a,b); }:by==='init'?function(a,b){ return n0(b.init)-n0(a.init)||nm(a,b); }:by==='live'?function(a,b){ return n0(b.updatedAt)-n0(a.updatedAt)||nm(a,b); }:nm; }
function partyHTML(){ var P=UI.party, D0=partyOf(P.id)||{}, by=partyPref('sort')||'name', compact=!!partyPref('compact'), ms=(P.members||[]).filter(function(m){ return m&&typeof m==='object'; }).sort(memberSort(by));
  var h='<section class="card" style="margin-top:var(--gap)"><div class="cardhead"><h2>'+esc(D0.name||'Party')+' <span class="tag">beta</span></h2><span class="row" style="margin:0"><button class="mini" data-a="partyInvite" data-id="'+esc(P.id)+'" data-k="player">Copy player invite link</button><button class="mini" data-a="partyInvite" data-id="'+esc(P.id)+'" data-k="gm">Copy GM invite link</button></span></div>'+
    '<p class="note">Updates live as players change their sheets (when they’re signed in). Only this party’s GMs ('+(D0.gms||[]).length+') can see this page; players can’t see it or each other. Nothing here changes their characters.</p>'+(P.err?'<p class="bad">'+esc(P.err)+'</p>':'')+'</section>';
  if(!P.loaded) h+='<p class="note" style="margin-top:var(--gap)">Loading…</p>';
  else if(!ms.length) h+='<section class="card" style="margin-top:var(--gap)"><p class="empty">No characters yet. Send your players the invite link: they open it, sign in and pick a character.</p></section>';
  else { h+='<div class="row ptools" style="margin:var(--gap) 0 0;align-items:center"><span class="note">Sort</span><span class="seg" role="group" aria-label="Sort characters">'+PSORT.map(function(x){ return '<button class="mini'+(by===x[0]?' on':'')+'" aria-pressed="'+(by===x[0])+'" data-a="partySort" data-k="'+x[0]+'">'+x[1]+'</button>'; }).join('')+'</span>'+
      '<span class="spacer"></span><button class="mini" data-a="partyCompact" aria-pressed="'+compact+'">'+(compact?'Full cards':'Compact view')+'</button></div>';
    h+='<div class="pgrid'+(compact?' compact':'')+'">'+ms.map(function(m){ try{ return memberCard(m,compact); }catch(e){ return ''; } }).join('')+'</div>'; }
  return h; }
/* "Parties you're in": a list built from the characters' own saves (players can't see a party's dashboard) */
function partiesInCard(){ if(!CL.user) return ''; var by={}, order=[];
  homeList().forEach(function(x){ (x.parties||[]).forEach(function(p){ if(!p.pid) return; if(!by[p.pid]){ by[p.pid]={name:p.name||'A party',chars:[]}; order.push(p.pid); } by[p.pid].chars.push(x); }); });
  if(!order.length) return '';
  order.sort(function(a,b){ return by[a].name.localeCompare(by[b].name); });
  return '<section class="card"><h2>Parties You’re In</h2><p class="note">Your characters that a GM can see. To leave, open the character and use its Save &amp; Print tab.</p><div class="list">'+
    order.map(function(pid){ var P=by[pid]; return '<div class="li" style="flex-wrap:wrap"><b style="flex:1 1 160px">'+esc(P.name)+'</b><span class="row" style="margin:0;flex:2 1 260px">'+
      P.chars.map(function(x){ return '<button class="mini" data-a="openChar" data-id="'+esc(x.id)+'">'+esc(x.name||'Unnamed')+'</button>'; }).join('')+'</span></div>'; }).join('')+'</div></section>'; }
function partiesCard(){ if(!BETA||!CL.user) return ''; if(CL.parties==null) loadParties(); var L=CL.parties;
  var h='<section class="card"><div class="cardhead"><h2>Parties You Run <span class="tag">beta</span></h2><button class="mini primary" data-a="partyNew">Create a party</button></div><p class="note">A GM’s live view of the characters in a party. Players join with your invite link; you see a summary of each character and can open its sheet read-only.</p>';
  if(CL.partyErr) h+='<p class="bad">'+esc(CL.partyErr)+'</p>';
  if(!L) h+='<p class="note">Loading…</p>'; else if(!L.length) h+='<p class="empty">You don’t run any parties yet.</p>';
  else h+='<div class="list">'+L.map(function(P){ return '<div class="li" style="flex-wrap:wrap"><span style="flex:1 1 180px"><b>'+esc(P.name||'Party')+'</b><br><span class="note">'+plural((P.gms||[]).length,'GM')+'</span></span>'+
    '<button class="mini primary" data-a="partyOpen" data-id="'+esc(P.id)+'">Open</button><button class="mini" data-a="partyInvite" data-id="'+esc(P.id)+'" data-k="player">Player invite</button><button class="mini" data-a="partyInvite" data-id="'+esc(P.id)+'" data-k="gm">GM invite</button>'+
    '<details class="pmore" style="flex-basis:100%"><summary class="note" style="font-size:12.5px">More</summary><div class="row" style="margin:4px 0 0"><button class="mini" data-a="partyRename" data-id="'+esc(P.id)+'">Rename</button><button class="mini" data-a="partyCode" data-id="'+esc(P.id)+'">New player invite link</button><button class="mini" data-a="partyGMCode" data-id="'+esc(P.id)+'">New GM invite link</button>'+((P.gms||[]).length>1?'<button class="mini" data-a="partyGMLeave" data-id="'+esc(P.id)+'">Stop being a GM</button>':'')+(partyCanDelete(P)?'<button class="mini danger" data-a="partyDel" data-id="'+esc(P.id)+'">Delete party</button>':'<span class="note">Only the GM who made it can delete it.</span>')+'</div></details></div>'; }).join('')+'</div>';
  return h+'</section>'; }
/* the character's own side: its share link and the parties it's in (Save & Print tab) */
function shareCard(){ if(!BETA) return ''; var h='<section class="card"><h2>Share and Parties <span class="tag">beta</span></h2>';
  if(!HOSTED) return h+'<p class="note">Sharing works on the website, not in a downloaded file.</p></section>';
  if(!CL.user) return h+'<p class="note">Sign in with Google to share this character or put it in a party.</p>'+(CL.ready?'<div class="row"><button data-a="signIn">Sign in with Google</button></div>':'')+'</section>';
  h+='<h3>Read-Only Link</h3>';
  if(ch.share&&mine(ch.share)) h+='<p class="note">Anyone with this link can see this character, but not change it. It updates within a minute of your changes.</p><div class="row"><input type="text" readonly value="'+esc(shareURL(ch.share.id))+'" style="flex:1 1 220px" aria-label="Share link" data-selall="1"><button class="mini" data-a="shareCopy">Copy</button><button class="mini danger" data-a="shareOff">Stop sharing</button></div>';
  else h+='<p class="note">A link anyone can open to see this character, read-only. You can stop sharing anytime.</p><div class="row"><button data-a="shareOn">Create a share link</button></div>';
  var ps=(ch.parties||[]).filter(mine);
  h+='<h3>Parties</h3>'+(ps.length?'<div class="list">'+ps.map(function(p){ return '<div class="li"><span style="flex:1">'+esc(p.name||'Party')+'</span><button class="mini danger" data-a="partyLeave" data-id="'+esc(p.pid)+'">Leave</button></div>'; }).join('')+'</div><p class="note">Its GMs see a summary of this character and can open the sheet read-only.</p>':'<p class="note">Not in a party. To join one, open the invite link your GM sends you.</p>');
  return h+'</section>'; }
function log(t){ if(!ch) return; ch.log.unshift({t:t,at:Date.now()}); if(ch.log.length>200) ch.log.length=200; }
/* log it and show it in a toast with Undo (for one-tap actions whose result may be off-screen) */
function say(t){ log(t); UI.toast=t; }
var toastT=null;
/* undo: true only for the message an edit just made (runAction's showToast), so "Signed in" or an error never offers to undo something else */
function toast(t,undoable){ var el=$('toast'); if(!el) return; el.innerHTML='<span>'+esc(t)+'</span>'+(undoable&&hist.length?'<button class="mini" data-a="undo">Undo</button>':'')+'<button class="mini" data-a="toastX" aria-label="Dismiss">×</button>'; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(function(){ el.hidden=true; },6000); }
function toastHide(){ var el=$('toast'); if(el) el.hidden=true; clearTimeout(toastT); }
/* a new edit makes the undone steps unreachable, so it clears redo */
function remember(before){ if(before!==JSON.stringify(ch)){ hist.push(before); if(hist.length>HISTMAX) hist.shift(); redoH=[]; } }
/* undo and redo swap whole-character snapshots; the share link and party list always stay as they are now (they live in the cloud) */
function histStep(from,to){ if(!from.length||UI.ro||!ch) return; var keepS=ch.share, keepP=ch.parties; to.push(JSON.stringify(ch)); if(to.length>HISTMAX) to.shift();
  ch=sanitizeChar(JSON.parse(from.pop())); if(keepS) ch.share=keepS; else delete ch.share; ch.parties=keepP||[]; save(); paint(); }
function undo(){ histStep(hist,redoH); }
function redo(){ histStep(redoH,hist); }
function grp(id){ return (ch.groups||[]).filter(function(g){return g.id===id;})[0]; }
function getPath(o,p){ return p.split('.').reduce(function(a,k){ return a==null?undefined:a[k]; },o); }
function setPath(o,p,v){ var ks=p.split('.'), a=o; for(var i=0;i<ks.length-1;i++){ if(a[ks[i]]==null) a[ks[i]]=/^\d+$/.test(ks[i+1])?[]:{}; a=a[ks[i]]; } a[ks[ks.length-1]]=v; }
function clsList(){ return Object.keys(ch.classes).map(function(id){ return [id,ch.classes[id]]; }); }
function classLine(){ var cc=D.cc; var s=Object.keys(cc).map(function(id){ return (ch.classes[id]?ch.classes[id].name:id)+' '+cc[id]; }).join(' / '); return s||'No levels yet'; }

/* ---------- field helpers (all edits go through data-f paths on the character) ---------- */
function fT(path,label,extra,cls){ var v=getPath(ch,path); return '<label class="fld'+(cls?' '+cls:'')+'"><span>'+label+'</span><input type="text" data-f="'+path+'" value="'+esc(v==null?'':v)+'"'+(extra||'')+'></label>'; }
function fN(path,label,extra){ var v=getPath(ch,path); return '<label class="fld"><span>'+label+'</span><input type="number" data-f="'+path+'" data-num="1" value="'+esc(v==null?'':v)+'"'+(extra||'')+'></label>'; }
function fS(path,label,opts,extra){ var v=getPath(ch,path); return '<label class="fld"><span>'+label+'</span><select data-f="'+path+'"'+(extra||'')+'>'+opts.map(function(o){ return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(v)?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select></label>'; }
function fC(path,label){ return '<label class="ck"><input type="checkbox" data-f="'+path+'"'+(getPath(ch,path)?' checked':'')+'> <span>'+label+'</span></label>'; }
function fRes(v,soft,plain,V){ if(v===''||v==null) return '&nbsp;'; var r=fParse(v,V||D.V), raw=String(v).toLowerCase().replace(/\s+/g,''), shown=r.norm.replace(/\s+/g,'');
  if(isNaN(r.v)) return soft?'<span class="note">shown as written</span>':'<span class="formula-bad" title="'+esc(r.err)+'">✕ '+esc(r.err)+'</span>';
  return '<span class="formula-ok">= '+(plain?r.v:sgn(r.v))+(shown!==raw?' <span class="note">(read as '+esc(r.norm)+')</span>':'')+'</span>'; }
/* ai: an action's index, so the preview uses its sphere's caster level */
function fF(path,label,soft,ai){ var v=getPath(ch,path), id='ff-'+path.replace(/\./g,'-'), V=ai!=null&&ch.actions[ai]?actVars(ch.actions[ai]):null; return '<div class="fld"><span><label for="'+id+'">'+label+'</label> <button type="button" class="link" data-a="fhelp" style="font-size:12px" aria-label="Formula guide">?</button></span><input type="text" id="'+id+'" data-f="'+path+'" value="'+esc(v==null?'':v)+'" style="width:9rem"'+(soft?' data-soft="1"':'')+(ai!=null?' data-fv="'+ai+'"':'')+'><span class="fres">'+fRes(v,soft,1,V)+'</span></div>'; }
/* an ability with no score (—) shows a dash; while possessing, Str/Dex/Con are the host's */
function noSc(a){ return !!(ch&&(ch.noAb||{})[a])&&!(D.host&&/^(str|dex|con)$/.test(a)); }
function scTxt(a){ return noSc(a)?'—':D.score[a]; } function mdTxt(a){ return noSc(a)?'—':sgn(D.mod[a]); }
function tileB(k,label,val,note,cls){ return '<button class="tile'+(cls?' '+cls:'')+'" data-a="why" data-k="'+k+'"><span class="k">'+label+'</span><span class="v">'+val+'</span>'+(note?'<span class="n">'+note+'</span>':'')+'</button>'; }
function tile(label,val,note){ return '<div class="tile"><span class="k">'+label+'</span><span class="v">'+val+'</span>'+(note?'<span class="n">'+note+'</span>':'')+'</div>'; }
function trend(k){ var b=D.bd[k]; if(!b) return ''; var up=0,dn=0; b.lines.forEach(function(l){ if(l.type!=='base'&&l.type!=='dex'&&l.counts){ if(l.v>0&&!l.cond&&!l.perm) up=1; if(l.v<0&&!l.perm) dn=1; } }); return dn?'down':up?'up':''; }
function cardNote(k,label){ var v=(ch.cardNotes||{})[k]||''; return '<details data-keep="cn-'+k+'" style="margin-top:8px"><summary style="font-size:13px">'+esc(label)+(v?' · '+esc(v.split('\n')[0].slice(0,60)):'')+'</summary><textarea data-f="cardNotes.'+k+'" rows="3" aria-label="'+esc(label)+'" placeholder="Reminders, rulings, things to remember">'+esc(v)+'</textarea></details>'; }
/* a row that reads as one line and opens to its form; a row added just now starts open */
function itemD(key,sum,body){ return '<details class="item" data-keep="'+esc(key)+'"'+(UI.openNew===key?' open':'')+'><summary>'+sum+'<span class="ed" aria-hidden="true"></span></summary>'+body+'</details>'; }
function snip(s){ s=String(s||'').split('\n').map(function(x){ return x.replace(/[*_#|]/g,'').trim(); }).filter(Boolean)[0]||''; return s.length>120?s.slice(0,118)+'…':s; }
function pkKey(p){ return 'pk-'+(p&&p.id||''); }
function newId(){ return 'i'+uidG().slice(1); }
/* items, picks and grants get an id the first time they're drawn (older saves don't have one) */
function ensureIds(c){ var f=function(x){ if(x&&typeof x==='object'&&!x.id) x.id=newId(); };
  (c.gear||[]).forEach(f); (c.extraPicks||[]).forEach(f); ['weapons','mods','groups','resources','actions','containers','companions','forms'].forEach(function(k){ (c[k]||[]).forEach(f); }); (c.levels||[]).forEach(function(l){ (l.picks||[]).forEach(f); });
  ['casting','martial','trade'].forEach(function(k){ var T=c.traditions[k]||{}; (T.grants||[]).forEach(f); (T.drawbacks||[]).forEach(f); (T.boons||[]).forEach(f); }); (c.sphDrawbacks||[]).forEach(f); }
function openAllBtns(){ return '<span class="row" style="margin:0"><button class="mini" data-a="itemsAll" data-v="1">Open all</button><button class="mini" data-a="itemsAll" data-v="0">Close all</button></span>'; }
function sitNote(k){ var s=D.sit[k]; return s?'<span class="sit">'+s.map(function(x){ return sgn(x.v)+' '+esc(x.src)+(x.note?' ('+esc(x.note)+')':''); }).join('; ')+'</span>':''; }
function targetOpts(){ var o=[]; TARGETS.forEach(function(g){ g[1].forEach(function(t){ o.push([t[0],g[0]+': '+t[1]]); }); });
  sphereNames().forEach(function(n){ o.push(['dc.sphere.'+slug(n),'Sphere DC: '+n]); o.push(['cl.sphere.'+slug(n),'Sphere caster level: '+n]); }); return o; }
function sphereNames(){ var m={}; pickRefs().forEach(function(r){ if(r.p.kind==='talent'&&(r.p.sphere||'').trim()) m[r.p.sphere.trim()]=1; }); return Object.keys(m).sort(); }
/* a sphere's kind: from the wiki library, else from its talents */
function sphereKind(n){ var L0=libFor(n); if(L0) return L0.k; var t={}; pickRefs().forEach(function(r){ if((r.p.sphere||'').trim()===n&&r.p.tkind) t[r.p.tkind]=(t[r.p.tkind]||0)+1; }); return t.combat>(t.magic||0)?'combat':t.skill>(t.magic||0)?'skill':'magic'; }
/* DC and caster level for one sphere: the general number plus that sphere's own modifiers */
function sphereStats(n){ var k=sphereKind(n), sl=slug(n), dcm=stackLines(modsFor(ch,['dc.sphere.'+sl],D.V)), clm=stackLines(modsFor(ch,['cl.sphere.'+sl],D.V));
  return {kind:k,dc:k==='combat'?D.mdc+dcm:k==='skill'?null:D.dc+dcm+Math.floor((D.clEff+clm)/2)-Math.floor(D.clEff/2),cl:k==='magic'?D.clEff+clm:null,dcm:dcm,clm:clm}; }
function groupOpts(){ return [['','(none)']].concat((ch.groups||[]).map(function(g){return [g.id,g.name];})).concat((ch.customRules||[]).map(function(r){return [r.id,'House rule: '+r.name];})); }

