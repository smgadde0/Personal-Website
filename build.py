"""
Render the Flask site into plain static files for GitHub Pages.

    python build.py            -> writes the site to _site/

GitHub Pages can't run Flask, so this renders the home page once (with the
theme chosen in app.py) and copies the static/ folder next to it. Links to
/static/... are made relative so the site works at https://<user>.github.io/<repo>/.
"""
import shutil
from pathlib import Path

from app import app

ROOT = Path(__file__).parent
OUT = ROOT / "_site"


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()

    with app.test_client() as client:
        response = client.get("/")
        if response.status_code != 200:
            raise SystemExit(f"Rendering / failed with status {response.status_code}")
        html = response.get_data(as_text=True)

    # /static/style.css -> static/style.css (works under a /<repo>/ sub-path)
    html = html.replace('"/static/', '"static/')
    (OUT / "index.html").write_text(html, encoding="utf-8")

    shutil.copytree(ROOT / "static", OUT / "static")
    (OUT / ".nojekyll").touch()   # serve files as-is, no Jekyll processing
    print(f"Built site in {OUT}")


if __name__ == "__main__":
    main()
