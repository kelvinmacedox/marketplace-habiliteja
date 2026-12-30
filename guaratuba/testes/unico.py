"""Junta o app em um HTML só, sem service worker, para demonstração."""
import base64, pathlib, re, sys
r = pathlib.Path(__file__).resolve().parent.parent
h = (r / "index.html").read_text()
b64 = lambda p: base64.b64encode((r / p).read_bytes()).decode()
css = (r / "app.css").read_text().replace("fonte/gabarito.woff2", "data:font/woff2;base64," + b64("fonte/gabarito.woff2"))
h = re.sub(r'<link rel="(manifest|apple-touch-icon)".*\n', "", h)
h = h.replace("icones/icone-192.png", "data:image/png;base64," + b64("icones/icone-192.png"))
h = h.replace('<link rel="stylesheet" href="app.css">', "<style>" + css + "</style><script>window.SEM_SW=true;window.ZXING_B64='" + b64("libs/zxing_reader.wasm") + "'</script>")
h = re.sub(r'<script src="(.+?)"></script>', lambda m: "<script>" + (r / m[1]).read_text().replace("</script", "<\\/script") + "</script>", h)
pathlib.Path(sys.argv[1]).write_text(h)
