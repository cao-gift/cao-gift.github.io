(function defineSiteRuntimeConfig() {
    const assetVersion = '20261218-1';
    const defaults = {
        assetVersion,
        mobileBreakpoint: 720,
        background: {
            desktopImageSmall: '/img/电脑2-1280.webp',
            desktopImageLarge: '/img/电脑2-1920.webp',
            desktopImageSmallMaxWidth: 1280,
            mobileImageSmall: '/img/手机1-720.webp',
            mobileImageLarge: '/img/手机1-1080.webp',
            mobileImageSmallMaxWidth: 480
        }
    };
    const current = window.SiteRuntimeConfig || {};

    window.SiteRuntimeConfig = Object.assign({}, defaults, current, {
        background: Object.assign({}, defaults.background, current.background || {})
    });
})();

(function earlySiteBoot() {
    if (window.__siteEarlyBootReady) return;
    window.__siteEarlyBootReady = true;

    const root = document.documentElement;
    // 统一锁定亮透奶油浅色模式，消除系统深色模式残留干扰
    root.setAttribute('data-color-mode', 'light');

    // 提前在 <head> 阶段标记页面类型，消除首屏外壳宽度与背景跳变
    const pathname = window.location.pathname || '/';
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

    const config = window.SiteRuntimeConfig;
    const mobileBreakpoint = config.mobileBreakpoint;
    const currentScript = document.currentScript;
    const themeSrc = currentScript && currentScript.src
        ? currentScript.src
        : '/plugins/Theme.js';
    const themeUrl = new URL(themeSrc, window.location.href);
    const siteRoot = new URL('..', themeUrl.href).href;

    function absUrl(relPath) {
        return new URL(relPath.replace(/^\//, ''), siteRoot).href;
    }

    const bgImageDesktop = absUrl(
        window.innerWidth <= config.background.desktopImageSmallMaxWidth
            ? config.background.desktopImageSmall
            : config.background.desktopImageLarge
    );
    const bgImageMobile = absUrl(
        window.innerWidth <= config.background.mobileImageSmallMaxWidth
            ? config.background.mobileImageSmall
            : config.background.mobileImageLarge
    );

    // 若页面尚未通过 allHead 注入 theme.css（兼容旧产物），自动补齐
    if (!document.querySelector('link[href*="theme.css"]')) {
        const cssLink = document.createElement('link');
        cssLink.id = 'site-theme-stylesheet';
        cssLink.rel = 'stylesheet';
        const cssUrl = new URL('theme.css', themeUrl.href);
        cssUrl.searchParams.set('v', config.assetVersion);
        cssLink.href = cssUrl.href;
        (document.head || root).appendChild(cssLink);
    }

    // 仅注入动态响应式背景图，避免与 theme.css 重复定义
    if (!document.getElementById('site-early-theme-style')) {
        const style = document.createElement('style');
        style.id = 'site-early-theme-style';
        style.textContent = `
            html {
                background: url("${bgImageDesktop}") no-repeat center center fixed;
                background-size: cover;
            }
            @media (max-width: ${mobileBreakpoint}px) {
                html {
                    background-image: url("${bgImageMobile}");
                    background-attachment: scroll;
                }
            }
        `;
        (document.head || root).appendChild(style);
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
    runtime.async = false;
    runtime.addEventListener('load', function () {
        root.setAttribute('data-theme-runtime', 'loaded');
    }, { once: true });
    runtime.addEventListener('error', function () {
        root.setAttribute('data-theme-runtime', 'error');
        console.error('[Theme] ThemeRuntime 加载失败。');
    }, { once: true });
    (document.head || root).appendChild(runtime);
})();
