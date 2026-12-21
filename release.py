"""Prepara uma publicação do Órbita Kanban.
Uso:  python3 release.py            monta (build.py), testa (tests/smoke.py) e gera a versão
      python3 release.py --sem-teste pula o teste automático
O código-fonte fica em src/ (partes); orbita-kanban.html e index.html são gerados.
Faz: monta o arquivo, roda o teste, define APP_BUILD, copia para index.html, troca o cache do sw.js e grava versao.json.
Os apps já instalados leem versao.json e avisam o usuário que há versão nova."""
import datetime, re, subprocess, sys, importlib.util
subprocess.run([sys.executable, "build.py"], check=True)
if "--sem-teste" not in sys.argv:
    if importlib.util.find_spec("playwright"):
        if subprocess.run([sys.executable, "tests/smoke.py"]).returncode: raise SystemExit("Teste falhou: versão NÃO publicada.")
    else: print("aviso: Playwright não instalado, teste automático pulado (pip install playwright && playwright install chromium)")
b = datetime.datetime.now().strftime("%Y%m%d.%H%M")
s = open("orbita-kanban.html", encoding="utf-8").read()
s, n = re.subn(r'const APP_BUILD = "[^"]*";', f'const APP_BUILD = "{b}";', s); assert n == 1
open("orbita-kanban.html", "w", encoding="utf-8").write(s); open("index.html", "w", encoding="utf-8").write(s)
w = open("sw.js", encoding="utf-8").read(); w = re.sub(r'const C = "[^"]*";', f'const C = "orbita-{b}";', w); open("sw.js", "w", encoding="utf-8").write(w)
open("versao.json", "w", encoding="utf-8").write('{"versao": "%s"}\n' % b)
print("versão", b)
