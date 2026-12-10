function escapedAt(text, index) {
  let start = index;
  while (text[start - 1] === "\\") start -= 1;
  return (index - start) % 2 === 1;
}

function mask(chars, start, end) {
  for (let index = start; index < end; index += 1) {
    if (chars[index] !== "\n") chars[index] = " ";
  }
}

const htmlTag = /^<(\/?)([A-Za-z][A-Za-z\d-]*)((?:\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?)>/;
const knownHtmlTags = new Set([
  "a", "abbr", "address", "applet", "area", "article", "aside", "audio",
  "b", "base", "bdi", "bdo", "blockquote", "body", "br", "button",
  "canvas", "caption", "center", "cite", "code", "col", "colgroup",
  "data", "datalist", "dd", "del", "details", "dfn", "dialog", "dir", "div", "dl", "dt",
  "em", "embed", "fieldset", "figcaption", "figure", "font", "footer", "form", "frame", "frameset",
  "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hgroup", "hr", "html",
  "i", "iframe", "img", "input", "ins", "kbd", "label", "legend", "li", "link",
  "main", "map", "mark", "marquee", "math", "menu", "meta", "meter",
  "nav", "nobr", "noframes", "noscript", "object", "ol", "optgroup", "option", "output",
  "p", "param", "picture", "portal", "pre", "progress", "q", "rp", "rt", "ruby",
  "s", "samp", "script", "search", "section", "select", "slot", "small", "source", "span", "strike", "strong", "style", "sub", "summary", "sup", "svg",
  "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead", "time", "title", "tr", "track", "tt",
  "u", "ul", "var", "video", "wbr",
]);
const controlChars = /[\u0000-\u0008\u000b-\u001f\u007f]/gu;

export function stripControlChars(text) {
  return String(text ?? "").replace(/\r\n?/g, "\n").replace(controlChars, "");
}
const autolink = /^<(?:[A-Za-z][A-Za-z\d+.-]{1,31}:[^\s<>]*|[^\s<>@]+@[^\s<>@]+)>/;
const blockQuote = /^ {0,3}> ?/;
const listMarker = /^( {0,3}([-+*]|\d{1,9}[.)]))( +|$)/;
const thematicBreak = /^ {0,3}(?:(?:- *){3,}|(?:\* *){3,}|(?:_ *){3,})$/;
const atxHeading = /^ {0,3}(#{1,6})(?:[ \t]+|$)/;
const setextUnderline = /^ {0,3}(=+|-+)[ \t]*$/;

function expandTabs(line) {
  let width = 0;
  return line.replace(/[^\t]*\t/g, (part) => {
    width += part.length - 1;
    const spaces = 4 - width % 4;
    width += spaces;
    return part.slice(0, -1) + " ".repeat(spaces);
  });
}

function continuationIndent(text, container) {
  if (container === ">") return blockQuote.exec(text)?.[0].length;
  if (!text.trim()) return text.length;
  return text.startsWith(" ".repeat(container.indent)) ? container.indent : undefined;
}

function fenceMarker(content) {
  const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(content);
  return marker && (marker[1][0] === "~" || !marker[2].includes("`")) ? marker : null;
}

function listItem(content, inParagraph) {
  if (thematicBreak.test(content)) return null;
  const item = listMarker.exec(content);
  if (!item || inParagraph && (!content.slice(item[0].length).trim() || /^\d/.test(item[2]) && !/^1[.)]$/.test(item[2]))) return null;
  return { marker: item[2].at(-1), indent: item[1].length + (item[3].length > 4 ? 1 : item[3].length || 1) };
}

const blockHtml = /^ {0,3}(<!--|<\?|<!\[CDATA\[|<![A-Z]|<(script|pre|style|textarea)(?=[\s>]|$))/i;

function interruptsParagraph(content) {
  return atxHeading.test(content) || fenceMarker(content) || thematicBreak.test(content)
    || blockQuote.test(content) || listItem(content, true) || blockHtml.test(content);
}

function scanBlocks(text) {
  const lines = [];
  let offset = 0;
  for (const raw of text.split("\n")) {
    lines.push({ expanded: expandTabs(raw), start: offset, end: offset + raw.length });
    offset += raw.length + 1;
  }
  const headings = [];
  const references = new Set();
  const containers = [];
  let fence;
  let unclosedFence = false;
  let paragraph;
  let inIndentedCode = false;
  let htmlEnd;
  let referenceLast = -1;
  let mathLast = -1;

  for (const [index, line] of lines.entries()) {
    let content = line.expanded;
    let matched = 0;
    for (const container of containers) {
      const indent = continuationIndent(content, container);
      if (indent === undefined) break;
      content = content.slice(indent);
      matched += 1;
    }
    if (matched < containers.length) {
      const sibling = containers[matched]?.marker && containers[matched].marker === listItem(content, false)?.marker;
      const lazy = paragraph && content.trim() && !sibling && !interruptsParagraph(content);
      if (!lazy) {
        if (fence) unclosedFence = true;
        paragraph = fence = htmlEnd = undefined;
        inIndentedCode = false;
        containers.length = matched;
      } else {
        // Lazy continuation belongs to the paragraph, where a definition cannot start.
        line.inline = paragraph.start;
        continue;
      }
    }
    if (index <= referenceLast) {
      line.hidden = true;
      continue;
    }
    if (index <= mathLast) continue;
    while (!fence && !htmlEnd) {
      const quote = blockQuote.exec(content);
      const item = listItem(content, Boolean(paragraph));
      if (!quote && !item) break;
      const indent = quote ? quote[0].length : item.indent;
      containers.push(quote ? ">" : item);
      content = content.slice(indent);
      paragraph = undefined;
      inIndentedCode = false;
    }

    if (fence) {
      const marker = fenceMarker(content);
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      line.hidden = line.code = true;
      continue;
    }
    if (htmlEnd) {
      if (htmlEnd.test(content)) htmlEnd = undefined;
      continue;
    }
    const marker = fenceMarker(content);
    const atx = atxHeading.exec(content);
    const underline = setextUnderline.exec(content);
    const blank = !content.trim();
    const htmlBlock = blockHtml.exec(content);
    const display = /^ {0,3}(\$\$|\\\[) *$/.exec(content)?.[1];
    if (marker) {
      fence = marker[1];
      line.hidden = line.code = true;
    } else if (blank && inIndentedCode || /^ {4}/.test(content) && !paragraph) {
      line.hidden = line.code = inIndentedCode = true;
      continue;
    } else if (atx || underline && paragraph) {
      const first = atx ? line : paragraph;
      const title = atx ? content.slice(atx[0].length).replace(/(?:^|[ \t]+)#+[ \t]*$/, "").trim()
        : text.slice(first.start, line.start).trim().replace(/\s+/g, " ");
      headings.push({ start: first.start, end: line.end, level: atx?.[1].length ?? (underline[1][0] === "=" ? 1 : 2),
        title, depth: containers.length });
      if (atx) line.inline = line.start;
    } else if (htmlBlock) {
      const closer = htmlBlock[2] ? new RegExp(`</${htmlBlock[2]}[ \\t]*>`, "i")
        : { "<!--": /-->/, "<?": /\?>/, "<![CDATA[": /]]>/ }[htmlBlock[1]] ?? />/;
      htmlEnd = closer.test(content.slice(htmlBlock[0].length)) ? undefined : closer;
    } else if (display && (mathLast = displayMathEnd(lines, index, display, containers)) >= 0) {
      line.displayMathEnd = lines[mathLast].end;
    } else if (!blank && !thematicBreak.test(content)) {
      const definition = !paragraph && referenceDefinition(lines, index, content, containers);
      if (definition) {
        references.add(definition.label);
        referenceLast = definition.last;
        line.hidden = true;
      } else {
        paragraph ??= line;
        line.inline = paragraph.start;
        inIndentedCode = false;
        continue;
      }
    }
    paragraph = undefined;
    inIndentedCode = false;
  }
  // A matching fence later in the document cannot close one in a different container.
  return { lines, headings, references, unclosedFence: unclosedFence || Boolean(fence), openTopFence: !containers.length ? fence : undefined };
}

function containerContent(line, containers) {
  let content = line.expanded;
  for (const container of containers) {
    const indent = continuationIndent(content, container);
    if (indent === undefined) return null;
    content = content.slice(indent);
  }
  return content;
}

function displayMathEnd(lines, index, opener, containers) {
  const closer = opener === "$$" ? /^ {0,3}\$\$ *$/ : /^ {0,3}\\\] *$/;
  for (let next = index + 1; next < lines.length; next += 1) {
    const content = containerContent(lines[next], containers);
    if (content === null || fenceMarker(content)) break;
    if (closer.test(content)) return next;
  }
  return -1;
}

export function scanMarkdown(body) {
  const text = String(body ?? "").replace(/\r\n?/g, "\n");
  const block = scanBlocks(text);
  const chars = text.split("");
  const markup = [];
  const protectedRanges = [];
  const math = [];
  let unclosedComment = false;
  let lineIndex = 0;
  let inlineEnd = 0;
  let openBrackets = 0;
  for (let index = 0; index < text.length;) {
    while (index > block.lines[lineIndex].end) lineIndex += 1;
    const line = block.lines[lineIndex];
    if (line.hidden) {
      mask(chars, index, line.end);
      if (line.code) protectedRanges.push([index, line.end]);
      index = line.end + 1;
      continue;
    }
    if (line.displayMathEnd !== undefined) {
      const range = [index, line.displayMathEnd];
      protectedRanges.push(range);
      math.push(range);
      index = line.displayMathEnd + 1;
      continue;
    }
    if (index >= inlineEnd) {
      openBrackets = 0;
      let last = lineIndex;
      while (line.inline !== undefined && block.lines[last + 1]?.inline === line.inline) last += 1;
      inlineEnd = block.lines[last].end + 1;
    }
    if (text[index] === "`") {
      const ticks = /^`+/.exec(text.slice(index))[0];
      if (escapedAt(text, index)) {
        index += 1;
        continue;
      }
      let close = index + ticks.length;
      while ((close = text.indexOf(ticks, close)) !== -1 && close < inlineEnd) {
        if (text[close - 1] !== "`" && text[close + ticks.length] !== "`") break;
        close += ticks.length;
      }
      if (close >= 0 && close < inlineEnd) {
        const end = close + ticks.length;
        mask(chars, index, end);
        protectedRanges.push([index, end]);
        index = end;
      } else {
        index += ticks.length;
      }
      continue;
    }
    if ((text[index] === "$" || text[index] === "\\") && !escapedAt(text, index)) {
      const end = mathSpanEnd(text, index, inlineEnd);
      if (end > index) {
        protectedRanges.push([index, end]);
        math.push([index, end]);
        index = end;
        continue;
      }
    }
    if (text[index] === "[" && !escapedAt(text, index)) openBrackets += 1;
    if (text[index] === "]" && !escapedAt(text, index) && openBrackets) {
      openBrackets -= 1;
      if (text[index + 1] === "(") {
        const end = linkEnd(text, index + 1);
        if (end > 0 && end <= inlineEnd) {
          mask(chars, index + 1, end);
          protectedRanges.push([index + 1, end]);
          index = end;
          continue;
        }
      }
    }
    if (text[index] === "<" && !escapedAt(text, index)) {
      const rest = text.slice(index);
      const raw = rawHtml(rest);
      if (raw) {
        if (raw.unclosedComment) unclosedComment = true;
        const end = index + raw.length;
        if (raw.escape) {
          markup.push([index, end, true]);
        } else {
          mask(chars, index, end);
          markup.push([index, end, false]);
        }
        index = end;
        continue;
      }
      const link = autolink.exec(rest);
      if (link) {
        mask(chars, index, index + link[0].length);
        index += link[0].length;
        continue;
      }
    }
    index += 1;
  }
  const linkChars = chars.slice();
  for (const [start, end] of math) mask(linkChars, start, end);
  const links = markdownLinks(linkChars.join(""), text, block.references);
  for (const link of links) {
    if (link.image) mask(chars, link.start, link.end);
    else if (link.labelEnd < link.end) mask(chars, link.labelEnd, link.end);
  }
  return { ...block, text, prose: chars.join(""), markup, protectedRanges, math, links, unclosedComment };
}

function rawHtml(rest) {
  for (const [prefix, closer] of [["<!--", "-->"], ["<![CDATA[", "]]>"], ["<?", "?>"]]) {
    if (rest.startsWith(prefix)) {
      const end = rest.indexOf(closer, prefix.length);
      return { length: end < 0 ? rest.length : end + closer.length, unclosedComment: prefix === "<!--" && end < 0 };
    }
  }
  const match = htmlTag.exec(rest);
  if (match) {
    const [, slash, name, attrs] = match;
    const rawTextTag = !slash && /^<(script|style)(?:[\s>]|$)/i.exec(match[0]);
    if (rawTextTag) {
      const close = new RegExp(`</${rawTextTag[1]}[ \\t]*>`, "i").exec(rest.slice(match[0].length));
      return { length: close ? match[0].length + close.index + close[0].length : rest.length, escape: false };
    }
    const isHtml = Boolean(slash || attrs.trim() || knownHtmlTags.has(name.toLowerCase()));
    return { length: match[0].length, escape: !isHtml };
  }
  const decl = /^<![A-Z][^>]*>/i.exec(rest);
  return decl ? { length: decl[0].length, escape: false } : null;
}

function mathSpanEnd(text, start, limit) {
  const opener = /^(\${1,2})(?!\$)|^\\[([]/.exec(text.slice(start))?.[0];
  if (!opener || opener === "$" && (text[start - 1] === "$" || /\s/.test(text[start + 1] ?? ""))) return -1;
  const closer = { "\\(": "\\)", "\\[": "\\]" }[opener] ?? opener;
  for (let end = text.indexOf(closer, start + opener.length); end >= 0 && end < limit; end = text.indexOf(closer, end + closer.length)) {
    if (escapedAt(text, end)) continue;
    if (opener.startsWith("$") && (text[end - 1] === "$" || text[end + closer.length] === "$")) continue;
    if (opener === "$" && (/\s/.test(text[end - 1]) || /\d/.test(text[end + 1] ?? ""))) continue;
    return end === start + opener.length ? -1 : end + closer.length;
  }
  return -1;
}

function bracketPairs(text) {
  const pairs = new Map();
  const open = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "\\") index += 1;
    else if (text[index] === "[") open.push(index);
    else if (text[index] === "]" && open.length) pairs.set(open.pop(), index);
    else if (text[index] === "\n" && /^\n[ \t]*\n/.test(text.slice(index))) open.length = 0;
  }
  return pairs;
}

function destinationEnd(text, start) {
  const angle = text[start] === "<";
  let depth = 0;
  for (let index = start + Number(angle); index < text.length; index += 1) {
    const char = text[index];
    if (char === "\\" && /[<>()[\]\\]/.test(text[index + 1] ?? "")) index += 1;
    else if (char === "<" || angle && char === "\n") return -1;
    else if (angle) {
      if (char === ">") return index + 1;
    } else if (/\s/.test(char) || char === ")" && depth === 0) {
      return depth === 0 ? index : -1;
    } else if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
  }
  return angle || depth ? -1 : text.length;
}

function titleEnd(text, start) {
  const opener = text[start];
  if (opener !== '"' && opener !== "'" && opener !== "(") return -1;
  const closer = opener === "(" ? ")" : opener;
  for (let index = start + 1; index < text.length; index += 1) {
    const char = text[index];
    if (char === "\\" && (text[index + 1] === closer || text[index + 1] === "\\")) index += 1;
    else if (char === closer) return index + 1;
    else if (opener === "(" && char === "(" || char === "\n" && /^\n[ \t]*\n/.test(text.slice(index))) break;
  }
  return -1;
}

function linkSpace(text, start) {
  return start + /^[ \t]*(?:\n[ \t]*)?/.exec(text.slice(start))[0].length;
}

function linkEnd(text, start) {
  const destination = linkSpace(text, start + 1);
  if (text[destination] === ")") return destination + 1;
  const end = destinationEnd(text, destination);
  if (end < 0 || end === destination) return -1;
  const title = linkSpace(text, end);
  if (text[title] === ")") return title + 1;
  if (title === end) return -1;
  const afterTitle = titleEnd(text, title);
  const close = afterTitle < 0 ? -1 : linkSpace(text, afterTitle);
  return text[close] === ")" ? close + 1 : -1;
}

const refDefinition = /^ {0,3}\[((?:\\.|[^\[\]\\]){1,999})]:/;
const refKey = (label) => label.trim().replace(/\s+/g, " ").toLowerCase();

function referenceDefinition(lines, index, first, containers) {
  if (!/^ {0,3}\[/.test(first)) return null;
  let text = first;
  let next = index + 1;
  const continuation = () => {
    const content = lines[next] && containerContent(lines[next], containers);
    return content?.trim() && !interruptsParagraph(content) ? content : "";
  };
  const append = (line) => {
    text += "\n" + line;
    next += 1;
  };
  let definition = refDefinition.exec(text);
  while (!definition && text.length < 1003 && !/(?<!\\)]/.test(text)) {
    const line = continuation();
    if (!line) break;
    append(line);
    definition = refDefinition.exec(text);
  }
  const label = definition && refKey(definition[1]);
  if (!label) return null;
  if (!text.slice(definition[0].length).trim()) {
    const line = continuation();
    if (!line) return null;
    append(line);
  }
  const start = linkSpace(text, definition[0].length);
  const end = destinationEnd(text, start);
  if (end <= start) return null;
  const rest = text.slice(end);
  const endsLine = /^[ \t]*(?:\n|$)/.test(rest);
  if (endsLine && /^[ \t]*["'(]/.test(continuation())) append(continuation());
  const title = linkSpace(text, end);
  let close = title > end ? titleEnd(text, title) : -1;
  while (close < 0 && /^["'(]/.test(text[title] ?? "")) {
    const line = continuation();
    if (!line) break;
    append(line);
    close = titleEnd(text, title);
  }
  const hasTitle = close >= 0 && /^[ \t]*(?:\n|$)/.test(text.slice(close));
  if (!endsLine && !hasTitle) return null;
  const last = index + text.slice(0, hasTitle ? close : end).split("\n").length - 1;
  return { label, last };
}

function markdownLinks(text, raw, references) {
  const links = [];
  const brackets = bracketPairs(text);
  for (const [start, close] of [...brackets].sort(([left], [right]) => left - right)) {
    const image = text[start - 1] === "!" && !escapedAt(text, start - 1);
    const next = close + 1;
    let end = raw[next] === "(" ? linkEnd(raw, next) : -1;
    if (end < 0 && text[next] === "[") {
      const refEnd = brackets.get(next);
      if (refEnd !== undefined) {
        const label = text.slice(next + 1, refEnd) || text.slice(start + 1, close);
        if (references.has(refKey(label))) end = refEnd + 1;
      }
    }
    if (end < 0 && image && references.has(refKey(text.slice(start + 1, close)))) end = next;
    if (end >= next) links.push({ start: image ? start - 1 : start, labelEnd: next, end, image });
  }
  return links;
}

export function normalizeMathDelimiters(body) {
  const text = String(body ?? "").replace(/\r\n?/g, "\n");
  const lines = text.split("\n");
  let out = "";
  let fence;
  let delim = null;
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx];
    const nl = lineIdx < lines.length - 1 ? "\n" : "";
    const trimmed = expandTabs(line);
    if (fence) {
      const marker = fenceMarker(trimmed);
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      out += line + nl;
      continue;
    }
    const marker = fenceMarker(trimmed);
    if (marker && !delim) {
      fence = marker[1];
      out += line + nl;
      continue;
    }
    if (atxHeading.test(trimmed)) {
      delim = null;
      out += line + nl;
      continue;
    }
    if (!line.trim()) {
      if (delim === "$" || delim === "\\(") delim = null;
      out += line + nl;
      continue;
    }
    let result = "";
    for (let i = 0; i < line.length;) {
      if (line[i] === "`" && !escapedAt(line, i) && !delim) {
        const ticks = /^`+/.exec(line.slice(i))[0];
        let close = i + ticks.length;
        while ((close = line.indexOf(ticks, close)) !== -1) {
          if (line[close - 1] !== "`" && line[close + ticks.length] !== "`") break;
          close += ticks.length;
        }
        if (close >= 0) {
          result += line.slice(i, close + ticks.length);
          i = close + ticks.length;
          continue;
        }
        result += ticks;
        i += ticks.length;
        continue;
      }
      if (!escapedAt(line, i)) {
        if (!delim) {
          if (line.startsWith("$$", i)) {
            delim = "$$";
            result += "$$";
            i += 2;
            continue;
          }
          if (line.startsWith("\\[", i) && !/^\\\[[^\]\\\n]*\]/.test(line.slice(i))) {
            delim = "\\[";
            result += "\\[";
            i += 2;
            continue;
          }
          if (line.startsWith("\\(", i)) {
            const end = mathSpanEnd(line, i, line.length);
            if (end > i) {
              result += line.slice(i, end);
              i = end;
              continue;
            }
          }
          if (line[i] === "$") {
            const end = mathSpanEnd(line, i, line.length);
            if (end > i) {
              result += line.slice(i, end);
              i = end;
              continue;
            }
          }
        } else if (delim === "$$") {
          if (line.startsWith("$$", i)) {
            delim = null;
            result += "$$";
            i += 2;
            continue;
          }
          if (line.startsWith("\\]", i)) {
            delim = null;
            result += "$$";
            i += 2;
            continue;
          }
          if (line.startsWith("\\[", i) && !/^\\\[[^\]\\\n]*\]/.test(line.slice(i))) {
            delim = "\\[";
            result += "\\[";
            i += 2;
            continue;
          }
        } else if (delim === "\\[") {
          if (line.startsWith("\\]", i)) {
            delim = null;
            result += "\\]";
            i += 2;
            continue;
          }
        }
      }
      result += line[i];
      i += 1;
    }
    out += result + nl;
  }
  return out;
}

export function markdownCitations(body, { prose, text, math } = scanMarkdown(body)) {
  const chars = prose.split("");
  for (const [start, end] of math) mask(chars, start, end);
  const ids = new Set();
  for (const match of chars.join("").matchAll(/\[((?:S\d+)(?:\s*[,;，、]\s*S\d+)*)\]/g)) {
    if (escapedAt(text, match.index)) continue;
    for (const id of match[1].matchAll(/S\d+/g)) ids.add(id[0]);
  }
  return ids;
}

export function markdownHeadings(body) {
  return scanBlocks(String(body ?? "").replace(/\r\n?/g, "\n")).headings.filter(({ depth }) => depth === 0);
}

export function localizedDisplay(text, _language, _fallback) {
  return sanitizeMarkdown(text).trim();
}

export function sanitizeMarkdown(body, initialScan) {
  const clean = stripControlChars(body);
  let scan = clean === body && initialScan ? initialScan : scanMarkdown(clean);
  while (true) {
    // An image with a relative path can also fetch remotely when rendered by a host.
    const strips = [
      ...scan.markup.map(([start, end, escape]) => [start, end, Boolean(escape)]),
      ...scan.links.filter(({ image }) => image).map(({ start, end }) => [start, end, false]),
    ];
    const protectedText = scan.text.split("");
    for (const [start, end] of scan.protectedRanges) mask(protectedText, start, end);
    for (const [start, end] of strips) mask(protectedText, start, end);
    const escapes = [...protectedText.join("").matchAll(/!\[(?=[^\n\]]*\]\s*[[(])/g)]
      .filter(({ index }) => !escapedAt(scan.text, index)).map(({ index }) => [index, index, "\\"]);
    if (!strips.length && !escapes.length) break;
    let text = "";
    let cursor = 0;
    const edits = strips.map(([start, end, escape]) => [
      start, end,
      escape ? "&lt;" + scan.text.slice(start + 1, end - 1) + "&gt;" : scan.text.slice(start, end).replace(/[^\n]/g, ""),
    ]);
    for (const [start, end, prefix] of [...edits, ...escapes].sort(([a], [b]) => a - b)) {
      if (start >= cursor) text += scan.text.slice(cursor, start) + prefix;
      cursor = Math.max(cursor, end);
    }
    scan = scanMarkdown(text + scan.text.slice(cursor));
  }
  // An invalid draft may still be shown with issues. Keep appended UI out of its code block.
  return scan.openTopFence ? scan.text + "\n" + scan.openTopFence : scan.text;
}
