// Sidebar toggle + search only.
// Chapters are now pre-built static pages with real URLs (see build.py),
// so there is no more fetch-and-swap content logic here — that's what was
// stopping Google from indexing anything beyond the homepage.

function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('active');
}
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
}

document.getElementById('hamburgerBtn').addEventListener('click', openSidebar);
document.getElementById('closeSidebar').addEventListener('click', closeSidebar);
document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

document.getElementById('sidebarSearch').addEventListener('input', function (e) {
    const val = e.target.value.toLowerCase().trim();
    document.querySelectorAll('.nav-item').forEach(el => {
        el.style.display = el.textContent.toLowerCase().includes(val) ? 'flex' : 'none';
    });
    // hide book groups / class sections that have no visible item
    document.querySelectorAll('.nav-group, .nav-section').forEach(g => {
        const any = Array.from(g.querySelectorAll('.nav-item')).some(el => el.style.display !== 'none');
        g.style.display = any ? '' : 'none';
    });
});
// ---- [TABLE] parser (works inside blockquotes / > boxes) -------------
function renderTables(root = document.body) {
    // 1. Flatten any line breaks/br tags that occurred inside [TABLE]...[/TABLE]
    //    because '>' blockquotes split lines into separate elements/brs.
    const rawHTML = root.innerHTML.replace(
        /\[TABLE\]([\s\S]*?)\[\/TABLE\]/gi,
        (fullMatch) => {
            // Remove <br>, newlines, and blockquote artifacts inside the table block
            return fullMatch
                .replace(/<br\s*\/?>/gi, '')
                .replace(/\n/g, '')
                .replace(/\r/g, '')
                .replace(/<\/?blockquote[^>]*>/gi, '')
                .replace(/<\/?p[^>]*>/gi, '');
        }
    );

    if (rawHTML.includes('[TABLE]')) {
        root.innerHTML = rawHTML;
    }

    // 2. Now walk text nodes as before
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const targets = [];
    let node;
    while ((node = walker.nextNode())) {
        if (node.nodeValue.includes('[TABLE]')) targets.push(node);
    }

    targets.forEach(textNode => {
        const raw = textNode.nodeValue;
        const regex = /\[TABLE\]([\s\S]*?)\[\/TABLE\]/g;
        let match, lastIndex = 0;
        const frag = document.createDocumentFragment();

        while ((match = regex.exec(raw)) !== null) {
            if (match.index > lastIndex) {
                frag.appendChild(document.createTextNode(raw.slice(lastIndex, match.index)));
            }
            frag.appendChild(buildTable(match[1]));
            lastIndex = regex.lastIndex;
        }
        if (lastIndex < raw.length) {
            frag.appendChild(document.createTextNode(raw.slice(lastIndex)));
        }
        textNode.parentNode.replaceChild(frag, textNode);
    });
}

function buildTable(inner) {
    // Strip any stray whitespace/newlines between tags
    const cleaned = inner.replace(/[\r\n]+/g, '').trim();

    const table = document.createElement('table');
    table.className = 'md-table';

    const rowRegex = /\[ROW\]([\s\S]*?)\[\/ROW\]/g;
    let rowMatch;
    while ((rowMatch = rowRegex.exec(cleaned)) !== null) {
        const tr = document.createElement('tr');
        const cellRegex = /\[(H|C)\]([\s\S]*?)\[\/(?:H|C)\]/g;
        let cellMatch;
        while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
            const tag = cellMatch[1] === 'H' ? 'th' : 'td';
            const cell = document.createElement(tag);
            cell.innerHTML = applyInline(cellMatch[2]);
            tr.appendChild(cell);
        }
        table.appendChild(tr);
    }
    return table;
}

function applyInline(str) {
    return str
        .replace(/\[B\]([\s\S]*?)\[\/B\]/gi, '<b>$1</b>')
        .replace(/\[U\]([\s\S]*?)\[\/U\]/gi, '<u>$1</u>')
        .replace(/\[I\]([\s\S]*?)\[\/I\]/gi, '<i>$1</i>')
        .replace(/\[C\]([\s\S]*?)\[\/C\]/gi, '<div align="center">$1</div>')
        .replace(/\[BR\]/gi, '<br>');
}

document.addEventListener('DOMContentLoaded', () => renderTables());