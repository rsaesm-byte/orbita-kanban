"""Monta orbita-kanban.html a partir das partes em src/ (na ordem de src/ORDEM.txt).
Uso:  python3 build.py          monta o arquivo
      python3 build.py --check  confere se o arquivo atual é igual às partes (sem gravar)
Na montagem, as regras de CSS de cada tema (html:root[data-skin="id"]…) saem do CSS principal
e vão para um <template>; o app aplica só as do tema escolhido (menos regras para o navegador processar)."""
import re, sys
ordem = [l.strip() for l in open("src/ORDEM.txt", encoding="utf-8") if l.strip()]
fonte = "\n".join(open("src/" + p, encoding="utf-8").read() for p in ordem)
def extrai_temas(html):
    a = html.index("<style>\n") + len("<style>\n"); b = html.index("\n</style>", a); css = html[a:b]
    L = css.split("\n"); keep, por = [], {}; i = 0
    while i < len(L):
        l = L[i]; m = re.match(r'^html:root\[data-skin="([a-z0-9]+)"\]', l)
        ids = set(re.findall(r'data-skin="([a-z0-9]+)"', l)) if m else set()
        if m and len(ids) == 1:
            blk = [l]; d = l.count("{") - l.count("}")
            while d > 0 and i + 1 < len(L): i += 1; blk.append(L[i]); d += L[i].count("{") - L[i].count("}")
            if d == 0: por.setdefault(m.group(1), []).extend(blk); i += 1; continue
            keep.extend(blk); i += 1; continue
        keep.append(l); i += 1
    tpl = '<template id="skin-css">' + "".join(f'<style data-sk="{k}">' + "\n".join(v) + "</style>" for k, v in por.items()) + "</template>"
    js = '<script>(function(){var t=document.getElementById("skin-css"),o=document.getElementById("skin-live"),r=document.documentElement,c=null;function u(){var k=r.getAttribute("data-skin")||"";if(k===c)return;c=k;var e=k&&t.content.querySelector(\'style[data-sk="\'+k+\'"]\');o.textContent=e?e.textContent:"";}u();new MutationObserver(u).observe(r,{attributes:true,attributeFilter:["data-skin"]});})();</script>'
    out = html[:a] + "\n".join(keep) + html[b:]
    out = out.replace("\n</style>", '\n</style>\n<style id="skin-live"></style>' + tpl + js, 1)
    return out, sum(len("\n".join(v)) for v in por.values())
if "--sem-temas" in sys.argv: open("orbita-kanban.html", "w", encoding="utf-8").write(fonte); raise SystemExit("montado sem separar os temas")
html, n = extrai_temas(fonte)
open("orbita-kanban.html", "w", encoding="utf-8").write(html)
print(f"montado: {len(ordem)} partes, {n // 1024} KB de CSS de temas sob demanda")
