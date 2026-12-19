const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,HTML=path.join(__dirname,'index.html');
const srv=http.createServer((q,r)=>fs.readFile(HTML,(e,d)=>{if(e){r.writeHead(500);return r.end('index.html tidak ditemukan')}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}));
const wss=new WebSocketServer({server:srv});
const rooms=new Map();let nid=1,nroom=1;const mkCode=()=>{let c;do{c=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('')}while([...rooms.values()].some(r=>r.code===c));return c};
const send=(c,o)=>c.readyState==1&&c.send(JSON.stringify(o));
const lobby=()=>{const l=[...rooms.values()].map(r=>({id:r.id,name:r.name,n:r.m.size,started:r.started,code:r.code}));wss.clients.forEach(c=>{if(!c.room)send(c,{t:'rooms',rooms:l})})};
const plist=r=>{const l=[...r.m.values()].map(c=>({id:c.id,name:c.name,host:c===r.host}));r.m.forEach(c=>send(c,{t:'players',list:l}))};
function leave(c){const r=c.room;if(!r)return;c.room=null;r.m.delete(c.id);
 if(c===r.host){r.m.forEach(o=>{o.room=null;send(o,{t:'end'})});rooms.delete(r.id)}else plist(r);lobby()}
wss.on('connection',ws=>{ws.id=String(nid++);ws.name='Pemain '+ws.id;send(ws,{t:'hi',id:ws.id});lobby();
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}
  if(m.t=='create'&&!ws.room){const r={id:nroom++,name:ws.name,host:ws,m:new Map(),started:false,code:mkCode()};r.m.set(ws.id,ws);ws.room=r;rooms.set(r.id,r);send(ws,{t:'joined',host:true,code:r.code});plist(r);lobby()}
  else if(m.t=='join'&&!ws.room){const r=m.code?[...rooms.values()].find(x=>x.code===String(m.code).toUpperCase()):rooms.get(m.room);if(!r)return send(ws,{t:'err',msg:'Kode room tidak ditemukan'});if(r.started||r.m.size>=4)return send(ws,{t:'err',msg:'Room penuh atau sudah dimulai'});r.m.set(ws.id,ws);ws.room=r;send(ws,{t:'joined',host:false,code:r.code});plist(r);lobby()}
  else if(m.t=='leave')leave(ws);
  else if(ws.room){const r=ws.room;if(m.t=='start'){if(ws!==r.host)return;r.started=true;lobby()}m.from=ws.id;r.m.forEach(o=>{if(o!==ws&&(!m.to||m.to===o.id))send(o,m)})}});
 ws.on('close',()=>leave(ws))});
srv.listen(PORT,()=>console.log('Server jalan di port '+PORT));
