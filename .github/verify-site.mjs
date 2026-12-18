// The same check runs before GitHub Pages upload and EdgeOne Git deployment.
import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const config = JSON.parse(await readFile(path.join(root, 'config.json'), 'utf8'));
const textual = /\.(?:html|js|mjs|css|json|webmanifest|xml|svg|txt|yml|yaml)$/i;
async function digest(filename) {
    const bytes = await readFile(filename);
    const value = textual.test(filename) ? bytes.toString('utf8').replace(/\r\n/g, '\n') : bytes;
    return createHash('sha256').update(value).digest('hex');
}
async function inventory(directory) {
    const result = {};
    async function visit(current) {
        for (const entry of await readdir(current, { withFileTypes: true })) {
            const filename = path.join(current, entry.name);
            if (entry.isDirectory()) await visit(filename);
            else if (entry.isFile()) result[path.relative(directory, filename).replaceAll('\\', '/')] = await digest(filename);
        }
    }
    await visit(directory);
    return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b, 'en')));
}
const required = ['index.html', 'tag.html', 'postList.json', 'rss.xml', 'robots.txt', 'sitemap.xml', '404.html'];
if (config.archivePage) required.push('archive.html');
if (config.pwa) required.push('manifest.webmanifest', 'sw.js');
for (const label of config.singlePage || []) required.push(`${label}.html`);
for (const relative of required) {
    const filename = path.resolve(docs, relative);
    if (!filename.startsWith(docs + path.sep)) throw new Error(`Invalid page path: ${relative}`);
    if (!(await stat(filename).catch(() => null))?.size) {
        throw new Error(`Missing generated page: ${relative}. Check its open, labelled Issue and rebuild the site.`);
    }
}

function assertGeneratedDocument(relative, html) {
    const lower = html.toLowerCase();
    const headEnd = lower.indexOf('</head>');
    const bodyEnd = lower.indexOf('</body>');
    if (headEnd < 0 || bodyEnd < 0 || bodyEnd < headEnd) throw new Error(`Invalid document structure: docs/${relative}`);
    if (lower.indexOf('<style', headEnd) !== -1) throw new Error(`Style emitted after </head>: docs/${relative}`);
    if (lower.indexOf('<script', bodyEnd) !== -1) throw new Error(`Script emitted after </body>: docs/${relative}`);
    if (/\sonsubmit\s*=/i.test(html)) throw new Error(`Inline submit handler found: docs/${relative}`);
}

const htmlPages = (await readdir(docs, { recursive: true }))
    .map((relative) => String(relative).replaceAll('\\', '/'))
    .filter((relative) => relative === 'index.html'
        || relative === 'tag.html'
        || relative === 'archive.html'
        || (config.singlePage || []).some((label) => relative === `${label}.html`)
        || /^page\d+\.html$/.test(relative)
        || /^tag\/[^/]+\.html$/.test(relative)
        || /^post\/[^/]+\.html$/.test(relative));
for (const relative of htmlPages) {
    assertGeneratedDocument(relative, await readFile(path.join(docs, relative), 'utf8'));
}
const indexHtml = await readFile(path.join(docs, 'index.html'), 'utf8');
if (!indexHtml.includes('class="homeSubtitle"')) throw new Error('Generated homepage is missing the scoped homeSubtitle class.');
const tagHtml = await readFile(path.join(docs, 'tag.html'), 'utf8');
if (!tagHtml.includes("addEventListener('hashchange',applyLocationState)")) throw new Error('Generated search page is missing URL/history state synchronization.');
const postPage = htmlPages.find((relative) => relative.startsWith('post/'));
if (!postPage) throw new Error('No generated article page found.');
const postHtml = await readFile(path.join(docs, postPage), 'utf8');
if (!postHtml.includes('class="postHeader') || !postHtml.includes('postNavigationLabel') || !postHtml.includes('postNavigationTitle')) {
    throw new Error(`Generated article structure is stale: docs/${postPage}`);
}

const themeSource = await readFile(path.join(root, 'static', 'plugins', 'Theme.js'), 'utf8');
const assetVersion = themeSource.match(/const assetVersion = '([^']+)'/)?.[1];
if (!assetVersion) throw new Error('Theme.js is missing its assetVersion.');
if (!String(config.allHead).includes(`/plugins/Theme.min.js?v=${assetVersion}`)) throw new Error('allHead Theme version differs from Theme.js assetVersion.');
if (!String(config.allHead).includes(`/plugins/theme.min.css?v=${assetVersion}`)) throw new Error('allHead theme.min.css version differs from Theme.js assetVersion.');
if (!(config.pwaAssets || []).includes(`/plugins/ThemeRuntime.min.js?v=${assetVersion}`)) throw new Error('PWA ThemeRuntime version differs from Theme.js assetVersion.');
if (!(config.pwaAssets || []).includes(`/plugins/theme.min.css?v=${assetVersion}`)) throw new Error('PWA theme.min.css version differs from Theme.js assetVersion.');
const sourceAssets = await inventory(path.join(root, 'static'));
const files = await inventory(docs);
delete files['build.json'];
for (const [relative, hash] of Object.entries(sourceAssets)) {
    if (files[relative] !== hash) throw new Error(`Source/output asset mismatch: static/${relative} -> docs/${relative}`);
}
const source = { config: await digest(path.join(root, 'config.json')), static: sourceAssets };
const sourceDigest = createHash('sha256').update(JSON.stringify(source)).digest('hex');
const buildId = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 20);
const manifestPath = path.join(docs, 'build.json');
if (process.argv.includes('--write')) {
    const sourceRevision = process.env.SOURCE_REVISION || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    const generatorRevision = process.env.GMEEK_GENERATOR_SHA || config.GMEEK_VERSION;
    if (!/^[a-f0-9]{40}$/.test(generatorRevision)) throw new Error('Pin GMEEK_VERSION to a verified generator commit SHA.');
    if (generatorRevision !== config.GMEEK_VERSION) throw new Error('Generator checkout differs from pinned GMEEK_VERSION.');
    const manifest = { schemaVersion: 1, buildId, sourceRevision, generatorRevision, sourceDigest, hashMode: 'sha256-text-lf', files };
    let previousRaw = await readFile(manifestPath, 'utf8').catch(() => null);
    let restoredFromGit = false;
    if (previousRaw === null) {
        try {
            previousRaw = execFileSync('git', ['show', 'HEAD:docs/build.json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
            restoredFromGit = true;
        } catch {
            previousRaw = null;
        }
    }
    let previous = null;
    if (previousRaw !== null) {
        try { previous = JSON.parse(previousRaw); } catch { previous = null; }
    }
    // Keep no-op builds from creating a new commit just for sourceRevision.
    const unchanged = previous?.schemaVersion === 1 && previous?.hashMode === 'sha256-text-lf'
        && previous?.buildId === buildId && previous?.sourceDigest === sourceDigest
        && previous?.generatorRevision === generatorRevision && JSON.stringify(previous.files) === JSON.stringify(files);
    if (!unchanged) await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    else if (restoredFromGit) await writeFile(manifestPath, previousRaw);
} else {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8').catch(() => { throw new Error('No build.json: wait for the Gmeek build commit before deploying.'); }));
    if (manifest.sourceDigest !== sourceDigest || manifest.generatorRevision !== config.GMEEK_VERSION) {
        throw new Error('Generated site is older than config/static sources. Deploy the Gmeek build commit, not the source-only commit.');
    }
    if (manifest.buildId !== buildId || JSON.stringify(manifest.files) !== JSON.stringify(files)) {
        throw new Error('Generated site differs from build.json; rebuild before deploying.');
    }
}
console.log(`Verified site ${buildId}: ${Object.keys(files).length} files; ${required.length} required outputs.`);
