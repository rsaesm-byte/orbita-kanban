"""Teste rápido do Órbita Kanban (roda sozinho no release.py).
Abre o app num navegador invisível (Playwright + Chromium) e confere as partes principais.
Uso: python3 tests/smoke.py   → termina com erro se algo quebrar."""
import os, sys
from playwright.sync_api import sync_playwright
URL = "file://" + os.path.abspath("orbita-kanban.html")
falhas = []
def ok(cond, nome):
    print(("  ok   " if cond else "  FALHA ") + nome)
    if not cond: falhas.append(nome)
MD = ["# T\nTexto **n** *i* ~~r~~ ==m== ++s++ `c`\n\n- a\n  - b\n\n- [ ] x\n- [x] y\n\n> [!warn] W\n> t\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n[cor=vermelho]v[/cor] [fundo=azul]z[/fundo] [[P|q]] [[#CH-1]]", "l1\nl2\n\n\n\np"]
TK = "Chamado INC0048213 - Impressora não imprime\nSolicitante: Maria Souza\nRamal: 4721\nMáquina: SOR-NB-04512\nPrioridade: Alta\nPrazo: 22/12/2026 17:00"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    for nome, vp, mob in [("computador", {"width": 1366, "height": 820}, False), ("celular", {"width": 400, "height": 860}, True)]:
        print(f"[{nome}]")
        pg = b.new_page(viewport=vp, is_mobile=mob, has_touch=mob); erros = []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(URL); pg.wait_for_function("() => typeof state !== 'undefined' && state.tasks.length > 0", timeout=15000); pg.wait_for_timeout(800)
        ok(not erros, "abre sem erros")
        for v in ["quadro", "orbita", "lista", "agenda", "foco", "relatorios", "notas", "manual", "quadro"]:
            pg.evaluate(f"() => {{ location.hash = '{v}'; }}"); pg.wait_for_timeout(250)
        ok(not erros, "todas as visões abrem")
        r = pg.evaluate("""() => { const t = state.tasks.find(x => !isDone(x)); openTask(t.id); acts.stSet({ dataset: { id: t.id, v: state.statuses[1].id } }); return !!document.querySelector('.st-bar') && t.status === state.statuses[1].id; }""")
        ok(r, "cartão abre e status muda"); pg.evaluate("() => closeLayer()")
        pg.evaluate("() => openSettings()"); pg.wait_for_timeout(300); ok(not erros and pg.evaluate("() => !!document.querySelector('#store-box')"), "configurações abrem")
        pg.evaluate("() => closeLayer()")
        if not mob:
            r = pg.evaluate("(M) => M.every(md => { const d = document.createElement('div'); d.innerHTML = nbMdVE(md); const a = nbHtmlMd(d); d.innerHTML = nbMdVE(a); return nbHtmlMd(d) === a; })", MD)
            ok(r, "Notebook: editor visual ida e volta do Markdown")
            r = pg.evaluate("(T) => { const o = parseTicket(T); return o.ticket === 'INC0048213' && o.user === 'Maria Souza' && o.machine === 'SOR-NB-04512' && o.priority === 1 && o.due === '2026-12-22T17:00'; }", TK)
            ok(r, "colar chamado reconhece os campos")
            r = pg.evaluate("() => dayReportText(false).startsWith('Relatório do dia')"); ok(r, "relatório do dia")
            n = pg.evaluate("() => { const ids = Object.keys(SKIN_DEF); ids.forEach(i => acts.skinSet({ dataset: { v: i } })); acts.skinSet({ dataset: { v: '' } }); return ids.length; }")
            pg.wait_for_timeout(300); ok(not erros, f"troca pelos {n} temas sem erro")
            ok(pg.evaluate("() => !!document.querySelector('#skin-css') && document.querySelector('#skin-css').content.querySelectorAll('style').length > 10"), "CSS dos temas sob demanda presente")
        if erros: print("     erros:", erros[:3])
        pg.close()
    b.close()
print("\n" + ("TUDO CERTO" if not falhas else f"{len(falhas)} FALHA(S): " + "; ".join(falhas)))
sys.exit(1 if falhas else 0)
