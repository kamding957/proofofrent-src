import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

marked.setOptions({
  gfm: true,
  breaks: false
});

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolvePath(scope, expr) {
  const parts = String(expr).trim().split('.');
  let current = scope;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[part];
  }
  return current;
}

function isTruthy(val) {
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val);
}

function findMatchingTag(template, startIndex, openPrefix, closeTag) {
  let depth = 1;
  let idx = startIndex;
  while (idx < template.length) {
    const nextOpen = template.indexOf(openPrefix, idx);
    const nextClose = template.indexOf(closeTag, idx);
    if (nextClose === -1) return -1;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      idx = nextOpen + openPrefix.length;
    } else {
      depth -= 1;
      if (depth === 0) return nextClose;
      idx = nextClose + closeTag.length;
    }
  }
  return -1;
}

function renderTemplate(template, scope) {
  let out = '';
  let i = 0;

  while (i < template.length) {
    const start = template.indexOf('{{', i);
    if (start === -1) {
      out += template.slice(i);
      break;
    }
    out += template.slice(i, start);

    // Raw triple mustache {{{ expr }}}
    if (template.startsWith('{{{', start)) {
      const end = template.indexOf('}}}', start + 3);
      if (end === -1) {
        out += template.slice(start);
        break;
      }
      const expr = template.slice(start + 3, end).trim();
      const val = resolvePath(scope, expr);
      out += val == null ? '' : String(val);
      i = end + 3;
      continue;
    }

    const end = template.indexOf('}}', start + 2);
    if (end === -1) {
      out += template.slice(start);
      break;
    }

    const tag = template.slice(start + 2, end).trim();

    if (tag.startsWith('#if ')) {
      const expr = tag.slice(4).trim();
      const closeIdx = findMatchingTag(template, end + 2, '{{#if ', '{{/if}}');
      if (closeIdx === -1) {
        i = end + 2;
        continue;
      }
      const inner = template.slice(end + 2, closeIdx);
      const val = resolvePath(scope, expr);
      if (isTruthy(val)) {
        out += renderTemplate(inner, scope);
      }
      i = closeIdx + '{{/if}}'.length;
      continue;
    }

    if (tag.startsWith('#each ')) {
      const match = /^#each\s+([^\s]+)\s+as\s+([^\s]+)$/.exec(tag);
      const closeIdx = findMatchingTag(template, end + 2, '{{#each ', '{{/each}}');
      if (closeIdx === -1) {
        i = end + 2;
        continue;
      }
      const inner = template.slice(end + 2, closeIdx);
      if (match) {
        const list = resolvePath(scope, match[1]);
        const alias = match[2];
        if (Array.isArray(list)) {
          for (const item of list) {
            out += renderTemplate(inner, { ...scope, [alias]: item });
          }
        }
      }
      i = closeIdx + '{{/each}}'.length;
      continue;
    }

    // Special placeholders {{@head}}, {{@content}}, {{@body_end}}
    if (tag.startsWith('@')) {
      const val = scope[tag];
      out += val == null ? '' : String(val);
      i = end + 2;
      continue;
    }

    const val = resolvePath(scope, tag);
    out += val == null ? '' : escapeHtml(val);
    i = end + 2;
  }

  return out;
}

function parseMarkdownPage(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) {
    throw new Error(`Invalid frontmatter in ${filePath}`);
  }
  const meta = JSON.parse(match[1]);
  const bodyMd = match[2];
  const bodyHtml = marked.parse(bodyMd);
  return { meta, bodyHtml };
}

function loadSiteData() {
  const siteJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.json'), 'utf8'));
  const layoutHtml = fs.readFileSync(path.join(__dirname, 'theme', 'layout.html'), 'utf8');
  const receiptHtml = fs.readFileSync(path.join(__dirname, 'tool', 'receipt.html'), 'utf8');
  const receiptJs = fs.readFileSync(path.join(__dirname, 'tool', 'receipt.js'), 'utf8');

  const templates = {};
  for (const file of fs.readdirSync(path.join(__dirname, 'theme'))) {
    if (file.endsWith('.html')) {
      templates[file] = fs.readFileSync(path.join(__dirname, 'theme', file), 'utf8');
    }
  }

  const pages = new Map();
  const pagesDir = path.join(__dirname, 'pages');
  for (const file of fs.readdirSync(pagesDir)) {
    if (!file.endsWith('.md')) continue;
    const { meta, bodyHtml } = parseMarkdownPage(path.join(pagesDir, file));
    pages.set(meta.path, { meta, bodyHtml });
  }

  return { siteJson, layoutHtml, receiptHtml, receiptJs, templates, pages };
}

const app = express();
const siteData = loadSiteData();

app.disable('x-powered-by');
app.set('etag', false);

app.use('/theme', express.static(path.join(__dirname, 'theme')));

app.get('/tool/receipt.css', (_req, res) => {
  res.setHeader('Content-Type', 'text/css; charset=utf-8');
  res.sendFile(path.join(__dirname, 'tool', 'receipt.css'));
});

app.get('/tool/receipt.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  const wrapped = `(function (root) {\n  if (!root) return;\n${siteData.receiptJs}\n})(document.querySelector('[data-gf-tool="receipt"]'));\n`;
  res.send(wrapped);
});

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }
  const cleanPath = req.path.length > 1 && req.path.endsWith('/')
    ? req.path.slice(0, -1)
    : req.path;

  const entry = siteData.pages.get(cleanPath);
  if (!entry) {
    return next();
  }

  const { meta, bodyHtml } = entry;
  const site = siteData.siteJson.site;
  const pageTemplate = siteData.templates[meta.template] || siteData.templates['page.html'];
  const hasReceiptTool = meta.tool === 'receipt';

  const headTags = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}">`,
    '<link rel="stylesheet" href="/theme/style.css">',
    hasReceiptTool ? '<link rel="stylesheet" href="/tool/receipt.css">' : ''
  ].filter(Boolean).join('\n');

  const bodyEndTags = [
    '<script src="/theme/script.js"></script>',
    hasReceiptTool ? '<script src="/tool/receipt.js"></script>' : ''
  ].filter(Boolean).join('\n');

  const pageScope = {
    site,
    year: new Date().getFullYear(),
    page: {
      ...meta,
      locale: site.locale || 'en',
      html: bodyHtml
    },
    content: meta.content || {},
    tool: hasReceiptTool
      ? { key: 'receipt', html: siteData.receiptHtml }
      : { key: '', html: '' }
  };

  const mainHtml = renderTemplate(pageTemplate, pageScope);
  const fullHtml = renderTemplate(siteData.layoutHtml, {
    ...pageScope,
    '@head': headTags,
    '@content': mainHtml,
    '@body_end': bodyEndTags
  });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.send(fullHtml);
});

app.use((_req, res) => {
  res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Proof of Rent server listening on http://${HOST}:${PORT}`);
});
