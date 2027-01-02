// runs the real shell functions against a fake engine
const fs=require('fs');const s=fs.readFileSync('src/shell.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw a;return s.slice(i,j)};
const heal=cut('var HEAL_BUSY','function signOut()');const store=cut("var TAB_IN","function mintPortalSession()");
const iv=cut("setInterval(function(){\n  try{\n    if(!STATE.user || psessLoad())","function sessSave(");
const T='a'.repeat(64);let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
async function run(name,answers,o){o=o||{};
 const mk=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}};
 const L=mk(),S=mk();const st={user:{email:'x@y',status:'approved'},session:T,idToken:null};const ev=[];let tick;
 const engineCall=()=>{const a=answers.length>1?answers.shift():answers[0];return a==='ok'?Promise.resolve({user:st.user}):Promise.reject(new Error(a))};
 const f=new Function('STATE','localStorage','sessionStorage','location','engineCall','setTimeout','setInterval','mintPortalSession','showReauth','show','$','sessClear','tokenMsLeft',store+heal+iv+'\nreturn {authSelfHeal,psessSave,psessLoad,noCreds};')(st,L,S,{reload:()=>ev.push('reload')},engineCall,(g)=>setImmediate(g),(g)=>{tick=g},()=>ev.push('mint'),()=>ev.push('reauth'),x=>ev.push(x),()=>({}),()=>{},()=>0);
 if(!o.gone)f.psessSave(o.newer||T,st.user); if(o.out)L.setItem('m98m:out',Date.now()+5);
 if(o.tick)tick();else f.authSelfHeal(); await new Promise(r=>setTimeout(r,60)); return{st,ev,kept:!!f.psessLoad(),no:f.noCreds()};}
(async()=>{let r;
 r=await run('role',['ok']);ok(r.kept&&!r.ev.length,'a page refusal keeps the sign-in');
 r=await run('blip',['auth','ok']);ok(r.kept&&!r.ev.length,'one false refusal keeps the sign-in');
 r=await run('db',['request failed']);ok(r.kept&&!r.ev.length,'an overloaded database keeps the sign-in');
 r=await run('dead',['auth']);ok(!r.kept&&r.ev[0]==='reload','a truly ended sign-in goes to the login screen');
 r=await run('newer',['auth'],{newer:'b'.repeat(64)});ok(r.kept,'a newer sign-in from another tab is not wiped');
 r=await run('restore',['ok'],{gone:1,tick:1});ok(r.kept&&r.st.session===T,'a tab whose stored copy vanished puts it back');
 r=await run('gone dead',['auth'],{gone:1,tick:1});ok(r.ev[0]==='reauth'&&r.no,'vanished and dead: asks to sign in, sends nothing');
 r=await run('out',['ok'],{gone:1,tick:1,out:1});ok(!r.kept&&r.ev[0]==='loginScreen'&&!r.st.user,'signed out in another tab: this one follows');
 process.exit(fails?1:0)})();
