const VERSION = "0.1.0";
const MAX_SOURCES = 20;
const CACHE_SECONDS = 90;

const reply = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" }
});
const page = () => {
  const body = [
    "<!doctype html><html lang=\"es\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
    "<title>JLO MAX</title><style>body{background:#070b12;color:#eef7ff;font:16px system-ui;max-width:720px;margin:30px auto;padding:20px}h1{color:#55c8ff}.src{background:#111b27;border:1px solid #29445c;border-radius:12px;padding:14px;margin:12px 0}input{box-sizing:border-box;width:100%;padding:12px;margin:6px 0 12px;background:#07111b;color:white;border:1px solid #34506a;border-radius:8px}button{padding:13px 18px;border:0;border-radius:9px;background:#149bd8;color:#00101a;font-weight:bold;margin:8px 5px 8px 0}.muted{color:#9fb4c8}#result{display:none;background:#10283a;padding:15px;border-radius:12px;overflow-wrap:anywhere}</style>",
    "<body><h1>JLO MAX</h1><h2>Conecta tus fuentes</h2><p class=\"muted\">Agrega hasta 20 listas M3U propias o autorizadas y su guía XMLTV opcional.</p>",
    "<div id=\"sources\"><div class=\"src\"><label>Nombre</label><input name=\"name\" placeholder=\"Mi lista latino\"><label>URL M3U</label><input name=\"url\" type=\"url\" placeholder=\"https://...m3u\"><label>URL XMLTV (opcional)</label><input name=\"epg\" type=\"url\" placeholder=\"https://...xml\"></div></div>",
    "<button id=\"add\">+ Agregar lista</button><button id=\"save\">Guardar y generar instalación</button><p id=\"msg\"></p><div id=\"result\"><h3>JLO MAX está listo para instalar</h3><a id=\"install\" style=\"color:#65d5ff\"></a><p>Manifiesto HTTPS:</p><code id=\"manifest\"></code></div>",
    "<p class=\"muted\">Las URL se guardan en Cloudflare KV. El enlace de instalación contiene una llave privada: no lo compartas. JLO MAX solo organiza fuentes que tienes derecho a utilizar.</p>",
    "<script>const box=document.getElementById('sources');document.getElementById('add').onclick=()=>{if(box.children.length>=20)return;const x=box.children[0].cloneNode(true);x.querySelectorAll('input').forEach(i=>i.value='');box.appendChild(x)};",
    "document.getElementById('save').onclick=async()=>{const sources=[...box.children].map(x=>({name:x.querySelector('[name=name]').value,url:x.querySelector('[name=url]').value,epg:x.querySelector('[name=epg]').value})).filter(x=>x.url.trim());const msg=document.getElementById('msg');msg.textContent='Guardando...';try{const r=await fetch('/api/config',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sources})});const d=await r.json();if(!r.ok)throw Error(d.error||'Error');const a=document.getElementById('install');a.href=d.install;a.textContent=d.install;document.getElementById('manifest').textContent=d.manifest;document.getElementById('result').style.display='block';msg.textContent='Configuración guardada.'}catch(e){msg.textContent=e.message}};</script></body></html>"
  ];
  return new Response(body.join(""), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
};
function safeUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    const h = u.hostname.toLowerCase();
    if (!["http:", "https:"].includes(u.protocol) || h === "localhost" || h.endsWith(".local") ||
      h === "169.254.169.254" || /^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(h)) return null;
    return u.toString();
  } catch (_) { return null; }
}
function attrs(s) {
  const out = {}, re = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
  let m; while ((m = re.exec(s)) !== null) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return out;
}
function commaAt(s) {
  let q = ""; for (let i=0;i<s.length;i++) { const c=s[i]; if(q){if(c===q)q="";}else if(c==="\""||c==="'")q=c;else if(c===",")return i; } return -1;
}
function parseM3U(input) {
  const s=String(input||"").replace(/^\uFEFF/,""); if(!s.trim().startsWith("#EXTM3U"))throw Error("M3U inválida");
  const out=[]; let p=null;
  for(const raw of s.split(/\r?\n/)){const line=raw.trim();if(!line)continue;
    if(line.startsWith("#EXTINF:")){const c=commaAt(line),head=c<0?line:line.slice(0,c),a=attrs(head);p={name:c<0?(a["tvg-name"]||""):line.slice(c+1).trim(),tvgId:a["tvg-id"]||"",logo:a["tvg-logo"]||"",group:a["group-title"]||""};}
    else if(!line.startsWith("#")&&p){const u=safeUrl(line);if(u)out.push({...p,url:u});p=null;if(out.length>=12000)break;}
  } return out;
}
function episode(name) {
  const s=String(name||"").replace(/\.[a-z0-9]{2,5}$/i,"").trim();
  const patterns=[/^(.*?)\s*[._ -]*S(\d{1,2})[ ._-]*E(\d{1,3})\b/i,/^(.*?)\s*[._ -]*(\d{1,2})x(\d{1,3})\b/i,/^(.*?)\s*Temporada\s*(\d{1,2}).*?Episodio\s*(\d{1,3})/i];
  for(const re of patterns){const m=s.match(re);if(m)return{title:m[1].replace(/[._-]+/g," ").trim(),season:+m[2],episode:+m[3]};}return null;
}
function classify(e) {
  const g=(e.group||"").toLowerCase(), ep=episode(e.name);
  const ext=(()=>{try{return new URL(e.url).pathname.split(".").pop().toLowerCase()}catch(_){return""}})();
  if(ep||/series|temporada|episodio|tv shows|anime/.test(g))return{kind:"series",ep};
  if(/pel[ií]culas?|movies?|films?|cine|vod/.test(g)||(["mp4","mkv","avi","mov","m4v","webm"].includes(ext)&&!/live|canal|deporte/.test(g)))return{kind:"movie"};
  return{kind:"tv"};
}
function id(kind,s,i){return "jlo:"+kind+":"+s+":"+i;}
function parseId(v){const m=String(v||"").match(/^jlo:(movie|episode|tv):(\d+):(\d+)$/);return m?{kind:m[1],source:+m[2],index:+m[3]}:null;}
function groups(all) {
  const map=new Map();for(const e of all.filter(x=>x.kind==="series"&&x.ep)){const k=e.source+":"+e.ep.title.toLowerCase();if(!map.has(k))map.set(k,[]);map.get(k).push(e);}
  return [...map.entries()].map(([key,eps])=>({key,eps,title:eps[0].ep.title}));
}
function xmlDecode(s){return String(s||"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'");}
function xmlTime(s){const m=String(s||"").match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?\s*([+-]\d{4}|Z)?/);if(!m)return 0;const z=m[7]&&m[7]!=="Z"?m[7].slice(0,3)+":"+m[7].slice(3):"Z";return Date.parse(m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+(m[6]||"00")+z)||0;}
function xmlAttr(tag,k){const m=tag.match(new RegExp("\\\\b"+k+"=[\\"']([^\\"']*)[\\"']","i"));return m?xmlDecode(m[1]):"";}
function xmlTag(b,k){const m=b.match(new RegExp("<"+k+"(?:\\\\s[^>]*)?>([\\\\s\\\\S]*?)</"+k+">","i"));return m?xmlDecode(m[1].replace(/<[^>]+>/g,"").trim()):"";}
function parseEpg(xml,tvgId,from,to){const out=[],re=/<programme\b[^>]*>[\s\S]*?<\/programme>/gi;let m;while((m=re.exec(xml))&&out.length<250){const b=m[0],tag=b.slice(0,b.indexOf(">")+1),start=xmlTime(xmlAttr(tag,"start")),end=xmlTime(xmlAttr(tag,"stop"));if(xmlAttr(tag,"channel")!==tvgId||!start||!end||end<=from||start>=to)continue;const title=xmlTag(b,"title");if(title)out.push({title,start,end,description:xmlTag(b,"desc")});}return out.sort((a,b)=>a.start-b.start);}
async function config(env,t){const v=await env.JLO_CONFIGS.get("cfg:"+t);if(!v)return null;try{return JSON.parse(v)}catch(_){return null}}
async function load(env,t,cfg){const key="catalog:"+t,old=await env.JLO_CONFIGS.get(key);if(old){try{return JSON.parse(old)}catch(_){}}const sources=await Promise.all(cfg.sources.map(async(s,i)=>{try{const r=await fetch(s.url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP "+r.status);const text=await r.text();if(text.length>8000000)throw Error("Lista demasiado grande");return{source:s,index:i,entries:parseM3U(text)}}catch(_){return{source:s,index:i,entries:[]}}}));const all=[];for(const s of sources)s.entries.forEach((e,index)=>{const c=classify(e);if(c.kind==="series"&&!c.ep)return;all.push({...e,source:s.index,index,kind:c.kind,ep:c.ep||null})});const v={sources,all};await env.JLO_CONFIGS.put(key,JSON.stringify(v),{expirationTtl:CACHE_SECONDS});return v;}
function tokenRoute(path){const m=path.match(/^\/([a-f0-9-]{36})\/(.*)$/i);return m?{token:m[1],rest:m[2]}:null;}
async function handle(req,env){
  const u=new URL(req.url);
  if(u.pathname==="/"||u.pathname==="/configure")return page();
  if(u.pathname==="/api/config"&&req.method==="POST"){let b;try{b=await req.json()}catch(_){return reply({error:"JSON inválido"},400)}const raw=Array.isArray(b.sources)?b.sources.slice(0,MAX_SOURCES):[];const sources=[];for(const s of raw){const url=safeUrl(s.url),epg=s.epg?safeUrl(s.epg):"";if(!url)return reply({error:"URL M3U HTTP/HTTPS pública no válida"},400);if(s.epg&&!epg)return reply({error:"URL XMLTV no válida"},400);sources.push({name:String(s.name||"Mi lista").slice(0,80),url,epg:epg||""})}if(!sources.length)return reply({error:"Agrega al menos una lista M3U"},400);const t=crypto.randomUUID();await env.JLO_CONFIGS.put("cfg:"+t,JSON.stringify({sources}),{expirationTtl:31536000});return reply({manifest:u.origin+"/"+t+"/manifest.json",install:"stremio://"+u.host+"/"+t+"/manifest.json"});}
  const r=tokenRoute(u.pathname);if(!r)return reply({error:"JLO MAX Stremio "+VERSION,configure:u.origin+"/configure"});
  const cfg=await config(env,r.token);if(!cfg)return reply({error:"Configuración no encontrada o vencida"},404);
  if(r.rest==="manifest.json"){const epg=cfg.sources.some(s=>s.epg);return reply({id:"com.jlomax.stremio."+r.token.slice(0,8),version:VERSION,name:"JLO MAX",description:"Películas, series, televisión en vivo y deportes desde tus fuentes.",resources:["catalog","meta","stream"],types:["movie","series","tv"],catalogs:[{type:"movie",id:"movies",name:"JLO MAX · Películas",extra:[{name:"search",isRequired:false}]},{type:"series",id:"series",name:"JLO MAX · Series",extra:[{name:"search",isRequired:false}]},{type:"tv",id:"channels",name:"JLO MAX · En vivo",extra:[{name:"search",isRequired:false},{name:"date",isRequired:false}]},{type:"tv",id:"sports",name:"JLO MAX · Deportes",extra:[{name:"search",isRequired:false},{name:"date",isRequired:false}]}],behaviorHints:epg?{epgProvider:true}:{}});}
  const data=await load(env,r.token,cfg),p=r.rest.split("/"),resource=p[0],type=p[1],tail=p.slice(2).join("/");
  if(resource==="catalog"){const m=tail.match(/^([^/]+?)(?:\/(.*))?\.json$/),cid=m?m[1]:"",x=new URLSearchParams((m&&m[2])||""),q=(x.get("search")||u.searchParams.get("search")||"").toLowerCase();let entries=data.all;
    if(cid==="movies")entries=entries.filter(e=>e.kind==="movie");else if(cid==="series")entries=entries.filter(e=>e.kind==="series");else if(cid==="channels")entries=entries.filter(e=>e.kind==="tv");else if(cid==="sports")entries=entries.filter(e=>e.kind==="tv"&&/sport|deport|futbol|football|fútbol|formula|f1|carrera/i.test((e.name||"")+" "+e.group));else return reply({metas:[]});
    if(q)entries=entries.filter(e=>((e.name||"")+" "+e.group).toLowerCase().includes(q));
    if(type==="tv"&&x.has("date")&&cfg.sources.some(s=>s.epg)){const d=new Date(x.get("date")+"T00:00:00Z"),from=d.getTime(),to=from+86400000,metasDetailed=[];const epgDocs=await Promise.all(cfg.sources.map(async s=>{if(!s.epg)return "";try{const rr=await fetch(s.epg,{signal:AbortSignal.timeout(10000)});return rr.ok?await rr.text():""}catch(_){return ""}}));for(const e of entries.slice(0,150)){const xml=epgDocs[e.source],programs=xml&&e.tvgId?parseEpg(xml,e.tvgId,from,to):[];metasDetailed.push({id:id("tv",e.source,e.index),type:"tv",name:e.name,...(e.logo?{poster:e.logo}:{}),posterShape:"square",behaviorHints:{isLive:true,hasScheduledVideos:programs.length>0},videos:programs.map((v,i)=>({id:id("tv",e.source,e.index)+":program:"+i,title:v.title,overview:v.description,startTime:v.start,endTime:v.end}))})}return reply({metasDetailed});}
    if(cid==="series")return reply({metas:groups(entries).slice(0,100).map(g=>({id:"jlo:series:"+encodeURIComponent(g.key),type:"series",name:g.title,...(g.eps[0].logo?{poster:g.eps[0].logo}:{})}))});
    return reply({metas:entries.slice(0,100).map(e=>({id:id(e.kind==="tv"?"tv":"movie",e.source,e.index),type:e.kind==="tv"?"tv":"movie",name:e.name,...(e.logo?{poster:e.logo}:{}),...(e.kind==="tv"?{posterShape:"square",behaviorHints:{isLive:true}}:{})}))});
  }
  if(resource==="meta"){const item=decodeURIComponent(tail.replace(/\.json$/,""));if(item.startsWith("jlo:series:")){const k=item.slice(11),g=groups(data.all).find(x=>encodeURIComponent(x.key)===k||x.key===k);if(!g)return reply({meta:null});return reply({meta:{id:item,type:"series",name:g.title,...(g.eps[0].logo?{poster:g.eps[0].logo}:{}),videos:g.eps.map(e=>({id:id("episode",e.source,e.index),title:"T"+String(e.ep.season).padStart(2,"0")+"E"+String(e.ep.episode).padStart(2,"0"),season:e.ep.season,episode:e.ep.episode}))}})}const z=parseId(item);if(!z)return reply({meta:null});const e=data.all.find(x=>x.source===z.source&&x.index===z.index);return reply({meta:e?{id:item,type:z.kind==="tv"?"tv":"movie",name:e.name,...(e.logo?{poster:e.logo}:{}),...(z.kind==="tv"?{posterShape:"square",behaviorHints:{isLive:true}}:{})}:null});}
  if(resource==="stream"){const z=parseId(decodeURIComponent(tail.replace(/\.json$/,"")));if(!z)return reply({streams:[]});const e=data.all.find(x=>x.source===z.source&&x.index===z.index);return reply({streams:e?[{url:e.url,title:"JLO MAX · "+e.name}]:[]});}
  return reply({error:"Ruta no soportada"},404);
}
export default {async fetch(req,env){try{if(req.method==="OPTIONS")return new Response(null,{headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type"}});return await handle(req,env)}catch(e){return reply({error:"Error interno JLO MAX",detail:String(e.message||e)},500)}}};
