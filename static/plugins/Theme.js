(function defineSiteRuntimeConfig() {
    const assetVersion = '20261218-3';
    const defaults = {
        assetVersion,
        mobileBreakpoint: 720
    };
    const current = window.SiteRuntimeConfig || {};

    window.SiteRuntimeConfig = Object.assign({}, defaults, current);
})();

(function earlySiteBoot() {
    if (window.__siteEarlyBootReady) return;
    window.__siteEarlyBootReady = true;

    const root = document.documentElement;
    root.setAttribute('data-color-mode', 'light');

    // 若页面未由模板预设页面类型 class（如 404 或旧产物），兜底补充
    const pathname = window.location.pathname || '/';
    if (!/\bsite-page-/.test(root.className)) {
        const isHome = pathname === '/' || pathname.includes('/index.html') || /\/page\d+\.html$/.test(pathname);
        const isArticle = pathname.includes('/post/');
        const isLink = pathname.includes('/link.html');
        const isAbout = pathname.includes('/about.html');
        const isSingle = isLink || isAbout;
        const isTag = pathname.includes('/tag');
        const isArchive = pathname.includes('/archive.html');

        root.classList.toggle('site-page-home', isHome);
        root.classList.toggle('site-page-article', isArticle);
        root.classList.toggle('site-page-single', isSingle);
        root.classList.toggle('site-page-link', isLink);
        root.classList.toggle('site-page-about', isAbout);
        root.classList.toggle('site-page-tag', isTag);
        root.classList.toggle('site-page-archive', isArchive);
    }

    const config = window.SiteRuntimeConfig;
    const currentScript = document.currentScript || document.querySelector('script[src*="Theme"]');
    const themeSrc = currentScript && currentScript.src
        ? currentScript.src
        : '/plugins/Theme.min.js';
    const themeUrl = new URL(themeSrc, window.location.href);

    // 若页面尚未通过 allHead 注入 theme.min.css / theme.css，自动兜底补齐
    if (!document.querySelector('link[href*="theme.min.css"], link[href*="theme.css"]')) {
        const cssLink = document.createElement('link');
        cssLink.id = 'site-theme-stylesheet';
        cssLink.rel = 'stylesheet';
        const cssName = /\.min\.js$/i.test(themeUrl.pathname) ? 'theme.min.css' : 'theme.css';
        const cssUrl = new URL(cssName, themeUrl.href);
        cssUrl.searchParams.set('v', config.assetVersion);
        cssLink.href = cssUrl.href;
        (document.head || root).appendChild(cssLink);
    }

    if (document.getElementById('site-theme-runtime')) return;
    const runtime = document.createElement('script');
    runtime.id = 'site-theme-runtime';
    const runtimeName = /\.min\.js$/i.test(themeUrl.pathname)
        ? 'ThemeRuntime.min.js'
        : 'ThemeRuntime.js';
    const runtimeUrl = new URL(runtimeName, themeUrl.href);
    runtimeUrl.searchParams.set('v', config.assetVersion);
    runtime.src = runtimeUrl.href;
    runtime.defer = true;
    runtime.addEventListener('load', function () {
        root.setAttribute('data-theme-runtime', 'loaded');
    }, { once: true });
    runtime.addEventListener('error', function () {
        root.setAttribute('data-theme-runtime', 'error');
        console.error('[Theme] ThemeRuntime 加载失败。');
    }, { once: true });
    (document.head || root).appendChild(runtime);
})();
