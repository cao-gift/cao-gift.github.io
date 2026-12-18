import { stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const pluginDir = path.join(projectRoot, 'static', 'plugins');
const terserVersion = '5.44.0';
const lightningcssVersion = '1.30.2';

const jsBundles = [
    ['Theme.js', 'Theme.min.js'],
    ['ThemeRuntime.js', 'ThemeRuntime.min.js'],
];

const cssBundles = [
    ['theme.css', 'theme.min.css'],
];

function quoteWinArg(arg) {
    return /[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

function runNpx(args, errorMessage, extraEnv = {}) {
    const env = { ...process.env, ...extraEnv };
    const result = process.platform === 'win32'
        ? spawnSync(
            process.env.ComSpec || 'cmd.exe',
            ['/d', '/s', '/c', ['npx', ...args].map(quoteWinArg).join(' ')],
            { cwd: projectRoot, encoding: 'utf8', env },
        )
        : spawnSync('npx', args, { cwd: projectRoot, encoding: 'utf8', env });
    if (result.status !== 0) {
        throw result.error || new Error(result.stderr || result.stdout || errorMessage);
    }
}

for (const [sourceName, targetName] of jsBundles) {
    const source = path.join(pluginDir, sourceName);
    const target = path.join(pluginDir, targetName);
    runNpx([
        '--yes',
        `terser@${terserVersion}`,
        source,
        '--compress', 'passes=2',
        '--mangle',
        '--ecma', '2020',
        '--output', target,
    ], `${sourceName} 压缩失败`);
    const [sourceInfo, targetInfo] = await Promise.all([stat(source), stat(target)]);
    if (!targetInfo.size || targetInfo.size >= sourceInfo.size) {
        throw new Error(`${targetName} 未获得有效压缩结果`);
    }
    console.log(`${sourceName}: ${sourceInfo.size} -> ${targetInfo.size} bytes`);
}

for (const [sourceName, targetName] of cssBundles) {
    const source = path.join(pluginDir, sourceName);
    const target = path.join(pluginDir, targetName);
    runNpx([
        '--yes',
        `lightningcss-cli@${lightningcssVersion}`,
        '--minify',
        '--browserslist',
        source,
        '-o', target,
    ], `${sourceName} 压缩失败`, {
        BROWSERSLIST: 'safari >= 15, ios_saf >= 15, chrome >= 90, firefox >= 103',
    });
    const [sourceInfo, targetInfo] = await Promise.all([stat(source), stat(target)]);
    if (!targetInfo.size || targetInfo.size >= sourceInfo.size) {
        throw new Error(`${targetName} 未获得有效压缩结果`);
    }
    console.log(`${sourceName}: ${sourceInfo.size} -> ${targetInfo.size} bytes`);
}
