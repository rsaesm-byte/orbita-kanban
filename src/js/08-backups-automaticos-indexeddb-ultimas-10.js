/* ===== backups automáticos (IndexedDB, últimas 10 versões) ===== */
function openImport() {
  ui.overlay = "imp"; $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal" role="dialog" aria-label="Importar chamados"><div class="d-head" style="border-top:0"><h2>Importar chamados</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body">
  <p class="meta" style="margin:0">Cole uma lista (uma por linha, ex.: <span class="mono">CH-48300 Trocar toner</span>) ou linhas de uma planilha/CSV com cabeçalho (Chamado, Título, Prioridade, Prazo, Usuário). Elas entram na primeira coluna do quadro atual.</p>
  <textarea class="inp" id="imp_txt" rows="9" placeholder="CH-48300 Trocar toner da impressora&#10;CH-48311 Instalar certificado digital !alta @amanha" style="width:100%"></textarea>
  <div class="set-row"><button class="btn main" data-act="impRun">Importar</button><button class="btn ghost" data-act="close">Cancelar</button></div></div></div>`;
  setTimeout(() => { const e = $("#imp_txt"); if (e) e.focus(); }, 60);
}
const BAK_MAX = 10;
let bakRev = -1;
async function bakList() { try { const ks = (await kvKeys()).filter(k => String(k).startsWith("bak_")).sort().reverse(); const out = []; for (const k of ks) { const v = await kvGet(k); if (v) out.push(Object.assign({ key: k }, v)); } return out; } catch { return []; } }
async function bakSnap(force) {
  try {
    if (!LK.ready || (!force && rev === bakRev)) return; const l = await bakList();
    if (!force && l[0] && Date.now() - l[0].ts < 36e5) return;
    const ts = Date.now(); await kvSet("bak_" + ts, { ts, rev, tasks: state.tasks.length, trash: (state.trash || []).length, json: JSON.stringify(state) }); bakRev = rev;
    (await bakList()).slice(BAK_MAX).forEach(b => kvSet(b.key, undefined));
  } catch {}
}
const fdt = t => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
async function safeBox() {
  const box = $("#safe-box"); if (!box) return; const bl = await bakList(), tr = state.trash || [];
  const left = e => Math.max(0, Math.ceil((e.deletedAt + TRASH_DAYS * 864e5 - Date.now()) / 864e5));
  const syncTxt = GIST.cfg && GIST.cfg.token ? (ui.sync === "err" ? "⚠ Sem sincronizar. Os dados estão salvos neste aparelho e sobem quando a conexão voltar" : (dirty || ui.sync === "busy") ? "⏳ Alterações pendentes de envio" : "✓ Sincronizado" + (ui.syncAt ? " às " + ui.syncAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "")) : "Sincronização com o GitHub desligada (veja a seção Dados)";
  box.innerHTML = `<p class="meta" style="margin:0 0 8px">${esc(syncTxt)}. Se dois aparelhos mudarem ao mesmo tempo, o app combina os dois lados sozinho e nada se perde.</p>
  <h4 style="margin:10px 0 4px">🗑 Lixeira <span class="meta">(${tr.length})</span></h4>
  ${tr.length ? tr.slice(0, 50).map(e => `<div class="set-row"><span style="flex:1;min-width:0"><b>${esc(e.task.title || "Sem título")}</b><br><span class="meta">${e.from ? esc(e.from) + " · " : ""}apagada ${fdt(e.deletedAt)} · some em ${left(e)} dia(s)</span></span><button class="btn sm" data-act="trRestore" data-id="${e.id}">Restaurar</button><button class="btn sm ghost" data-act="trDel" data-id="${e.id}" title="Apagar de vez">${ic("trash") || "✕"}</button></div>`).join("") + `<div class="set-row"><button class="btn sm" data-act="trEmpty">Esvaziar lixeira</button></div>` : `<p class="meta" style="margin:0">Vazia. Tarefas apagadas ficam aqui por ${TRASH_DAYS} dias.</p>`}
  <h4 style="margin:12px 0 4px">🕘 Backups neste aparelho <span class="meta">(últimos ${BAK_MAX})</span></h4>
  ${bl.length ? bl.map(b => `<div class="set-row"><span style="flex:1;min-width:0">${fdt(b.ts)}<br><span class="meta">${b.tasks} tarefa(s)${b.trash ? " · " + b.trash + " na lixeira" : ""}</span></span><button class="btn sm" data-act="bakRestore" data-k="${b.key}">Restaurar</button></div>`).join("") : `<p class="meta" style="margin:0">O primeiro backup é feito poucos segundos depois de abrir o app.</p>`}
  <div class="set-row"><button class="btn sm" data-act="bakNow">Fazer backup agora</button></div>`;
}
const stabs = () => [["Aparência", "🎨", /Ícone|Temas|Aparência/], ...state.boards.map(b => ["b:" + b.id, "📋", null, b.name]), ["Tipos e tags", "🧩", /Tipos de tarefa|Respostas prontas|Tags|Campos/], ["Segurança", "🔒", /Segurança|Bloqueio/], ["Avisos", "🔔", /Avisos|Sons|Calendário/], ["App e dados", "☁", /./]];
ui.stab = ui.stab || "Aparência";
function stabShow(name) { ui.stab = name; $$(".modal .m-body > section[data-stab]").forEach(e => { e.hidden = e.dataset.stab !== name; }); $$(".set-tabs button").forEach(b => { const on = b.dataset.v === name; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); const b = $(".modal .m-body"); if (b) b.scrollTop = 0; }
function settingsTabs() {
  const body = $(".modal .m-body"); if (!body) return; const secs = [...body.children].filter(e => e.tagName === "SECTION"); if (!secs.length) return;
  const ST = stabs(); secs.forEach(sec => { if (sec.dataset.stab) return; const h = (($("h3", sec) || {}).textContent) || ""; sec.dataset.stab = (ST.find(m => m[2] && m[2].test(h)) || ST[ST.length - 1])[0]; });
  body.insertAdjacentHTML("afterbegin", `<div class="set-tabs" role="tablist" aria-label="Seções das configurações">${ST.map(([n, i, , lb]) => `<button role="tab" data-act="stab" data-v="${n}" aria-selected="false">${i} ${esc(lb || n)}</button>`).join("")}</div>`);
  stabShow(ST.some(t => t[0] === ui.stab) ? ui.stab : "Aparência");
}
{ const _sv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (o) { const p = this.closest && this.closest("[data-stab]"); if (p && p.hidden) stabShow(p.dataset.stab); return _sv.call(this, o); }; }
function openSettings() {
  Object.keys(SKIN_DEF).forEach(skinFont);
  ui.overlay = "set"; ui.drawer = null; const s = state.settings, seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(s[key]) === String(v) ? "on" : ""}" data-act="setOpt" data-k="${key}" data-v="${v}">${l}</button>`).join("")}</div>`;
  const hasDemo = state.tasks.some(t => t.demo);
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal" role="dialog" aria-label="Configurações"><div class="d-head" style="border-top:0"><h2>Configurações</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="set-go"><button type="button" data-act="setGo" data-v="relatorios"><span>📊</span><b>Relatórios</b><small>Números e gráficos do seu ritmo</small></button><button type="button" data-act="setGo" data-v="manual"><span>📘</span><b>Manual do Usuário</b><small>Tudo o que o app faz, passo a passo</small></button><button type="button" class="set-sync" data-act="syncAndUpdate"><span>⟳</span><b>Sincronizar e atualizar tudo</b><small>Salva, sincroniza (GitHub e arquivo) e baixa a versão mais nova do app</small></button><button type="button" data-act="syncAllNow"><span>☁️</span><b>Só sincronizar agora</b><small>Sem recarregar o app</small></button></div><div class="m-body">
  <section id="sec-icon"><h3>🖼 Ícone do app</h3><p class="meta skin-hint">Escolha o ícone: ele muda na hora no logo do app, na aba do navegador e nos ícones que o navegador usa ao instalar.</p><div class="ic-grid" id="ic-grid">${iconGrid()}</div><p class="meta" style="margin:8px 0 0">Se o app já está instalado na tela inicial do celular, o ícone de lá só troca depois que você remover e adicionar o app de novo.</p></section>
  <section id="sec-skins"><h3>🎨 Temas</h3><p class="meta skin-hint">Toque num tema para aplicar na hora. Cada um troca cores, fundo, fonte e o arredondamento dos cartões. O <b>✕</b> no canto de cada tema apaga ele da lista (dá para trazer de volta no fim da lista).</p><div class="skin-grid" id="skin-grid">${skinGrid()}</div></section>
  <section><h3>Aparência</h3>
    <div class="set-row"><span class="lbl" style="width:110px">Tema</span>${seg("theme", [["auto", "Automático"], ["light", "Claro"], ["dark", "Escuro"]])}</div>
    <div class="set-row"><span class="lbl" style="width:110px">Cor de destaque</span><div class="hues">${ACCENTS.map(([h, n]) => `<button class="hue ${s.accent === h ? "on" : ""}" style="--h:${h}" data-act="setOpt" data-k="accent" data-v="${h}" title="${n}" aria-label="${n}"></button>`).join("")}</div></div>
    <div class="set-row"><span class="lbl" style="width:110px">Modo calmo</span><button class="btn calm-btn ${s.calm ? "on" : ""}" data-act="calm">${ic("leaf")}${s.calm ? "Ligado: sem animações e sem sons" : "Desligado"}</button></div>
    <div class="set-row"><span class="lbl" style="width:110px">Efeito 3D</span>${seg("depth", [[0, "Desligado"], [1, "Suave"], [2, "Total"]])}</div>
    <div class="set-row"><span class="lbl" style="width:110px">Vidro e luz</span>${seg("glass", [["on", "Ligado"], ["off", "Desligado"]])}</div>
    <div class="set-row"><span class="lbl" style="width:110px">Abertura da Órbita</span>${seg("orbIntro", [["always", "Sempre"], ["first", "Só na 1ª vez"], ["off", "Desligada"]])}</div>
    <div class="set-row"><span class="lbl" style="width:110px">Abertura do Quadro</span>${seg("boardIntro", [["always", "Sempre"], ["first", "Só na 1ª vez"], ["off", "Desligada"]])}<button class="btn sm" data-act="bdReplay">Rever</button></div>
    <div class="set-row"><span class="lbl" style="width:110px">Cartões</span>${seg("density", [["normal", "Confortável"], ["compact", "Compacto"], ["min", "Mínimo"]])}</div><div class="set-row"><span class="lbl" style="width:110px">Concluídos</span>${(s.doneMini = s.doneMini || "on", "")}${seg("doneMini", [["on", "Pequenos"], ["off", "Normais"]])}</div><div class="set-row"><span class="lbl" style="width:110px">Abrir cards</span>${(s.dMode = s.dMode || "center", "")}${seg("dMode", [["center", "No centro (Spotlight)"], ["side", "Na lateral"]])}</div><div class="set-row"><span class="lbl" style="width:110px">Desempenho</span>${(s.perf = s.perf || "auto", "")}${seg("perf", [["auto", "Automático"], ["lite", "Mais leve"], ["full", "Mais bonito"]])}</div><div class="set-row"><span class="lbl" style="width:110px">Fonte do app</span>${(s.appFont = s.appFont || "mono", "")}${seg("appFont", [["mono", "JetBrains Mono (todos os temas)"], ["tema", "A de cada tema"]])}</div><div class="set-row"><span class="lbl" style="width:110px">Abrir o Notebook</span>${(s.nbAnim = s.nbAnim || "on", "")}${seg("nbAnim", [["on", "Com animação do diário"], ["off", "Sem animação"]])}</div><div class="set-row nb-cvset"><span class="lbl" style="width:110px">Capa do diário</span><input class="inp" data-in="nbCoverT" maxlength="40" value="${esc(s.nbCoverT ?? "Notebook")}" placeholder="Título (deixe em branco para não mostrar)" aria-label="Título da capa do diário"><input class="inp" data-in="nbCoverS" maxlength="60" value="${esc(s.nbCoverS || "")}" placeholder="Frase abaixo do título (opcional)" aria-label="Frase da capa do diário"><button class="btn sm" data-act="nbAnimTest" title="Ver a animação agora">▶ Ver</button></div>${s.tabOrder ? `<div class="set-row"><span class="lbl" style="width:110px">Abas do topo</span><button class="btn" data-act="tabOrderReset">Restaurar a ordem original</button></div>` : ""}<div class="set-row"><span class="lbl" style="width:110px">Tamanho</span><input type="range" min="70" max="160" step="5" value="${+state.settings.cardSize || 100}" data-in="cardSize" aria-label="Tamanho dos cartões" style="flex:1;max-width:260px"><b id="cs_v" style="min-width:44px">${+state.settings.cardSize || 100}%</b><button class="btn sm ghost" data-act="cardSizeReset">Padrão</button></div></section>
  ${state.boards.map(bd => { const sl = bSla(bd), cur = bd.id === ui.board, fl = s.savedF.filter(x => !x.board || x.board === bd.id); return `<section ${cur ? 'id="sec-desk" ' : ""}data-stab="b:${bd.id}"><h3>📋 ${esc(bd.name)}</h3>
    <p class="meta" style="margin:0 0 6px">Ajustes só deste quadro. ${cur ? "É o quadro aberto agora." : ""}</p>
    <div class="set-row"><span class="lbl" style="width:110px">Nome do quadro</span><input class="inp" value="${esc(bd.name)}" data-in="bdName" data-id="${bd.id}" id="bdn_${bd.id}" aria-label="Nome do quadro"></div>
    <div class="set-row"><span class="lbl" style="width:110px">Modelo padrão</span><select class="inp" data-in="bdModel" data-id="${bd.id}" aria-label="Modelo padrão das novas tarefas"><option value="">Nenhum</option>${state.models.map(m => `<option value="${m.id}" ${bd.model === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></div>
    <div class="set-row"><button class="btn" data-act="impOpen" data-id="${bd.id}">Importar chamados para este quadro (texto ou CSV)</button></div>
    <div class="set-row"><span class="lbl" style="width:110px">Prazo automático (SLA)</span><button class="btn ${sl.on ? "on" : ""}" data-act="slaToggle" data-id="${bd.id}">${sl.on ? "Ligado" : "Desligado"}</button><span class="meta">Tarefas novas sem prazo recebem um prazo pela prioridade.</span></div>
    <div class="set-row">${PRI.map((p, i) => `<label class="meta" style="display:flex;align-items:center;gap:4px">${p}<input class="inp" style="width:62px" type="number" min="0" max="999" value="${sl.h[i]}" data-in="slaH" data-id="${bd.id}" data-p="${i}" aria-label="Horas para ${p}">h</label>`).join("")}</div>
    <h4 style="margin:10px 0 4px">Assinatura das mensagens</h4><textarea class="inp" rows="2" data-in="sigSet" data-id="${bd.id}" aria-label="Assinatura" style="width:100%">${esc(bSig(bd))}</textarea>
    <h4 style="margin:10px 0 4px">Filtros salvos</h4>${fl.length ? fl.map(x => `<div class="set-row"><input class="inp" value="${esc(x.name)}" data-in="fsName" data-id="${x.id}" aria-label="Nome do filtro"><button class="btn sm ghost" data-act="fsDel" data-id="${x.id}" title="Apagar">${ic("trash")}</button></div>`).join("") : `<p class="meta" style="margin:0">Abra este quadro, escolha filtros no topo e toque em ★ Salvar filtro.</p>`}</section>`; }).join("")}
  <section id="sec-resp"><h3>Respostas prontas</h3><p class="meta" style="margin:0 0 6px">Valem para todos os quadros. Variáveis: {nome} {chamado} {maquina} {patrimonio} {titulo} {assinatura}</p>
    ${state.replies.map(r => `<div class="tpl-box"><div class="set-row"><input class="inp" id="rp_${r.id}" value="${esc(r.name)}" data-in="rpName" data-id="${r.id}" aria-label="Nome da resposta"><button class="btn sm ghost" data-act="rpDel" data-id="${r.id}" title="Apagar">${ic("trash")}</button></div><textarea class="inp" rows="4" data-in="rpText" data-id="${r.id}" aria-label="Texto da resposta" style="width:100%">${esc(r.text)}</textarea></div>`).join("")}
    <div class="set-row"><button class="btn sm" data-act="rpAdd">${ic("plus")}Nova resposta</button></div></section>
  <section id="sec-safe"><h3>🛟 Segurança dos dados</h3><div id="safe-box"></div></section>
  <section id="sec-lock"><h3>🔒 Bloqueio do app</h3>${lkSection()}</section>
  <section><h3>Avisos de prazo</h3>
    <div class="set-row"><span class="lbl" style="width:140px">Resumo do dia ao abrir</span><button class="btn ${s.daily !== false ? "on" : ""}" data-act="dailyToggle">${s.daily !== false ? "Ligado" : "Desligado"}</button><span class="meta">Uma vez por dia, mostra quantas tarefas vencem hoje e quantas estão atrasadas.</span></div>
    <div class="set-row"><span class="lbl" style="width:140px">Horário de silêncio</span><button class="btn ${s.quiet.on ? "on" : ""}" data-act="quietToggle">${s.quiet.on ? "Ligado" : "Desligado"}</button><input class="inp" style="flex:none;width:110px" type="time" value="${s.quiet.s}" data-in="quietS" aria-label="Início do silêncio"><span>até</span><input class="inp" style="flex:none;width:110px" type="time" value="${s.quiet.e}" data-in="quietE" aria-label="Fim do silêncio"></div>
    <div class="set-row"><label for="s_hours">Avisar quando faltar até</label><input class="inp" style="flex:none;width:80px" id="s_hours" type="number" min="1" max="168" value="${s.notifyHours}" data-in="setHours"><span>horas</span></div>
    <div class="set-row">${"Notification" in window ? `<button class="btn" data-act="askNotif">Ativar avisos do navegador</button><span class="meta">Estado: ${({ granted: "ativados", denied: "bloqueados pelo navegador", default: "desativados" })[Notification.permission]}</span>` : `<span class="meta">Este navegador não oferece avisos do sistema. As pendências aparecem no sino.</span>`}</div></section>
  <section><h3>Sons dos alertas</h3>
    <div class="set-row"><span class="lbl" style="width:110px">Som</span>${seg("sound", [["on", "Ligado"], ["off", "Desligado"]])}<label for="s_vol" class="lbl">Volume</label><input id="s_vol" type="range" min="5" max="100" step="5" value="${s.volume ?? 60}" data-in="setVol" style="flex:1;min-width:100px"></div>
    <div class="set-row">${Object.entries(SOUNDS).map(([k, v]) => `<button class="btn sm" data-act="soundTest" data-v="${k}">${ic("play")}${v.n}</button>`).join("")}</div></section>
  <section><h3>Calendário</h3><div class="set-row"><span class="lbl" style="width:110px">Conta do Outlook</span>${seg("outlook", [["work", "Trabalho ou escola"], ["personal", "Pessoal (outlook.com)"]])}</div></section>
  <section><h3>Tipos de serviço</h3><p class="meta" style="margin:0 0 6px">Formatação, Descarte, Certificado digital… Cada tipo é um modelo de card: campos da aba Dados, checklist e mensagem de finalização.</p>
    ${state.templates.length ? `<div class="tags" style="margin-bottom:8px">${state.templates.map(tp => `<span class="tag on" style="--h:190">${esc(tpName(tp))}</span>`).join("")}</div>` : ""}
    <button class="btn sm main" data-act="tiposOpen">Abrir Tipos de serviço</button></section>
  <section><h3>Tags</h3><p class="meta" style="margin:0 0 6px">Servem para busca e referência. Renomeie, troque a cor ou apague aqui; a lista fica em ordem alfabética.</p>${tagsSorted().map(g => `<div class="set-row"><span class="tag" style="--h:${g.hue}">●</span><input class="inp" value="${esc(g.name)}" data-in="tagName" data-id="${g.id}" id="tg_${g.id}" aria-label="Nome da tag"><div class="hues">${HUES.map(h => `<button class="hue ${g.hue === h ? "on" : ""}" style="--h:${h}" data-act="tagHue" data-id="${g.id}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div><button class="icon-btn" data-act="tagDel" data-id="${g.id}" aria-label="Apagar tag">${ic("trash")}</button></div>`).join("")}<button class="btn sm" data-act="tagAdd">${ic("plus")}Nova tag</button></section>
  <section><h3>Status</h3><p class="meta" style="margin:0 0 6px">Aparecem no topo do cartão aberto e no cartão do quadro. Renomeie, troque a cor, mude a ordem ou apague.</p>${stEdHtml()}</section>
  <section><h3>Campos personalizados</h3><p class="meta" style="margin:0 0 6px">Aparecem em todas as tarefas e no CSV.</p>${state.fields.map(f => `<div class="set-row"><input class="inp" value="${esc(f.name)}" data-in="fieldName" data-id="${f.id}" id="fd_${f.id}" aria-label="Nome do campo"><select class="inp" style="flex:none;width:110px" data-in="fieldType" data-id="${f.id}" id="ft_${f.id}" aria-label="Tipo">${[["text", "Texto"], ["number", "Número"], ["date", "Data"], ["url", "Link"]].map(([v, l]) => `<option value="${v}" ${f.type === v ? "selected" : ""}>${l}</option>`).join("")}</select><button class="icon-btn" data-act="fieldDel" data-id="${f.id}" aria-label="Apagar campo">${ic("trash")}</button></div>`).join("")}<button class="btn sm" data-act="fieldAdd">${ic("plus")}Novo campo</button></section>
  <section><h3>Aplicativo</h3><p class="meta" style="margin:0 0 6px">Busca a versão mais nova do app (a do GitHub) e recarrega. Suas tarefas, quadros, modelos e anexos ficam como estão.</p><div class="set-row"><button class="btn upd-btn" data-act="appUpdate">${ic("ref")}<span>Atualizar app</span></button><button class="btn sm" data-act="appInstall" id="btn-install">⤓ Instalar app</button></div><p class="meta" id="install-msg" style="margin:6px 0 0"></p>
    <h3 style="margin-top:14px">Layout da tela</h3><p class="meta" style="margin:0 0 6px">Use <b>Celular</b> ou <b>Computador</b> se o aparelho não for reconhecido sozinho. A página recarrega, seus dados ficam como estão.</p><div class="seg">${[["auto", "Automático"], ["mobile", "Celular"], ["desktop", "Computador"]].map(([v, l]) => `<button class="${(localStorage.getItem("orbita_layout") || "auto") === v ? "on" : ""}" data-act="layoutSet" data-v="${v}">${l}</button>`).join("")}</div></section>
  <section><h3>Sincronizar entre computadores</h3>${gistBox()}</section>
  <section><h3>Arquivamento automático</h3><p class="meta" style="margin:0 0 6px">Tarefas concluídas há mais tempo que o prazo abaixo vão sozinhas para o arquivo. Elas saem do quadro, mas continuam nos relatórios e na busca, e dá para restaurar.</p>
    <div class="set-row"><span class="lbl" style="width:110px">Arquivar sozinho</span><button class="btn ${AA().on ? "on" : ""}" data-act="aaToggle">${AA().on ? "Ligado" : "Desligado"}</button><label class="meta" style="display:flex;align-items:center;gap:4px">após<input class="inp" style="width:62px" type="number" min="1" max="365" value="${AA().days}" data-in="aaDays" aria-label="Dias em Concluídas antes de arquivar">dias</label></div>
    <div class="set-row"><button class="btn" data-act="aaNow">Arquivar agora as que já passaram do prazo</button><button class="btn" data-act="archView">Ver arquivadas (${state.tasks.filter(t => t.archived).length})</button></div></section>
  <section><h3>💾 Espaço usado</h3><div id="store-box"><p class="meta">Medindo…</p></div></section>
  <section><h3>Dados</h3><p class="meta" style="margin:0 0 6px">${esc(saveInfo()[1])}. ${FS_OK ? "Com um arquivo de dados conectado, cada alteração é gravada nele sozinha (Ctrl+S grava na hora)." : EMBED ? "Aberto pelo Claude, os dados ficam na sua conta. Para gravar em um arquivo .json no computador, abra o arquivo .html no Chrome ou Edge." : "Este navegador não grava direto em arquivo. Use Chrome ou Edge, ou baixe backups."}</p>${FS_OK ? `<div class="set-row">${handle ? `<button class="btn main" data-act="fileSave">Salvar agora</button><button class="btn" data-act="fileDisconnect">Desconectar arquivo</button>` : pendingHandle ? `<button class="btn main" data-act="fileReconnect">Reconectar arquivo</button><button class="btn" data-act="fileDisconnect">Desconectar arquivo</button>` : `<button class="btn main" data-act="fileCreate">Criar arquivo de dados</button><button class="btn" data-act="fileOpen">Abrir arquivo existente</button>`}</div>` : ""}<div class="set-row"><button class="btn" data-act="exportJson">Baixar backup (JSON)</button><button class="btn" data-act="importJson">Restaurar backup</button><button class="btn" data-act="csv">Baixar CSV</button></div>
    <div class="set-row">${hasDemo ? `<button class="btn" data-act="clearDemo">Remover tarefas de exemplo</button>` : ""}<button class="btn" data-act="unarchive">Desarquivar tudo (${state.tasks.filter(t => t.archived).length})</button><button class="btn danger" data-act="reset">${ui.armed === "reset" ? "Clique de novo para apagar tudo" : "Apagar tudo e recomeçar"}</button></div></section>
  </div></div>`;
  settingsTabs(); safeBox(); storeBox();
}
const fmtB = n => n >= 1073741824 ? (n / 1073741824).toFixed(1).replace(".", ",") + " GB" : n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
async function storeBox() {
  const box = $("#store-box"); if (!box) return; const data = new Blob([JSON.stringify(state)]).size, nT = state.tasks.length, nN = (state.notes || []).length;
  let est = null, pers = null; try { est = await navigator.storage.estimate(); } catch {} try { pers = await navigator.storage.persisted(); } catch {}
  const use = est && est.usage || 0, quota = est && est.quota || 0, pct = quota ? Math.min(100, use / quota * 100) : 0, lsOk = data < 4.5e6;
  box.innerHTML = `<div class="store-bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct.toFixed(1)}" aria-label="Espaço usado no navegador"><i style="width:${Math.max(pct, .8)}%"></i></div>
    <p class="meta" style="margin:6px 0 0"><b>${fmtB(use)}</b> usados de <b>${quota ? fmtB(quota) : "?"}</b> que este navegador libera para o app (${pct < 1 ? "menos de 1" : pct.toFixed(0)}%). Tarefas e páginas: ${fmtB(data)} (${nT} tarefa${nT === 1 ? "" : "s"}, ${nN} página${nN === 1 ? "" : "s"}); o resto são imagens, anexos e backups.</p>
    <p class="meta" style="margin:6px 0 0">Os dados ficam no banco interno do navegador (IndexedDB), que aguenta centenas de MB. ${lsOk ? "Uma cópia extra também fica no armazenamento rápido." : "Os dados passaram de 4,5 MB, então a cópia extra no armazenamento rápido foi desligada; o banco interno continua guardando tudo."} Tarefas concluídas vão para o arquivo sozinhas (veja Arquivamento automático), o que mantém o quadro leve.</p>
    <div class="set-row" style="margin-top:6px">${pers ? `<span class="meta">✓ Protegido: o navegador não apaga estes dados sozinho para liberar espaço.</span>` : `<button class="btn sm" data-act="storePersist">Proteger contra limpeza automática</button><span class="meta">Pede ao navegador para nunca apagar estes dados quando o disco enche.</span>`}</div>`;
}
function openHelp() {
  ui.overlay = "help"; const row = (k, d) => `<div class="set-row"><span style="width:150px">${k.split(" ").map(x => `<kbd>${x}</kbd>`).join(" ")}</span><span>${d}</span></div>`;
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal" role="dialog" aria-label="Atalhos"><div class="d-head" style="border-top:0"><h2>Atalhos e truques</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body"><section>
  ${row("Ctrl K ou Ctrl Espaço", "Spotlight: buscar tarefas, comandos e fazer contas")}${row("Ctrl Shift D", "Alternar layout Celular / Computador")}${row("Roda do mouse / deslizar", "Sobre o nome do quadro: alterna entre os quadros")}${row("Alt L", "Bloquear o app")}${row("Alt N", "Nova tarefa de qualquer lugar")}${row("Alt Q", "Novo quadro")}${row("Alt Shift C", "Abrir as configurações")}${row("Ctrl Alt R", "Atualizar o app (sem apagar dados)")}${row("Ctrl S", "Gravar no arquivo de dados agora")}${row("N", "Nova tarefa")}${row("1 a 8", "Quadro, Órbita, Lista, Agenda, Foco do dia, Relatórios, Notebook, Manual")}${row("?", "Abrir esta ajuda")}${row("Botão direito", "No cartão: prioridade, prazo, mover, tags e mais")}${row("Esc", "Fechar janelas")}</section>
  <section><h3>Captura rápida</h3><p style="margin:0">No campo no fim de cada coluna, ou no Ctrl K, escreva tudo em uma linha:</p><p class="mono" style="margin:6px 0">Trocar toner #CH-48300 !alta @amanha +Hardware</p>
  ${row("#texto", "número do chamado")}${row("!alta", "prioridade: critica, alta, media, baixa ou 1 a 4")}${row("@hoje", "prazo: hoje, amanha, +3 (dias) ou 25/12")}${row("+tag", "adiciona a tag e cria se não existir")}</section></div></div>`;
}
function openBell() {
  ui.overlay = "bell"; const p = pending();
  $("#layer").innerHTML = `<div class="scrim" style="background:none" data-act="close"></div><div class="pop" role="dialog" aria-label="Pendências"><h3>Pendências</h3>${p.map(({ t, di }) => `<div class="note-wrap"><button class="note p${t.priority}" data-act="open" data-id="${t.id}"><b>${esc(t.title)}</b><small><span class="due ${di.cls}">${di.label}</span> · ${PRI[t.priority]} · ${state.boards.length > 1 ? esc(bname(t)) + " · " : ""}${esc(col(t.col).name)}${t.ticket ? " · #" + esc(t.ticket) : ""}</small></button><div class="snz"><span class="meta">💤 Soneca:</span><button class="chip" data-act="snooze" data-id="${t.id}" data-h="1">1 h</button><button class="chip" data-act="snooze" data-id="${t.id}" data-h="3">3 h</button><button class="chip" data-act="snooze" data-id="${t.id}" data-h="tm">Amanhã 8h</button></div></div>`).join("") || `<div class="empty">Nenhum prazo vencido ou próximo.</div>`}</div>`;
}
/* avisos da abertura: juntados num só aviso discreto */
const BOOT = { q: [], t: 0, end: 0 };
function bootMsg(key, msg, action, fn) {
  if (!BOOT.end) BOOT.end = Date.now() + 5200; if (Date.now() > BOOT.end + 400) return toast(msg, action, fn);
  BOOT.q.push({ key, msg, action, fn }); clearTimeout(BOOT.t); BOOT.t = setTimeout(bootFlush, Math.max(200, BOOT.end - Date.now()));
}
function bootFlush() { let q = BOOT.q; BOOT.q = []; BOOT.end = 1; if (!q.length) return; if (q.some(x => x.key === "daily")) q = q.filter(x => x.key !== "due"); const a = q.find(x => x.action); toast(q.map(x => x.msg).join("  ·  "), a && a.action, a && a.fn); }
function toast(msg, action, fn) {
  const el = document.createElement("div"); el.className = "toast"; el.innerHTML = `<span>${esc(msg)}</span>`;
  if (action) { const b = document.createElement("button"); b.textContent = action; b.onclick = () => { fn(); el.remove(); }; el.append(b); }
  $("#toasts").append(el); setTimeout(() => el.remove(), action ? 8000 : 4000);
}
function checkDue(first) {
  if (inQuiet()) { if (!first) renderChrome(); return; }
  const fresh = pending().filter(p => !notified[p.t.id + ":" + p.st + ":" + p.t.due]);
  if (!fresh.length) { if (!first) renderChrome(); return; }
  fresh.forEach(p => { notified[p.t.id + ":" + p.st + ":" + p.t.due] = 1; });
  try { localStorage.setItem(LSN, JSON.stringify(notified)); } catch {}
  const over = fresh.filter(p => p.st === "over").length, msg = fresh.length === 1 ? `${fresh[0].t.title}: ${fresh[0].di.label.toLowerCase()}` : `${fresh.length} tarefas pedem atenção${over ? ` (${over} atrasada${over > 1 ? "s" : ""})` : ""}`;
  playSound(fresh.some(p => p.st === "over" && p.t.priority === 0) ? "crit" : over ? "over" : "soon");
  if (first) bootMsg("due", msg, "Ver", () => acts.bell()); else toast(msg, "Ver", () => acts.bell());
  try { if ("Notification" in window && Notification.permission === "granted") new Notification("Órbita Kanban", { body: msg }); } catch {}
  renderChrome();
}
async function saveFile(name, data) {
  try { const d = window.claude && window.claude.use ? await window.claude.use("downloads") : null; if (d) { await d.save({ filename: name, data }); return toast("Arquivo salvo"); } } catch (e) { if (e && (e.code === "declined" || e.code === "rate_limited")) return; }
  try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data])); a.download = name; document.body.append(a); a.click(); a.remove(); } catch { toast("Não foi possível baixar o arquivo aqui"); }
}

/* ---------- sons: um timbre para cada tipo de alerta (sintetizados, sem arquivos) ---------- */
const SOUNDS = {
  crit: { n: "Crítica atrasada", seq: [[392, 0, .13, "square"], [392, .17, .13, "square"], [294, .34, .4, "square"]] },
  over: { n: "Tarefa atrasada", seq: [[330, 0, .18, "sawtooth"], [247, .22, .36, "sawtooth"]] },
  soon: { n: "Prazo chegando", seq: [[660, 0, .16, "sine"], [880, .18, .3, "sine"]] },
  done: { n: "Tarefa concluída", seq: [[523, 0, .12, "triangle"], [659, .1, .12, "triangle"], [784, .2, .12, "triangle"], [1047, .3, .4, "triangle"]] },
  timer: { n: "Cronômetro", seq: [[988, 0, .07, "sine"], [1319, .08, .09, "sine"]] }
};
let actx = null; const lastSound = {};
function playSound(k, force) {
  if (!force && (state.settings.sound === "off" || state.settings.calm)) return; const now = Date.now(); if (now - (lastSound[k] || 0) < 400) return; lastSound[k] = now;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume();
    const t0 = actx.currentTime + .03, vol = clamp((state.settings.volume ?? 60) / 100, 0, 1) * .3;
    SOUNDS[k].seq.forEach(([f, at, dur, type]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t0 + at); g.gain.exponentialRampToValueAtTime(type === "sine" || type === "triangle" ? vol : vol * .45, t0 + at + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0 + at); o.stop(t0 + at + dur + .05); });
  } catch {}
}
addEventListener("pointerdown", () => { try { if (actx && actx.state === "suspended") actx.resume(); } catch {} });   // o navegador só libera som depois do primeiro clique

/* ---------- bloco de tempo: Outlook na web e arquivo .ics ---------- */
function blockOf(t) { return t.block ? Object.assign({}, t.block) : { d: t.due ? t.due.slice(0, 10) : dkey(Date.now()), s: t.due.length > 10 ? t.due.slice(11) : pad2((new Date().getHours() + 1) % 24) + ":00", m: 60 }; }
function blockTimes(b) { const a = new Date(b.d + "T" + (b.s || "09:00")); return [a, new Date(+a + (b.m || 60) * 6e4)]; }
function blockText(t) { return [t.ticket ? "Chamado: #" + t.ticket : "", ...infoOf(t).map(([, n, v]) => n + ": " + v), "Prioridade: " + PRI[t.priority], "Quadro: " + bname(t) + " · " + col(t.col).name, t.desc, t.check.length ? "Checklist:\n" + t.check.map(c => (c.d ? "[x] " : "[ ] ") + c.t).join("\n") : ""].filter(Boolean).join("\n\n"); }
function outlookUrl(t) {
  const [a, z] = blockTimes(blockOf(t)); if (isNaN(a)) return "#";
  const base = state.settings.outlook === "personal" ? "https://outlook.live.com" : "https://outlook.office.com";
  const q = { path: "/calendar/action/compose", rru: "addevent", allday: "false", subject: (t.ticket ? "[#" + t.ticket + "] " : "") + t.title, startdt: a.toISOString(), enddt: z.toISOString(), body: blockText(t).replace(/\n/g, "<br>") };
  return base + "/calendar/0/deeplink/compose?" + Object.entries(q).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
}
function icsText(t) {
  const [a, z] = blockTimes(blockOf(t)), f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), e = x => String(x).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Orbita Kanban//PT-BR", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:" + t.id + "@orbita-kanban", "DTSTAMP:" + f(new Date()), "DTSTART:" + f(a), "DTEND:" + f(z),
    "SUMMARY:" + e((t.ticket ? "[#" + t.ticket + "] " : "") + t.title), "DESCRIPTION:" + e(blockText(t)), "TRANSP:OPAQUE", "X-MICROSOFT-CDO-BUSYSTATUS:BUSY", "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Lembrete", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/* ---------- observações em texto rico (diário da tarefa) ---------- */
const RT_OK = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, SPAN: 1, FONT: 1, DIV: 1, P: 1, BR: 1, UL: 1, OL: 1, LI: 1, A: 1 };
function cleanHTML(html) {   // só deixa passar formatação simples: nada de script, estilo solto ou atributo estranho
  const tpl = document.createElement("template"); tpl.innerHTML = String(html || ""); const okc = v => /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i.test(String(v).trim());
  (function walk(n) { [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) return;
    if (c.nodeType !== 1 || !RT_OK[c.tagName]) { if (c.nodeType === 1 && !/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH)$/i.test(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); } else c.remove(); return; }
    const fw = c.style.fontWeight, fs = c.style.fontStyle, td = c.style.textDecorationLine || c.style.textDecoration, col = c.style.color, bg = c.style.backgroundColor, fc = c.getAttribute("color"), href = c.getAttribute("href");
    [...c.attributes].forEach(a => c.removeAttribute(a.name));
    if (/^(bold|[6-9]00)$/.test(fw)) c.style.fontWeight = "bold"; if (fs === "italic") c.style.fontStyle = "italic"; if (/^(underline|line-through)( (underline|line-through))?$/.test(td)) c.style.textDecoration = td;
    if (col && okc(col)) c.style.color = col; if (bg && okc(bg)) c.style.backgroundColor = bg; if (fc && okc(fc)) c.setAttribute("color", fc);
    if (c.tagName === "A" && /^https?:\/\//i.test(href || "")) { c.setAttribute("href", href); c.setAttribute("target", "_blank"); c.setAttribute("rel", "noopener"); }
    walk(c); }); })(tpl.content);
  return tpl.innerHTML;
}
const plain = html => { if (!html) return ""; const d = document.createElement("template"); d.innerHTML = cleanHTML(html).replace(/<(br|\/div|\/p|\/li)>/gi, "$&\n"); return d.content.textContent.trim(); };
document.addEventListener("mousedown", e => { if (e.target.closest(".rt-bar")) e.preventDefault(); });   // a barra não rouba a seleção do texto
document.addEventListener("paste", e => { const fs = e.clipboardData ? [...e.clipboardData.files] : []; if (fs.length && cur()) { e.preventDefault(); return void addFiles(cur(), fs); } if (!e.target.closest || !e.target.closest(".rt")) return; e.preventDefault(); try { document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain")); } catch {} });

/* ---------- modelos de checklist (por tag) ---------- */
const tplFor = () => state.templates.slice().sort((a, b) => a.name.localeCompare(b.name));
/* o checklist da tarefa mudou depois de aplicado um modelo? Compara com o modelo e oferece sobrescrevê-lo */
const ckList = t => t.check.map(c => c.t.trim()).filter(Boolean), ckSig = a => a.map(norm).sort().join("\u0001");
function tplDiff(t) {
  const tp = t && t.tplId && state.templates.find(x => x.id === t.tplId); if (!tp || !t.tplBase) return null;
  const cur = ckList(t), sig = ckSig(cur); if (sig === ckSig(t.tplBase)) return null;
  const tn = new Set(tp.items.map(x => norm(x.trim()))), cn = new Set(cur.map(x => norm(x))), add = cur.filter(x => !tn.has(norm(x))), rem = tp.items.filter(x => x.trim() && !cn.has(norm(x.trim())));
  return add.length || rem.length ? { tp, add, rem, sig, cur } : null;
}
function askTplSync(id) {
  const t = task(id), d = tplDiff(t); if (!d || t.tplAsked === d.sig || ui.overlay) return; t.tplAsked = d.sig; save();
  const li = (a, s) => a.slice(0, 6).map(x => `<li class="${s}">${s === "plus" ? "+" : "−"} ${esc(x)}</li>`).join("") + (a.length > 6 ? `<li class="meta">… e mais ${a.length - 6}</li>` : "");
  ui.overlay = "tplsync";
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal enter" role="dialog" aria-label="Atualizar modelo"><div class="d-head" style="border-top:0"><h2>Atualizar o modelo?</h2></div><div class="m-body">
    <p style="margin:0 0 8px">Você mudou o checklist de <b>${esc(t.title)}</b>, que veio do modelo <b>“${esc(d.tp.name)}”</b>. Quer guardar essas mudanças no modelo para as próximas tarefas?</p>
    <ul class="tpl-diff">${li(d.add, "plus")}${li(d.rem, "minus")}</ul>
    <div class="set-row" style="margin-top:12px;flex-wrap:wrap"><button class="btn main" data-act="tplSyncOver" data-id="${t.id}">Sobrescrever modelo</button><button class="btn" data-act="tplSyncNew" data-id="${t.id}">Salvar como novo</button><button class="btn ghost" data-act="close">Agora não</button></div></div></div>`;
}
/* campo novo em "Informações adicionais" que não existe no modelo do cartão: oferece incluir no modelo */
function xDiff(t) {
  const m = modelOf(t), have = new Set(m.fields.map(f => norm(f.name.trim()))), asked = new Set(t.xAsk || []);
  const seen = new Set(), list = t.extra.filter(x => { const k = norm((x.k || "").trim()); if (!k || have.has(k) || asked.has(k) || seen.has(k)) return false; seen.add(k); return true; });
  return list.length ? { m, list } : null;
}
function askXSync(id) {
  const t = task(id); if (!t || ui.overlay) return; const d = xDiff(t); if (!d) return;
  ui.overlay = "xsync";
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal enter" role="dialog" aria-label="Atualizar modelo"><div class="d-head" style="border-top:0"><h2>Atualizar o modelo?</h2></div><div class="m-body">
    <p style="margin:0 0 8px">Você adicionou ${d.list.length > 1 ? "campos" : "um campo"} em <b>${esc(t.title)}</b> que não ${d.list.length > 1 ? "existem" : "existe"} no modelo <b>“${esc(d.m.name)}”</b>. Quer incluir no modelo para as próximas tarefas?</p>
    <ul class="tpl-diff">${d.list.slice(0, 8).map(x => `<li class="plus">+ ${esc(x.k)}${x.v ? ` <span class="meta">(${esc(String(x.v).slice(0, 40))})</span>` : ""}</li>`).join("")}</ul>
    <div class="set-row" style="margin-top:12px;flex-wrap:wrap"><button class="btn main" data-act="xSyncYes" data-id="${t.id}">Adicionar ao modelo</button><button class="btn" data-act="xSyncNo" data-id="${t.id}">Só nesta tarefa</button></div></div></div>`;
}
function tplSyncBanner(t) {
  const d = tplDiff(t); if (!d) return "";
  return `<div class="tpl-sync"><span>Checklist diferente do modelo <b>“${esc(d.tp.name)}”</b>${d.add.length ? ` · <i class="plus">+${d.add.length}</i>` : ""}${d.rem.length ? ` · <i class="minus">−${d.rem.length}</i>` : ""}</span><button class="btn sm main" data-act="tplSyncOver" data-id="${t.id}">Sobrescrever modelo</button><button class="btn sm" data-act="tplSyncNew" data-id="${t.id}">Salvar como novo</button></div>`;
}
function tplRow(t) {
  const list = tplFor(t), f = ui.tplForm;
  return tplSyncBanner(t) + `<div class="set-row">${t.check.length && !f ? `<button class="btn sm" data-act="tplForm">Salvar como modelo</button>` : ""}</div>` +
    (f ? `<div class="set-row"><input class="inp" id="d_tplname" placeholder="Nome do modelo" aria-label="Nome do modelo" value=""><button class="btn sm main" data-act="tplSave">Salvar</button><button class="btn sm ghost" data-act="tplForm">Cancelar</button></div><span class="meta">Um modelo com o mesmo nome é atualizado. Depois, ele aparece em <b>Tipo de tarefa</b>.</span>` : "");
}
/* ---------- Tipos de tarefa: criar / editar / apagar, com checklist + mensagem de finalização ---------- */
const tpName = tp => tp.name.replace(/^Exemplo:\s*/i, "");
const repOpts = sel => `<option value="">Sem mensagem de finalização</option>` + state.replies.map(r => `<option value="${r.id}" ${sel === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("");
function tiposClose() { ui.tipoNewForm = false; const f = ui.tiposFrom; ui.tipoWiz = null; ui.tiposFrom = null; ui.tiposAuto = false; closeLayer(); if (f && task(f)) openTask(f); }

/* campos de Dados que cada tipo de tarefa usa (vazio = todos os campos do modelo) */
const tpModel = tp => state.models.find(m => m.id === tp.model) || state.models[0];
function tpFieldsHTML(tp) { const m = tpModel(tp), on = f => !Array.isArray(tp.fields) || tp.fields.includes(f.id), a = `data-id="${tp.id}" data-m="${m.id}"`;
  return `<div class="tp-fields" id="tpf_${tp.id}"><span class="meta">Campos que aparecem em <b>Dados</b> neste tipo</span>
    <div class="set-row tp-mrow"><span class="meta">Modelo</span><select class="inp" data-in="tplModel" data-id="${tp.id}" aria-label="Modelo de campos deste tipo">${state.models.map(x => `<option value="${x.id}" ${x.id === m.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
    <div class="set-row tp-mrow"><input class="inp" value="${esc(m.name)}" data-in="tmName" ${a} aria-label="Nome do modelo" placeholder="Nome do modelo"><button class="btn sm ghost" data-act="tmNew" ${a} title="Criar um modelo em branco">+ Novo</button><button class="btn sm ghost" data-act="tmDup" ${a} title="Duplicar este modelo">${ic("copy")}Duplicar</button><button class="btn sm ghost danger" data-act="tmDel" ${a} ${state.models.length < 2 ? "disabled" : ""} title="Apagar este modelo">${ic("trash")}</button></div>
    <div class="set-row"><span class="meta" style="flex:1">Marque os campos deste tipo. O nome e o tipo editados aqui valem para o modelo inteiro.</span><button class="btn sm ghost" data-act="tplFieldsAll" data-id="${tp.id}">Todos</button><button class="btn sm ghost" data-act="tplFieldsNone" data-id="${tp.id}">Nenhum</button></div>
    <div class="tp-flist">${m.fields.map(f => `<div class="tp-fr"><input type="checkbox" data-in="tplField" data-id="${tp.id}" data-v="${f.id}" ${on(f) ? "checked" : ""} aria-label="Mostrar ${esc(f.name)} neste tipo"><input class="inp" value="${esc(f.name)}" data-in="tfName" ${a} data-v="${f.id}" aria-label="Nome do campo"><select class="inp" data-in="tfType" ${a} data-v="${f.id}" aria-label="Tipo do campo">${FTYPES.map(([v, l]) => `<option value="${v}" ${f.type === v ? "selected" : ""}>${l}</option>`).join("")}</select><button class="icon-btn" data-act="tfDup" ${a} data-v="${f.id}" title="Duplicar campo" aria-label="Duplicar campo">${ic("copy")}</button><button class="icon-btn" data-act="tfDel" ${a} data-v="${f.id}" title="Apagar campo" aria-label="Apagar campo">${ic("x")}</button></div>`).join("") || `<span class="meta">Esse modelo ainda não tem campos.</span>`}</div>
    <div class="set-row"><select class="inp" id="tfnt_${tp.id}" aria-label="Tipo do novo campo">${FTYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><button class="btn sm" data-act="tfAdd" ${a}>+ Novo campo</button></div></div>`; }
const tpRefresh = () => state.templates.forEach(x => { const b = $("#tpf_" + x.id); if (b) b.outerHTML = tpFieldsHTML(x); });
const tmOf = el => state.models.find(m => m.id === el.dataset.m), tpOf = el => state.templates.find(x => x.id === el.dataset.id);
/* ===== Tipos de serviço: cada tipo é um modelo de card com campos (aba Dados), checklist e mensagem de finalização ===== */
const tpList = tp => { const m = tpModel(tp); return Array.isArray(tp.fields) ? tp.fields.filter(id => m.fields.some(f => f.id === id)) : m.fields.map(f => f.id); };
function tipoEditorHTML(tp) {
  const m = tpModel(tp), ids = tpList(tp), on = ids.map(id => m.fields.find(f => f.id === id)).filter(Boolean), off = m.fields.filter(f => !ids.includes(f.id)), a = `data-id="${tp.id}" data-m="${m.id}"`, ft = v => FTYPES.map(([k, l]) => `<option value="${k}" ${v === k ? "selected" : ""}>${l}</option>`).join(""), tab = ui.tipoTab || "campos", rp = state.replies.find(r => r.id === tp.reply);
  const ftl = v => (FTYPES.find(x => x[0] === v) || ["", "Texto"])[1];
  const T = (k, l, n) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-act="tipoTab" data-v="${k}">${l}${n !== undefined ? ` <i>${n}</i>` : ""}</button>`;
  const body = tab === "campos" ? `<div class="tpe-lead-row"><p class="meta tpe-lead">Esses são os campos que aparecem na aba <b>Dados</b> de uma tarefa deste tipo, nesta ordem.</p>${on.length ? `<button class="btn sm ghost" data-act="tfNone" ${a}>Tirar todos</button>` : ""}${off.length ? `<button class="btn sm ghost" data-act="tfAll" ${a}>Incluir todos</button>` : ""}</div>${!Array.isArray(tp.fields) && on.length > 6 ? `<div class="tpe-warn">Este tipo ainda está com <b>todos os ${on.length} campos</b>. Toque em <b>Tirar todos</b> e depois escolha só os que ele usa nos botões ＋ abaixo.</div>` : ""}
      <div class="tpe-list">${on.map((f, k) => `<div class="tpe-row"><div class="tpe-ord"><button class="icon-btn" data-act="tfMove" ${a} data-i="${k}" data-d="-1" ${k ? "" : "disabled"} aria-label="Subir ${esc(f.name)}">↑</button><button class="icon-btn" data-act="tfMove" ${a} data-i="${k}" data-d="1" ${k < on.length - 1 ? "" : "disabled"} aria-label="Descer ${esc(f.name)}">↓</button></div><input class="inp" value="${esc(f.name)}" data-in="tfName" ${a} data-v="${f.id}" aria-label="Nome do campo"><select class="inp" data-in="tfType" ${a} data-v="${f.id}" aria-label="Tipo do campo ${esc(f.name)}">${ft(f.type)}</select><button class="icon-btn tpe-x" data-act="tfOff" ${a} data-v="${f.id}" title="Tirar deste tipo" aria-label="Tirar ${esc(f.name)} deste tipo">${ic("x")}</button></div>`).join("") || `<div class="tpe-empty">Nenhum campo. Adicione o primeiro abaixo.</div>`}</div>
      <div class="tpe-add"><input class="inp" id="tfnn" list="tf_dl" placeholder="Adicionar campo: digite o nome ou escolha um existente" aria-label="Nome do campo para adicionar" autocomplete="off"><datalist id="tf_dl">${off.map(f => `<option value="${esc(f.name)}">${ftl(f.type)} · já existe</option>`).join("")}</datalist><select class="inp" id="tfnt" aria-label="Tipo do campo novo">${ft("text")}</select><button class="btn main" data-act="tfNew" ${a}>${ic("plus")}Adicionar</button></div>
      ${off.length ? `<div class="tpe-sug"><span class="meta">Campos que já existem e não estão aqui:</span>${off.map(f => `<button class="chip" data-act="tfOnB" ${a} data-v="${f.id}">＋ ${esc(f.name)}</button>`).join("")}</div>` : ""}
      <p class="meta tpe-tip">💡 O ✕ só tira o campo deste tipo (as informações já preenchidas nas tarefas não se perdem). Renomear um campo muda o nome em todos os tipos que usam ele.</p>`
    : tab === "check" ? `<p class="meta tpe-lead">Passos que entram no checklist quando você escolhe este tipo numa tarefa.</p>
      <div class="tpe-list">${tp.items.map((it, k) => `<div class="tpe-row ck"><span class="tpe-n">${k + 1}</span><input class="inp" value="${esc(it)}" data-in="tiItem" data-id="${tp.id}" data-i="${k}" aria-label="Item ${k + 1}"><div class="tpe-ord"><button class="icon-btn" data-act="tiMove" data-id="${tp.id}" data-i="${k}" data-d="-1" ${k ? "" : "disabled"} aria-label="Subir">↑</button><button class="icon-btn" data-act="tiMove" data-id="${tp.id}" data-i="${k}" data-d="1" ${k < tp.items.length - 1 ? "" : "disabled"} aria-label="Descer">↓</button></div><button class="icon-btn tpe-x" data-act="tiDel" data-id="${tp.id}" data-i="${k}" aria-label="Apagar item ${k + 1}">${ic("x")}</button></div>`).join("") || `<div class="tpe-empty">Sem passos ainda. Adicione o primeiro abaixo.</div>`}</div>
      <div class="tpe-add"><input class="inp" id="tia" placeholder="Novo passo e Enter (ex.: Fazer backup dos arquivos)" aria-label="Novo item do checklist"><button class="btn main" data-act="tiAdd" data-id="${tp.id}">${ic("plus")}Adicionar</button></div>
      <details class="tpe-bulk"><summary class="meta">Colar vários de uma vez</summary><textarea class="inp" id="tibulk" rows="4" placeholder="Um passo por linha"></textarea><button class="btn sm" data-act="tiBulk" data-id="${tp.id}">Adicionar todos</button></details>`
    : `<p class="meta tpe-lead">Mensagem que você copia para o cliente quando a tarefa deste tipo termina (botão na tarefa concluída).</p>
      <select class="inp" id="tpr_${tp.id}" data-in="tplReply" data-id="${tp.id}" aria-label="Mensagem de finalização">${repOpts(tp.reply || "")}</select>
      ${rp ? `<div class="tpe-msg"><span class="meta">Prévia com dados de exemplo</span><pre>${esc(rp.text.replace(/\{(\w+)\}/g, (m0, k) => ({ nome: "Maria Souza", chamado: "#CH-48213", maquina: "MTZNTBCML607", patrimonio: "004512", titulo: tp.name, assinatura: (state.settings.sig || "Suporte de TI") }[k] ?? m0)))}</pre></div>` : `<div class="tpe-empty">Nenhuma mensagem escolhida.</div>`}
      <p class="meta tpe-tip">Para escrever ou mudar o texto das mensagens, abra <b>Mensagens de finalização</b> no fim desta janela.</p>`;
  return `<div class="tpe" id="tpe">
    <div class="tpe-h"><div class="tpe-nm"><label class="meta" for="tpn_${tp.id}">Nome do modelo</label><input class="inp" id="tpn_${tp.id}" value="${esc(tp.name)}" data-in="tplName" data-id="${tp.id}"></div><div class="tpe-acts"><button class="btn sm" data-act="tipoDup" data-id="${tp.id}" title="Criar um tipo novo copiando este">${ic("copy")}Duplicar</button><button class="btn sm ghost danger" data-act="tipoDel" data-id="${tp.id}" title="Apagar este tipo (dá para desfazer)">${ic("trash")}</button></div></div>
    <div class="tpe-sum"><span>🗂 ${on.length} campo${on.length === 1 ? "" : "s"}</span><span>☑ ${tp.items.length} passo${tp.items.length === 1 ? "" : "s"}</span><span>✉ ${rp ? esc(rp.name) : "sem mensagem"}</span><span class="tpe-saved">✓ salva sozinho</span></div>
    <div class="tpe-tabs" role="tablist">${T("campos", "Campos do card", on.length)}${T("check", "Checklist", tp.items.length)}${T("msg", "Mensagem")}</div>
    <div class="tpe-body">${body}</div></div>`;
}
function tipoNewHTML() { const base = ui.tipoBase || ""; return `<div class="tpe" id="tpe"><h3 style="margin:0 0 4px">Novo modelo de card</h3><p class="meta" style="margin:0 0 12px">Dê um nome e escolha se quer começar do zero ou copiando um tipo que já existe (os campos, o checklist e a mensagem vêm junto e você ajusta depois).</p>
    <label class="meta" for="tn_name">Nome</label><input class="inp" id="tn_name" placeholder="Ex.: Formatação, Certificado digital, Troca de máquina" data-key="tipoCreate">
    <label class="meta" for="tn_base" style="margin-top:10px;display:block">Começar a partir de</label><select class="inp" id="tn_base"><option value="">Em branco (sem campos nem checklist)</option>${state.templates.map(x => `<option value="${x.id}" ${x.id === base ? "selected" : ""}>Copiar “${esc(x.name)}”</option>`).join("")}</select>
    <div class="set-row" style="margin-top:14px"><button class="btn main" data-act="tipoCreate">${ic("plus")}Criar tipo</button><button class="btn ghost" data-act="tipoNewCancel">Cancelar</button></div></div>`; }
function openTipos(from) {
  if (from !== undefined) { ui.tiposFrom = from || null; const t = from && task(from); if (t && t.tplId && state.templates.some(x => x.id === t.tplId)) ui.tipoSel = t.tplId; }
  ui.overlay = "tipos"; ui.drawer = null; ui.tipoWiz = null;
  if (!state.templates.some(x => x.id === ui.tipoSel)) ui.tipoSel = state.templates[0] ? state.templates[0].id : null;
  const creating = ui.tipoNewForm || !state.templates.length, sel = state.templates.find(x => x.id === ui.tipoSel), keep = $(".tipos-modal .m-body"), sc = keep ? keep.scrollTop : 0;
  const rcard = r => `<div class="tpl-box"><div class="set-row"><input class="inp" id="rp_${r.id}" value="${esc(r.name)}" data-in="rpName" data-id="${r.id}" aria-label="Nome da mensagem"><button class="btn sm ghost" data-act="rpDel2" data-id="${r.id}" title="Apagar esta mensagem">${ic("trash")}</button></div><textarea class="inp" rows="4" data-in="rpText" data-id="${r.id}" aria-label="Texto da mensagem" style="width:100%">${esc(r.text)}</textarea></div>`;
  $("#layer").innerHTML = `<div class="scrim" data-act="tiposClose"></div><div class="modal enter tipos-modal" role="dialog" aria-label="Modelos de card"><div class="d-head" style="border-top:0"><h2>Modelos de card</h2><span class="spacer"></span><button class="icon-btn" data-act="tiposClose" aria-label="Fechar">${ic("x")}</button></div><div class="m-body">
    <p class="meta" style="margin:0 0 12px">Cada <b>modelo de card</b> (antes “tipo de serviço”) define as tags, os campos da aba Dados, o checklist, o status, a prioridade, o prazo e a mensagem de finalização, e em quais quadros aparece. Ao tocar em <b>Nova tarefa</b> você escolhe o modelo e tudo vem pronto.</p>
    <div class="tipos-grid"><aside class="tipos-side"><button class="btn sm main tipos-new" data-act="tipoNew">${ic("plus")}Novo modelo</button>${state.templates.map(x => { const n = tpList(x).length; return `<button class="tipos-it${!creating && x.id === ui.tipoSel ? " on" : ""}" data-act="tipoSel" data-id="${x.id}"><b id="tpl_${x.id}">${esc(x.name)}</b><small>${n} campo${n === 1 ? "" : "s"} · ${x.items.length} ite${x.items.length === 1 ? "m" : "ns"}</small></button>`; }).join("")}</aside>
    <div class="tipos-main">${creating ? tipoNewHTML() : sel ? tipoEditorHTML(sel) : ""}</div></div>
    <details class="tipos-msgs"><summary>Mensagens de finalização <span class="meta">(${state.replies.length})</span></summary><p class="meta" style="margin:6px 0">Variáveis: {nome} {chamado} {maquina} {patrimonio} {titulo} {assinatura}. São as mesmas “Respostas prontas” de Configurações → Tipos e tags.</p>${state.replies.map(rcard).join("")}<div class="set-row"><button class="btn sm" data-act="rpAdd2">${ic("plus")}Nova mensagem</button></div></details></div></div>`;
  const mb = $(".tipos-modal .m-body"); if (mb && sc) mb.scrollTop = sc; if (creating) { const i = $("#tn_name"); if (i) i.focus(); }
}
function twRead() { const w = ui.tipoWiz; if (!w) return; const g = id => { const e = $("#" + id); return e ? e.value : null; }; const v = { name: g("tw_name"), items: g("tw_items"), rn: g("tw_rn"), rt: g("tw_rt") }; Object.keys(v).forEach(k => { if (v[k] !== null) w[k] = v[k]; }); }
function applyTpl(t, tp) { if (!t || !tp) return; const have = new Set(t.check.map(c => norm(c.t))); let n = 0; tp.items.forEach(x => { if (x.trim() && !have.has(norm(x))) { t.check.push({ id: uid(), t: x.trim(), d: false }); n++; } }); t.model = tpModel(tp).id; t.tplId = tp.id; ui.allFields = false; if (!t.title.trim() || /^nova tarefa$/i.test(t.title.trim())) t.title = tp.name.replace(/^Exemplo:\s*/i, ""); t.tplBase = ckList(t); save(); render(); if (ui.drawer === t.id) { if (tpList(tp).length) ui.dtab = "dados"; renderDrawer(); } const nf = tpList(tp).length; toast(`“${tp.name.replace(/^Exemplo:\s*/i, "")}” aplicado: ${nf} campo${nf === 1 ? "" : "s"}${n ? ` e ${n} passo${n === 1 ? "" : "s"} no checklist` : ""}`); }
