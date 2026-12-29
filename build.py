"""
EPUB-ready HTML generator — IDENTICAL fonts/style/tags to the site.
Only removes sidebar, overlay, topbar, and left shadow.
All files written flat into ./epub_html/
"""

import json
import re
import shutil
from pathlib import Path
import markdown
from bs4 import BeautifulSoup

ROOT = Path(__file__).parent
CHAPTERS_DIR = ROOT / "chapters"
OUT = ROOT / "epub_html"


# ---------- SAME conversion logic as build.py ----------
def _convert_table_blocks(html: str) -> str:
    def _inline(s: str) -> str:
        s = re.sub(r"\[C\](.*?)\[/C\]", r"\1", s, flags=re.S | re.I)
        s = re.sub(r"\[B\](.*?)\[/B\]", r"<b>\1</b>", s, flags=re.S | re.I)
        s = re.sub(r"\[U\](.*?)\[/U\]", r"<u>\1</u>", s, flags=re.S | re.I)
        s = re.sub(r"\[I\](.*?)\[/I\]", r"<i>\1</i>", s, flags=re.S | re.I)
        return s.strip()

    def _build(match):
        inner = match.group(1)
        inner = re.sub(r"<br\s*/?>", "", inner, flags=re.I)
        inner = re.sub(r"</?p[^>]*>", "", inner, flags=re.I)
        inner = re.sub(r"\s*\n\s*", "", inner)
        rows_html = ""
        for row in re.findall(r"\[ROW\](.*?)\[/ROW\]", inner, flags=re.S | re.I):
            cells = ""
            for kind, cell in re.findall(
                r"\[(H|C)\]((?:(?!\[/(?:H|C)\]).)*?)\[/(?:H|C)\]",
                row, flags=re.S | re.I
            ):
                tag = "th" if kind.upper() == "H" else "td"
                cells += f"<{tag}>{_inline(cell)}</{tag}>"
            if cells:
                rows_html += f"<tr>{cells}</tr>"
        if not rows_html:
            return match.group(0)
        return f'<table class="md-table">{rows_html}</table>'

    return re.sub(r"\[TABLE\](.*?)\[/TABLE\]", _build, html, flags=re.S | re.I)


def convert_markdown_to_book_format(html: str) -> str:
    html = html.replace("[br]", "<br>")
    html = _convert_table_blocks(html)

    def _inline_all(s: str) -> str:
        s = re.sub(r"\[C\](.*?)\[/C\]", r'<div class="qa-center">\1</div>', s, flags=re.S | re.I)
        s = re.sub(r"\[U\](.*?)\[/U\]", r'<span class="qa-underline">\1</span>', s, flags=re.S | re.I)
        s = re.sub(r"\[B\](.*?)\[/B\]", r'<span class="qa-standout-bold">\1</span>', s, flags=re.S | re.I)
        return s

    html = _inline_all(html)
    html = re.sub(
        r"\[Q\]([\s\S]*?)\[/Q\]",
        lambda m: '<div class="qa-q">' + re.sub(r"</?p[^>]*>", "", m.group(1)).strip() + "</div>",
        html, flags=re.I
    )

    soup = BeautifulSoup(html, "html.parser")
    final_wrapper = soup.new_tag("div")
    current_block = soup.new_tag("div"); current_block["class"] = "book-columns"
    final_wrapper.append(current_block)

    SECTION_HEADS = {
        "justification of title", "theme", "summary", "character", "characters",
        "important questions", "notice", "grammar", "exercise",
    }

    for node in list(soup.contents):
        if getattr(node, "name", None) is None:
            current_block.append(node.extract()); continue
        raw_text = node.get_text().strip()
        raw_text_clean = re.sub(r"\s*\(\s*\d+\s*pages?\s*\)", "", raw_text, flags=re.I)
        tag = node.name.upper()

        if tag in ("H1", "H2", "H3") or raw_text_clean.lower() in SECTION_HEADS:
            head = soup.new_tag("div"); head["class"] = "book-section-heading"
            head.string = raw_text_clean
            final_wrapper.append(head)
            current_block = soup.new_tag("div"); current_block["class"] = "book-columns"
            final_wrapper.append(current_block)
        elif raw_text_clean.lower() == "[[split]]":
            grid = soup.new_tag("div"); grid["class"] = "col-split-wrap"
            col_left = soup.new_tag("div"); col_left["class"] = "col-left"
            col_right = soup.new_tag("div"); col_right["class"] = "col-right"
            for child in list(current_block.contents):
                col_left.append(child.extract())
            if current_block in final_wrapper.contents:
                current_block.extract()
            grid.append(col_left); grid.append(col_right)
            final_wrapper.append(grid)
            current_block = col_right
        elif tag == "BLOCKQUOTE":
            box = soup.new_tag("div"); box["class"] = "book-answer-box"
            inner = node.decode_contents()
            inner = _inline_all(inner)
            box.append(BeautifulSoup(inner, "html.parser"))
            current_block.append(box)
        elif tag == "DIV" and "qa-q" in (node.get("class") or []):
            current_block.append(node.extract())
        elif raw_text.upper().startswith("A:") or raw_text.upper().startswith("ANS:"):
            adiv = soup.new_tag("div"); adiv["class"] = "qa-a"
            inner = node.decode_contents()
            inner = _inline_all(inner)
            adiv.append(BeautifulSoup(inner, "html.parser"))
            current_block.append(adiv)
        else:
            current_block.append(node.extract())

    return str(final_wrapper)


# ---------- ONLY override: hide chrome + kill shadow/left margin ----------
OVERRIDE_CSS = """
* { box-shadow: none !important; }
.sidebar, .sidebar-overlay, .topbar, .hamburger,
.close-btn, .sidebar-header, .sidebar-search, .sidebar-nav {
  display: none !important;
}
.main-content { margin-left: 0 !important; }
"""


def epub_html_page(title: str, body_html: str) -> str:
    site_css = (ROOT / "style.css").read_text(encoding="utf-8")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>{title}</title>

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css"/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet"/>

<style>{site_css}</style>
<style>{OVERRIDE_CSS}</style>
</head>
<body>
<main class="main-content">
  <div class="content-area" id="contentArea">
    <div class="page-header"><h1>{title}</h1></div>
    <div class="page-body">{body_html}</div>
  </div>
</main>
</body>
</html>"""


def slugify(title: str) -> str:
    t = re.sub(r"\s*\(\s*\d+\s*pages?\s*\)", "", title, flags=re.I).lower().strip()
    t = re.sub(r"[^a-z0-9]+", "-", t)
    return re.sub(r"-+", "-", t).strip("-")


def main():
    metadata = json.loads((ROOT / "metadata.json").read_text(encoding="utf-8"))
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    count = 0
    for item_id, item in metadata.items():
        md_path = CHAPTERS_DIR / item["file"]
        if not md_path.exists():
            continue
        md_text = md_path.read_text(encoding="utf-8")
        raw_html = markdown.markdown(md_text, extensions=["extra"])
        content_html = convert_markdown_to_book_format(raw_html)

        title = re.sub(r"\s*\(\s*\d+\s*pages?\s*\)", "", item["title"], flags=re.I)
        slug = slugify(title)

        page = epub_html_page(title, content_html)
        (OUT / f"{slug}.html").write_text(page, encoding="utf-8")
        count += 1
        print(f"  wrote {slug}.html")

    print(f"Done. {count} chapter HTML files in {OUT}")


if __name__ == "__main__":
    main()