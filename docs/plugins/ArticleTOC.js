(function articleTOCPlugin() {
    'use strict';

    if (window.__articleTOCScriptLoaded) return;
    window.__articleTOCScriptLoaded = true;

    function prefersReducedMotion() {
        try {
            return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (e) {
            return false;
        }
    }

    function resetUnexpectedInitialScroll() {
        if (window.location.hash) return;
        const navigationEntry = window.performance && window.performance.getEntriesByType
            ? window.performance.getEntriesByType('navigation')[0]
            : null;
        if (navigationEntry && navigationEntry.type === 'back_forward') return;

        if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
        const reset = function () { window.scrollTo(0, 0); };
        reset();
        window.requestAnimationFrame(reset);
        window.addEventListener('load', reset, { once: true });
        window.addEventListener('pageshow', function (event) {
            if (!event.persisted) reset();
        }, { once: true });
    }

    function ensureStyle() {
        if (document.getElementById('article-toc-style')) return;
        const style = document.createElement('style');
        style.id = 'article-toc-style';
        style.textContent = `
            .toc {
                position: fixed;
                bottom: calc(74px + env(safe-area-inset-bottom));
                right: calc(22px + env(safe-area-inset-right));
                width: min(260px, calc(100vw - 44px - env(safe-area-inset-left) - env(safe-area-inset-right)));
                max-height: 68vh;
                padding: 12px 10px;
                overflow-y: auto;
                z-index: 1000;
                color: var(--site-ink, #182130);
                background: rgba(255, 253, 249, 0.90);
                border: 1px solid rgba(255, 255, 255, 0.92);
                border-radius: 16px;
                box-shadow: 0 18px 46px rgba(15, 23, 42, 0.16);
                backdrop-filter: blur(18px) saturate(1.3);
                -webkit-backdrop-filter: blur(18px) saturate(1.3);
                opacity: 0;
                visibility: hidden;
                transform: translateY(14px) scale(0.96);
                transition: opacity 0.22s ease, transform 0.22s ease, visibility 0.22s ease;
                overscroll-behavior: contain;
            }

            .toc.show {
                opacity: 1;
                visibility: visible;
                transform: translateY(0) scale(1);
            }

            .toc-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 2px 8px 9px;
                margin-bottom: 6px;
                border-bottom: 1px solid var(--site-line, rgba(24, 33, 48, 0.10));
                color: var(--site-muted, #4b586e);
                font-size: 12px;
                font-weight: 700;
                letter-spacing: 0.04em;
            }

            .toc a.toc-link {
                position: relative;
                display: block;
                padding: 6px 10px;
                margin: 2px 0;
                color: var(--site-muted, #4b586e);
                font-size: 13.5px;
                line-height: 1.48;
                text-decoration: none;
                border-radius: 9px;
                border-bottom: 0;
                transition: background-color 0.16s ease, color 0.16s ease;
            }

            .toc a.toc-link:hover {
                color: var(--site-ink-strong, #0f172a);
                background: rgba(29, 107, 125, 0.08);
            }

            .toc a.toc-link.active-toc {
                color: var(--site-accent, #1d6b7d);
                background: rgba(29, 107, 125, 0.12);
                font-weight: 680;
            }

            .toc a.toc-link.active-toc::before {
                content: "";
                position: absolute;
                left: 3px;
                top: 6px;
                bottom: 6px;
                width: 3px;
                border-radius: 999px;
                background: var(--site-accent, #1d6b7d);
            }

            .toc a:focus-visible {
                outline: 2px solid var(--site-accent, #1d6b7d);
                outline-offset: 2px;
            }

            .toc-icon {
                position: fixed;
                bottom: calc(74px + env(safe-area-inset-bottom));
                right: calc(22px + env(safe-area-inset-right));
                z-index: 1001;
                width: 42px;
                height: 42px;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0;
                color: var(--site-accent, #1d6b7d);
                font: inherit;
                font-size: 18px;
                line-height: 1;
                background: rgba(255, 253, 249, 0.88);
                border: 1px solid rgba(255, 255, 255, 0.90);
                border-radius: 50%;
                box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14);
                backdrop-filter: blur(16px) saturate(1.25);
                -webkit-backdrop-filter: blur(16px) saturate(1.25);
                cursor: pointer;
                user-select: none;
                -webkit-tap-highlight-color: transparent;
                transition: transform 0.2s ease, background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
            }

            .toc-icon:hover {
                background: var(--site-accent, #1d6b7d);
                color: #ffffff;
                border-color: var(--site-accent, #1d6b7d);
                transform: translateY(-2px);
            }

            .toc-icon.active {
                color: #ffffff;
                background: var(--site-accent, #1d6b7d);
                border-color: var(--site-accent, #1d6b7d);
            }

            .article-reading-tools {
                display: contents;
            }

            .reading-progress,
            .reading-progress-value {
                display: none;
            }

            .toc-end {
                display: block;
                margin-top: 8px;
                padding: 7px 10px !important;
                font-size: 12.5px;
                font-weight: 650;
                text-align: center;
                color: var(--site-accent, #1d6b7d);
                background: rgba(29, 107, 125, 0.08);
                border: 1px solid rgba(29, 107, 125, 0.16) !important;
                border-radius: 9px;
                text-decoration: none;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.18s ease, background-color 0.16s ease, color 0.16s ease;
            }

            .toc-end:hover {
                background: var(--site-accent, #1d6b7d);
                color: #ffffff;
            }

            .toc-end.is-visible {
                opacity: 1;
                visibility: visible;
            }

            /* 宽屏（>= 1360px）右侧常驻悬浮目录卡片，不遮挡 920px 正文外壳 */
            @media (min-width: 1360px) {
                .toc {
                    top: 96px;
                    bottom: auto;
                    left: calc(50% + 480px);
                    right: auto;
                    width: min(232px, calc(50vw - 498px));
                    max-height: calc(100vh - 150px);
                    opacity: 1;
                    visibility: visible;
                    transform: none;
                    background: rgba(255, 253, 249, 0.80);
                    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.12);
                }

                .toc-icon {
                    display: none !important;
                }
            }

            @media (max-width: 720px) {
                .article-reading-tools {
                    position: sticky;
                    top: calc(8px + env(safe-area-inset-top));
                    z-index: 1001;
                    box-sizing: border-box;
                    min-height: 42px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin: 0 0 14px;
                    padding: 5px 6px 5px 12px;
                    color: var(--site-ink, #182130);
                    background: rgba(255, 253, 249, 0.90);
                    border: 1px solid rgba(255, 255, 255, 0.90);
                    border-radius: 999px;
                    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
                    backdrop-filter: blur(14px) saturate(1.2);
                    -webkit-backdrop-filter: blur(14px) saturate(1.2);
                    touch-action: manipulation;
                }

                .reading-progress {
                    position: relative;
                    height: 5px;
                    display: block;
                    flex: 1 1 auto;
                    overflow: hidden;
                    background: rgba(24, 33, 48, 0.10);
                    border-radius: 999px;
                }

                .reading-progress > span {
                    width: 0;
                    height: 100%;
                    display: block;
                    background: linear-gradient(90deg, var(--site-accent, #1d6b7d), var(--site-accent-2, #c56b48));
                    border-radius: inherit;
                    transition: width 0.12s linear;
                }

                .reading-progress-value {
                    min-width: 3ch;
                    display: block;
                    color: var(--site-muted, #4b586e);
                    font-size: 12px;
                    font-variant-numeric: tabular-nums;
                    text-align: right;
                }

                .article-reading-tools .toc-icon {
                    position: static;
                    flex: 0 0 34px;
                    width: 34px !important;
                    height: 34px !important;
                    margin: 0;
                    font-size: 16px;
                    box-shadow: none !important;
                }

                .toc {
                    top: calc(58px + env(safe-area-inset-top));
                    right: calc(12px + env(safe-area-inset-right));
                    bottom: auto;
                    width: min(300px, calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)));
                    max-height: min(64vh, 520px);
                }
            }

            @supports not (overflow: clip) {
                @media (max-width: 720px) {
                    .article-reading-tools {
                        position: relative;
                        top: auto;
                    }
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .toc,
                .toc a,
                .toc-icon {
                    transition-duration: 0.01ms !important;
                }
            }

            @media (prefers-reduced-transparency: reduce) {
                .toc,
                .toc-icon,
                .article-reading-tools {
                    -webkit-backdrop-filter: blur(14px) saturate(1.2);
                    backdrop-filter: blur(14px) saturate(1.2);
                    background: rgba(255, 253, 249, 0.84) !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function assignHeadingIds(headings) {
        const headingSet = new Set(headings);
        const usedIds = new Set(
            Array.from(document.querySelectorAll('[id]'))
                .filter((node) => !headingSet.has(node))
                .map((node) => node.id)
                .filter(Boolean)
        );

        headings.forEach((heading, index) => {
            const existingId = heading.id;
            if (existingId && !usedIds.has(existingId)) {
                usedIds.add(existingId);
                return;
            }

            const base = heading.textContent.trim()
                .replace(/\s+/g, '-')
                .replace(/[^\w\u4e00-\u9fa5-]/g, '')
                .replace(/^-+|-+$/g, '')
                .toLowerCase() || `heading-${index + 1}`;
            let id = base;
            let count = 2;
            while (usedIds.has(id)) {
                id = `${base}-${count}`;
                count += 1;
            }
            heading.id = id;
            usedIds.add(id);
        });
    }

    function initArticleTOC() {
        if (window.__siteArticleTOCReady) return;
        if (/\/(?:link|about)\.html$/.test(window.location.pathname)) return;

        const content = document.querySelector('.markdown-body');
        if (!content) return;
        const headings = Array.from(content.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        if (headings.length < 2) return;

        ensureStyle();
        assignHeadingIds(headings);

        const minLevel = Math.min.apply(Math, headings.map((h) => Number(h.tagName.slice(1))));

        const toc = document.createElement('nav');
        toc.className = 'toc';
        toc.id = 'articleTOC';
        toc.setAttribute('data-outside-shell', '1');
        toc.setAttribute('aria-label', '文章目录');

        const header = document.createElement('div');
        header.className = 'toc-header';
        header.innerHTML = '<span>目录导航</span><span class="toc-progress-label">0%</span>';
        const desktopProgressLabel = header.querySelector('.toc-progress-label');
        toc.appendChild(header);

        function getHeadingLabel(heading) {
            const clone = heading.cloneNode(true);
            clone.querySelectorAll('.heading-anchor').forEach((node) => node.remove());
            return clone.textContent.trim();
        }

        const links = headings.map((heading) => {
            const link = document.createElement('a');
            const depth = Math.max(0, Number(heading.tagName.slice(1)) - minLevel);
            link.href = `#${heading.id}`;
            link.textContent = getHeadingLabel(heading);
            link.dataset.id = heading.id;
            link.className = 'toc-link';
            link.style.paddingLeft = `${12 + depth * 12}px`;
            toc.appendChild(link);
            return link;
        });

        const backToTop = document.createElement('a');
        backToTop.className = 'toc-end';
        backToTop.href = '#top';
        backToTop.textContent = '↑ 返回顶部';
        backToTop.addEventListener('click', function (event) {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        });
        toc.appendChild(backToTop);
        document.body.appendChild(toc);

        const tocButton = document.createElement('button');
        tocButton.type = 'button';
        tocButton.className = 'toc-icon';
        tocButton.setAttribute('aria-label', '展开文章目录');
        tocButton.setAttribute('aria-controls', 'articleTOC');
        tocButton.setAttribute('aria-expanded', 'false');
        tocButton.title = '文章目录';
        tocButton.textContent = '☰';

        const readingTools = document.createElement('div');
        readingTools.className = 'article-reading-tools';
        readingTools.setAttribute('aria-label', '文章阅读工具');
        const progress = document.createElement('div');
        progress.className = 'reading-progress';
        progress.setAttribute('aria-hidden', 'true');
        const progressBar = document.createElement('span');
        progress.appendChild(progressBar);
        const progressValue = document.createElement('span');
        progressValue.className = 'reading-progress-value';
        progressValue.textContent = '0%';
        readingTools.append(progress, progressValue, tocButton);
        content.parentNode.insertBefore(readingTools, content);

        const mobileLayout = window.matchMedia('(max-width: 720px)');
        const wideLayout = window.matchMedia('(min-width: 1360px)');

        function syncLayoutState() {
            if (mobileLayout.matches) {
                if (tocButton.parentNode !== readingTools) readingTools.appendChild(tocButton);
            } else if (tocButton.parentNode !== document.body) {
                document.body.appendChild(tocButton);
            }
            if (wideLayout.matches) {
                toc.setAttribute('aria-hidden', 'false');
            } else {
                toc.setAttribute('aria-hidden', toc.classList.contains('show') ? 'false' : 'true');
            }
        }
        syncLayoutState();
        [mobileLayout, wideLayout].forEach((mq) => {
            if (mq.addEventListener) mq.addEventListener('change', syncLayoutState);
            else if (mq.addListener) mq.addListener(syncLayoutState);
        });

        let headingPositions = [];
        let activeIndex = -1;
        let scrollTicking = false;
        let layoutTicking = false;

        function setTOCOpen(open) {
            toc.classList.toggle('show', open);
            toc.setAttribute('aria-hidden', (open || wideLayout.matches) ? 'false' : 'true');
            tocButton.classList.toggle('active', open);
            tocButton.textContent = open ? '✕' : '☰';
            tocButton.setAttribute('aria-expanded', open ? 'true' : 'false');
            tocButton.setAttribute('aria-label', open ? '收起文章目录' : '展开文章目录');
        }

        links.forEach((link) => {
            link.addEventListener('click', function () {
                if (!wideLayout.matches) setTOCOpen(false);
            });
        });

        function findActiveIndex(scrollTop) {
            let low = 0;
            let high = headingPositions.length - 1;
            let result = -1;
            while (low <= high) {
                const middle = (low + high) >> 1;
                if (headingPositions[middle] <= scrollTop) {
                    result = middle;
                    low = middle + 1;
                } else {
                    high = middle - 1;
                }
            }
            return result;
        }

        function setActiveIndex(nextIndex) {
            if (nextIndex === activeIndex) return;

            if (activeIndex >= 0 && links[activeIndex]) {
                links[activeIndex].classList.remove('active-toc');
                links[activeIndex].removeAttribute('aria-current');
            }

            activeIndex = nextIndex;
            if (activeIndex < 0 || !links[activeIndex]) return;

            const activeLink = links[activeIndex];
            activeLink.classList.add('active-toc');
            activeLink.setAttribute('aria-current', 'true');
            const targetTop = activeLink.offsetTop - (toc.clientHeight / 2) + (activeLink.offsetHeight / 2);
            toc.scrollTo({ top: Math.max(0, targetTop), behavior: 'auto' });
        }

        function updateScrollState() {
            const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
            backToTop.classList.toggle('is-visible', scrollTop > 180);
            setActiveIndex(findActiveIndex(scrollTop + 32));
            const contentTop = content.getBoundingClientRect().top + scrollTop;
            const readableDistance = Math.max(1, content.scrollHeight - window.innerHeight * 0.58);
            const percent = Math.max(0, Math.min(100, Math.round(((scrollTop - contentTop) / readableDistance) * 100)));
            progressBar.style.width = `${percent}%`;
            progressValue.textContent = `${percent}%`;
            if (desktopProgressLabel) desktopProgressLabel.textContent = `${percent}%`;
        }

        function measureHeadings() {
            const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
            headingPositions = headings.map((heading) => heading.getBoundingClientRect().top + scrollTop);
            updateScrollState();
        }

        function scheduleMeasure() {
            if (layoutTicking) return;
            layoutTicking = true;
            window.requestAnimationFrame(function () {
                layoutTicking = false;
                measureHeadings();
            });
        }

        tocButton.addEventListener('click', function (event) {
            event.stopPropagation();
            setTOCOpen(!toc.classList.contains('show'));
        });

        document.addEventListener('click', function (event) {
            if (wideLayout.matches || !toc.classList.contains('show')) return;
            if (toc.contains(event.target) || tocButton.contains(event.target)) return;
            setTOCOpen(false);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape' || wideLayout.matches || !toc.classList.contains('show')) return;
            setTOCOpen(false);
            tocButton.focus();
        });

        document.addEventListener('scroll', function () {
            if (scrollTicking) return;
            scrollTicking = true;
            window.requestAnimationFrame(function () {
                scrollTicking = false;
                updateScrollState();
            });
        }, { passive: true });

        window.addEventListener('resize', scheduleMeasure, { passive: true });
        window.addEventListener('load', scheduleMeasure, { once: true });

        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(scheduleMeasure);
            resizeObserver.observe(content);
        } else {
            content.querySelectorAll('img').forEach((img) => {
                img.addEventListener('load', scheduleMeasure, { once: true });
                img.addEventListener('error', scheduleMeasure, { once: true });
            });
        }

        measureHeadings();
        window.__siteArticleTOCReady = true;
    }

    resetUnexpectedInitialScroll();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initArticleTOC, { once: true });
    } else {
        initArticleTOC();
    }
})();
