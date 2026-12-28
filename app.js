const $ = id => document.getElementById(id);
const items = Array.isArray(window.JEOBAL_PRICES?.items) ? window.JEOBAL_PRICES.items : [];
const guide = window.JEOBAL_GUIDE || {};
const draftKey = "jeobal-item-drafts-v1";
let drafts = {};
try {
  const saved = JSON.parse(localStorage.getItem(draftKey) || "{}");
  if (saved && typeof saved === "object" && !Array.isArray(saved)) drafts = saved;
} catch (_) { /* Browser storage may be unavailable. */ }
const draftFor = name => Object.prototype.hasOwnProperty.call(drafts,name) ? drafts[name] : null;
const offers = {give: new Map(), receive: new Map()};
const format = n => new Intl.NumberFormat("ko-KR", {maximumFractionDigits: 3}).format(n);
const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const pages = ["trade", "market", "calculator"];
let side = "give", itemLimit = 24, marketLimit = 40;
let selectedGuide = null;
const displayName = name => draftFor(name)?.name || guide[name]?.name || name;
const displayValue = item => {
  const d = draftFor(item.name);
  return typeof d?.value === "number" && Number.isFinite(d.value) ? d.value : item.value;
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function normalize(s) { return s.toLowerCase().replace(/\s/g, ""); }
function consonants(s) {
  return Array.from(s, c => {
    const n = c.charCodeAt(0) - 0xac00;
    return n >= 0 && n <= 11171 ? initials[Math.floor(n / 588)] : c;
  }).join("");
}
function matches(item, query) {
  const q = normalize(query);
  return [item.name,displayName(item.name)].some(name =>
    normalize(name).includes(q) || normalize(consonants(name)).includes(q));
}
function showPage() {
  const current = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "trade";
  pages.forEach(p => $(p).hidden = p !== current);
  $("market-source").hidden = current === "calculator";
  document.querySelectorAll("[data-page]").forEach(a => {
    const active = a.dataset.page === current;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}
function art(name) {
  const box = el("span", "item-art");
  box.setAttribute("aria-hidden", "true");
  const shapes = [
    '<path d="M12 2 21 9 17 20 7 20 3 9Z"/><path d="m3 9 9 4 9-4M12 2v11l-5 7m5-7 5 7"/>',
    '<path d="M8 3h8v4l3 4v8l-3 2H8l-3-2v-8l3-4Z"/><path d="M8 7h8M6 13h12m-8 4h4"/>',
    '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/><path d="m12 8 3 5-3 4-3-4Z"/>'
  ];
  const index = Array.from(name).reduce((n,c) => n+c.charCodeAt(0),0) % shapes.length;
  box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' + shapes[index] + '</svg>';
  return box;
}
function quantity(value) { return Math.max(1, Math.min(999999, Math.floor(Number(value) || 1))); }
function add(target, item, amount) {
  offers[target].set(item.name, Math.min(999999, (offers[target].get(item.name) || 0) + quantity(amount)));
  renderOffers();
}
function total(target) {
  let n = 0;
  offers[target].forEach((qty, name) => {
    const item = items.find(i => i.name === name);
    n += qty * (item ? displayValue(item) : 0);
  });
  return n;
}
function result() {
  const give = total("give"), receive = total("receive");
  $("give-total").textContent = format(give) + " 강방";
  $("receive-total").textContent = format(receive) + " 강방";
  if (!give || !receive) {
    $("verdict").textContent = "거래 대기";
    $("difference").textContent = "양쪽에 아이템을 추가하면 차이를 계산합니다.";
    return;
  }
  const diff = (receive-give)/give*100;
  $("verdict").textContent = diff > 10 ? "이득" : diff < -10 ? "손해" : "비슷한 거래";
  $("difference").textContent = "받는 가치 기준 " + (diff >= 0 ? "+" : "") + format(diff) + "% · 차이 " + format(Math.abs(receive-give)) + " 강방";
}
function renderOffers() {
  ["give", "receive"].forEach(target => {
    const list = $(target+"-list");
    list.replaceChildren();
    if (!offers[target].size) list.append(el("p","offer-empty","아직 추가한 아이템이 없습니다."));
    offers[target].forEach((qty, name) => {
      const row = el("div","offer-row"), input = el("input"), remove = el("button","remove","×");
      input.type = "number"; input.min = "1"; input.max = "999999"; input.value = qty;
      input.setAttribute("aria-label", name + " 수량");
      input.addEventListener("change", () => {
        input.value = quantity(input.value);
        offers[target].set(name, Number(input.value)); result();
      });
      remove.setAttribute("aria-label", name + " 삭제");
      remove.addEventListener("click", () => {offers[target].delete(name); renderOffers();});
      row.append(el("span","",displayName(name)),input,remove); list.append(row);
    });
  });
  result();
}
function sorted(list, mode) {
  return list.sort((a,b) => mode === "high" ? displayValue(b)-displayValue(a) : mode === "low" ? displayValue(a)-displayValue(b) : a.name.localeCompare(b.name,"ko"));
}
function renderItems() {
  const list = items.filter(i => matches(i,$("search").value)).sort((a,b) =>
    displayName(a.name).localeCompare(displayName(b.name),"ko"));
  const grid = $("items"); grid.replaceChildren();
  list.slice(0,itemLimit).forEach(item => {
    const card = el("div","item-card"), button = el("button","item-add"), info = el("span","item-info");
    info.append(el("b","",displayName(item.name)),el("small","",format(displayValue(item))+" 강방"));
    if (displayName(item.name) !== item.name) info.append(el("small","alias","거래명 · "+item.name));
    button.type = "button";
    button.title = item.priceText;
    button.append(art(item.name),info,el("span","plus","+"));
    button.addEventListener("click", () => {
      add(side,item,$("qty").value);
      button.lastChild.textContent = "✓";
      setTimeout(() => {button.lastChild.textContent = "+";}, 900);
    });
    const more = el("button","item-info-button","정보");
    more.type = "button";
    more.setAttribute("aria-label",displayName(item.name)+" 정보");
    more.addEventListener("click",() => openGuide(item));
    card.append(button,more); grid.append(card);
  });
  $("no-results").hidden = !!list.length || !items.length;
  $("more").hidden = list.length <= itemLimit;
  $("more").textContent = "더 보기 (" + Math.min(itemLimit,list.length) + " / " + list.length + ")";
}
function renderMarket() {
  const list = sorted(items.filter(i => matches(i,$("market-search").value)), $("sort").value);
  const container = $("market-list"); container.replaceChildren();
  if (!list.length) container.append(el("p","empty","검색 결과가 없습니다."));
  list.slice(0,marketLimit).forEach(item => {
    const row = el("div","market-row"), button = el("button","","비교");
    button.addEventListener("click", () => {
      add("give",item,1); location.hash = "trade";
    });
    const info = el("button","","정보");
    info.addEventListener("click",() => openGuide(item));
    row.append(art(item.name),el("b","",displayName(item.name)),el("strong","",format(displayValue(item))+" 강방"),info,button);
    container.append(row);
  });
  $("market-more").hidden = list.length <= marketLimit;
}
function describe(g) {
  let sentence = "";
  if (g.category === "무기") sentence = [g.world,g.type].filter(Boolean).join(" · ")+" 계열 장비입니다.";
  else if (g.category === "스킬") {
    sentence = [g.type, g.mana && "마나 "+g.mana, g.cooldown && "재사용 "+g.cooldown].filter(Boolean).join(" · ")+" 스킬입니다.";
    if (g.effectTags?.length) sentence += " 확인된 효과 분류는 "+g.effectTags.join(", ")+"입니다.";
  } else if (g.category === "마나코어 재료") sentence = "마나코어에 넣어 경험치를 얻는 데 쓰이는 재료입니다.";
  else if (g.category === "전리품") sentence = "게임에서 획득하는 전리품입니다.";
  else if (g.category === "스킨") sentence = "외형에 관련된 스킨 항목입니다.";
  else sentence = g.category+" 분류의 거래 항목입니다.";
  if (g.uses?.length) sentence += " 제작에 쓰이는 예로 "+g.uses.join(", ")+" 등이 있습니다.";
  return sentence;
}
function openGuide(item) {
  selectedGuide = item;
  const g = guide[item.name] || {name:item.name,category:"분류 확인 중",unverified:true};
  $("guide-title").textContent = displayName(item.name);
  $("guide-category").textContent = g.category;
  const body = $("guide-body"); body.replaceChildren();
  function block(title) {
    const section = el("section","guide-block");
    section.append(el("h3","",title)); body.append(section); return section;
  }
  const desc = block("아이템 설명");
  desc.append(el("p","",draftFor(item.name)?.description || describe(g)));
  if (g.name !== item.name) desc.append(el("p","","시세표 표기 · "+item.name));
  if (g.unverified) desc.append(el("p","","정식 명칭과 획득처는 아직 대조하지 못했습니다."));
  if (g.drops?.length) {
    const drops = block("획득처 · 몬스터");
    const list = el("ul");
    g.drops.forEach(d => {
      const line = el("li");
      line.append(el("p","",d.mob+" · "+(d.method ? d.method+" 시 " : "")+d.chance+(d.quantity ? " · "+d.quantity : "")));
      const area = d.areas?.map(a => a.area+" ("+a.level+")").join(", ");
      line.append(el("p","",area ? "위키에 언급된 지역 · "+area : "지역 · 확인 중"));
      line.append(el("p","",d.timing?.length ? "등장 간격 · "+d.timing.join(", ") : "등장 간격 · 확인 중"));
      list.append(line);
    });
    drops.append(list);
  } else if (g.conditional) {
    block("획득 조건").append(el("p","","별도의 획득 조건이 있습니다. 아래 위키에서 상세 조건을 확인하세요."));
  }
  if (g.recipe?.length) {
    const recipe = block("제작 재료"), list = el("ul");
    g.recipe.forEach(r => list.append(el("li","",r.name+" · "+r.qty)));
    recipe.append(list);
  }
  if (g.recipeUses?.length) block("제작에 사용").append(el("p","",g.recipeUses.join(", ")));
  if (!g.drops?.length && !g.recipe?.length && !g.conditional)
    block("획득 정보").append(el("p","","획득 장소와 시점은 확인 중입니다."));
  const refs = block("자료 확인");
  const links = [[g.source || "https://weve.wiki/w/제목 없는 RPG 게임/아이템","위브위키 아이템 문서"],
    ["https://weve.wiki/w/제목 없는 RPG 게임/사냥터 목록","사냥터 목록"]];
  links.forEach(([url,label]) => {
    const a = el("a","",label+" ↗"); a.href=url; a.target="_blank"; a.rel="noopener"; refs.append(a,document.createTextNode(" · "));
  });
  $("item-guide").showModal();
}
const DEV_PASS = "033230";
const devUnlockKey = "jeobal-dev-unlocked";
function isDevUnlocked() {
  return sessionStorage.getItem(devUnlockKey) === "1";
}
function ensureDevAccess() {
  if (isDevUnlocked()) return true;
  const input = window.prompt("개발자 비밀번호를 입력하세요.");
  if (input === null) return false;
  if (input !== DEV_PASS) {
    window.alert("비밀번호가 올바르지 않습니다.");
    return false;
  }
  sessionStorage.setItem(devUnlockKey, "1");
  return true;
}
function editSelected() {
  if (!selectedGuide || !ensureDevAccess()) return;
  const g = guide[selectedGuide.name] || {name:selectedGuide.name,category:"분류 확인 중"};
  $("edit-name").value = displayName(selectedGuide.name);
  $("edit-value").value = displayValue(selectedGuide);
  $("edit-description").value = draftFor(selectedGuide.name)?.description ?? describe(g);
  $("edit-message").textContent = "";
  $("item-guide").close(); $("edit-dialog").showModal();
}
function saveDraft(reset) {
  if (!selectedGuide || !isDevUnlocked()) return;
  const key = selectedGuide.name, name = $("edit-name").value.trim(), value = Number($("edit-value").value);
  if (!reset && !name) { $("edit-message").textContent = "이름을 입력해 주세요."; return; }
  if (!reset && (!Number.isFinite(value) || value < 0)) { $("edit-message").textContent = "올바른 시세(0 이상 숫자)를 입력해 주세요."; return; }
  const next = {...drafts};
  if (reset) delete next[key];
  else next[key] = {name,value,description:$("edit-description").value.trim()};
  try { localStorage.setItem(draftKey,JSON.stringify(next)); }
  catch (_) { $("edit-message").textContent = "브라우저에 저장할 수 없습니다."; return; }
  drafts = next;
  $("edit-dialog").close(); renderItems(); renderMarket(); renderOffers(); openGuide(selectedGuide);
}
function start() {
  showPage(); window.addEventListener("hashchange",showPage);
  if (!items.length) $("load-error").hidden = false;
  $("count").textContent = items.length ? "시세 " + format(items.length) + "종" : "시세 자료 없음";
  const date = window.JEOBAL_PRICES?.fetchedAt;
  if (date) $("updated").textContent = "자료 확인 " + new Intl.DateTimeFormat("ko-KR", {
    timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"
  }).format(new Date(date));
  document.querySelectorAll("[data-side]").forEach(button => button.addEventListener("click", () => {
    side = button.dataset.side;
    document.querySelectorAll("[data-side]").forEach(b => b.setAttribute("aria-pressed",String(b === button)));
  }));
  $("search").addEventListener("input", () => {itemLimit = 24; renderItems();});
  $("market-search").addEventListener("input", () => {marketLimit = 40; renderMarket();});
  $("sort").addEventListener("change", () => {marketLimit = 40; renderMarket();});
  $("more").addEventListener("click", () => {itemLimit += 24; renderItems();});
  $("market-more").addEventListener("click", () => {marketLimit += 40; renderMarket();});
  $("clear").addEventListener("click", () => {offers.give.clear(); offers.receive.clear(); renderOffers();});
  $("guide-close").addEventListener("click",() => $("item-guide").close());
  $("guide-edit").addEventListener("click",editSelected);
  $("edit-close").addEventListener("click",() => $("edit-dialog").close());
  $("edit-reset").addEventListener("click",() => saveDraft(true));
  $("edit-form").addEventListener("submit",event => { event.preventDefault(); saveDraft(false); });
  $("guide-add").addEventListener("click",() => {
    if (selectedGuide) add(side,selectedGuide,$("qty").value);
    $("item-guide").close(); location.hash = "trade";
  });
  renderItems(); renderMarket(); renderOffers();
}
start();
