/* ===== Modelos de card (antes “tipos de serviço”): ao criar um card, escolha o modelo e ele já vem com
   tags, campos, checklist, status, prioridade e prazo — e cada quadro mostra só os modelos dele ===== */
const TPX_PRI = PRI;
function tpFor(bid) { return state.templates.filter(tp => !tp.boards || !tp.boards.length || tp.boards.includes(bid)); }
function tpTags(tp) { return (tp.tags || []).map(tag).filter(Boolean); }
/* aplicar: além de campos e checklist, põe tags, status, prioridade e prazo */
{ const _ap = applyTpl; applyTpl = function (t, tp) {
  _ap.apply(this, arguments); if (!t || !tp) return;
  if (tp.tags && tp.tags.length) t.tags = [...new Set([...(t.tags || []), ...tp.tags.filter(id => tag(id))])];
  if (tp.priority != null && tp.priority !== "") t.priority = +tp.priority;
  if (tp.status && (state.statuses || []).some(s => s.id === tp.status)) { t.status = tp.status; const s = state.statuses.find(x => x.id === tp.status); if (s && s.col) { const c = cols(boardOf(t)).find(x => norm(x.name) === norm(s.col)); if (c) moveTask(t.id, c.id); } }
  if (tp.dueDays != null && tp.dueDays !== "") { const d = +tp.dueDays; t.due = d < 0 ? "" : dkey(sod(Date.now()) + d * DAY); }
  if (tp.icon) t.icon = tp.icon;
  tp.uses = (tp.uses || 0) + 1; save(); render(); if (ui.drawer === t.id) renderDrawer();
}; }
/* ---------- escolher o modelo ao criar um card ---------- */
function tpkOpen(colId) {
  const bid = board().id, list = tpFor(bid).slice().sort((a, b) => (b.uses || 0) - (a.uses || 0) || a.name.localeCompare(b.name)), cid = colId || cols()[0].id;
  if (state.settings.askTpl === false || (!list.length && state.settings.tpkSeen)) return tpkCreate(null, cid);
  $("#tpk") && $("#tpk").remove(); const ov = document.createElement("div"); ov.id = "tpk"; ov.className = "tpk"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Escolher o modelo do card");
  const card = (tp, i) => { const tg = tpTags(tp), st = tp.status && (state.statuses || []).find(s => s.id === tp.status), nf = tpList(tp).length, nc = tp.items.length;
    return `<button type="button" class="tpk-c" data-tp="${tp.id}" style="--i:${i};--th:${tp.hue != null ? tp.hue : (tg[0] ? tg[0].hue : 250)}"><span class="tpk-ic">${tp.icon || "📋"}</span><b>${esc(tp.name.replace(/^Exemplo:\s*/i, ""))}</b>
      <span class="tpk-ch">${tg.map(x => `<i class="tg" style="--th:${x.hue}">${esc(x.name)}</i>`).join("")}${st ? `<i class="st" style="--th:${st.hue}">◉ ${esc(st.name)}</i>` : ""}${tp.priority != null && tp.priority !== "" ? `<i class="pr" style="--pc:var(--p${tp.priority})">● ${TPX_PRI[tp.priority]}</i>` : ""}</span>
      <small>${nf ? nf + " campo" + (nf > 1 ? "s" : "") : "sem campos"} · ${nc ? nc + " passo" + (nc > 1 ? "s" : "") + " no checklist" : "sem checklist"}${tp.dueDays != null && tp.dueDays !== "" && +tp.dueDays >= 0 ? ` · prazo ${+tp.dueDays === 0 ? "hoje" : "+" + tp.dueDays + "d"}` : ""}</small>${i < 9 ? `<kbd>${i + 2}</kbd>` : ""}</button>`; };
  ov.innerHTML = `<div class="tpk-win"><header><div><b>✨ Novo card</b><small>em <b>${esc(board().name)}</b> · ${esc((col(cid) || {}).name || "")}</small></div><button type="button" class="tpk-x" data-k="close" aria-label="Fechar">✕</button></header>
    <div class="tpk-g"><button type="button" class="tpk-c blank" data-tp="" style="--i:0"><span class="tpk-ic">📄</span><b>Em branco</b><small>Só o título, sem modelo</small><kbd>1</kbd></button>${list.map((tp, i) => card(tp, i + 1)).join("")}</div>
    ${list.some(tp => tp.boards && tp.boards.includes(bid)) ? "" : `<div class="tpk-empty"><p>Este quadro ainda não tem modelos próprios. Crie alguns para os cards dele já virem com tags, checklist, prioridade e prazo.</p><button type="button" class="btn main sm" data-k="suggest">✨ Criar modelos sugeridos para “${esc(board().name)}”</button></div>`}
    <footer><button type="button" class="btn sm" data-k="manage">⚙ Gerenciar modelos</button><label class="tpk-ask"><input type="checkbox" data-k="ask" ${state.settings.askTpl !== false ? "checked" : ""}> Perguntar sempre ao criar</label><span class="meta">1–9 escolhe · Esc fecha</span></footer></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in")); state.settings.tpkSeen = true;
  const close = () => { ov.classList.remove("in"); ov.classList.add("out"); setTimeout(() => ov.remove(), 200); document.removeEventListener("keydown", key, true); };
  const pick = id => { close(); tpkCreate(id ? state.templates.find(x => x.id === id) : null, cid); };
  ov.addEventListener("click", e => { if (e.target === ov) return close(); const c = e.target.closest(".tpk-c"); if (c) return pick(c.dataset.tp); const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k;
    if (k === "close") close(); else if (k === "manage") { close(); openTipos(); } else if (k === "suggest") { const n = tpSuggest(board()); toast(`✨ ${n} modelos criados para ${board().name}`); close(); setTimeout(() => tpkOpen(cid), 220); } });
  ov.addEventListener("change", e => { if (e.target.dataset.k === "ask") { state.settings.askTpl = e.target.checked; save(); toast(e.target.checked ? "Vai perguntar o modelo a cada card novo" : "Card novo sai em branco (troque o modelo na tarefa)"); } });
  const key = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return close(); } const cs = $$(".tpk-c", ov); if (/^[1-9]$/.test(e.key) && cs[+e.key - 1] && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); e.stopPropagation(); pick(cs[+e.key - 1].dataset.tp); }
    if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); const i = cs.indexOf(document.activeElement), j = i < 0 ? 0 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + cs.length) % cs.length; cs[j].focus(); } };
  document.addEventListener("keydown", key, true); setTimeout(() => { const f = $(".tpk-c", ov); f && f.focus(); }, 40);
}
function tpkCreate(tp, colId) {
  const t = addTask(colId || cols()[0].id, {}); if (tp) applyTpl(t, tp); render(); openTask(t.id);
  setTimeout(() => { const i = $("#d_title"); if (i) { i.focus(); i.select(); } }, 60);
}
acts.newTask = () => tpkOpen();
/* ---------- editor: “Ao criar o card com este modelo” ---------- */
{ const _ed = tipoEditorHTML; tipoEditorHTML = function (tp) {
  const h = _ed.apply(this, arguments), bs = state.boards, st = state.statuses || [], tg = tp.tags || [];
  const sec = `<section class="tpx" data-tpid="${tp.id}"><h4>⚡ Ao criar um card com este modelo</h4>
    <div class="tpx-row"><label>Ícone</label><input class="inp tpx-ic" data-tpx="icon" maxlength="4" value="${esc(tp.icon || "")}" placeholder="📋" aria-label="Ícone do modelo"></div>
    <div class="tpx-row"><label>Aparece nos quadros</label><div class="tpx-bs">${bs.map(b => `<label class="tpx-b"><input type="checkbox" data-tpx="board" value="${b.id}" ${(tp.boards || []).includes(b.id) ? "checked" : ""}>${esc(b.name)}</label>`).join("")}<small class="meta">Nenhum marcado = aparece em todos.</small></div></div>
    <div class="tpx-row"><label>Tags</label><div class="tpx-tags">${state.tags.map(x => `<button type="button" class="tpx-t${tg.includes(x.id) ? " on" : ""}" data-tpx="tag" data-v="${x.id}" style="--th:${x.hue}">${esc(x.name)}</button>`).join("")}<input class="inp tpx-nt" data-tpx="newtag" placeholder="+ nova tag (Enter)" aria-label="Nova tag"></div></div>
    <div class="tpx-row"><label>Status</label><select class="inp" data-tpx="status"><option value="">— sem status —</option>${st.map(s => `<option value="${s.id}" ${tp.status === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div>
    <div class="tpx-row"><label>Prioridade</label><select class="inp" data-tpx="priority"><option value="">— a padrão —</option>${TPX_PRI.map((p, i) => `<option value="${i}" ${tp.priority !== "" && tp.priority != null && +tp.priority === i ? "selected" : ""}>${p}</option>`).join("")}</select></div>
    <div class="tpx-row"><label>Prazo</label><select class="inp" data-tpx="dueDays"><option value="">— o padrão (SLA) —</option>${[[-1, "Sem prazo"], [0, "Hoje"], [1, "Amanhã"], [2, "+2 dias"], [3, "+3 dias"], [7, "+1 semana"], [14, "+2 semanas"], [30, "+1 mês"]].map(([v, l]) => `<option value="${v}" ${tp.dueDays !== "" && tp.dueDays != null && +tp.dueDays === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <p class="meta">O checklist e os campos ficam nas abas logo abaixo. Tudo isso entra sozinho quando você escolhe este modelo em <b>Nova tarefa</b> ou no topo da tarefa.</p></section>`;
  return h.includes('<div class="tpe-tabs"') ? h.replace('<div class="tpe-tabs"', sec + '<div class="tpe-tabs"') : h + sec;
}; }
const tpxOf = el => { const s = el.closest(".tpx"); return s && state.templates.find(x => x.id === s.dataset.tpid); };
document.addEventListener("change", e => { const el = e.target; if (!el.dataset || !el.dataset.tpx) return; const tp = tpxOf(el); if (!tp) return; const k = el.dataset.tpx;
  if (k === "board") tp.boards = $$('[data-tpx="board"]', el.closest(".tpx")).filter(x => x.checked).map(x => x.value);
  else if (k === "status" || k === "priority" || k === "dueDays") tp[k] = el.value; else if (k === "icon") tp.icon = el.value.trim();
  save(); });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-tpx="tag"]'); if (!b) return; const tp = tpxOf(b); if (!tp) return; tp.tags = tp.tags || []; const id = b.dataset.v, i = tp.tags.indexOf(id); i < 0 ? tp.tags.push(id) : tp.tags.splice(i, 1); b.classList.toggle("on", i < 0); save(); });
document.addEventListener("keydown", e => { const el = e.target; if (e.key !== "Enter" || !el.dataset || el.dataset.tpx !== "newtag") return; e.preventDefault(); const name = el.value.trim(), tp = tpxOf(el); if (!name || !tp) return; let tg = state.tags.find(x => norm(x.name) === norm(name)); if (!tg) { tg = { id: uid(), name, hue: HUES[state.tags.length % HUES.length] }; state.tags.push(tg); } tp.tags = [...new Set([...(tp.tags || []), tg.id])]; save(); openTipos(); });
/* ---------- modelos sugeridos pelo nome do quadro ---------- */
function tpSuggest(b) {
  const nm = norm(b.name), mkTag = n => { let t = state.tags.find(x => norm(x.name) === norm(n)); if (!t) { t = { id: uid(), name: n, hue: HUES[state.tags.length % HUES.length] }; state.tags.push(t); } return t.id; };
  let S, work = false;
  if (/facul|escola|curso|estud|aula/.test(nm)) S = [["📚", "Atividade da matéria", ["Faculdade", "Atividade"], ["Ler o enunciado", "Separar o material", "Fazer a atividade", "Revisar", "Entregar no portal"], 1, 3],
    ["📝", "Prova", ["Faculdade", "Prova"], ["Ver o conteúdo que cai", "Resumir a matéria", "Fazer exercícios", "Revisar os erros"], 0, 7],
    ["👥", "Trabalho em grupo", ["Faculdade", "Grupo"], ["Dividir as partes", "Fazer a minha parte", "Juntar e revisar", "Entregar"], 1, 7],
    ["📖", "Leitura", ["Faculdade", "Leitura"], ["Ler", "Anotar os pontos principais"], 2, 3]];
  else if (/pesso|casa|vida|privad/.test(nm)) S = [["🛒", "Compra", ["Pessoal", "Compras"], ["Pesquisar preço", "Comprar", "Conferir a entrega"], 2, 7],
    ["💸", "Conta a pagar", ["Pessoal", "Contas"], ["Separar o boleto", "Pagar", "Guardar o comprovante"], 1, 3],
    ["🏠", "Tarefa de casa", ["Pessoal", "Casa"], [], 2, 1],
    ["🎯", "Meta pessoal", ["Pessoal", "Meta"], ["Definir o primeiro passo", "Marcar na agenda"], 3, -1]];
  else if (/trab|jbs|empresa|ti\b|suporte|chamad|servi/.test(nm) && (work = true)) S = [["🎫", "Chamado", ["Trabalho", "Chamado"], ["Ler o chamado e falar com o usuário", "Resolver", "Validar com o usuário", "Fechar o chamado com a solução"], 1, 1],
    ["💻", "Formatação de máquina", ["Trabalho", "Formatação"], ["Fazer backup dos arquivos do usuário", "Anotar patrimônio e nome da máquina", "Formatar e instalar o sistema", "Instalar drivers e atualizações", "Ingressar no domínio", "Instalar os programas padrão", "Restaurar os arquivos", "Validar com o usuário"], 1, 2],
    ["🧩", "Instalação de software", ["Trabalho", "Software"], ["Conferir a licença/autorização", "Acessar a máquina", "Instalar", "Testar com o usuário"], 2, 1],
    ["🏢", "Preventivo de sala", ["Trabalho", "Preventivo"], ["Testar câmera e microfone", "Testar a TV/projetor", "Testar cabos e HDMI", "Anotar o que precisa trocar"], 2, 7]];
  else S = [["✅", "Tarefa", [b.name], ["Fazer", "Revisar"], 2, 3], ["🔁", "Rotina", [b.name], [], 3, 1], ["🚩", "Urgente", [b.name, "Urgente"], [], 0, 0]];
  const have = new Set(state.templates.map(x => norm(x.name.replace(/^Exemplo:\s*/i, ""))));
  S = S.filter(x => !have.has(norm(x[1])));
  S.forEach(([icon, name, tags, items, pri, due]) => state.templates.push(Object.assign({ id: uid(), name, items, icon, tags: tags.map(mkTag), priority: String(pri), dueDays: String(due), boards: [b.id] }, work ? {} : { fields: [] })));
  save(); return S.length;
}
