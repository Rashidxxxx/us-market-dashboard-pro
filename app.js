const API_KEY = window.APP_CONFIG.FINNHUB_API_KEY;
const sectors = window.SECTORS;
let activeSector = window.APP_CONFIG.DEFAULT_SECTOR || "Watchlist";
let quotes = {};
let selected = sectors[activeSector][0];
const $ = id => document.getElementById(id);
const fmt = n => n == null || isNaN(n) ? "--" : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const cls = n => Number(n) >= 0 ? "up" : "down";
const icon = s => ({AAPL:"",MSFT:"▦",NVDA:"▰",AMD:"▰",ARM:"arm",META:"∞",AMZN:"a",GOOGL:"G",TSLA:"T",AVGO:"●",PLTR:"○",TSM:"◎",SPY:"500",QQQ:"N",DIA:"DJI",IWM:"RUT",VIXY:"VIX",UUP:"DXY",GLD:"◎",USO:"◈"})[s] || s.slice(0,2);
const companyName = s => ({NVDA:"NVIDIA Corporation",AMD:"Advanced Micro Devices",ARM:"Arm Holdings",MSFT:"Microsoft Corporation",META:"Meta Platforms",AAPL:"Apple Inc.",TSLA:"Tesla, Inc.",AMZN:"Amazon.com",GOOGL:"Alphabet Inc.",AVGO:"Broadcom Inc.",PLTR:"Palantir Technologies",TSM:"Taiwan Semiconductor",SPY:"S&P 500 ETF",QQQ:"NASDAQ 100 ETF",DIA:"Dow Jones ETF",IWM:"Russell 2000 ETF",VIXY:"VIX Futures ETF",UUP:"US Dollar Index ETF",GLD:"Gold ETF",USO:"Oil ETF"})[s] || s;
async function getJSON(url){ const r = await fetch(url); if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }
async function quote(symbol){ try{ quotes[symbol] = await getJSON(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${API_KEY}`); }catch(e){ quotes[symbol] = {c:null, dp:0, d:0, h:null, l:null}; } }
async function loadSector(){
  const list = sectors[activeSector];
  await Promise.all(list.map(quote));
  renderStocks(); renderTicker(); renderHeatmap(); renderTop(); renderTable(); selectStock(selected || list[0], false);
  $("lastUpdate").textContent = new Intl.DateTimeFormat('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date());
}
function renderTabs(){
  $("tabs").innerHTML = Object.keys(sectors).map(s => `<button class="${s===activeSector?'active':''}" data-sector="${s}">${s}</button>`).join("");
  $("heatSelect").innerHTML = Object.keys(sectors).map(s => `<option ${s===activeSector?'selected':''}>${s}</option>`).join("");
  document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => switchSector(b.dataset.sector));
  $("heatSelect").onchange = e => switchSector(e.target.value);
}
function switchSector(s){ activeSector = s; selected = sectors[s][0]; renderTabs(); loadSector(); renderChart(selected); }
function renderStocks(){
  const q = $("search").value.toLowerCase();
  const list = sectors[activeSector].filter(s => (s + companyName(s)).toLowerCase().includes(q));
  $("watchCount").textContent = list.length;
  $("stockList").innerHTML = list.map(s => {
    const x = quotes[s] || {}; const p = x.dp ?? 0;
    return `<div class="stock ${s===selected?'active':''}" onclick="selectStock('${s}')"><div class="logo">${icon(s)}</div><div><div class="sym">${s}</div><div class="name">${companyName(s)}</div></div><div class="price">$${fmt(x.c)}</div><div class="chg ${cls(p)}">${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</div></div>`;
  }).join("");
}
function selectStock(symbol, updateChart = true){
  selected = symbol; const x = quotes[symbol] || {}; const p = x.dp || 0;
  $("selectedName").innerHTML = `${symbol} – ${companyName(symbol)} <span class="star">★</span>`;
  $("selectedMeta").innerHTML = `NASDAQ: ${symbol} &nbsp; $${fmt(x.c)} &nbsp; <span class="${cls(p)}">${p>=0?'▲':'▼'} ${fmt(Math.abs(x.d||0))} (${fmt(Math.abs(p))}%)</span>`;
  renderStocks(); if(updateChart) renderChart(symbol);
}
function renderChart(symbol){
  $("tradingviewChart").innerHTML = `<iframe title="${symbol}" src="https://s.tradingview.com/widgetembed/?symbol=NASDAQ:${symbol}&interval=15&theme=dark&style=1&hide_top_toolbar=1&hide_legend=1&saveimage=0" style="width:100%;height:100%;border:0"></iframe>`;
}
function renderTop(){
  const arr = sectors[activeSector].map(s => [s, quotes[s]?.dp ?? 0, quotes[s]?.c]).sort((a,b)=>b[1]-a[1]);
  $("gainers").innerHTML = arr.slice(0,5).map(([s,p,c]) => `<div class="mini-item"><div class="logo">${icon(s)}</div><div><b>${s}</b><div class="name">${companyName(s)}</div></div><div class="up">▲ ${fmt(p)}%<br><span class="name">$${fmt(c)}</span></div></div>`).join("");
  $("losers").innerHTML = arr.slice(-5).reverse().map(([s,p,c]) => `<div class="mini-item"><div class="logo">${icon(s)}</div><div><b>${s}</b><div class="name">${companyName(s)}</div></div><div class="down">▼ ${fmt(Math.abs(p))}%<br><span class="name">$${fmt(c)}</span></div></div>`).join("");
}
function renderHeatmap(){
  const arr = sectors[activeSector].map(s => [s, quotes[s]?.dp ?? 0]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  $("heatSubtitle").textContent = `${activeSector} performance`;
  $("heatmap").innerHTML = arr.slice(0,20).map(([s,p],i) => `<div onclick="selectStock('${s}')" class="heat ${cls(p)} ${i<2?'big':''}"><b>${s}</b><small>${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</small></div>`).join("");
}
function renderTable(){
  $("marketTable").innerHTML = sectors[activeSector].slice(0,12).map((s,i)=>{ const x=quotes[s]||{}; const p=x.dp||0; return `<tr onclick="selectStock('${s}')"><td>${i+1}</td><td><b>${s}</b></td><td>${companyName(s)}</td><td>$${fmt(x.c)}</td><td class="${cls(x.d||0)}">${(x.d||0)>=0?'▲':'▼'} ${fmt(Math.abs(x.d||0))}</td><td class="${cls(p)}">${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</td><td>$${fmt(x.h)}</td><td>$${fmt(x.l)}</td><td>${activeSector}</td><td class="star">★</td></tr>`; }).join("");
}
function renderTicker(){
  $("ticker").innerHTML = sectors[activeSector].map(s => { const p=quotes[s]?.dp ?? 0; return `<span class="${cls(p)}">${s} ${p>=0?'▲':'▼'} ${fmt(Math.abs(p))}%</span>`; }).join("");
}
function renderMacro(){
  const items = ["SPY","QQQ","DIA","IWM","VIXY","UUP","GLD","USO","BTC-USD","ETH-USD"];
  $("macroRow").innerHTML = items.map(s => `<div class="macro-card"><b>${s}</b><strong id="mprice-${s.replace(/[^a-z0-9]/gi,'')}">--</strong><span id="m-${s.replace(/[^a-z0-9]/gi,'')}">--</span></div>`).join("");
  items.forEach(async s => { await quote(s); const x=quotes[s]||{}; const id=s.replace(/[^a-z0-9]/gi,''); $(`mprice-${id}`).textContent = fmt(x.c); $(`m-${id}`).innerHTML = `<span class="${cls(x.dp||0)}">${(x.dp||0)>=0?'▲':'▼'} ${fmt(Math.abs(x.dp||0))}%</span>`; });
}
function nextMarketText(open, ny){
  const target = new Date(ny); target.setSeconds(0,0); if(open){target.setHours(16,0,0,0); return ['Market Open', 'Closes in ' + diffText(target-ny)];}
  target.setHours(9,30,0,0); if(ny > target) target.setDate(target.getDate()+1); while(target.getDay()===0 || target.getDay()===6) target.setDate(target.getDate()+1); return ['Market Closed', 'Opens in ' + diffText(target-ny)];
}
function diffText(ms){ ms=Math.max(0,ms); const h=Math.floor(ms/36e5), m=Math.floor(ms%36e5/6e4), s=Math.floor(ms%6e4/1e3); return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }
function clocks(){
  const now = new Date();
  $("nyTime").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(now);
  $("ksaTime").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(now);
  $("nyDate").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'2-digit'}).format(now);
  $("ksaDate").textContent = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Riyadh',month:'short',day:'2-digit'}).format(now);
  const ny = new Date(now.toLocaleString('en-US',{timeZone:'America/New_York'})); const day=ny.getDay(); const mins=ny.getHours()*60+ny.getMinutes();
  const open = day>=1 && day<=5 && mins>=570 && mins<960; const [t,d]=nextMarketText(open,ny);
  $("marketStatus").textContent=t; $("bottomStatus").textContent=t; $("marketCountdown").textContent=d; $("marketDot").style.color=open?'var(--green)':'var(--red)';
}
$("search").oninput = () => { renderStocks(); renderTable(); };
$("refreshBtn").onclick = loadSector;
renderTabs(); renderMacro(); clocks(); setInterval(clocks,1000); renderChart(selected); loadSector(); setInterval(()=>{renderMacro();loadSector();}, window.APP_CONFIG.REFRESH_SECONDS*1000);
