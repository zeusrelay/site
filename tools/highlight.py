#!/usr/bin/env python3
"""Static syntax highlighting for the docs' <pre><code> blocks.

The docs serve a CSP with script-src 'none', so code is coloured at edit time instead of in the
browser. Run after editing a code block: python3 tools/highlight.py docs/*.html
Blocks are re-highlighted from their plain text each run, so the script is idempotent.
"""
import html
import re
import sys

PRE = re.compile(r'<pre><code(?: class="language-(\w+)")?>(.*?)</code></pre>', re.S)


def span(cls, text):
    return f'<span class="tk-{cls}">{html.escape(text, quote=False)}</span>'


def detect(text):
    first = text.strip().splitlines()[0]
    if re.match(r'^(curl|mev-boost)\b', first):
        return "bash"
    if re.match(r'^[A-Za-z_][\w-]*:\s', first) or re.match(r'^[A-Za-z_][\w-]*:$', first):
        return "yaml"
    return "text"


def scalar(v):
    """Colour a YAML scalar value (keeps surrounding spaces)."""
    m = re.match(r'^(\s*)(.*?)(\s*)$', v)
    lead, core, trail = m.groups()
    if not core:
        return html.escape(v, quote=False)
    if re.fullmatch(r'-?\d+(\.\d+)?', core) or core in ("true", "false", "null", "{}", "[]"):
        body = span("num", core)
    elif core.startswith("[") and core.endswith("]"):
        inner = re.sub(r'"[^"]*"', lambda s: "\0" + s.group(0) + "\0", core)
        parts = inner.split("\0")
        body = "".join(span("str", p) if p.startswith('"') else html.escape(p, quote=False) for p in parts)
    elif core.startswith('"') or re.match(r'^[a-z]+://', core):
        body = span("str", core)
    else:
        body = html.escape(core, quote=False)
    return lead + body + trail


def yaml(text):
    out = []
    for line in text.split("\n"):
        m = re.match(r'^(\s*)(- )?([A-Za-z_][\w-]*)(:)(.*)$', line)
        if m:
            ind, dash, key, colon, rest = m.groups()
            out.append(ind + (span("punct", "-") + " " if dash else "") + span("key", key) + colon + scalar(rest))
        else:
            out.append(html.escape(line, quote=False))
    return "\n".join(out)


def bash(text):
    out, continued = [], False
    for line in text.split("\n"):
        toks = re.findall(r'"[^"]*"|\S+|\s+', line)
        res, expect_cmd = [], not continued
        for t in toks:
            if t.isspace():
                res.append(t)
                continue
            if expect_cmd:
                res.append(span("cmd", t))
            elif t.startswith('"') or re.match(r'^[a-z]+://', t):
                res.append(span("str", t))
            elif re.match(r'^--?[A-Za-z]', t):
                res.append(span("flag", t))
            elif t == "\\":
                res.append(span("punct", t))
            else:
                res.append(html.escape(t, quote=False))
            expect_cmd = False
        continued = line.rstrip().endswith("\\")
        out.append("".join(res))
    return "\n".join(out)


def render(match):
    plain = html.unescape(re.sub(r'<[^>]+>', '', match.group(2)))
    lang = detect(plain)
    if lang == "yaml":
        body = yaml(plain)
    elif lang == "bash":
        body = bash(plain)
    else:
        body = span("str", plain) if re.match(r'^[a-z]+://\S+$', plain.strip()) else html.escape(plain, quote=False)
    return f'<pre><code class="language-{lang}">{body}</code></pre>'


for path in sys.argv[1:]:
    src = open(path).read()
    new = PRE.sub(render, src)
    if new != src:
        open(path, "w").write(new)
        print("highlighted", path)
