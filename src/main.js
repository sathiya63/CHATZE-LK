import Peer from "peerjs";
import "./style.css";

const root = document.querySelector("#app");
const savedId = localStorage.getItem("chatze-peer-id") || "";
root.innerHTML = `
<div class="shell">
  <header><div class="brandmark">C<span>+</span></div><div><div class="brand">CHATZE <b>LK</b></div><small>PRIVATE PEER CHAT</small></div><span class="status" id="status">OFFLINE</span></header>
  <main>
    <section class="hero"><div class="eyebrow">NO MESSAGE DATABASE</div><h1>Your words.<br><em>Your secret.</em></h1><p>Direct peer chat with encrypted messages.</p></section>
    <section class="panel">
      <label>YOUR CHAT ID</label><div class="idrow"><code id="myid">Starting…</code><button id="copyid" class="ghost">COPY</button></div>
      <label for="friend">FRIEND'S CHAT ID</label><input id="friend" placeholder="Paste your friend's ID" autocomplete="off">
      <label for="secret">SHARED SECRET CODE</label><input id="secret" type="password" placeholder="Both people enter the same code">
      <button id="connect" class="primary">CONNECT SECURELY <span>↗</span></button>
      <div class="hint" id="hint">Share your Chat ID with a friend. Both devices need internet.</div>
    </section>
    <section class="chatpanel">
      <div class="chathead"><div><b>MESSAGES</b><small id="peerlabel">Not connected</small></div><button id="clear" class="ghost">CLEAR</button></div>
      <div id="messages" class="messages"><div class="empty">Your private conversation will appear here.</div></div>
      <div class="composer"><input id="message" placeholder="Write a message…" disabled><button id="send" disabled aria-label="Send">➤</button></div>
    </section>
    <div class="notice">Messages are encrypted in the app before sending. Keep your shared secret private. Chat history stays on this device only.</div>
  </main>
  <footer>CHATZE LK <span>•</span> BUILT FOR PRIVATE CONNECTIONS</footer>
</div>`;

const $ = id => document.getElementById(id);
let peer, connection, aesKey;
const historyKey = "chatze-history";
function setStatus(text, good=false){ $("status").textContent=text; $("status").className="status"+(good?" online":""); }
function show(text, mine=false){ const empty=$("messages").querySelector(".empty"); if(empty) empty.remove(); const el=document.createElement("div"); el.className="bubble"+(mine?" mine":""); el.textContent=text; $("messages").append(el); $("messages").scrollTop=$("messages").scrollHeight; }
function restore(){ try{const items=JSON.parse(localStorage.getItem(historyKey)||"[]");items.slice(-80).forEach(m=>show(m.text,m.mine));}catch{} }
function save(text,mine){try{const items=JSON.parse(localStorage.getItem(historyKey)||"[]");items.push({text,mine});localStorage.setItem(historyKey,JSON.stringify(items.slice(-80)));}catch{}}
async function deriveKey(secret){const enc=new TextEncoder();const material=await crypto.subtle.importKey("raw",enc.encode(secret),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt:enc.encode("CHATZE-LK-v1-shared-salt"),iterations:180000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
async function encrypt(text){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},aesKey,new TextEncoder().encode(text));return JSON.stringify({iv:Array.from(iv),data:Array.from(new Uint8Array(data))});}
async function decrypt(packet){const p=JSON.parse(packet);const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(p.iv)},aesKey,new Uint8Array(p.data));return new TextDecoder().decode(plain);}
function enableChat(){ $("message").disabled=false;$("send").disabled=false;$("peerlabel").textContent="Connected • encrypted";setStatus("CONNECTED",true);$("hint").textContent="Secure peer connection established."; }
function attach(conn){connection=conn;conn.on("open",enableChat);conn.on("data",async packet=>{try{const msg=await decrypt(packet);show(msg);save(msg,false);}catch{$("hint").textContent="Could not decrypt. Check that both users entered the same secret code.";}});conn.on("close",()=>{setStatus("OFFLINE");$("peerlabel").textContent="Disconnected";$("message").disabled=true;$("send").disabled=true;});conn.on("error",e=>{$("hint").textContent="Connection error: "+e.type;});}
peer = new Peer(savedId || undefined);
peer.on("open",id=>{localStorage.setItem("chatze-peer-id",id);$("myid").textContent=id;setStatus("ONLINE",true);});
peer.on("connection",conn=>{if(!$("secret").value){conn.close();$("hint").textContent="Enter your shared secret code before accepting a chat.";return;} deriveKey($("secret").value).then(k=>{aesKey=k;attach(conn);});});
peer.on("error",e=>{setStatus("ERROR");$("hint").textContent="Network/peer error: "+e.type+". Check internet and try again.";});
$("copyid").onclick=async()=>{try{await navigator.clipboard.writeText($("myid").textContent);$("copyid").textContent="COPIED";setTimeout(()=>$("copyid").textContent="COPY",1400);}catch{$("hint").textContent="Select and copy your Chat ID manually.";}}
$("connect").onclick=async()=>{const id=$("friend").value.trim(),secret=$("secret").value;if(!id||!secret){$("hint").textContent="Enter your friend's Chat ID and a shared secret code.";return;}if(id===$("myid").textContent){$("hint").textContent="You cannot connect to your own ID.";return;}try{aesKey=await deriveKey(secret);$("hint").textContent="Connecting…";attach(peer.connect(id,{reliable:true}));}catch{$("hint").textContent="Could not start connection.";}}
async function send(){const value=$("message").value.trim();if(!value||!connection||!connection.open)return;try{connection.send(await encrypt(value));show(value,true);save(value,true);$("message").value="";}catch{$("hint").textContent="Message could not be sent.";}}
$("send").onclick=send;$("message").addEventListener("keydown",e=>{if(e.key==="Enter")send();});
$("clear").onclick=()=>{localStorage.removeItem(historyKey);$("messages").innerHTML='<div class="empty">Your private conversation will appear here.</div>';};
restore();
