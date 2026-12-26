/* Spheres Character Sheet: js/cloud.js. Google sign-in and cloud saves (Firebase). Runs only on the website; opened as a file, the
   sheet saves in the browser as before. Split out of index.html 2026-12-02, where it was an inline module. It is a plain script
   now (a module can't load from a file:// page), loaded last with "defer" so it runs when the inline module did: after every
   other script. Wrapped in a function so its names stay private; it defines window.SheetCloud for the main scripts. */
(function(){
"use strict";
/* Google sign-in and cloud saves (Firebase). Runs only on the website; opened as a file, the sheet saves in the browser as before. */
const firebaseConfig = {
  apiKey: "AIzaSyA9AqUEfkvPWQaXlwgLMgugHC8EAMnbNt8",
  authDomain: "spheres-character-sheet.firebaseapp.com",
  projectId: "spheres-character-sheet",
  storageBucket: "spheres-character-sheet.firebasestorage.app",
  messagingSenderId: "415828278170",
  appId: "1:415828278170:web:c720647aa3e4421b205823"
};
/* Sign in through the site's own address when it's served by Firebase Hosting, so browsers that block
   cross-site storage (Opera, Chrome, Safari, Firefox) don't lose the result on the way back. */
if (/(^|\.)spheres-character-sheet\.(web\.app|firebaseapp\.com)$/.test(location.hostname)) firebaseConfig.authDomain = location.hostname;
/* local testing only: http://localhost…/?emu talks to the Firebase emulators (a demo project), never to the real database */
const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu\b/.test(location.search);
if (EMU) { firebaseConfig.projectId = "demo-spheres"; firebaseConfig.authDomain = location.hostname; }
/* not without the rules library (engine.js sets LIBS_OK): the sheet hasn't started, so nothing may open or save a character */
if (/^https?:$/.test(location.protocol) && !window.SheetCloud && window.LIBS_OK === true) {
  const V = "https://www.gstatic.com/firebasejs/10.12.2/";
  Promise.all([import(V+"firebase-app.js"), import(V+"firebase-auth.js"), import(V+"firebase-firestore.js")]).then(([A, U, F]) => {
    const app = A.initializeApp(firebaseConfig), db = F.getFirestore(app), prov = new U.GoogleAuthProvider();
    /* keep the login in localStorage first: some desktop browsers (Opera) don't keep the IndexedDB copy, and Firebase's
       0.8 s re-check of it then signs you straight back out */
    const auth = U.initializeAuth(app, { persistence: [U.browserLocalPersistence, U.indexedDBLocalPersistence, U.browserSessionPersistence], popupRedirectResolver: U.browserPopupRedirectResolver });
    if (EMU) { F.connectFirestoreEmulator(db, "127.0.0.1", 8080); U.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); }
    prov.setCustomParameters({ prompt: "select_account" });
    const col = () => F.collection(db, "users", auth.currentUser.uid, "characters");
    /* the database holds about 1 MB per character; the rules allow 900,000 characters of plain text or 1,000,000 bytes compressed */
    const LIMIT_JSON = 900000, LIMIT_Z = 990000;
    const gz = async s => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    /* unpack a stored character; refuses to unpack more than the sheet's own import limit (32 MB), so a crafted record
       (share links and party sheets are opened by anyone) can't unpack to gigabytes and freeze the tab */
    const GUNZ_MAX = 33554432;
    const gunz = async u8 => {
      const rd = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip")).getReader(), dec = new TextDecoder("utf-8"); let n = 0, out = "";
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        n += value.length;
        if (n > GUNZ_MAX) { rd.cancel().catch(() => {}); throw Object.assign(new Error("too big"), { code: "sheet/too-big", size: n, limit: GUNZ_MAX, raw: n }); }
        out += dec.decode(value, { stream: true });
      }
      return out + dec.decode();
    };
    const ref = id => F.doc(db, "users", auth.currentUser.uid, "characters", id);
    const tooBig = (size, limit, raw) => Object.assign(new Error("too big"), { code: "sheet/too-big", size: size, limit: limit, raw: raw });
    /* the portrait (art.img, a base64 data URL) is stored beside the JSON as raw bytes, field img (2026-11-22): about a
       quarter smaller, and gzip can't shrink a picture anyway. Reading puts it back into the JSON, so callers see the
       whole character as before. Its type is read from the picture's own first bytes. */
    const IMG_MAX = 160000;
    const imgBytes = url => { const m = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+\/]+={0,2})$/.exec(url || ""); try { return m ? F.Bytes.fromBase64String(m[2]) : null; } catch (e) { return null; } };
    const imgType = u => u[0] === 0xFF && u[1] === 0xD8 ? "jpeg" : u[0] === 0x89 && u[1] === 0x50 ? "png" : u[0] === 0x52 && u[1] === 0x49 && u[8] === 0x57 && u[9] === 0x45 ? "webp" : "";
    const artInto = (json, url) => { try { const o = JSON.parse(json); if (o && typeof o === "object" && !Array.isArray(o)) { o.art = Object.assign({}, o.art && typeof o.art === "object" && !Array.isArray(o.art) ? o.art : {}, { img: url }); return JSON.stringify(o); } } catch (e) {} return json; };
    const withImg = x => { const b = x.img; delete x.img; if (!b || typeof b.toUint8Array !== "function" || typeof x.json !== "string") return x;
      const t = imgType(b.toUint8Array()); if (t) x.json = artInto(x.json, "data:image/" + t + ";base64," + b.toBase64()); return x; };
    /* the stored form of a character: z (gzip) when the browser can, else json; plus img. plain: the format from before
       2026-11-01 (json, picture inside), for rules that haven't been updated. Sizes are checked against the rules' limits. */
    async function packRec(rec, plain) {
      let json = rec.json || "", img = !plain && rec.img ? imgBytes(rec.img) : null;
      if (img && img.toUint8Array().length > IMG_MAX) img = null;
      if (rec.img && !img) json = artInto(json, rec.img);
      const n = img ? img.toUint8Array().length : 0;
      if (!plain && window.CompressionStream) {
        const z = await gz(json); if (z.length + n >= LIMIT_Z) throw tooBig(z.length + n, LIMIT_Z, json.length + n);
        const o = { z: F.Bytes.fromUint8Array(z), enc: "gzip" }; if (img) o.img = img; return { o: o, size: z.length + n, raw: json.length + n, compressed: true };
      }
      if (json.length >= LIMIT_JSON) throw tooBig(json.length, LIMIT_JSON, json.length);
      return { o: { json: json }, size: json.length, raw: json.length, compressed: false };
    }
    /* the Characters list reads one small document, users/{uid}/index/chars = {v, chars: {id: what the list shows}},
       instead of every character (2026-11-22). A count of the characters checks it each time: if they disagree (no index
       yet, or a save or delete that missed it), the characters are read once as before and the index is written again.
       A save updates its entry only when something the list shows changed, or the entry's savedAt is 10 minutes old,
       so it doesn't double the writes; the page itself keeps the exact times it saved (syncedAt). */
    const idxRef = () => F.doc(db, "users", auth.currentUser.uid, "index", "chars");
    const IDX_FRESH = 600000, IDX_MAX = 900000; let IDX = null;
    const rowOf = (id, x) => ({ id: id, name: typeof x.name === "string" ? x.name : "", summary: typeof x.summary === "string" ? x.summary : "", pic: typeof x.pic === "string" ? x.pic : "", savedAt: typeof x.savedAt === "number" ? x.savedAt : 0,
      meta: x.meta && typeof x.meta === "object" && !Array.isArray(x.meta) ? x.meta : {}, level: typeof x.level === "number" ? x.level : 0, parties: Array.isArray(x.parties) ? x.parties : [] });
    const entryOf = x => { const r = rowOf("", x); delete r.id; return r; };
    /* the database hands maps back with their keys sorted, so entries compare by value (keys in a fixed order), not as text */
    const canon = v => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v === undefined ? null : v);
    const sameEntry = (a, b) => !!a && canon(Object.assign({}, a, { savedAt: 0 })) === canon(Object.assign({}, b, { savedAt: 0 })) && b.savedAt - (a.savedAt || 0) < IDX_FRESH;
    /* near the database's 1 MB per document, the oldest characters' thumbnails stay out of the index */
    const fit = chars => { let n = JSON.stringify(chars).length; if (n < IDX_MAX) return chars;
      Object.keys(chars).sort((a, b) => (chars[a].savedAt || 0) - (chars[b].savedAt || 0)).forEach(id => { if (n >= IDX_MAX && chars[id].pic) { n -= chars[id].pic.length; chars[id] = Object.assign({}, chars[id], { pic: "" }); } }); return chars; };
    async function idxPut(id, rec) {
      const uid = auth.currentUser.uid, mine = IDX && IDX.uid === uid ? IDX.chars : null; let e = entryOf(rec);
      if (mine && sameEntry(mine[id], e)) return;
      if (mine) e = fit(Object.assign({}, mine, { [id]: e }))[id];
      await F.setDoc(idxRef(), { v: 1, chars: { [id]: e }, updatedAt: F.serverTimestamp() }, { merge: true });
      if (IDX && IDX.uid === uid) IDX.chars[id] = e;
    }
    function idxDel(id) { const uid = auth.currentUser.uid; if (IDX && IDX.uid === uid) delete IDX.chars[id];
      return F.updateDoc(idxRef(), new F.FieldPath("chars", id), F.deleteField()).catch(() => {}); }
    window.SheetCloud = {
      signIn: () => U.signInWithPopup(auth, prov).catch(e => {
        if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") { try { sessionStorage.setItem("sheetAuthRedirect", "1"); } catch (x) {} return U.signInWithRedirect(auth, prov); }
        throw e; }),
      signOut: () => U.signOut(auth),
      redirectResult: () => U.getRedirectResult(auth),
      current: () => { const u = auth.currentUser; return u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", photo: u.photoURL || "" } : null; },
      onUser: cb => U.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, name: u.displayName || "", email: u.email || "", photo: u.photoURL || "" } : null)),
      list: async () => {
        const uid = auth.currentUser.uid;
        const [ix, n] = await Promise.all([F.getDoc(idxRef()).catch(() => null), F.getCountFromServer(col()).then(s => s.data().count).catch(() => -1)]);
        const c0 = ix && ix.exists() ? ix.data().chars : null;
        if (c0 && typeof c0 === "object" && !Array.isArray(c0) && Object.keys(c0).length === n) { IDX = { uid: uid, chars: c0 }; return Object.keys(c0).map(id => rowOf(id, c0[id] || {})); }
        const rows = (await F.getDocs(col())).docs.map(d => rowOf(d.id, d.data())), built = {};
        rows.forEach(r => { built[r.id] = entryOf(r); }); fit(built);
        F.setDoc(idxRef(), { v: 1, chars: built, updatedAt: F.serverTimestamp() }).then(() => { IDX = { uid: uid, chars: built }; }, e => console.warn("Couldn't write the character index:", e));
        return rows;
      },
      /* characters are saved gzip-compressed (field z) when the browser can; older uncompressed saves (field json) still open */
      /* a character that isn't there any more leaves the index too, so the count check can't be fooled by a stale entry */
      get: id => readCopy(ref(id)).then(x => { if (!x) idxDel(id); return x; }),
      put: async (id, rec) => {
        const base = Object.assign({}, rec, { updatedAt: F.serverTimestamp() }); delete base.json; delete base.img;
        let p = await packRec(rec, false);
        try { await F.setDoc(ref(id), Object.assign({}, base, p.o)); }
        catch (e) { if (e.code !== "permission-denied" || !p.compressed) throw e; /* rules not updated yet: fall back to the old format */
          p = await packRec(rec, true); await F.setDoc(ref(id), Object.assign({}, base, p.o)); }
        idxPut(id, rec).catch(e => console.warn("Couldn't update the character index:", e));
        return { size: p.size, raw: p.raw, compressed: p.compressed };
      },
      del: id => F.deleteDoc(ref(id)).then(() => idxDel(id)),
      /* ---- read-only share links (shares/{id}) and parties (parties/{id}, with members/ and sheets/) ---- */
      /* the portrait's parts (pics/<id>-c, -b, -f): one picture each, as bytes; anyone with the id reads, only its owner writes */
      picPut: (id, url) => { const b = imgBytes(url); if (!b) return Promise.reject(new Error("not a picture")); return F.setDoc(F.doc(db, "pics", id), { owner: auth.currentUser.uid, pic: b, updatedAt: F.serverTimestamp() }); },
      picGet: id => F.getDoc(F.doc(db, "pics", id)).then(d => { const b = d.exists() ? d.data().pic : null; if (!b || typeof b.toUint8Array !== "function") return ""; const t = imgType(b.toUint8Array()); return t ? "data:image/" + t + ";base64," + b.toBase64() : ""; }),
      picDel: id => F.deleteDoc(F.doc(db, "pics", id)),
      shareGet: id => readCopy(F.doc(db, "shares", id)),
      sharePut: async (id, rec) => F.setDoc(F.doc(db, "shares", id), Object.assign(await pack(rec), { owner: auth.currentUser.uid, name: rec.name || "", summary: rec.summary || "", savedAt: rec.savedAt || 0, updatedAt: F.serverTimestamp() })),
      shareDel: id => F.deleteDoc(F.doc(db, "shares", id)),
      partyCreate: async name => { const r = F.doc(db, "parties", auth.currentUser.uid + "_" + rnd()); await F.setDoc(r, { name: name, gms: [auth.currentUser.uid], owner: auth.currentUser.uid, code: rnd(), gmCode: rnd(), by: auth.currentUser.displayName || "", createdAt: F.serverTimestamp() }); return r.id; },
      partyNewGMCode: pid => { const c = rnd(); return F.updateDoc(F.doc(db, "parties", pid), { gmCode: c }).then(() => c); },
      partiesMine: () => F.getDocs(F.query(F.collection(db, "parties"), F.where("gms", "array-contains", auth.currentUser.uid))).then(s => s.docs.map(d => Object.assign({ id: d.id }, d.data(), { createdAt: 0 }))),
      partyUpdate: (pid, patch) => F.updateDoc(F.doc(db, "parties", pid), patch),
      partyNewCode: pid => { const c = rnd(); return F.updateDoc(F.doc(db, "parties", pid), { code: c }).then(() => c); },
      partyJoinGM: (pid, code) => F.updateDoc(F.doc(db, "parties", pid), { gms: F.arrayUnion(auth.currentUser.uid), gmJoin: code }),
      partyLeaveGM: pid => F.updateDoc(F.doc(db, "parties", pid), { gms: F.arrayRemove(auth.currentUser.uid) }),
      /* "closing" first, so a player's save that lands meanwhile can't leave a member behind; undone if the delete fails */
      partyDelete: async pid => { const P = F.doc(db, "parties", pid); await F.updateDoc(P, { closing: true }).catch(() => {});
        try { for (const sub of ["members", "sheets"]) { const s = await F.getDocs(F.collection(db, "parties", pid, sub)); await Promise.all(s.docs.map(d => F.deleteDoc(d.ref))); } await F.deleteDoc(P); }
        catch (e) { await F.updateDoc(P, { closing: false }).catch(() => {}); throw e; } },
      memberPut: (pid, key, data) => F.setDoc(F.doc(db, "parties", pid, "members", key), Object.assign({}, data, { owner: auth.currentUser.uid, updatedAt: F.serverTimestamp() })),
      memberDel: (pid, key) => F.deleteDoc(F.doc(db, "parties", pid, "members", key)),
      sheetPut: async (pid, key, rec) => F.setDoc(F.doc(db, "parties", pid, "sheets", key), Object.assign(await pack(rec), { owner: auth.currentUser.uid, name: rec.name || "", savedAt: rec.savedAt || 0, updatedAt: F.serverTimestamp() })),
      sheetGet: (pid, key) => readCopy(F.doc(db, "parties", pid, "sheets", key)),
      sheetDel: (pid, key) => F.deleteDoc(F.doc(db, "parties", pid, "sheets", key)),
      watchMembers: (pid, cb, err) => F.onSnapshot(F.collection(db, "parties", pid, "members"), s => cb(s.docs.map(d => { const x = d.data(); return Object.assign({ key: d.id }, x, { updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : Date.now() }); })), err),
      emu: EMU,
      testSignIn: EMU ? (email => U.signInWithEmailAndPassword(auth, email, "test-pass-1").catch(() => U.createUserWithEmailAndPassword(auth, email, "test-pass-1").then(c => U.updateProfile(c.user, { displayName: email.split("@")[0] })))) : undefined
    };
    /* a long random id for links and invite codes (22 characters, about 128 bits). Random bytes past the last whole multiple of
       the alphabet's length are thrown away and drawn again, so every character is equally likely. */
    function rnd() { const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", top = 256 - 256 % a.length; let s = "";
      while (s.length < 22) crypto.getRandomValues(new Uint8Array(22)).forEach(b => { if (b < top && s.length < 22) s += a[b % a.length]; });
      return s; }
    window.SheetCloud.rnd = rnd;
    /* a character copy, gzip-compressed when the browser can (same size limits as account saves) */
    async function pack(rec) { return (await packRec(rec, false)).o; }
    function readCopy(r) { return F.getDoc(r).then(async d => { if (!d.exists()) return null; const x = d.data(); if (x.z && !x.json) x.json = await gunz(x.z.toUint8Array()); return withImg(x); }); }
    window.dispatchEvent(new Event("sheet-cloud-ready"));
  }).catch(e => { console.warn("Cloud saving unavailable:", e); window.dispatchEvent(new Event("sheet-cloud-failed")); });
}
})();
