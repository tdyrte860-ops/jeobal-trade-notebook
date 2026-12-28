
// Calculator navigation is initialized independently of the calculations.
(() => {
  const tabs = Array.from(document.querySelectorAll(".calc-tabs [data-tab]"));
  const panels = ["mana", "money", "sword", "table", "setup"];
  function selectTab(tab) {
    const selected = tab.dataset.tab;
    if (!panels.includes(selected)) return;
    tabs.forEach(button => button.setAttribute("aria-selected", String(button === tab)));
    panels.forEach(name => {
      const panel = document.getElementById("panel-" + name);
      if (panel) panel.hidden = name !== selected;
    });
    if (selected === "table") {
      const current = document.querySelector("#tblBody tr.now");
      if (current) current.scrollIntoView({block:"center"});
    }
  }
  tabs.forEach(tab => tab.addEventListener("click", () => selectTab(tab)));
})();

(() => {

/* ---------- 레벨 경험치 ---------- */
const BASE=[924,1261,1721,2349,3206,4376,5971,8149,11121,15177,20713,28268,38576,52646,71853,98056,133813,182617,249220,340112,464148,633390,864385,1180000,1180000,1609000,2197000,2999000,4091000,5583000,7618000,10395000,14188000,19358000,26415000,36038000,49176000,67097000,91532000,124918000,170454000,232615000,317412000,433127000,590762000,806220000,1100000000,1502000000,2048000000,2795000000,3817000000,5213000000,7111000000,9700000000,13241000000,18063000000,24643000000,33629000000,45882000000,62584000000,85374000000,116511000000,159008000000,216956000000,296064000000,403944000000,550941000000,751056000000,1024000000000];
const RATIO=1.3645, MAXLV=100, LAST=69;
const expFor=L=>L<=LAST?BASE[L-1]:BASE[LAST-1]*Math.pow(RATIO,L-LAST);

/* ---------- 기본 데이터 ---------- */
const DEF_MANA=[
  {id:"masuk",   name:"마석",      exp:100,        rate:null},
  {id:"maeung",  name:"마응",      exp:700,        rate:null},
  {id:"majeong", name:"마정",      exp:1250,       rate:null},
  {id:"joseok",  name:"조석",      exp:1500,       rate:null},
  {id:"simtik",  name:"심연 티끌", exp:10000,      rate:null},
  {id:"eungma",  name:"응마",      exp:29000,      rate:null},
  {id:"mangseok",name:"망석",      exp:30000,      rate:1.3},
  {id:"mangeung",name:"망응",      exp:82000,      rate:null},
  {id:"jeongmang",name:"정망",     exp:100000,     rate:null},
  {id:"yongseok",name:"용석",      exp:100000,     rate:null},
  {id:"simyeon", name:"심연석",    exp:1000000,    rate:null},
  {id:"mangjeong",name:"망정",     exp:10000000,   rate:null},
  {id:"yongjeong",name:"용정",     exp:10000000,   rate:null},
  {id:"unknown", name:"???",       exp:10000000,   rate:null},
  {id:"chowol",  name:"초월 마나석",exp:1000000000,rate:null}
];
const DEF_MONEY=[{id:"badmul", name:"바물", gold:390000, adj:100}];
const SWD={base:100,cur:0,tgt:20,mode:"all",from:10,own:0,mul:1.07,pbase:100,ratio:0.86,max:30};
const DEF={cur:46,pct:0,tgt:50,perM:30,ref:"mangseok",sw:{...SWD},
  mana:DEF_MANA.map(o=>({...o,own:0,buy:0})),
  money:DEF_MONEY.map(o=>({...o,own:0})), removed:[]};

/* ---------- 상태 ---------- */
const KEY="jeobal_v2";
let S;
function load(){
  S=JSON.parse(JSON.stringify(DEF));
  try{
    const raw=localStorage.getItem(KEY);
    if(raw){
      const s=JSON.parse(raw);
      for(const k of ["cur","pct","tgt","perM","ref"]) if(s[k]!==undefined) S[k]=s[k];
      S.removed=Array.isArray(s.removed)?s.removed:[];
      if(s.sw && typeof s.sw==="object") S.sw={...SWD,...s.sw};
      if(Array.isArray(s.mana)) S.mana=s.mana.map(o=>({own:0,buy:0,...o}));
      if(Array.isArray(s.money)) S.money=s.money.map(o=>({own:0,adj:100,...o}));
      // 앱 업데이트로 새로 추가된 기본템 병합 (사용자가 지운 건 제외)
      for(const d of DEF_MANA)
        if(!S.mana.some(x=>x.id===d.id) && !S.removed.includes(d.id)) S.mana.push({...d,own:0,buy:0});
      for(const d of DEF_MONEY)
        if(!S.money.some(x=>x.id===d.id) && !S.removed.includes(d.id)) S.money.push({...d,own:0});
    }
  }catch(e){}
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }

/* ---------- 포맷 ---------- */
function fmtExp(n){
  if(!isFinite(n)) return "—";
  const a=Math.abs(n);
  if(a>=1e12) return (n/1e12).toFixed(3)+"T";
  if(a>=1e9)  return (n/1e9).toFixed(3)+"B";
  if(a>=1e6)  return (n/1e6).toFixed(3)+"M";
  if(a>=1e3)  return (n/1e3).toFixed(3)+"K";
  return Math.round(n).toLocaleString();
}
function fmtShort(n){
  const a=Math.abs(n);
  if(a>=1e9) return (n/1e9).toFixed(n>=1e10?0:1)+"b";
  if(a>=1e6) return (n/1e6).toFixed(n>=1e7?0:2)+"m";
  if(a>=1e3) return (n/1e3).toFixed(n>=1e4?0:2)+"k";
  return String(Math.round(n));
}
function fmtKR(n){
  if(!isFinite(n)) return "—";
  const a=Math.abs(n);
  if(a>=1e16) return n.toExponential(2).replace("e+","e");
  if(a>=1e12) return (n/1e12).toFixed(2)+"조";
  if(a>=1e8)  return (n/1e8).toFixed(2)+"억";
  if(a>=1e4)  return (n/1e4).toFixed(2)+"만";
  return Math.round(n).toLocaleString();
}
const cm=n=>Math.round(n).toLocaleString();
function fmtTry(n){
  if(!isFinite(n)) return "—";
  if(n<100) return (Math.round(n*10)/10).toLocaleString();
  return fmtKR(n);
}
function parseNum(v){
  if(typeof v==="number") return v;
  if(!v) return 0;
  const s=String(v).trim().toLowerCase().replace(/,/g,"");
  const m=s.match(/^(-?[\d.]+)\s*([kmbt])?$/);
  if(!m) return 0;
  const mul={k:1e3,m:1e6,b:1e9,t:1e12}[m[2]]||1;
  return (parseFloat(m[1])||0)*mul;
}

/* ---------- 레벨 도달 계산 ---------- */
function reach(cur,pct,gain){
  let pool=gain, L=cur, need=expFor(L)*(1-pct/100);
  while(L<MAXLV && pool>=need){ pool-=need; L++; need=expFor(L); }
  const capped=L>=MAXLV;
  return {L, prog:capped?100:(expFor(L)-need+pool)/expFor(L)*100, nextNeed:capped?0:need-pool, capped, left:capped?pool:0};
}
function needTo(cur,pct,tgt){
  if(tgt<=cur) return 0;
  let t=expFor(cur)*(1-pct/100);
  for(let L=cur+1;L<tgt;L++) t+=expFor(L);
  return t;
}

/* ---------- DOM ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const refItem=()=>S.mana.find(x=>x.id===S.ref)||S.mana[0]||null;

/* ---------- 마나 탭 ---------- */
function drawManaRows(){
  $("manaRows").innerHTML=S.mana.map(it=>{
    const on=(it.own>0||it.buy>0)?" on":"";
    const price=it.rate?` · ${it.rate}강방`:"";
    return `<div class="item${on}">
      <div class="nm"><b>${esc(it.name)}</b><small>${fmtShort(it.exp)}${price}</small></div>
      <input type="number" inputmode="numeric" min="0" data-q="own" data-id="${it.id}" value="${it.own||""}" placeholder="0">
      <input type="number" inputmode="numeric" min="0" data-q="buy" data-id="${it.id}" value="${it.buy||""}" placeholder="0">
    </div>`;
  }).join("");
}
function drawRefSel(){
  $("refSel").innerHTML=S.mana.map(it=>
    `<option value="${it.id}"${it.id===S.ref?" selected":""}>${esc(it.name)} (${fmtShort(it.exp)}${it.rate?" · "+it.rate+"강방":""})</option>`).join("");
}
function calcMana(){
  const cur=Math.floor(+$("cur").value||0), tgt=Math.floor(+$("tgt").value||0);
  let pct=+$("pct").value; if(!isFinite(pct))pct=0; pct=Math.min(Math.max(pct,0),99.99);
  const out=$("manaOut");
  if(!(cur>=1&&cur<MAXLV)||!(tgt>cur)||tgt>MAXLV){
    out.innerHTML=`<div class="cap">입력 확인</div><div class="sub" style="margin-top:4px">현재 레벨은 1~99, 목표 레벨은 현재보다 높고 100 이하로 넣어줘.</div>`;
    return;
  }
  const ownExp=S.mana.reduce((a,i)=>a+(i.own||0)*i.exp,0);
  const buyExp=S.mana.reduce((a,i)=>a+(i.buy||0)*i.exp,0);
  const totalExp=ownExp+buyExp;

  let cost=0, missing=[];
  for(const i of S.mana){
    if(!i.buy) continue;
    if(i.rate) cost+=i.buy*i.rate; else missing.push(i.name);
  }

  const rOwn=reach(cur,pct,ownExp);
  const rAll=reach(cur,pct,totalExp);
  const goalNeed=needTo(cur,pct,tgt);
  const gap=goalNeed-totalExp;
  const ref=refItem();

  const refCnt=v=>ref?`${cm(Math.ceil(v/ref.exp))}개`:"—";
  const refGang=v=>(ref&&ref.rate)?` · ${fmtKR(Math.ceil(v/ref.exp)*ref.rate)}강방`:"";

  let html=`<div class="cap">보유 + 구매 전부 사용 시</div>
    <div class="big">${rAll.capped?`${MAXLV}레벨 도달`:`${rAll.L}레벨 ${rAll.prog.toFixed(1)}%`}</div>
    <div class="sub">${cur}레벨 ${pct}%에서 시작 · 경험치 ${fmtExp(totalExp)}</div>
    <div class="rows">`;

  if(buyExp>0)
    html+=`<div class="r"><div class="k">보유분만 썼을 때</div><div class="v m">${rOwn.capped?`${MAXLV}레벨`:`${rOwn.L}레벨 ${rOwn.prog.toFixed(1)}%`}</div></div>
      <div class="r"><div class="k">구매분이 올려주는 경험치</div><div class="v m">${fmtExp(buyExp)}</div></div>`;

  if(!rAll.capped && rAll.L+1!==tgt)
    html+=`<div class="r"><div class="k">${rAll.L+1}레벨까지 부족</div><div class="v w">${fmtExp(rAll.nextNeed)}<br><span style="font-weight:500;font-size:12.5px;color:var(--muted)">${ref?esc(ref.name)+" "+refCnt(rAll.nextNeed)+refGang(rAll.nextNeed):""}</span></div></div>`;

  html+=`<div class="r"><div class="k">목표 ${tgt}레벨까지 필요</div><div class="v">${fmtExp(goalNeed)}</div></div>`;
  html+= gap>0
    ? `<div class="r"><div class="k">목표까지 모자란 양</div><div class="v w">${fmtExp(gap)}<br><span style="font-weight:500;font-size:12.5px;color:var(--muted)">${ref?esc(ref.name)+" "+refCnt(gap)+refGang(gap):""}</span></div></div>`
    : `<div class="r"><div class="k">목표 달성하고 남는 양</div><div class="v m">${fmtExp(-gap)}</div></div>`;

  if(buyExp>0)
    html+=`<div class="r"><div class="k">구매 비용</div><div class="v g">${cost>0?fmtKR(cost)+" 강방":"—"}</div></div>`;

  html+=`</div>`;
  if(missing.length) html+=`<div class="note">시세가 없어 비용에서 빠진 템: ${esc(missing.join(", "))}</div>`;
  out.innerHTML=html;

  $("refHint").textContent = !ref ? "마나템을 먼저 추가해줘."
    : (ref.rate ? "" : "시세가 없어서 강방 환산은 생략돼.");
}

/* ---------- 돈 탭 ---------- */
function drawMoneyRows(){
  $("moneyRows").innerHTML=S.money.length?S.money.map(it=>{
    const per=it.gold/1e6*S.perM*((it.adj??100)/100);
    const on=it.own>0?" on":"";
    return `<div class="item${on}">
      <div class="nm"><b>${esc(it.name)}</b><small>${fmtShort(it.gold)}골드${(it.adj??100)!==100?` · ${it.adj}%`:""} · 개당 ${per.toFixed(2)}강방</small></div>
      <input type="number" inputmode="numeric" min="0" data-m="${it.id}" value="${it.own||""}" placeholder="0">
    </div>`;
  }).join(""):`<p class="hint">설정 탭에서 돈템을 추가해줘.</p>`;
}
function calcMoney(){
  const perM=S.perM;
  let gold=0, gang=0;
  for(const it of S.money){
    if(!it.own) continue;
    gold+=it.own*it.gold;
    gang+=it.own*(it.gold/1e6*perM*((it.adj??100)/100));
  }
  let html=`<div class="cap">돈템 전체 가치</div>
    <div class="big g">${gang>0?fmtKR(gang)+" 강방":"—"}</div>
    <div class="sub">골드 환산 ${gold>0?fmtShort(gold):"0"}골드 · 1m = ${perM}강방</div>`;
  if(S.money.some(i=>i.own>0)){
    html+=`<div class="rows">`+S.money.filter(i=>i.own>0).map(it=>{
      const g=it.own*(it.gold/1e6*perM*((it.adj??100)/100));
      return `<div class="r"><div class="k">${esc(it.name)} × ${cm(it.own)}</div><div class="v g">${fmtKR(g)} 강방</div></div>`;
    }).join("")+`</div>`;
  }
  $("moneyOut").innerHTML=html;

  const raw=$("goldAmt").value.trim();
  if(raw){
    const g=parseNum(raw);
    $("goldHint").textContent=`${fmtShort(g)}골드 = ${(g/1e6*perM).toFixed(2)}강방`;
  }else{
    $("goldHint").textContent=`390k 처럼 줄여 쓸 수 있어.`;
  }
}

/* ---------- 검 탭 ---------- */
// n강 달성 확률(%). 1강 확률에 공비를 거듭 곱하고 소수 셋째자리 버림.
function swProb(n){
  const w=S.sw;
  if(n<1) return 100;
  return Math.floor(w.pbase*Math.pow(w.ratio,n-1)*100)/100;
}
// T[n] = (n-1)강에서 n강 도달까지 기대 시도.
// 방지권 구간(n>=protFrom)은 실패해도 유지되므로 1/p, 아니면 실패 시 1강 하락 재귀.
function swTable(protFrom){
  const mx=S.sw.max, T=[0], prot=[false];
  for(let n=1;n<=mx;n++){
    const q=swProb(n)/100;
    const useP = protFrom!==null && n>=protFrom;
    prot.push(useP);
    T.push(q<=0 ? Infinity : (useP ? 1/q : (1+(1-q)*T[n-1])/q));
  }
  return {T,prot};
}
function swDmg(n){ return S.sw.base*Math.pow(S.sw.mul,n); }

function calcSword(){
  const w=S.sw;
  const cur=Math.max(0,Math.floor(w.cur)), tgt=Math.floor(w.tgt);
  const protFrom = w.mode==="all" ? 1 : (w.mode==="from" ? Math.max(1,Math.floor(w.from)) : null);
  const out=$("swOut");
  $("swFromWrap").style.display = w.mode==="from" ? "" : "none";

  if(!(tgt>cur) || tgt>w.max){
    out.innerHTML=`<div class="cap">입력 확인</div><div class="sub" style="margin-top:4px">목표 강은 현재 강보다 크고 최대 ${w.max}강 이하여야 해. 최대 강은 설정 탭에서 바꿀 수 있어.</div>`;
    $("swBody").innerHTML="";
    return;
  }

  const {T,prot}=swTable(protFrom);
  let tries=0, tick=0;
  for(let n=cur+1;n<=tgt;n++){ tries+=T[n]; if(prot[n]) tick+=T[n]; }

  const dCur=swDmg(cur), dTgt=swDmg(tgt);
  const gain=dCur>0 ? (dTgt/dCur-1)*100 : 0;

  let html=`<div class="cap">${tgt}강 데미지</div>
    <div class="big">${fmtKR(dTgt)}</div>
    <div class="sub">${w.mul}배씩 ${tgt}번 · 기본 피해량의 ${Math.pow(w.mul,tgt).toFixed(3)}배</div>
    <div class="rows">
      <div class="r"><div class="k">지금 ${cur}강 데미지</div><div class="v">${fmtKR(dCur)}</div></div>
      <div class="r"><div class="k">올리면 늘어나는 양</div><div class="v m">+${fmtKR(dTgt-dCur)} (+${gain.toFixed(1)}%)</div></div>
      <div class="r"><div class="k">${tgt}강 성공 확률 (1회)</div><div class="v">${swProb(tgt).toFixed(2)}%</div></div>
      <div class="r"><div class="k">${cur}강 → ${tgt}강 기대 시도</div><div class="v ${tries>1e6?"w":"m"}">${fmtTry(tries)}회</div></div>`;

  if(protFrom!==null)
    html+=`<div class="r"><div class="k">필요한 방지권</div><div class="v g">${fmtTry(tick)}장</div></div>`;

  if(w.own>0 && protFrom!==null){
    let left=w.own, reach=cur;
    for(let n=cur+1;n<=w.max;n++){
      const need=prot[n]?T[n]:0;
      if(need>left) break;
      left-=need; reach=n;
    }
    html+=`<div class="r"><div class="k">보유 ${cm(w.own)}장으로</div><div class="v ${reach>=tgt?"m":"w"}">${reach}강까지</div></div>`;
  }
  html+=`</div>`;

  if(protFrom===null && tries>1e6)
    html+=`<div class="note">실패할 때마다 한 단계씩 내려가서, 방지권 없이는 사실상 도달하기 어려워.</div>`;

  out.innerHTML=html;

  let rows="";
  for(let n=1;n<=w.max;n++){
    const inRange = n>cur && n<=tgt;
    const cls=[n===cur?"now":"", (inRange||n===cur)?"":"dim"].filter(Boolean).join(" ");
    rows+=`<tr class="${cls}"><td>${n}강${prot[n]?" ·방":""}</td><td class="m">${swProb(n).toFixed(2)}%</td>`
       +`<td>${fmtKR(swDmg(n))}</td><td class="g">${fmtTry(T[n])}</td></tr>`;
  }
  $("swBody").innerHTML=rows;
}

/* ---------- 표 탭 ---------- */
function drawTable(){
  const cur=Math.floor(+$("cur").value||0);
  const ref=refItem();
  $("thRef").textContent=ref?ref.name:"기준템";
  let h="";
  for(let L=1;L<MAXLV;L++){
    const e=expFor(L);
    const cnt=ref?cm(Math.ceil(e/ref.exp)):"—";
    const gang=(ref&&ref.rate)?fmtKR(Math.ceil(e/ref.exp)*ref.rate):"—";
    const cls=[L>LAST?"est":"",L===cur?"now":""].filter(Boolean).join(" ");
    h+=`<tr class="${cls}"><td>${L}→${L+1}</td><td class="m">${fmtExp(e)}</td><td>${cnt}</td><td class="g">${gang}</td></tr>`;
  }
  $("tblBody").innerHTML=h;
}

/* ---------- 설정 탭 ---------- */
function drawEditors(){
  $("manaEdit").innerHTML=S.mana.map(it=>`
    <div class="edit">
      <div class="top">
        <input data-e="name" data-id="${it.id}" value="${esc(it.name)}" placeholder="이름">
        <button class="btn del" data-del="${it.id}" data-kind="mana">삭제</button>
      </div>
      <div class="cols">
        <div><label>경험치</label><input data-e="exp" data-id="${it.id}" value="${fmtShort(it.exp)}"></div>
        <div><label>강방 시세</label><input data-e="rate" data-id="${it.id}" value="${it.rate??""}" placeholder="비움"></div>
      </div>
    </div>`).join("");

  $("moneyEdit").innerHTML=S.money.map(it=>`
    <div class="edit">
      <div class="top">
        <input data-f="name" data-id="${it.id}" value="${esc(it.name)}" placeholder="이름">
        <button class="btn del" data-del="${it.id}" data-kind="money">삭제</button>
      </div>
      <div class="cols">
        <div><label>골드 가치</label><input data-f="gold" data-id="${it.id}" value="${fmtShort(it.gold)}"></div>
        <div><label>보정 %</label><input data-f="adj" data-id="${it.id}" value="${it.adj??100}"></div>
      </div>
    </div>`).join("");
}

/* ---------- 검 탭 이벤트 ---------- */
const SWF={swBase:"base",swCur:"cur",swTgt:"tgt",swFrom:"from",swOwn:"own",
           cfgDmg:"mul",cfgPb:"pbase",cfgPr:"ratio",cfgMax:"max"};
function bindSword(){
  for(const id in SWF) $(id).addEventListener("input",()=>{
    const v=+$(id).value;
    S.sw[SWF[id]] = isFinite(v)?v:0;
    calcSword(); save();
  });
  document.querySelectorAll("#swMode button").forEach(b=>b.addEventListener("click",()=>{
    S.sw.mode=b.dataset.m;
    document.querySelectorAll("#swMode button").forEach(x=>x.setAttribute("aria-pressed",x===b));
    calcSword(); save();
  }));
}
function fillSword(){
  for(const id in SWF) $(id).value=S.sw[SWF[id]];
  document.querySelectorAll("#swMode button").forEach(x=>
    x.setAttribute("aria-pressed", x.dataset.m===S.sw.mode));
}

/* ---------- 전체 갱신 ---------- */
function refresh(redraw){
  if(redraw){ drawManaRows(); drawMoneyRows(); drawRefSel(); drawEditors(); }
  calcMana(); calcMoney(); calcSword(); drawTable();
  $("hdrSub").textContent=`마나템 ${S.mana.length} · 돈템 ${S.money.length}`;
  save();
}

/* ---------- 이벤트 ---------- */
["cur","pct","tgt"].forEach(k=>$(k).addEventListener("input",()=>{
  S[k]=+$(k).value; calcMana(); drawTable(); save();
}));
$("perM").addEventListener("input",()=>{ S.perM=+$("perM").value||0; drawMoneyRows(); calcMoney(); save(); });
$("goldAmt").addEventListener("input",calcMoney);
$("refSel").addEventListener("change",()=>{ S.ref=$("refSel").value; calcMana(); drawTable(); save(); });

$("manaRows").addEventListener("input",e=>{
  const t=e.target, id=t.dataset.id; if(!id) return;
  const it=S.mana.find(x=>x.id===id); if(!it) return;
  it[t.dataset.q]=Math.max(0,+t.value||0);
  t.closest(".item").classList.toggle("on",(it.own>0||it.buy>0));
  calcMana(); save();
});
$("moneyRows").addEventListener("input",e=>{
  const id=e.target.dataset.m; if(!id) return;
  const it=S.money.find(x=>x.id===id); if(!it) return;
  it.own=Math.max(0,+e.target.value||0);
  e.target.closest(".item").classList.toggle("on",it.own>0);
  calcMoney(); save();
});
$("clearQty").addEventListener("click",()=>{ S.mana.forEach(i=>{i.own=0;i.buy=0}); refresh(true); });
$("clearMoney").addEventListener("click",()=>{ S.money.forEach(i=>{i.own=0}); refresh(true); });

$("manaEdit").addEventListener("input",e=>{
  const t=e.target, id=t.dataset.id, f=t.dataset.e; if(!id||!f) return;
  const it=S.mana.find(x=>x.id===id); if(!it) return;
  if(f==="name") it.name=t.value;
  else if(f==="exp") it.exp=parseNum(t.value);
  else it.rate=t.value.trim()===""?null:(parseFloat(t.value)||null);
  drawManaRows(); drawRefSel(); calcMana(); drawTable(); save();
});
$("moneyEdit").addEventListener("input",e=>{
  const t=e.target, id=t.dataset.id, f=t.dataset.f; if(!id||!f) return;
  const it=S.money.find(x=>x.id===id); if(!it) return;
  if(f==="name") it.name=t.value;
  else if(f==="gold") it.gold=parseNum(t.value);
  else it.adj=parseFloat(t.value)||0;
  drawMoneyRows(); calcMoney(); save();
});
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-del]"); if(!b) return;
  const id=b.dataset.del;
  if(b.dataset.kind==="mana"){
    S.mana=S.mana.filter(x=>x.id!==id);
    if(S.ref===id) S.ref=S.mana[0]?S.mana[0].id:"";
  }else S.money=S.money.filter(x=>x.id!==id);
  if(!S.removed.includes(id)) S.removed.push(id);
  refresh(true);
});
$("addMana").addEventListener("click",()=>{
  S.mana.push({id:"m"+Date.now(),name:"새 마나템",exp:0,rate:null,own:0,buy:0}); refresh(true);
  $("manaEdit").lastElementChild.querySelector("input").focus();
});
$("addMoney").addEventListener("click",()=>{
  S.money.push({id:"g"+Date.now(),name:"새 돈템",gold:0,adj:100,own:0}); refresh(true);
  $("moneyEdit").lastElementChild.querySelector("input").focus();
});
$("resetAll").addEventListener("click",()=>{
  S=JSON.parse(JSON.stringify(DEF));
  $("cur").value=S.cur; $("pct").value=S.pct; $("tgt").value=S.tgt; $("perM").value=S.perM;
  fillSword();
  refresh(true);
});

document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{
  const t=b.dataset.tab;
  document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-selected",x===b));
  ["mana","money","sword","table","setup"].forEach(n=>$("panel-"+n).hidden=(n!==t));
  window.scrollTo({top:0});
  if(t==="table"){
    const now=$("tblBody").querySelector("tr.now");
    if(now) now.scrollIntoView({block:"center"});
  }
}));

/* ---------- 시작 ---------- */
load();
$("cur").value=S.cur; $("pct").value=S.pct; $("tgt").value=S.tgt; $("perM").value=S.perM;
fillSword(); bindSword();
refresh(true);

})();
