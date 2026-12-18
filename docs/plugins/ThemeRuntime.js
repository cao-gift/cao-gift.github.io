(function themeRuntimeBoot() {
    'use strict';

    function applyThemeRuntime() {
        if (window.__siteThemeRuntimeApplied) return;
        window.__siteThemeRuntimeApplied = true;

        const root = document.documentElement;
        const siteConfig = window.SiteRuntimeConfig || {};
        const assetVersion = siteConfig.assetVersion || '20261218-2';
        const pathname = window.location.pathname || '/';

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
            // 若构建期已生成按文章用字子集化的专属字体，直接跳过全量 11 分片加载
            if (document.querySelector('style[data-article-font="subset"]')) return;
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

        /* ==================== 导航同源规范化与快捷搜索绑定 ==================== */

        function enhanceNavigation() {
            const localHosts = ['blog.freeblock.cn', 'www.blog.freeblock.cn', 'cao-gift.github.io'];

            document.querySelectorAll('#header .site-navigation a[href], #header a.headerBrand[href]').forEach(function (link) {
                try {
                    const url = new URL(link.getAttribute('href'), window.location.href);
                    if (localHosts.includes(url.hostname)) {
                        link.href = new URL(url.pathname + url.search + url.hash, window.location.origin).href;
                    }
                    const linkPath = new URL(link.href, window.location.href).pathname;
                    if (!link.hasAttribute('aria-current') && link.closest('.site-navigation') && linkPath === pathname && linkPath !== '/') {
                        link.setAttribute('aria-current', 'page');
                    }
                } catch (e) {}

                if (link.id === 'buttonSearch' && !root.classList.contains('site-page-tag')) {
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

        /* ==================== 首页标签筛选交互（DOM 已由模板预渲染） ==================== */

        function bindHomeFilterBar() {
            if (!root.classList.contains('site-page-home')) return;
            const bar = document.querySelector('.homeFilterBar');
            const nav = document.querySelector('#content > .SideNav');
            if (!bar || !nav || bar.dataset.bound === '1') return;

            const items = Array.from(nav.querySelectorAll(':scope > .SideNav-item'));
            const buttons = Array.from(bar.querySelectorAll('.homeFilterChip'));
            const stats = bar.querySelector('.homeStats');
            if (!items.length || !buttons.length) return;

            function applyTag(nextTag) {
                let visibleCount = 0;
                items.forEach(function (item) {
                    let labels = [];
                    try { labels = JSON.parse(item.dataset.itemLabels || '[]'); } catch (e) {}
                    const show = nextTag === '全部' || labels.includes(nextTag);
                    item.style.display = show ? '' : 'none';
                    if (show) visibleCount++;
                });
                buttons.forEach(function (btn) {
                    btn.setAttribute('aria-pressed', String(btn.dataset.tag === nextTag));
                });
                if (stats) {
                    stats.textContent = nextTag === '全部'
                        ? `共 ${items.length} 篇文章`
                        : `${nextTag} · ${visibleCount} 篇`;
                }
            }

            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    applyTag(btn.dataset.tag || '全部');
                });
            });
            bar.dataset.bound = '1';
        }

        /* ==================== 文章页增强：锚点复制、图片兜底、版权卡片、进度条 ==================== */

        function bindHeadingAnchors() {
            const article = document.getElementById('postBody');
            if (!article || article.dataset.anchorsBound === '1') return;
            article.dataset.anchorsBound = '1';
            article.addEventListener('click', async function (event) {
                const anchor = event.target.closest('.heading-anchor');
                if (!anchor) return;
                const href = anchor.getAttribute('href') || '';
                if (!href.startsWith('#')) return;
                const fullUrl = `${window.location.origin}${window.location.pathname}${href}`;
                try {
                    await copyPlainText(fullUrl);
                    anchor.classList.add('is-copied');
                    window.setTimeout(function () {
                        anchor.classList.remove('is-copied');
                    }, 1400);
                } catch (e) {}
            });
        }

        function optimizeArticleImages() {
            document.querySelectorAll('.markdown-body img').forEach(function (img, index) {
                if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
                if (!img.hasAttribute('loading')) img.setAttribute('loading', index === 0 ? 'eager' : 'lazy');
                if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
                const canonicalSrc = img.getAttribute('data-canonical-src');
                if (canonicalSrc && /camo\.githubusercontent\.com/i.test(img.getAttribute('src') || '')) {
                    const parentLink = img.closest('a[href]');
                    if (parentLink && /camo\.githubusercontent\.com/i.test(parentLink.href)) parentLink.href = canonicalSrc;
                    img.src = canonicalSrc;
                }
            });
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

        function bindAboutCopyEmail() {
            if (!root.classList.contains('site-page-about')) return;
            document.querySelectorAll('[data-copy-email]').forEach(function (button) {
                if (button.dataset.bound === '1') return;
                button.dataset.bound = '1';
                button.addEventListener('click', async function () {
                    const email = button.getAttribute('data-copy-email') || '';
                    if (!email) return;
                    try {
                        await copyPlainText(email);
                        const original = button.textContent;
                        button.textContent = '已复制邮箱';
                        window.setTimeout(function () {
                            button.textContent = original;
                        }, 1800);
                    } catch (e) {
                        button.textContent = '复制失败';
                    }
                });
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

        /* ==================== 外链安全、返回顶部、浮层避让 ==================== */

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
        enhanceNavigation();
        bindHomeFilterBar();
        bindHeadingAnchors();
        optimizeArticleImages();
        enhancePostCopyright();
        ensureDesktopReadingProgress();
        enhanceFriendLinks();
        bindAboutCopyEmail();
        bindSearchShortcuts();

        runWhenIdle([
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
