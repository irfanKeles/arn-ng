// Checks the Markdown rule files (decisions 2026-12, "Skill dosyası boyut sınırları"):
//
//   node scripts/check-md.mjs
//
// - Links in `.claude/**/*.md` and the root `*.md`: a relative target exists; a `#anchor` on a
//   `.md` target (or the same file) matches a GitHub heading slug. Code blocks and inline code
//   are skipped.
// - In SKILL.md files, a `.md` path written in inline code resolves next to that SKILL.md.
// - Size (UTF-8 bytes, 1 KB = 1000 bytes) and line length (code points) for the files in LIMITS
//   and LINE_SCOPE. A table line passes when each of its cells is within the limit.
// - Every `##` / `###` heading of backlog-notes.md is linked from ROADMAP.md or from backlog-notes.md.
//
// Exempt files skip the size and line checks; their links are still checked. Prints file:line and
// the reason for each error and exits with 1 when there is one.
import { Buffer } from 'node:buffer';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import console from 'node:console';
import process from 'node:process';

const ROOT = process.cwd();
const LIB = '.claude/skills/arn-ui-library';
const BACKLOG = `${LIB}/backlog-notes.md`;

/** Byte limits; the first matching entry wins. */
const LIMITS = [
  [`${LIB}/SKILL.md`, 10000],
  [`${LIB}/rules/quality.md`, 6000],
  [`${LIB}/rules/`, 8000],
  ['ROADMAP.md', 15000],
];
const LINE_LIMIT = 400;
/** Files whose lines (and table cells) are limited to LINE_LIMIT code points. */
const LINE_SCOPE = [
  `${LIB}/SKILL.md`,
  `${LIB}/rules/`,
  'ROADMAP.md',
  'CLAUDE.md',
  `${LIB}/decisions/README.md`,
  `${LIB}/decisions/INDEX.md`,
];
/** Out of the size and line checks; links are still checked. */
const EXEMPT = [
  `${LIB}/components/`,
  '.claude/skills/arn-docs-site/',
  `${LIB}/local-package-test.md`,
  `${LIB}/decisions/2026-10.md`,
  `${LIB}/decisions/2026-11.md`,
  `${LIB}/decisions/2026-12.md`,
  `${LIB}/rules/forms-measurements.md`,
  `${LIB}/rules/testing-infra.md`,
  BACKLOG,
];

const errors = [];
const report = (file, line, reason) => errors.push(`${file}:${line}: ${reason}`);
const posix = (path) => path.split(sep).join('/');
const matches = (file, list) =>
  list.some((entry) => (entry.endsWith('/') ? file.startsWith(entry) : file === entry));

function markdownFiles(dir) {
  const out = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const path = dir ? `${dir}/${name}` : name;
    if (statSync(join(ROOT, path)).isDirectory()) out.push(...markdownFiles(path));
    else if (name.endsWith('.md')) out.push(path);
  }

  return out;
}

const rootFiles = readdirSync(ROOT).filter(
  (name) => name.endsWith('.md') && statSync(join(ROOT, name)).isFile(),
);
const files = [
  ...rootFiles,
  ...(existsSync(join(ROOT, '.claude')) ? markdownFiles('.claude') : []),
];

/**
 * Lines of a file: `code` inside a fenced block, `front` inside the leading `---` front matter,
 * `prose` without inline code.
 */
function parse(text) {
  const raw = text.split('\n');
  const frontEnd = raw[0] === '---' ? raw.indexOf('---', 1) : -1;
  let fence = false;

  return raw.map((line, index) => {
    const isFence = /^\s*(```|~~~)/.test(line);
    const code = fence || isFence;
    if (isFence) fence = !fence;

    return {
      raw: line,
      code,
      front: index <= frontEnd,
      prose: code ? '' : line.replace(/`[^`]*`/g, ''),
    };
  });
}

/**
 * GitHub heading slugs of a file in document order, with `-1`, `-2` … for repeats (github-slugger:
 * lower case, drop everything but letters, marks, numbers, `_`, `-` and spaces, spaces to `-`).
 */
const slugCache = new Map();
function headings(file) {
  if (slugCache.has(file)) return slugCache.get(file);
  const seen = new Map();
  const list = [];
  parse(readFileSync(join(ROOT, file), 'utf8')).forEach((line, index) => {
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line.raw);
    if (line.code || line.front || !heading) return;
    const base = heading[2]
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\*+/g, '')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
      .replace(/ /g, '-');
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    list.push({
      level: heading[1].length,
      line: index + 1,
      slug: count ? `${base}-${count}` : base,
    });
  });
  slugCache.set(file, list);

  return list;
}
const slugs = (file) => new Set(headings(file).map((heading) => heading.slug));

const LINK = /!?\[(?:[^\]]|\][^(])*?\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const DEFINITION = /^\s*\[[^\]]+\]:\s+(\S+)/;
/** Anchors that point into backlog-notes.md, from ROADMAP.md and backlog-notes.md. */
const backlogAnchors = new Set();

function checkTarget(file, lineNo, target) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return; // http:, mailto: …
  const [pathPart, anchorPart] = target.split('#');
  const path = decodeURIComponent(pathPart);
  const resolved = path ? posix(relative(ROOT, resolve(ROOT, dirname(file), path))) : file;
  if (path && !existsSync(join(ROOT, resolved))) {
    report(file, lineNo, `broken link: ${target}`);
    return;
  }
  if (anchorPart === undefined) return;
  const anchor = decodeURIComponent(anchorPart);
  if (resolved === BACKLOG && (file === 'ROADMAP.md' || file === BACKLOG))
    backlogAnchors.add(anchor);
  if (!resolved.endsWith('.md')) return;
  if (!slugs(resolved).has(anchor)) report(file, lineNo, `broken anchor: ${target}`);
}

for (const file of files) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const lines = parse(text);
  const exempt = matches(file, EXEMPT);

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    if (!line.code) {
      for (const match of line.prose.matchAll(LINK)) checkTarget(file, lineNo, match[1]);
      const definition = DEFINITION.exec(line.prose);
      if (definition) checkTarget(file, lineNo, definition[1]);
    }

    // SKILL.md: `.md` paths in inline code resolve next to the file.
    if (file.endsWith('/SKILL.md') && !line.code && !line.front) {
      for (const match of line.raw.matchAll(/`([^`\s<>*]+\.md)`/g)) {
        if (!existsSync(join(ROOT, dirname(file), match[1])))
          report(file, lineNo, `missing file in inline code: ${match[1]}`);
      }
    }

    if (exempt || !matches(file, LINE_SCOPE) || line.front) return;
    if (line.raw.trimStart().startsWith('|')) {
      const cells = line.raw.split(/(?<!\\)\|/);
      const longest = Math.max(...cells.map((cell) => [...cell.trim()].length));
      if (longest > LINE_LIMIT)
        report(file, lineNo, `table cell over ${LINE_LIMIT} characters (${longest})`);
    } else {
      const length = [...line.raw].length;
      if (length > LINE_LIMIT)
        report(file, lineNo, `line over ${LINE_LIMIT} characters (${length})`);
    }
  });

  if (!exempt) {
    const limit = LIMITS.find(([entry]) => matches(file, [entry]));
    const bytes = Buffer.byteLength(text, 'utf8');
    if (limit && bytes > limit[1]) report(file, 1, `${bytes} bytes, limit ${limit[1]}`);
  }
}

// backlog-notes.md: every `##` / `###` heading needs a link.
if (existsSync(join(ROOT, BACKLOG))) {
  for (const heading of headings(BACKLOG)) {
    if ((heading.level === 2 || heading.level === 3) && !backlogAnchors.has(heading.slug)) {
      report(
        BACKLOG,
        heading.line,
        `heading not linked from ROADMAP.md or backlog-notes.md: #${heading.slug}`,
      );
    }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`check-md: ${errors.length} error(s)`);
  process.exit(1);
}
console.log(`check-md: ${files.length} files, no errors`);
