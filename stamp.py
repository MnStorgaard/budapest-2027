"""Run before every publish: stamps css/js links with a content hash, so browsers never mix old and new files."""
import hashlib, re
html = open("index.html", encoding="utf8").read()
stamp = lambda m: f'{m[1]}{m[2]}?v={hashlib.sha256(open(m[2], "rb").read()).hexdigest()[:8]}"'
html = re.sub(r'((?:href|src)=")([a-z]+\.(?:css|js))(?:\?v=\w+)?"', stamp, html)
open("index.html", "w", encoding="utf8").write(html)
