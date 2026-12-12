import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fields = {
  'index.html': 'homeIntro',
  'profile.html': 'profileIntro',
  'engineer.html': 'engineerIntro',
  'appearances.html': 'appearancesIntro',
};
const escape = (text) => text.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

export async function loadContent({ service, key, request = fetch }) {
  if (!service && !key) return {};
  if (!/^[a-z0-9][a-z0-9-]*$/.test(service ?? '') || !key) {
    throw new Error('Set both MICROCMS_SERVICE_DOMAIN and MICROCMS_API_KEY.');
  }
  const url = new URL('https://' + service + '.microcms.io/api/v1/site');
  url.searchParams.set('fields', Object.values(fields).join(','));
  const response = await request(url, {
    headers: { 'X-MICROCMS-API-KEY': key },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('microCMS returned HTTP ' + response.status);
  const data = await response.json();
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Expected a microCMS object from the site API.');
  }
  return data;
}

export function render(html, field, value) {
  const start = '<!-- cms:' + field + ' -->';
  const end = '<!-- /cms:' + field + ' -->';
  const parts = html.split(start);
  if (parts.length !== 2 || parts[1].split(end).length !== 2) {
    throw new Error('Missing or repeated content marker: ' + field);
  }
  const [fallback, suffix] = parts[1].split(end);
  if (value != null && typeof value !== 'string') {
    throw new Error('Expected a text field: ' + field);
  }
  return parts[0] + (value?.trim() ? escape(value.trim()) : fallback) + suffix;
}

async function build(out) {
  const content = await loadContent({
    service: process.env.MICROCMS_SERVICE_DOMAIN,
    key: process.env.MICROCMS_API_KEY,
  });
  await mkdir(out, { recursive: false });
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const name = entry.name;
    if ((entry.isDirectory() && name === 'assets') ||
        (entry.isFile() && (name === 'CNAME' || /\.(?:html|css|js)$/.test(name)))) {
      if (Object.hasOwn(fields, name)) {
        const html = await readFile(join(root, name), 'utf8');
        await writeFile(join(out, name), render(html, fields[name], content[fields[name]]));
      } else {
        await cp(join(root, name), join(out, name), { recursive: true });
      }
    }
  }
  await writeFile(join(out, '.nojekyll'), '');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Usage: node tools/build-site.mjs <new-output-directory>');
  const out = resolve(process.argv[2]);
  await mkdir(dirname(out), { recursive: true });
  await build(out);
}
