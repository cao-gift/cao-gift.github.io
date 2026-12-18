(function themeRuntimeBoot() {
    'use strict';

    const PIN_ICON_PATH = 'M9.828.722a.5.5 0 0 1 .354.146l4.95 4.95a.5.5 0 0 1 0 .707c-.48.48-1.072.588-1.503.588-.177 0-.335-.018-.46-.039l-3.134 3.134a5.927 5.927 0 0 1 .16 1.013c.046.702-.032 1.687-.72 2.375a.5.5 0 0 1-.707 0l-2.829-2.828-3.182 3.182c-.195.195-1.219.902-1.414.707-.195-.195.512-1.22.707-1.414l3.182-3.182-2.828-2.829a.5.5 0 0 1 0-.707c.688-.688 1.673-.767 2.375-.72a5.922 5.922 0 0 1 1.013.16l3.134-3.133a2.772 2.772 0 0 1-.04-.461c0-.43.108-1.022.589-1.503a.5.5 0 0 1 .353-.146Z';

    const LANGUAGE_DISPLAY_NAMES = {
        js: 'JavaScript',
        javascript: 'JavaScript',
        ts: 'TypeScript',
        typescript: 'TypeScript',
        py: 'Python',
        python: 'Python',
        md: 'Markdown',
        markdown: 'Markdown',
        sh: 'Shell',
        shell: 'Shell',
        bash: 'Bash',
        zsh: 'Zsh',
        ps1: 'PowerShell',
        powershell: 'PowerShell',
        yml: 'YAML',
        yaml: 'YAML',
        json: 'JSON',
        html: 'HTML',
        xml: 'XML',
        css: 'CSS',
        scss: 'SCSS',
        sql: 'SQL',
        go: 'Go',
        rust: 'Rust',
        java: 'Java',
        c: 'C',
        cpp: 'C++',
        csharp: 'C#',
        dockerfile: 'Dockerfile',
        text: 'Text',
        plaintext: 'Text'
    };

    function applyThemeRuntime() {
        if (window.__siteThemeRuntimeApplied) return;
        window.__siteThemeRuntimeApplied = true;

        const root = document.documentElement;
        const siteConfig = window.SiteRuntimeConfig || {};
        const assetVersion = siteConfig.assetVersion || '20261218-1';
        const pathname = window.location.pathname || '/';

        // 覆盖旧模板中可能执行的 localStorage 主题切换脚本，保持统一浅色
        root.setAttribute('data-color-mode', 'light');
        const themeColorMeta = document.querySelector('meta[name="theme-color"]');
        if (themeColorMeta) themeColorMeta.setAttribute('content', '#f8f4ec');

        const themeScriptSrc = (document.currentScript && document.currentScript.src)
            ? document.currentScript.src
            : (function () {
                const s = document.querySelector('script[src*="Theme"]');
                return s ? s.src : '';
            })();
        const siteRoot = themeScriptSrc ? new URL('..', themeScriptSrc).href : window.location.origin + '/';

        function absUrl(relPath) {
            return new URL(String(relPath).replace(/^\//, ''), siteRoot).href;
        }

        function prefersReducedMotion() {
            try {
                return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            } catch (e) {
                return false;
            }
        }

        function runWhenIdle(tasks) {
            const run = function () {
                tasks.forEach(function (task) {
                    try { task(); } catch (e) {}
                });
            };
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(run, { timeout: 1000 });
            } else {
                window.setTimeout(run, 0);
            }
        }

        function markCurrentPageClass() {
            root.classList.toggle('site-page-home', pathname === '/' || pathname.includes('/index.html') || /\/page\d+\.html$/.test(pathname));
            root.classList.toggle('site-page-article', pathname.includes('/post/'));
            root.classList.toggle('site-page-single', pathname.includes('/link.html') || pathname.includes('/about.html'));
            root.classList.toggle('site-page-link', pathname.includes('/link.html'));
            root.classList.toggle('site-page-about', pathname.includes('/about.html'));
            root.classList.toggle('site-page-tag', pathname.includes('/tag'));
            root.classList.toggle('site-page-archive', pathname.includes('/archive.html'));
        }

        function ensureArticleFont() {
            if (!root.classList.contains('site-page-article')) return;
            if (document.getElementById('site-font-lxgw-wenkai')) return;
            const fontLink = document.createElement('link');
            fontLink.id = 'site-font-lxgw-wenkai';
            fontLink.rel = 'stylesheet';
            fontLink.href = absUrl(`fonts/lxgw-wenkai-screen-subset.css?v=${assetVersion}`);
            document.head.appendChild(fontLink);
        }

        function ensureSkipLink() {
            if (document.querySelector('.skip-link')) return;
            const link = document.createElement('a');
            link.className = 'skip-link';
            link.href = '#content';
            link.textContent = '跳转到正文';
            document.body.insertBefore(link, document.body.firstChild);
        }

        function ensureBackgroundOverlay() {
            if (document.getElementById('bgOverlay')) return;
            const overlay = document.createElement('div');
            overlay.id = 'bgOverlay';
            overlay.setAttribute('aria-hidden', 'true');
            document.body.insertBefore(overlay, document.body.firstChild);
        }

        function ensureGlassShell() {
            if (document.getElementById('glassShell')) return;
            const shell = document.createElement('div');
            shell.id = 'glassShell';
            const outsideIds = new Set(['bgOverlay', 'siteBackTop', 'siteSearchModal']);
            Array.from(document.body.childNodes).forEach(function (node) {
                if (node && node.nodeType === 1) {
                    if (outsideIds.has(node.id)) return;
                    if (node.hasAttribute && node.hasAttribute('data-outside-shell')) return;
                    if (node.matches && node.matches('.toc, .toc-icon, .lb-lightbox-overlay, .site-reading-progress-bar')) return;
                }
                shell.appendChild(node);
            });
            document.body.appendChild(shell);
        }

        function ensureImageDimensions() {
            const avatar = document.getElementById('avatarImg');
            if (!avatar) return;
            if (!avatar.hasAttribute('width')) avatar.setAttribute('width', '96');
            if (!avatar.hasAttribute('height')) avatar.setAttribute('height', '96');
            avatar.setAttribute('loading', 'eager');
            avatar.setAttribute('decoding', 'async');
            avatar.setAttribute('fetchpriority', 'high');
        }

        /* ==================== 头部与导航优化 ==================== */

        function arrangeHomeHero() {
            if (!root.classList.contains('site-page-home')) return;
            const titleLeft = document.querySelector('#header .title-left');
            const subtitle = document.querySelector('.homeSubtitle');
            if (titleLeft && subtitle && !titleLeft.contains(subtitle)) {
                subtitle.style.marginBottom = '';
                titleLeft.appendChild(subtitle);
            }
        }

        function enhanceNavigation() {
            const isHome = root.classList.contains('site-page-home');
            const homeButton = document.getElementById('buttonHome');
            if (homeButton && isHome) {
                homeButton.remove();
            }

            // 清理历史模板可能残留的主题切换或顶部 RSS 按钮
            document.querySelectorAll('#header .site-navigation button, #buttonRSS').forEach(function (el) {
                const onclick = el.getAttribute('onclick') || '';
                if (el.id === 'buttonRSS' || el.querySelector('#themeSwitch') || onclick.includes('modeSwitch')) {
                    el.remove();
                }
            });

            const localHosts = ['blog.freeblock.cn', 'www.blog.freeblock.cn', 'cao-gift.github.io'];
            const shortLabelMap = {
                '首页': '首页',
                '搜索': '搜索',
                '归档': '归档',
                '关于': '关于',
                '友情链接': '友链'
            };

            document.querySelectorAll('#header .site-navigation a[href]').forEach(function (link) {
                // 规范化同源链接（便于本地预览与镜像域访问）
                try {
                    const url = new URL(link.getAttribute('href'), window.location.href);
                    if (localHosts.includes(url.hostname)) {
                        const sameOriginUrl = new URL(url.pathname + url.search + url.hash, window.location.origin).href;
                        link.href = sameOriginUrl;
                    }
                    // 当前页高亮标记
                    const linkPath = new URL(link.href, window.location.href).pathname;
                    if (!link.hasAttribute('aria-current') && linkPath === pathname && linkPath !== '/') {
                        link.setAttribute('aria-current', 'page');
                    }
                } catch (e) {}

                // 为纯图标导航补充清晰中文短标签，降低访客认知成本
                if (!link.querySelector('.nav-label')) {
                    const rawTitle = (link.getAttribute('title') || link.getAttribute('aria-label') || '').trim();
                    const shortText = shortLabelMap[rawTitle] || rawTitle.slice(0, 4);
                    if (shortText) {
                        const span = document.createElement('span');
                        span.className = 'nav-label';
                        span.textContent = shortText;
                        link.appendChild(span);
                        link.classList.add('has-nav-label');
                    }
                } else {
                    link.classList.add('has-nav-label');
                }

                // 搜索按钮增加快捷键提示，并绑定弹窗呼出
                if (link.id === 'buttonSearch' && !root.classList.contains('site-page-tag')) {
                    if (!link.querySelector('.nav-kbd')) {
                        const kbd = document.createElement('kbd');
                        kbd.className = 'nav-kbd';
                        kbd.textContent = '/';
                        kbd.setAttribute('aria-hidden', 'true');
                        link.appendChild(kbd);
                    }
                    if (link.dataset.paletteBound !== '1') {
                        link.dataset.paletteBound = '1';
                        link.addEventListener('click', function (event) {
                            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                            event.preventDefault();
                            openSearchPalette();
                        });
                    }
                }
            });
        }

        /* ==================== 文章列表：置顶、语义色点、快捷筛选 ==================== */

        function enhanceListItems() {
            document.querySelectorAll('.LabelTime').forEach(function (label) {
                const match = label.textContent.trim().match(/^(?:\d{4}-)?(\d{2}-\d{2})$/);
                if (match) label.dataset.shortDate = match[1];
            });

            // 将标签原始背景色转换为语义圆点变量 --tag-color
            document.querySelectorAll('.listLabels .LabelName').forEach(function (badge) {
                const rawBg = badge.style.backgroundColor;
                if (rawBg && !badge.style.getPropertyValue('--tag-color')) {
                    badge.style.setProperty('--tag-color', rawBg);
                }
            });

            // 优化置顶项视觉：替换旧红色 upload 图标为柔和暖陶橘图钉 + 「置顶」胶囊
            document.querySelectorAll('.SideNav-item').forEach(function (item) {
                const pinPath = item.querySelector('.svgTop1');
                if (!pinPath && !item.classList.contains('is-pinned')) return;

                item.classList.add('is-pinned');
                if (pinPath) {
                    pinPath.setAttribute('d', PIN_ICON_PATH);
                    const svg = pinPath.parentNode;
                    if (svg) {
                        svg.style.color = '';
                        svg.setAttribute('viewBox', '0 0 16 16');
                    }
                }

                const titleEl = item.querySelector('.listTitle');
                if (titleEl && !item.querySelector('.postPinBadge')) {
                    const row = document.createElement('span');
                    row.className = 'listTitleRow';
                    const badge = document.createElement('span');
                    badge.className = 'postPinBadge';
                    badge.textContent = '置顶';
                    titleEl.parentNode.insertBefore(row, titleEl);
                    row.appendChild(titleEl);
                    row.appendChild(badge);
                }
            });
        }

        function buildHomeFilterBar() {
            if (!root.classList.contains('site-page-home')) return;
            const nav = document.querySelector('#content > .SideNav');
            if (!nav || document.querySelector('.homeFilterBar')) return;

            const items = Array.from(nav.querySelectorAll(':scope > .SideNav-item'));
            if (items.length < 2) return;

            const tagCounts = new Map();
            const tagColors = new Map();
            items.forEach(function (item) {
                const labels = [];
                item.querySelectorAll('.listLabels .LabelName').forEach(function (badge) {
                    const name = badge.textContent.trim();
                    if (!name) return;
                    labels.push(name);
                    tagCounts.set(name, (tagCounts.get(name) || 0) + 1);
                    if (!tagColors.has(name)) {
                        const color = badge.style.getPropertyValue('--tag-color') || badge.style.backgroundColor;
                        if (color) tagColors.set(name, color);
                    }
                });
                item.dataset.itemLabels = JSON.stringify(labels);
            });

            if (tagCounts.size < 2) return;

            const bar = document.createElement('div');
            bar.className = 'homeFilterBar';
            bar.setAttribute('aria-label', '按标签筛选文章');

            const chips = document.createElement('div');
            chips.className = 'homeFilterChips';

            const allTags = [['全部', items.length]].concat(
                Array.from(tagCounts.entries()).sort(function (a, b) {
                    return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
                })
            );

            let activeTag = '全部';
            const buttons = [];

            function applyTag(nextTag) {
                activeTag = nextTag;
                let visibleCount = 0;
                items.forEach(function (item) {
                    const labels = JSON.parse(item.dataset.itemLabels || '[]');
                    const show = activeTag === '全部' || labels.includes(activeTag);
                    item.style.display = show ? '' : 'none';
                    if (show) visibleCount++;
                });
                buttons.forEach(function (btn) {
                    btn.setAttribute('aria-pressed', String(btn.dataset.tag === activeTag));
                });
                stats.textContent = activeTag === '全部'
                    ? `共 ${items.length} 篇文章`
                    : `${activeTag} · ${visibleCount} 篇`;
            }

            allTags.forEach(function (entry) {
                const name = entry[0];
                const count = entry[1];
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'homeFilterChip';
                button.dataset.tag = name;
                button.setAttribute('aria-pressed', String(name === '全部'));

                if (name !== '全部') {
                    const dot = document.createElement('span');
                    dot.className = 'chipDot';
                    if (tagColors.has(name)) {
                        dot.style.setProperty('--tag-color', tagColors.get(name));
                    }
                    button.appendChild(dot);
                }

                const text = document.createElement('span');
                text.textContent = name;
                const num = document.createElement('span');
                num.className = 'chipCount';
                num.textContent = String(count);

                button.append(text, num);
                button.addEventListener('click', function () {
                    applyTag(name);
                });
                buttons.push(button);
                chips.appendChild(button);
            });

            const stats = document.createElement('span');
            stats.className = 'homeStats';
            stats.textContent = `共 ${items.length} 篇文章`;

            bar.append(chips, stats);
            nav.parentNode.insertBefore(bar, nav);
        }

        /* ==================== 文章页增强：标题层级、图片、代码块、版权卡片、进度条 ==================== */

        function normalizeArticleHeadingLevels() {
            const article = document.getElementById('postBody');
            if (!article) return;
            let previousLevel = 1;
            Array.from(article.querySelectorAll('h1,h2,h3,h4,h5,h6')).forEach(function (heading) {
                const originalLevel = Number(heading.tagName.slice(1));
                const nextLevel = Math.max(2, Math.min(originalLevel, previousLevel + 1));
                previousLevel = nextLevel;
                if (nextLevel === originalLevel) return;
                const replacement = document.createElement(`h${nextLevel}`);
                Array.from(heading.attributes).forEach(function (attribute) {
                    replacement.setAttribute(attribute.name, attribute.value);
                });
                while (heading.firstChild) replacement.appendChild(heading.firstChild);
                heading.replaceWith(replacement);
            });
        }

        function optimizeArticleImages() {
            document.querySelectorAll('.markdown-body img').forEach(function (img, index) {
                if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
                if (!img.hasAttribute('loading')) img.setAttribute('loading', index === 0 ? 'eager' : 'lazy');
                if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
                try {
                    img.fetchPriority = index === 0 ? 'high' : 'low';
                } catch (e) {}
                const canonicalSrc = img.getAttribute('data-canonical-src');
                if (canonicalSrc) {
                    const parentLink = img.closest('a[href]');
                    if (parentLink) parentLink.href = canonicalSrc;
                    img.src = canonicalSrc;
                }
            });
        }

        function detectCodeLanguage(container) {
            const highlightHost = container.closest('.highlight') || container;
            const classes = Array.from(highlightHost.classList || []);
            for (let i = 0; i < classes.length; i++) {
                const match = classes[i].match(/^highlight-(?:source|text)-([a-z0-9_+-]+)$/i);
                if (match) {
                    const raw = match[1].toLowerCase();
                    return LANGUAGE_DISPLAY_NAMES[raw] || raw.toUpperCase();
                }
            }
            const codeEl = container.querySelector('code[class*="language-"]');
            if (codeEl) {
                const match = codeEl.className.match(/language-([a-z0-9_+-]+)/i);
                if (match) {
                    const raw = match[1].toLowerCase();
                    return LANGUAGE_DISPLAY_NAMES[raw] || raw.toUpperCase();
                }
            }
            return 'CODE';
        }

        function enhanceCodeBlocks() {
            const article = document.getElementById('postBody');
            if (!article) return;

            function decorate() {
                const targets = article.querySelectorAll('.snippet-clipboard-content, div.highlight');
                targets.forEach(function (box) {
                    // 优先在 snippet-clipboard-content 挂载头栏；若为未包裹的 div.highlight 也支持
                    if (box.classList.contains('highlight') && box.querySelector('.snippet-clipboard-content')) {
                        return;
                    }
                    if (box.querySelector(':scope > .code-block-header')) return;
                    if (!box.querySelector('pre')) return;

                    const header = document.createElement('div');
                    header.className = 'code-block-header';
                    header.innerHTML = `<span class="code-block-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="code-block-lang"></span>`;
                    header.querySelector('.code-block-lang').textContent = detectCodeLanguage(box);

                    box.classList.add('has-code-header');
                    box.insertBefore(header, box.firstChild);
                });
            }

            decorate();
            // 兼容 post.html 在 DOMContentLoaded 里后置生成的 snippet-clipboard-content
            window.requestAnimationFrame(decorate);
            window.setTimeout(decorate, 80);
        }

        async function copyPlainText(text) {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(area);
            return ok;
        }

        function enhancePostCopyright() {
            if (!root.classList.contains('site-page-article')) return;
            const postBody = document.getElementById('postBody');
            if (!postBody) return;

            // 如果新模板已经渲染了 .postCopyright，只绑定复制按钮
            let card = document.querySelector('.postCopyright');
            if (!card) {
                // 兼容旧模板中的 float:right 声明 div
                let legacyNotice = null;
                let sibling = postBody.nextElementSibling;
                while (sibling) {
                    if (sibling.tagName === 'DIV' && (sibling.style.float === 'right' || sibling.getAttribute('style') && sibling.getAttribute('style').includes('float:right'))) {
                        legacyNotice = sibling;
                        break;
                    }
                    if (sibling.matches('.postNavigation, .relatedPosts, #comments')) break;
                    sibling = sibling.nextElementSibling;
                }
                const noticeText = legacyNotice ? legacyNotice.textContent.trim() : '';
                if (!noticeText) return;

                const canonical = document.querySelector('link[rel="canonical"]');
                const pageUrl = canonical ? canonical.href : window.location.href;
                const authorMeta = document.querySelector('meta[name="author"]');
                const author = authorMeta ? authorMeta.content : 'CJW';

                card = document.createElement('aside');
                card.className = 'postCopyright';
                card.setAttribute('aria-label', '版权声明');
                card.innerHTML = `
                    <div class="postCopyrightHeader">
                        <span class="postCopyrightTitle"></span>
                        <button type="button" class="postCopyrightCopy">复制本文链接</button>
                    </div>
                    <div class="postCopyrightMeta">
                        <span>作者：${author}</span>
                        <span>链接：<a class="postCopyrightLink" href="${pageUrl}">${pageUrl}</a></span>
                    </div>
                `;
                card.querySelector('.postCopyrightTitle').textContent = noticeText;
                legacyNotice.replaceWith(card);
            }

            const copyBtn = card.querySelector('.postCopyrightCopy');
            const linkEl = card.querySelector('.postCopyrightLink');
            if (copyBtn && copyBtn.dataset.bound !== '1') {
                copyBtn.dataset.bound = '1';
                copyBtn.addEventListener('click', async function () {
                    const url = (linkEl && linkEl.href) || window.location.href;
                    try {
                        await copyPlainText(url);
                        copyBtn.textContent = '已复制链接';
                        window.setTimeout(function () {
                            copyBtn.textContent = '复制本文链接';
                        }, 1800);
                    } catch (e) {
                        copyBtn.textContent = '复制失败';
                    }
                });
            }
        }

        function ensureDesktopReadingProgress() {
            if (!root.classList.contains('site-page-article')) return;
            const postBody = document.getElementById('postBody');
            if (!postBody || document.querySelector('.site-reading-progress-bar')) return;

            const bar = document.createElement('div');
            bar.className = 'site-reading-progress-bar';
            bar.setAttribute('aria-hidden', 'true');
            const fill = document.createElement('span');
            bar.appendChild(fill);
            document.body.appendChild(bar);

            let ticking = false;
            function update() {
                ticking = false;
                const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
                const top = postBody.getBoundingClientRect().top + scrollTop;
                const distance = Math.max(1, postBody.scrollHeight - window.innerHeight * 0.62);
                const percent = Math.max(0, Math.min(100, ((scrollTop - top) / distance) * 100));
                fill.style.width = `${percent.toFixed(1)}%`;
            }
            function schedule() {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(update);
            }
            update();
            document.addEventListener('scroll', schedule, { passive: true });
            window.addEventListener('resize', schedule, { passive: true });
        }

        /* ==================== 单页美化（友链 & 关于） ==================== */

        function enhanceFriendLinks() {
            if (!root.classList.contains('site-page-link')) return;
            const article = document.getElementById('postBody');
            if (!article || article.dataset.friendsEnhanced === '1') return;

            article.querySelectorAll('ul').forEach(function (list) {
                const items = Array.from(list.querySelectorAll(':scope > li'));
                if (!items.length || !items.every(function (li) { return !!li.querySelector(':scope > a[href]'); })) {
                    return;
                }
                list.classList.add('friend-link-list');
                items.forEach(function (li) {
                    li.classList.add('single-page-link-item');
                    const links = Array.from(li.querySelectorAll('a[href]'));
                    const primary = links[0];
                    if (!primary) return;

                    const extras = links.slice(1);
                    const clone = li.cloneNode(true);
                    clone.querySelectorAll('a').forEach(function (a) { a.remove(); });
                    const descText = clone.textContent.replace(/\s+/g, ' ').trim();

                    const card = document.createElement('div');
                    card.className = 'friend-card';

                    const head = document.createElement('div');
                    head.className = 'friend-card-head';

                    const avatar = document.createElement('span');
                    avatar.className = 'friend-card-avatar';
                    avatar.setAttribute('aria-hidden', 'true');
                    avatar.textContent = (primary.textContent.trim() || '友').slice(0, 1).toUpperCase();

                    const titleLink = document.createElement('a');
                    titleLink.className = 'friend-card-title';
                    titleLink.href = primary.href;
                    titleLink.target = '_blank';
                    titleLink.rel = 'noopener noreferrer';
                    titleLink.textContent = primary.textContent.trim();

                    head.append(avatar, titleLink);
                    card.appendChild(head);

                    if (descText) {
                        const desc = document.createElement('p');
                        desc.className = 'friend-card-desc';
                        desc.textContent = descText;
                        card.appendChild(desc);
                    }

                    if (extras.length) {
                        const extraRow = document.createElement('div');
                        extraRow.className = 'friend-card-extras';
                        extras.forEach(function (extra) {
                            const tagLink = document.createElement('a');
                            tagLink.className = 'friend-card-extra-link';
                            tagLink.href = extra.href;
                            tagLink.target = '_blank';
                            tagLink.rel = 'noopener noreferrer';
                            tagLink.textContent = `${extra.textContent.trim()} ↗`;
                            extraRow.appendChild(tagLink);
                        });
                        card.appendChild(extraRow);
                    }

                    li.replaceChildren(card);
                });
            });

            article.dataset.friendsEnhanced = '1';
        }

        function enhanceAboutPage() {
            if (!root.classList.contains('site-page-about')) return;
            const article = document.getElementById('postBody');
            if (!article || article.dataset.aboutRepaired === '1') return;

            // 注意：原始关于页 Issue 包含过时的托管文案与外部 WPS iframe，
            // 此处将其重排为现代卡片结构；若后续更新了 Issue 正文，可移除此处覆盖。
            const emailLink = article.querySelector('a[href^="mailto:"]');
            const emailHref = emailLink ? emailLink.href : 'mailto:161688830@qq.com';
            const emailText = emailLink ? emailLink.textContent.trim() : '161688830@qq.com';

            const hero = document.createElement('section');
            hero.className = 'about-hero-card';
            hero.innerHTML = `
                <img class="about-hero-avatar" src="${absUrl('img/avatar.webp')}" alt="CJW" width="68" height="68" loading="eager">
                <div class="about-hero-meta">
                    <h2>星源笔记 · CJW</h2>
                    <p>一位热爱探索互联网的大学生，在这里记录折腾、技术笔记与生活片段。</p>
                    <div class="about-tags">
                        <span class="about-tag">自 2018 年秋</span>
                        <span class="about-tag">GitHub Issues 驱动</span>
                        <span class="about-tag">Gmeek 静态构建</span>
                        <span class="about-tag">EdgeOne Pages</span>
                    </div>
                </div>
            `;

            const grid = document.createElement('div');
            grid.className = 'about-info-grid';

            const cards = [
                ['建站历程', '始建于 2018 年秋，一路从动态程序折腾到极简纯静态架构，专注把文字和阅读体验留下来。'],
                ['技术架构', '文章由 GitHub Issues 维护，通过 Gmeek + GitHub Actions 自动生成纯静态产物，并经 EdgeOne Pages 等多节点分发。']
            ];
            cards.forEach(function (item) {
                const section = document.createElement('section');
                section.className = 'about-info-card';
                const heading = document.createElement('h2');
                heading.textContent = item[0];
                const paragraph = document.createElement('p');
                paragraph.textContent = item[1];
                section.append(heading, paragraph);
                grid.appendChild(section);
            });

            const contact = document.createElement('section');
            contact.className = 'about-info-card about-contact-card';
            const contactHeading = document.createElement('h2');
            contactHeading.textContent = '联系与交流';
            const contactText = document.createElement('p');
            contactText.append('有事交流或友链沟通，欢迎发送邮件至 ');
            const a = document.createElement('a');
            a.href = emailHref;
            a.textContent = emailText;
            contactText.append(a, '，也可以直接在下方评论区留言。');

            const actions = document.createElement('div');
            actions.className = 'about-contact-actions';
            const copyEmailBtn = document.createElement('button');
            copyEmailBtn.type = 'button';
            copyEmailBtn.className = 'postCopyrightCopy';
            copyEmailBtn.textContent = '复制邮箱地址';
            copyEmailBtn.addEventListener('click', async function () {
                try {
                    await copyPlainText(emailText);
                    copyEmailBtn.textContent = '已复制邮箱';
                    window.setTimeout(function () {
                        copyEmailBtn.textContent = '复制邮箱地址';
                    }, 1800);
                } catch (e) {
                    copyEmailBtn.textContent = '复制失败';
                }
            });
            actions.appendChild(copyEmailBtn);

            contact.append(contactHeading, contactText, actions);
            grid.appendChild(contact);

            article.replaceChildren(hero, grid);
            article.dataset.aboutRepaired = '1';

            const description = '星源笔记始建于 2018 年秋，使用 Gmeek 生成静态页面，并通过 EdgeOne Pages 自动部署。';
            document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]').forEach(function (meta) {
                meta.setAttribute('content', description);
            });
        }

        /* ==================== 全局快捷搜索弹窗（Ctrl+K / /） ==================== */

        const paletteState = {
            ready: false,
            loading: false,
            posts: [],
            results: [],
            activeIndex: 0,
            modal: null,
            input: null,
            list: null,
            previousFocus: null
        };

        function escapeHtml(text) {
            return String(text || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        function highlightTerms(text, terms) {
            let safe = escapeHtml(text);
            if (!terms.length) return safe;
            terms.forEach(function (term) {
                if (!term) return;
                const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                safe = safe.replace(new RegExp(`(${escaped})`, 'ig'), '<mark>$1</mark>');
            });
            return safe;
        }

        function ensureSearchPaletteDOM() {
            if (paletteState.modal) return;
            const modal = document.createElement('div');
            modal.id = 'siteSearchModal';
            modal.className = 'site-search-modal';
            modal.setAttribute('data-outside-shell', '1');
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-label', '快捷搜索文章');
            modal.setAttribute('aria-hidden', 'true');

            modal.innerHTML = `
                <div class="site-search-dialog">
                    <div class="site-search-head">
                        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
                            <path fill-rule="evenodd" d="M15.7 13.3l-3.81-3.83A5.93 5.93 0 0 0 13 6c0-3.31-2.69-6-6-6S1 2.69 1 6s2.69 6 6 6c1.3 0 2.48-.41 3.47-1.11l3.83 3.81c.19.2.45.3.7.3.25 0 .52-.09.7-.3a.996.996 0 0 0 0-1.41v.01zM7 10.7c-2.59 0-4.7-2.11-4.7-4.7 0-2.59 2.11-4.7 4.7-4.7 2.59 0 4.7 2.11 4.7 4.7 0 2.59-2.11 4.7-4.7 4.7z"></path>
                        </svg>
                        <input type="search" class="site-search-input" placeholder="搜索文章标题、标签或正文关键词…" autocomplete="off" aria-label="搜索文章">
                        <button type="button" class="site-search-close">ESC</button>
                    </div>
                    <div class="site-search-results" role="listbox" aria-label="搜索结果"></div>
                    <div class="site-search-foot">
                        <span>↑ ↓ 选择 · Enter 打开</span>
                        <a href="${absUrl('tag.html')}">浏览全部标签与搜索页 →</a>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);
            paletteState.modal = modal;
            paletteState.input = modal.querySelector('.site-search-input');
            paletteState.list = modal.querySelector('.site-search-results');

            modal.addEventListener('click', function (event) {
                if (event.target === modal) closeSearchPalette();
            });
            modal.querySelector('.site-search-close').addEventListener('click', closeSearchPalette);
            paletteState.input.addEventListener('input', function () {
                renderSearchResults(paletteState.input.value);
            });
            paletteState.input.addEventListener('keydown', function (event) {
                if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    moveActiveResult(1);
                } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    moveActiveResult(-1);
                } else if (event.key === 'Enter') {
                    const active = paletteState.list.querySelector('.site-search-item.is-active');
                    if (active && active.href) {
                        event.preventDefault();
                        window.location.href = active.href;
                    }
                } else if (event.key === 'Escape') {
                    event.preventDefault();
                    closeSearchPalette();
                }
            });
        }

        function moveActiveResult(delta) {
            const items = paletteState.list.querySelectorAll('.site-search-item');
            if (!items.length) return;
            paletteState.activeIndex = (paletteState.activeIndex + delta + items.length) % items.length;
            items.forEach(function (el, idx) {
                el.classList.toggle('is-active', idx === paletteState.activeIndex);
            });
            items[paletteState.activeIndex].scrollIntoView({ block: 'nearest' });
        }

        function renderSearchResults(query) {
            if (!paletteState.list) return;
            const raw = String(query || '').trim();
            const terms = raw.toLowerCase().split(/\s+/).filter(Boolean);

            const matched = paletteState.posts.filter(function (post) {
                if (!terms.length) return true;
                return terms.every(function (term) {
                    return post._haystack.includes(term);
                });
            }).slice(0, 12);

            paletteState.results = matched;
            paletteState.activeIndex = 0;

            if (!matched.length) {
                paletteState.list.innerHTML = `<div class="site-search-empty">没有找到与 “${escapeHtml(raw)}” 匹配的文章</div>`;
                return;
            }

            paletteState.list.innerHTML = matched.map(function (post, idx) {
                const href = absUrl(post.postUrl || '');
                const labelText = (post.labels || []).join(' / ');
                const excerpt = post.description || '';
                return `
                    <a class="site-search-item${idx === 0 ? ' is-active' : ''}" href="${escapeHtml(href)}" role="option">
                        <div class="site-search-item-head">
                            <span class="site-search-item-title">${highlightTerms(post.postTitle || '', terms)}</span>
                            <span class="site-search-item-date">${escapeHtml(labelText ? labelText + ' · ' : '')}${escapeHtml(post.createdDate || '')}</span>
                        </div>
                        ${excerpt ? `<div class="site-search-item-excerpt">${highlightTerms(excerpt, terms)}</div>` : ''}
                    </a>
                `;
            }).join('');
        }

        function loadSearchIndex() {
            if (paletteState.ready || paletteState.loading) return;
            paletteState.loading = true;
            paletteState.list.innerHTML = '<div class="site-search-empty">正在加载文章索引…</div>';

            fetch(absUrl('postList.json'), { headers: { Accept: 'application/json' } })
                .then(function (response) {
                    if (!response.ok) throw new Error('HTTP ' + response.status);
                    return response.json();
                })
                .then(function (payload) {
                    paletteState.posts = Object.entries(payload)
                        .filter(function (entry) { return entry[0] !== 'labelColorDict'; })
                        .map(function (entry) {
                            const post = entry[1] || {};
                            post._haystack = [
                                post.postTitle || '',
                                (post.labels || []).join(' '),
                                post.description || '',
                                post.searchText || ''
                            ].join(' ').toLowerCase();
                            return post;
                        });
                    paletteState.ready = true;
                    paletteState.loading = false;
                    renderSearchResults(paletteState.input ? paletteState.input.value : '');
                })
                .catch(function () {
                    paletteState.loading = false;
                    paletteState.list.innerHTML = '<div class="site-search-empty">索引加载失败，请点击下方进入完整搜索页。</div>';
                });
        }

        function openSearchPalette() {
            ensureSearchPaletteDOM();
            paletteState.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            paletteState.modal.classList.add('is-open');
            paletteState.modal.setAttribute('aria-hidden', 'false');
            loadSearchIndex();
            if (paletteState.ready) {
                renderSearchResults(paletteState.input.value);
            }
            window.requestAnimationFrame(function () {
                paletteState.input.focus();
                paletteState.input.select();
            });
        }

        function closeSearchPalette() {
            if (!paletteState.modal || !paletteState.modal.classList.contains('is-open')) return;
            paletteState.modal.classList.remove('is-open');
            paletteState.modal.setAttribute('aria-hidden', 'true');
            if (paletteState.previousFocus && typeof paletteState.previousFocus.focus === 'function') {
                paletteState.previousFocus.focus();
            }
        }

        function bindSearchShortcuts() {
            document.addEventListener('keydown', function (event) {
                const target = event.target;
                const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

                if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                    event.preventDefault();
                    if (paletteState.modal && paletteState.modal.classList.contains('is-open')) {
                        closeSearchPalette();
                    } else if (root.classList.contains('site-page-tag')) {
                        const tagInput = document.getElementById('siteSearch');
                        if (tagInput) tagInput.focus();
                    } else {
                        openSearchPalette();
                    }
                    return;
                }

                if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
                    if (root.classList.contains('site-page-tag')) {
                        const tagInput = document.getElementById('siteSearch');
                        if (tagInput) {
                            event.preventDefault();
                            tagInput.focus();
                        }
                    } else if (!paletteState.modal || !paletteState.modal.classList.contains('is-open')) {
                        event.preventDefault();
                        openSearchPalette();
                    }
                }
            });
        }

        /* ==================== 页脚整理、赞助商胶囊、低调 RSS ==================== */

        function organizeFooterRows() {
            const footer = document.getElementById('footer');
            if (!footer) return;

            let serviceRow = footer.querySelector('.footer-service-row');
            if (!serviceRow) {
                serviceRow = document.createElement('div');
                serviceRow.className = 'footer-service-row';
                footer.insertBefore(serviceRow, footer.firstChild);
            }

            let metaRow = footer.querySelector('.footer-meta-row');
            if (!metaRow) {
                metaRow = document.createElement('div');
                metaRow.className = 'footer-meta-row';
                footer.insertBefore(metaRow, serviceRow.nextSibling);
            }

            const sponsor = footer.querySelector('.sponsor-info');
            const copyright = footer.querySelector('#footer1');
            const details = footer.querySelector('#footer2');
            if (sponsor) serviceRow.appendChild(sponsor);
            if (copyright) metaRow.appendChild(copyright);
            if (details) metaRow.appendChild(details);

            // 在页脚低调提供 RSS 订阅入口
            if (details && !footer.querySelector('.footer-rss-link')) {
                const sep = document.createElement('span');
                sep.textContent = ' • ';
                const rssLink = document.createElement('a');
                rssLink.className = 'footer-rss-link';
                rssLink.href = absUrl('rss.xml');
                rssLink.target = '_blank';
                rssLink.rel = 'noopener noreferrer';
                rssLink.title = 'RSS 订阅';
                rssLink.setAttribute('aria-label', 'RSS 订阅');
                rssLink.textContent = 'RSS';
                details.append(sep, rssLink);
            }
        }

        function insertSponsorInfo() {
            const footer = document.getElementById('footer');
            if (!footer || footer.querySelector('.sponsor-info')) {
                organizeFooterRows();
                return;
            }

            const sponsorLogoUrl = absUrl('img/logo.png');
            const kuocaiLogoUrl = 'https://jg.kuocai.net/public/assets/aurora/kuocai.svg';
            const kuocaiHref = 'https://yun.kuocai.net/league?ref=fd4f051a4d2445348b60b689788adf4f';

            const sponsorInfo = document.createElement('div');
            sponsorInfo.className = 'sponsor-info';
            sponsorInfo.innerHTML = `本站由 <a class="sponsor-badge" target="_blank" rel="noopener noreferrer" href="https://www.upyun.com/?utm_source=lianmeng&utm_medium=referral" title="又拍云"><img class="sponsor-logo" src="${sponsorLogoUrl}" alt="又拍云" loading="lazy" decoding="async"></a> <a class="sponsor-badge" target="_blank" rel="noopener noreferrer" href="${kuocaiHref}" title="括彩云"><img class="sponsor-logo" src="${kuocaiLogoUrl}" alt="括彩云" loading="lazy" decoding="async"></a> 提供 CDN 加速 / 云存储服务`;
            footer.insertBefore(sponsorInfo, footer.firstChild);
            organizeFooterRows();
        }

        /* ==================== 标签页、归档页、外链、返回顶部、浮层避让 ==================== */

        function localizeTagPage() {
            if (!root.classList.contains('site-page-tag')) return;
            const heading = document.querySelector('.tagTitle');
            const input = document.getElementById('siteSearch');
            const labels = document.getElementById('taglabel');
            if (heading && /^Loading/i.test(heading.textContent.trim())) heading.textContent = '正在加载文章索引…';
            if (input) input.placeholder = '搜索标题、摘要或标签…';

            function update() {
                if (!labels) return;
                labels.querySelectorAll('button[data-label="All"]').forEach(function (button) {
                    const textNode = Array.from(button.childNodes).find(function (node) { return node.nodeType === Node.TEXT_NODE; });
                    if (textNode) textNode.nodeValue = '全部 ';
                });
                enhanceListItems();
            }

            update();
            if ('MutationObserver' in window) {
                const observer = new MutationObserver(update);
                if (labels) observer.observe(labels, { childList: true, subtree: true });
                const content = document.getElementById('content');
                if (content) observer.observe(content, { childList: true, subtree: true });
            }
        }

        function enhanceArchiveCounts() {
            if (!root.classList.contains('site-page-archive')) return;
            document.querySelectorAll('section[aria-labelledby]').forEach(function (section) {
                const heading = section.querySelector('.archiveYear');
                const list = section.querySelector('.archiveList');
                if (!heading || !list || heading.querySelector('.archiveCount')) return;
                const count = document.createElement('span');
                count.className = 'archiveCount';
                count.textContent = `${list.querySelectorAll(':scope > li').length} 篇`;
                heading.appendChild(count);
            });
        }

        function improveExternalLinks() {
            document.querySelectorAll('.markdown-body a[href^="http"]').forEach(function (link) {
                try {
                    if (new URL(link.href).origin !== window.location.origin) {
                        link.target = '_blank';
                        const relTokens = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
                        relTokens.add('noopener');
                        relTokens.add('noreferrer');
                        link.setAttribute('rel', Array.from(relTokens).join(' '));
                    }
                } catch (e) {}
            });
            document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
                const relTokens = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
                relTokens.add('noopener');
                relTokens.add('noreferrer');
                link.setAttribute('rel', Array.from(relTokens).join(' '));
            });
        }

        function localizeCommentLoader() {
            const button = document.getElementById('twikooLoadButton');
            if (button && (button.textContent.trim() === '加载评论' || button.textContent.trim() === '评论')) {
                button.textContent = '加载评论区';
            }
        }

        function ensureBackToTopButton() {
            if (document.getElementById('siteBackTop')) return;
            const button = document.createElement('button');
            button.id = 'siteBackTop';
            button.type = 'button';
            button.title = '返回顶部';
            button.setAttribute('aria-label', '返回顶部');
            button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 5.5 5.6 12l1.4 1.4 4-4V20h2V9.4l4 4 1.4-1.4L12 5.5Z"></path></svg>`;
            button.addEventListener('click', function () {
                window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
            });
            document.body.appendChild(button);

            const update = function () {
                const y = window.scrollY || document.documentElement.scrollTop || 0;
                button.classList.toggle('is-visible', y > 320);
            };
            update();
            window.addEventListener('scroll', update, { passive: true });
        }

        function manageFloatingControls() {
            const comments = document.getElementById('comments');
            const footer = document.getElementById('footer');
            let ticking = false;
            function update() {
                ticking = false;
                const boundaries = [comments, footer]
                    .filter(Boolean)
                    .map(function (element) { return element.getBoundingClientRect().top; });
                const hide = boundaries.length > 0 && Math.min.apply(Math, boundaries) < window.innerHeight * 0.88;
                document.querySelectorAll('.toc-icon, #siteBackTop').forEach(function (control) {
                    if (hide && control.classList.contains('toc-icon') && control.getAttribute('aria-expanded') === 'true') {
                        control.click();
                    }
                    control.classList.toggle('is-content-obscuring', hide);
                });
            }
            function schedule() {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(update);
            }
            update();
            document.addEventListener('scroll', schedule, { passive: true });
            window.addEventListener('resize', schedule, { passive: true });
            window.addEventListener('load', schedule, { once: true });
        }

        /* ==================== 启动编排 ==================== */

        markCurrentPageClass();
        ensureArticleFont();
        ensureBackgroundOverlay();
        ensureGlassShell();
        ensureSkipLink();
        ensureImageDimensions();
        arrangeHomeHero();
        enhanceNavigation();
        enhanceListItems();
        buildHomeFilterBar();
        normalizeArticleHeadingLevels();
        optimizeArticleImages();
        enhanceCodeBlocks();
        enhancePostCopyright();
        ensureDesktopReadingProgress();
        enhanceFriendLinks();
        enhanceAboutPage();
        localizeTagPage();
        enhanceArchiveCounts();
        localizeCommentLoader();
        bindSearchShortcuts();

        runWhenIdle([
            insertSponsorInfo,
            improveExternalLinks,
            ensureBackToTopButton,
            manageFloatingControls
        ]);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyThemeRuntime, { once: true });
    } else {
        applyThemeRuntime();
    }
})();
