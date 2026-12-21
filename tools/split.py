"""Divide orbita-kanban.html em partes dentro de src/ (uso único, ou para refazer as partes).
As partes juntadas em ordem (build.py) recriam o arquivo byte a byte."""
import re, os, unicodedata, shutil
s = open("orbita-kanban.html", encoding="utf-8").read()
L = s.split("\n")
def find(pat, start=0):
    for i in range(start, len(L)):
        if re.match(pat, L[i]): return i
    raise SystemExit("não achei " + pat)
st0 = find(r"^<style>$"); st1 = find(r"^</style>$", st0)
sc_main = None
for i, l in enumerate(L):
    if l == "<script>" and i > st1:
        j = L.index("</script>", i)
        if sc_main is None or (j - i) > (sc_main[1] - sc_main[0]): sc_main = (i, j)
js0, js1 = sc_main
def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-"); return t[:40] or "parte"
def chunks(a, b, minl):
    marks = [i for i in range(a, b) if re.match(r"^/\* (=====|----------)", L[i])]
    cuts = [a]
    for m in marks:
        if m - cuts[-1] >= minl: cuts.append(m)
    if b - cuts[-1] < minl // 3 and len(cuts) > 1: cuts.pop()
    cuts.append(b); return [(cuts[k], cuts[k + 1]) for k in range(len(cuts) - 1)]
if os.path.isdir("src"): shutil.rmtree("src")
os.makedirs("src/css"); os.makedirs("src/js")
parts = []
def put(path, a, b):
    txt = "\n".join(L[a:b]); open(path, "w", encoding="utf-8").write(txt); parts.append(path)
put("src/1-inicio.html", 0, st0 + 1)
for n, (a, b) in enumerate(chunks(st0 + 1, st1, 220)):
    m = re.match(r"^/\* (?:=====|----------)\s*(.*?)\s*(?:=====|----------)?\s*\*/", L[a]); put(f"src/css/{n:02d}-{slug(m.group(1) if m else 'base')}.css", a, b)
put("src/2-meio.html", st1, js0 + 1)
for n, (a, b) in enumerate(chunks(js0 + 1, js1, 300)):
    m = re.match(r"^/\* (?:=====|----------)\s*(.*?)\s*(?:=====|----------)?\s*\*/", L[a]); put(f"src/js/{n:02d}-{slug(m.group(1) if m else 'inicio')}.js", a, b)
put("src/3-fim.html", js1, len(L))
open("src/ORDEM.txt", "w", encoding="utf-8").write("\n".join(p[4:] for p in parts) + "\n")
print(len(parts), "partes")
