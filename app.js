const API_KEY = window.APP_CONFIG.FINNHUB_API_KEY;
const sectors = window.SECTORS;
let activeSector = window.APP_CONFIG.DEFAULT_SECTOR || "Watchlist";
let quotes = {};
let selected = sectors[activeSector][0];

const $ = (id)=>document.getElementById(id);
const fmt = (n)=> n==null || isNaN(n) ? "--" : Number(n).toLocaleString("en-US", {maximumFractionDigits:2});
const cls = (n)=> Number(n)>=0 ? "up" : "down";

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
async function quote(symbol){
  try { quotes[symbol] = await getJSON(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${API_KEY}`); }
  catch(e){ quotes[symbol] = {c:null, dp:null, d:null}; }
}
async function loadSector(){
  const list = sectors[activeSector];
  await Promise.all(list.map(quote));
  renderStocks(); renderTicker(); renderHeatmap(); renderTop(); selectStock(selected || list[0], false);
}
function renderTabs(){
  $("tabs").innerHTML = Object.keys(sectors).map(s=>`<button class="${s===activeSector?'active':''}" data-sector="${s}">${s}</button>`).join("");
  document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{activeSector=b.dataset.sector; selected=sectors[activeSector][0]; renderTabs(); loadSector();});
}
function renderStocks(){
  const q = $("search").value.toLowerCase();
  $("stockList").innerHTML = sectors[activeSector].filter(s=>s.toLowerCase().includes(q)).map(s=>{
    const x=quotes[s]||{}; const change=x.dp ?? 0;
    return `<div class="stock" onclick="selectStock('${s}')"><div><div class="sym">${s}</div><div class="name">${companyName(s)}</div></div><div><div class="price">$${fmt(x.c)}</div><div class="chg ${cls(change)}">${change>=0?'▲':'▼'} ${fmt(Math.abs(change))}%</div></div></div>`;
  }).join("");
}
function selectStock(symbol, updateChart=true){
  selected=symbol; const x=quotes[symbol]||{};
  $("selectedName").textContent = `${symbol} · ${companyName(symbol)}`;
  $("selectedMeta").innerHTML = `$${fmt(x.c)} <span class="${cls(x.dp||0)}">${(x.dp||0)>=0?'▲':'▼'} ${fmt(Math.abs(x.dp||0))}%</span> · High $${fmt(x.h)} · Low $${fmt(x.l)}`;
  if(updateChart) renderChart(symbol);
  loadNews(symbol);
}
function renderChart(symbol){
  $("tradingviewChart").innerHTML = `<iframe src="https://s.tradingview.com/widgetembed/?symbol=NASDAQ:${symbol}&interval=15&theme=dark&style=1&hide_top_toolbar=1&hide_legend=1&saveimage=0" style="width:100%;height:100%;border:0"></iframe>`;
}
async function loadNews(symbol){
  try{
    const now = new Date(); const from = new Date(now.getTime()-7*864e5).toISOString().slice(0,10); const to = now.toISOString().slice(0,10);
    const news = await getJSON(`https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${from}&to=${to}&token=${API_KEY}`);
    $("newsList").innerHTML = news.slice(0,10).map(n=>`<div class="news-item"><a href="${n.url}" target="_blank">${n.headline}</a><p>${new Date(n.datetime*1000).toLocaleDateString()}</p></div>`).join("") || "No news.";
  }catch(e){ $("newsList").innerHTML = "News unavailable."; }
}
function renderTop(){
  const arr = sectors[activeSector].map(s=>[s, quotes[s]?.dp ?? 0]).sort((a,b)=>b[1]-a[1]);
  $("gainers").innerHTML = arr.slice(0,5).map(([s,p])=>`<p>${s} <span class="up">▲ ${fmt(p)}%</span></p>`).join("");
  $("losers").innerHTML = arr.slice(-5).reverse().map(([s,p])=>`<p>${s} <span class="down">▼ ${fmt(Math.abs(p))}%</span></p>`).join("");
}
function renderHeatmap(){
  $("heatmap").innerHTML = sectors[activeSector].map(s=>{const p=quotes[s]?.dp ?? 0; return `<span class="heat ${cls(p)}">${s} ${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</span>`}).join("");
}
function renderTicker(){
  $("ticker").innerHTML = `<div class="ticker-inner">${sectors[activeSector].map(s=>{const p=quotes[s]?.dp ?? 0; return `<span class="${cls(p)}">${s} ${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</span>`}).join("")}</div>`;
}
function renderMacro(){
  const items = ["SPY","QQQ","DIA","IWM","VIXY","UUP","GLD","USO","BTC-USD","ETH-USD"];
  $("macroRow").innerHTML = items.map(s=>`<div class="macro-card"><b>${s}</b><span id="m-${s.replace(/[^a-z0-9]/gi,'')}">--</span></div>`).join("");
  items.forEach(async s=>{ await quote(s); const x=quotes[s]||{}; const id=`m-${s.replace(/[^a-z0-9]/gi,'')}`; $(id).innerHTML = `<span class="${cls(x.dp||0)}">${fmt(x.dp)}%</span>`; });
}
function clocks(){
  $("nyTime").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit'}).format(new Date());
  $("ksaTime").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'}).format(new Date());
  const ny = new Date(new Date().toLocaleString('en-US',{timeZone:'America/New_York'})); const day=ny.getDay(); const mins=ny.getHours()*60+ny.getMinutes();
  const open = day>=1 && day<=5 && mins>=570 && mins<960;
  $("marketStatus").textContent = open ? "US Market Open" : "US Market Closed / Pre-Market";
}
function companyName(s){ return ({NVDA:"NVIDIA",AMD:"Advanced Micro Devices",ARM:"Arm Holdings",MSFT:"Microsoft",META:"Meta Platforms",AAPL:"Apple",TSLA:"Tesla",AMZN:"Amazon",GOOGL:"Alphabet",AVGO:"Broadcom",PLTR:"Palantir",TSM:"TSMC"})[s] || s; }
$("search").oninput = renderStocks;
$("refreshBtn").onclick = loadSector;
renderTabs(); renderMacro(); clocks(); setInterval(clocks,1000); renderChart(selected); loadSector(); setInterval(loadSector, window.APP_CONFIG.REFRESH_SECONDS*1000);
