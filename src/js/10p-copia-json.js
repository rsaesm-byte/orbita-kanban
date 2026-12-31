/* ===== Cópia .json automática: frequência escolhida no menu ⋯ (ou só quando a sincronização com o GitHub falhar) ===== */
const JSON_OPTS = [["10", "A cada 10 min (com alterações)"], ["30", "A cada 30 min"], ["60", "A cada 1 hora"], ["180", "A cada 3 horas"], ["1440", "1 vez por dia"], ["erro", "Só quando o GitHub der erro"], ["off", "Nunca (desligado)"]];
const JSON_T0 = Date.now();
function jsonMode() { const m = state.settings.autoJson; return JSON_OPTS.some(x => x[0] === m) ? m : (SAVE_CFG.AUTO_DOWNLOAD_SEM_API ? "10" : "off"); }
const jsonHasToken = () => !!(GIST.cfg && GIST.cfg.token);
const jsonChanged = () => rev > Math.max(revAoAbrir, meta.dlRev || 0, meta.exportRev || 0);
async function jsonMake(why) { baixarAuto(`${SAVE_CFG.appId}-${why === "erro" ? "copia-erro-github" : "autobackup"}-${dkey(Date.now())}-${new Date().toTimeString().slice(0, 5).replace(":", "h")}.json`, await wrapJSON()); meta.dlAt = Date.now(); saveMeta(); if (why === "erro") toast("💾 O GitHub não sincronizou: baixei uma cópia .json dos seus dados por segurança"); }
async function jsonTick() {
  const m = jsonMode(); if (m === "off" || m === "erro" || handle || gravando || EMBED) return;
  const last = meta.dlAt || JSON_T0; if (Date.now() - last < +m * 60000 || !jsonChanged()) return;
  await jsonMake("tempo");
}
/* modo “só no erro”: quando a sincronização com o GitHub falha (com token conectado) */
{ const _ss = setSync; setSync = function (s) { const was = ui.sync; _ss.apply(this, arguments); if (s === "err" && was !== "err" && jsonMode() === "erro" && jsonHasToken() && !handle && Date.now() - (meta.dlErrAt || 0) > 15 * 60000 && jsonChanged()) { meta.dlErrAt = Date.now(); saveMeta(); jsonMake("erro"); } }; }
/* no menu ⋯ do topo */
function jsonMenuHtml() {
  const m = jsonMode(), tk = jsonHasToken();
  return `<label class="tm-json-l" for="tm-json-s">💾 Cópia .json automática</label><select id="tm-json-s" class="inp tm-json-s" aria-label="Frequência da cópia .json automática">${JSON_OPTS.map(([v, l]) => `<option value="${v}"${v === m ? " selected" : ""}>${l}</option>`).join("")}</select>
    <small class="tm-json-h">${handle ? "Com arquivo de dados conectado a cópia não é necessária: o arquivo já é salvo direto." : m === "erro" ? (tk ? "Baixa uma cópia só quando a sincronização com o GitHub falhar (no máximo a cada 15 min)." : "⚠ Nenhum token do GitHub conectado: neste modo nada será baixado.") : m === "off" ? "Nenhuma cópia automática. Use Exportar em Configurações quando quiser." : "Baixa um .json só se houve alteração desde a última cópia."}${meta.dlAt ? ` Última: ${new Date(meta.dlAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.` : ""}</small>
    <button type="button" class="btn sm tm-json-now" data-act="jsonNow">⬇ Baixar uma cópia agora</button>`;
}
function jsonMenu() { const body = $("#top-more .tm-body"); if (!body) return; let el = $("#tm-json", body); if (!el) { body.insertAdjacentHTML("beforeend", `<hr><div class="tm-json" id="tm-json"></div>`); el = $("#tm-json", body); } el.innerHTML = jsonMenuHtml(); }
document.addEventListener("toggle", e => { if (e.target.id === "top-more" && e.target.open) jsonMenu(); }, true);
document.addEventListener("change", e => { if (e.target.id !== "tm-json-s") return; state.settings.autoJson = e.target.value; save(); jsonMenu(); const l = (JSON_OPTS.find(x => x[0] === e.target.value) || [])[1]; toast("💾 Cópia .json: " + l.toLowerCase()); });
acts.jsonNow = async () => { await jsonMake("agora"); toast("💾 Cópia .json baixada"); jsonMenu(); };
setTimeout(jsonMenu, 0);
