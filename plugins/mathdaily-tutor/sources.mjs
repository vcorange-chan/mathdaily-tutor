import { spawn } from "node:child_process";
import { markdownCitations, scanMarkdown } from "./markdown.mjs";
import { constants } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";
import { basename, extname, isAbsolute, relative, resolve, sep } from "node:path";

export const MAX_SOURCE_TEXT = 20_000;
const MAX_TEXT_FILE = 4_000_000;
const PDF_OUTPUT_LIMIT = 512_000;
const pdfEnvKeys = new Set(["PATH", "SYSTEMROOT", "WINDIR", "HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA"]);
const textExtensions = new Set([".txt", ".md", ".tex", ".vtt"]);
const pdfExtract = [
  "import sys",
  "if sys.path and sys.path[0] == '':",
  "    sys.path.pop(0)",
  "from pypdf import PdfReader",
  "reader = PdfReader(sys.stdin.buffer)",
  "total = len(reader.pages)",
  "if len(sys.argv) < 3:",
  "    if total > 12:",
  '        raise SystemExit("PDF has " + str(total) + " pages; select up to 12 PDF pages with file.pdf::first-last.")',
  "    first, last = 1, total",
  "else:",
  "    first, last = map(int, sys.argv[1:])",
  "    if last > total:",
  '        raise SystemExit("Last page exceeds PDF page count (" + str(total) + ").")',
  "for i in range(first - 1, last):",
  '    print("[PDF page " + str(i + 1) + "]")',
  '    print(reader.pages[i].extract_text() or "")',
].join("\n");

function splitSource(spec) {
  const match = /^(.*?)(?:::([1-9]\d*)(?:-([1-9]\d*))?)?$/.exec(spec);
  if (!match || !match[1] || match[1].includes("::")) throw new Error("Invalid source. Use file or file::first-last.");
  const [, path, start, end] = match;
  const first = start ? Number(start) : null;
  const last = end ? Number(end) : first;
  if (first !== null && (!Number.isSafeInteger(last) || last < first)) {
    throw new Error("Invalid source range.");
  }
  return { path, first, last };
}

function ensureCoursePath(root, path) {
  const child = relative(root, path);
  const parts = child.split(sep);
  if (!child || isAbsolute(child) || parts.some((part) =>
    part.startsWith(".") || part.toLowerCase() === "node_modules" || (process.platform === "win32" && part.includes(":")))) {
    throw new Error("A source must be a visible course file inside MATHDAILY_WORKSPACE.");
  }
}

async function openCourseFile(path, root) {
  const before = root ? await stat(path, { bigint: true }) : undefined;
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const details = await file.stat({ bigint: true });
    if (!details.isFile()) throw new Error("Select a regular course file.");
    if (root) {
      const current = await realpath(path);
      ensureCoursePath(root, current);
      if (process.platform === "linux") {
        ensureCoursePath(root, await realpath("/proc/self/fd/" + file.fd));
      }
      const after = await stat(current, { bigint: true });
      if ([before, after].some(({ dev, ino }) => dev !== details.dev || ino !== details.ino)) {
        throw new Error("The course file changed while opening it. Select the file again.");
      }
    }
    return file;
  } catch (error) {
    await file.close();
    throw error;
  }
}

export function markdownProse(body) {
  return scanMarkdown(body).prose;
}

export const citationIds = markdownCitations;

export function sourceErrorMessage(error, language) {
  const filesystemError = typeof error?.syscall === "string" || typeof error?.path === "string"
    || typeof error?.errno === "number" || /^(?:ERR_FS_|ERR_INVALID_ARG_VALUE$)/.test(error?.code ?? "");
  if (filesystemError) return language === "zh" ? "无法读取请求的本地资料。" : "A requested local source is unavailable.";
}

export function citedSources(body, sources) {
  const ids = citationIds(body);
  return sources.filter((source) => ids.has(source.id));
}

export function formatSources(sources, language) {
  if (!sources.length) return "";
  return (language === "zh" ? "**引用的材料**" : "**Sources cited**") + "\n" + sources.map(
    (source) => "- [" + source.id + "] " + source.title.replace(/\s+/g, " ").replace(/[\\`*_[\]<>!()&~|:.@]/g, "\\$&")
      + (source.location ? " · " + source.location : ""),
  ).join("\n");
}

export function pdfEnvironment(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([key]) => pdfEnvKeys.has(key.toUpperCase())));
}

async function extractPdf(file, first, last, signal) {
  const python = process.env.MATHDAILY_PYTHON || (process.platform === "win32" ? "python" : "python3");
  const timeout = AbortSignal.timeout(25_000);
  const args = first === null ? ["-B", "-X", "utf8", "-c", pdfExtract]
    : ["-B", "-X", "utf8", "-c", pdfExtract, String(first), String(last)];
  const child = spawn(python, args, {
    env: pdfEnvironment(),
    stdio: [file.fd, "pipe", "pipe"],
    windowsHide: true,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  return new Promise((resolveOutput, reject) => {
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
      if (stdout.length > PDF_OUTPUT_LIMIT) child.kill();
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      if (stderr.length < 4096) stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0 && stdout.length <= PDF_OUTPUT_LIMIT) resolveOutput(stdout);
      else reject(Object.assign(new Error("PDF extraction failed."), { stderr }));
    });
  });
}

export async function loadSources(specs, cwd, signal, { confined = false } = {}) {
  if (specs.length > 6) throw new Error("Select up to six source excerpts.");
  const root = confined && specs.length ? await realpath(cwd) : null;
  const sources = [];
  let length = 0;
  for (const spec of specs) {
    signal?.throwIfAborted();
    const { path, first, last } = splitSource(spec);
    let absolute = resolve(cwd, path);
    if (root) {
      ensureCoursePath(resolve(cwd), absolute);
      absolute = await realpath(absolute);
      ensureCoursePath(root, absolute);
    }
    const ext = extname(absolute).toLowerCase();
    let text, location;
    if (ext === ".pdf") {
      if (first !== null && last - first >= 12) {
        throw new Error("Select up to 12 PDF pages with file.pdf::first-last.");
      }
    } else if (!textExtensions.has(ext)) {
      throw new Error("Use PDF, Markdown, TXT, TeX or VTT sources.");
    }
    const file = await openCourseFile(absolute, root);
    try {
      signal?.throwIfAborted();
      if (ext === ".pdf") {
        try {
          text = await extractPdf(file, first, last, signal);
        } catch (error) {
          signal?.throwIfAborted();
          if (error.code === "ENOENT" || error.stderr?.includes("No module named 'pypdf'")) {
            throw new Error("PDF extraction needs Python with pypdf installed.");
          }
          const rangeError = error.stderr?.match(/(?:Last page exceeds PDF page count \(\d+\)|PDF has \d+ pages; select up to 12 PDF pages with file\.pdf::first-last)\./)?.[0];
          throw new Error(rangeError || "Could not read the selected PDF pages. Try a text excerpt.");
        }
        const pages = [...text.matchAll(/^\[PDF page (\d+)\]$/gm)].map((match) => Number(match[1]));
        if (!text.replace(/^\[PDF page \d+\]$/gm, "").trim()) throw new Error("The selected PDF pages have no extractable text.");
        location = "PDF pages " + (first ?? pages[0] ?? 1) + "–" + (last ?? pages.at(-1) ?? 1);
      } else {
        text = await readText(file, signal);
        if (first !== null) {
          const lines = text.split(/\r?\n/);
          if (last > lines.length) throw new Error("Last line exceeds the source line count.");
          text = lines.slice(first - 1, last).join("\n");
          location = "lines " + first + "–" + last;
        }
      }
    } finally {
      await file.close();
    }
    text = text.trim();
    if (!text) throw new Error("The selected source excerpt is empty.");
    length += text.length;
    if (length > MAX_SOURCE_TEXT) throw new Error("The source excerpts total more than 20,000 characters. Select a smaller range.");
    sources.push({ id: "S" + (sources.length + 1), title: basename(absolute), location, text });
  }
  return sources;
}

async function readText(file, signal) {
  const { size } = await file.stat();
  if (size > MAX_TEXT_FILE) throw new Error("Use a smaller text excerpt.");
  const chunks = [];
  let length = 0;
  for await (const chunk of file.createReadStream({ autoClose: false, signal })) {
    length += chunk.length;
    if (length > MAX_TEXT_FILE) throw new Error("Use a smaller text excerpt.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length).toString("utf8");
}
