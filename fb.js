// Firebase 연결 (저장소·로그인)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, addDoc, getDoc, query, orderBy } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyA_nJnXcYdPEpJIXSvDUmgAVsjM1YP6CZ4",
  authDomain: "jumprope-judge-6f02a.firebaseapp.com",
  projectId: "jumprope-judge-6f02a",
  storageBucket: "jumprope-judge-6f02a.firebasestorage.app",
  messagingSenderId: "416294314190",
  appId: "1:416294314190:web:3b31bbd50f21288416309f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fs = getFirestore(app);

// 화면 코드가 쓰는 형태로 맞춰 주는 얇은 래퍼
const mapErr = e => ({ raw: e?.code || '', code: e?.code === 'permission-denied' ? 'invalid_argument' : e?.code === 'resource-exhausted' ? 'quota_exceeded' : 'unavailable', message: e?.message || '' });
const wrap = p => p.catch(e => { throw mapErr(e); });
const wDoc = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
const wQ = s => ({ docs: s.docs.map(wDoc), size: s.size, empty: s.empty, metadata: s.metadata });
const Q = ref => ({
  orderBy: (f, d) => Q(query(ref, orderBy(f, d))),
  onSnapshot: (next, err) => onSnapshot(ref, s => next(wQ(s)), e => err && err(mapErr(e)))
});
const D = path => {
  const ref = doc(fs, path);
  return {
    id: ref.id,
    get: () => getDoc(ref).then(wDoc),
    set: d => wrap(setDoc(ref, d)),
    update: d => wrap(updateDoc(ref, d)),
    delete: () => wrap(deleteDoc(ref)),
    onSnapshot: (next, err) => onSnapshot(ref, s => next(wDoc(s)), e => err && err(mapErr(e)))
  };
};
const C = path => {
  const ref = collection(fs, path);
  return { ...Q(ref), add: d => wrap(addDoc(ref, d)), doc: id => D(path + '/' + id) };
};

let uid = null;
const ready = new Promise(r => { const off = onAuthStateChanged(auth, u => { uid = u?.uid || null; off(); r(); }); });

window.FB = {
  db: { collection: C, doc: D },
  uid: () => uid,
  // 이미 로그인한 기기면 심판 정보 돌려주기
  async restore() {
    await ready;
    if (!uid) return null;
    try { const s = await getDoc(doc(fs, 'members/' + uid)); return s.exists() ? s.data() : null; } catch { return null; }
  },
  // 이름 + PIN 로그인. 관리자 PIN이면 'admin', 심판 PIN이면 'judge', 틀리면 null
  async login(name, pin) {
    await ready;
    if (!auth.currentUser) await signInAnonymously(auth);
    uid = auth.currentUser.uid;
    const ref = doc(fs, 'members/' + uid);
    for (const role of ['admin', 'judge']) {
      try { await setDoc(ref, { name, pin, role, at: Date.now() }); return role; }
      catch (e) { if (e?.code !== 'permission-denied') throw e; }
    }
    return null;
  },
  // 참가 신청 (로그인 없이)
  async apply(d) {
    await ready;
    if (!auth.currentUser) { try { await signInAnonymously(auth); } catch (e) { throw { code: 'auth', message: e?.code || String(e) }; } }
    uid = auth.currentUser.uid;
    await wrap(addDoc(collection(fs, 'applications'), { ...d, status: 'new', at: Date.now() }));
  },
  // 첫 화면용 공개 정보: 신청 열림 여부, 대회명·날짜
  async publicInfo() {
    const out = { open: true, cert: {} };
    try { const s = await getDoc(doc(fs, 'state/apply')); if (s.exists()) out.open = s.data().open !== false; } catch {}
    try { const s = await getDoc(doc(fs, 'cert/settings')); if (s.exists()) out.cert = s.data(); } catch {}
    return out;
  },
  async logout() {
    try { if (uid) await deleteDoc(doc(fs, 'members/' + uid)); } catch {}
    await signOut(auth);
  }
};
dispatchEvent(new Event('fbready'));
