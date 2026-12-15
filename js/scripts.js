// ── ESCAPE HELPER (prevents XSS from tampered localStorage) ──
function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c =>
        ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]
    );
}

// Influencer links such as https://www.discreteclothing.co.za/?code=KEITU10 remember the code for checkout (the server checks it there).
try { const _code = new URLSearchParams(location.search).get('code'); if (_code) localStorage.setItem('discreteCode', String(_code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30)); } catch (e) { /* storage blocked */ }
// Remove the discontinued D08 cap from any cart saved in a visitor's browser.
try { const _c = JSON.parse(localStorage.getItem('discreteCart')); if (Array.isArray(_c) && _c.some(i => i && /^D08\b/i.test(i.name))) localStorage.setItem('discreteCart', JSON.stringify(_c.filter(i => !(i && /^D08\b/i.test(i.name))))); } catch (e) { /* storage blocked */ }
// ====================================================
// CART BADGE: works on every page, even ones without the cart popup
// ====================================================
function updateCartCount() {
    const el = document.getElementById('cart-count');
    if (!el) return;
    let n = 0;
    try {
        const c = JSON.parse(localStorage.getItem('discreteCart'));
        n = Array.isArray(c) ? c.length : 0;
    } catch (e) { n = 0; }
    if (n > 0) { el.style.display = 'flex'; el.textContent = n; }
    else { el.style.display = 'none'; }
}
updateCartCount();

// ====================================================
// PAGE LOADER
// ====================================================
(function () {
    const loader = document.getElementById('pageLoader');
    if (!loader) return;

    function hideLoader() {
        loader.classList.add('is-hidden');
        // Remove from DOM after fade-out completes
        loader.addEventListener('transitionend', () => loader.remove(), { once: true });
    }

    // Hide once all images, fonts, and scripts are ready
    if (document.readyState === 'complete') {
        setTimeout(hideLoader, 600);
    } else {
        window.addEventListener('load', () => setTimeout(hideLoader, 400));
    }

    // Hard fallback — never shows longer than 5 seconds
    setTimeout(hideLoader, 5000);
})();

(function () {
    // Product picture gallery. Tap / click = next picture, swipe left or right on a phone, mouse over = second picture
    // (laptops only), and small dots show which picture you are on. Works for any number of pictures.
    document.querySelectorAll('.product-image--gallery').forEach(gallery => {
        const imgs = [...gallery.querySelectorAll('img')];
        const card = gallery.closest('.product-card');
        const swatches = card ? [...card.querySelectorAll('.swatch')] : [];

        let activeColor = swatches[0]?.dataset.color || null;
        let idx = 0;
        let dots = null;
        let swipedAt = -1000;

        // the pictures of the chosen colour (or all of them when the product has no colours)
        function getSet() {
            if (activeColor) {
                const own = imgs.filter(img => img.dataset.color === activeColor);
                if (own.length) return own;
            }
            return imgs;
        }

        function drawDots(n) {
            if (n < 2) { if (dots) dots.style.display = 'none'; return; }
            if (!dots) {
                dots = document.createElement('div');
                dots.className = 'gallery-dots';
                dots.setAttribute('aria-hidden', 'true');
                gallery.appendChild(dots);
            }
            dots.style.display = '';
            while (dots.children.length < n) dots.appendChild(document.createElement('i'));
            while (dots.children.length > n) dots.removeChild(dots.lastChild);
            [...dots.children].forEach((d, k) => d.classList.toggle('on', k === idx));
        }

        function show(i) {
            const set = getSet();
            if (!set.length) return;
            idx = ((i % set.length) + set.length) % set.length;
            imgs.forEach(img => img.classList.remove('is-active', 'is-hover'));
            set[idx].classList.add(idx === 0 ? 'is-active' : 'is-hover');
            drawDots(set.length);
        }

        show(0);
        gallery.style.cursor = 'pointer';

        // Click / tap: next picture (buttons inside the picture, like the heart, are left alone)
        gallery.addEventListener('click', (e) => {
            if (e.target.closest('button, a')) return;
            if (performance.now() - swipedAt < 400) return;
            if (getSet().length < 2) return;
            show(idx + 1);
        });

        // Laptop / mouse only: hovering shows the second picture. (A phone tap must not count as hovering.)
        gallery.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && getSet().length > 1) show(1); });
        gallery.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(0); });

        // Phone: swipe sideways
        let x0 = null, y0 = 0;
        gallery.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
        gallery.addEventListener('touchend', (e) => {
            if (x0 === null) return;
            const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
            x0 = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5 && getSet().length > 1) {
                swipedAt = performance.now();
                show(idx + (dx < 0 ? 1 : -1));
            }
        }, { passive: true });

        // Colour dots: show that colour's pictures from the first one
        swatches.forEach(swatch => {
            swatch.addEventListener('click', (e) => {
                e.stopPropagation();
                activeColor = swatch.dataset.color;
                swatches.forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
                show(0);
            });
        });
    });
})();
// ====================================================
// TOAST NOTIFICATION
// ====================================================
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');

        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 2500);
}

// ====================================================
// 2. CART FUNCTIONALITY (localStorage, overlay, etc.)
// ====================================================
(function() {
    let cart = [];
    try {
        const stored = JSON.parse(localStorage.getItem('discreteCart'));
        cart = Array.isArray(stored) ? stored : [];
    } catch (e) { cart = []; }

    const cartCountEl = document.getElementById('cart-count');
    const cartOverlay = document.getElementById('cartOverlay');
    const cartItemsContainer = document.getElementById('cartItemsContainer');
    const cartFooter = document.getElementById('cartFooter');
    const cartTotalEl = document.getElementById('cartTotal');
    const closeCartBtn = document.getElementById('closeCartBtn');

    if (!cartOverlay || !cartItemsContainer || !cartFooter || !cartTotalEl) {
        console.warn('Cart modal elements missing.');
        return;
    }

    function saveCart() {
        localStorage.setItem('discreteCart', JSON.stringify(cart));
    }

    function updateCartBadge() {
        updateCartCount(); // reads the saved cart, so call saveCart() first
    }

function renderCart() {
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-message">Your cart is empty.</p>';
        cartFooter.style.display = 'none';
    } else {
        let html = '';
        let total = 0;

        cart.forEach((item, index) => {
            const priceNum = parseFloat(item.price);
            total += priceNum;

            // Escape all user-controlled text
            const safeName  = esc(item.name);
            const safeSize  = esc(item.size);
            const safeColor = item.color ? esc(item.color.charAt(0).toUpperCase() + item.color.slice(1)) : '';

            html += `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${safeName}</div>
                       <div class="cart-item-size">
    ${safeSize ? 'Size: ' + safeSize : ''}
    ${safeColor ? (safeSize ? ' — ' : '') + safeColor : ''}
</div>
                    </div>
                    <div class="cart-item-price">R${priceNum.toFixed(2)}</div>
                    <button class="cart-item-remove" data-index="${index}" title="Remove item">&times;</button>
                </div>
            `;
        });

        cartItemsContainer.innerHTML = html;
        cartFooter.style.display = 'block';
        // Black Friday: show the discounted total (the server charges the same amount; see lib/promo.js)
        const bfOn = !!(window.BF && window.BF.saleActive);
        const shownTotal = bfOn ? cart.reduce((s, i) => s + window.BF.unit(parseFloat(i.price)), 0) : total;
        cartTotalEl.textContent = `R${shownTotal.toFixed(2)}`;
        let bfNote = document.getElementById('bfMiniNote');
        if (bfOn) {
            if (!bfNote) { bfNote = document.createElement('div'); bfNote.id = 'bfMiniNote'; bfNote.style.cssText = 'font-size:11px;font-weight:700;color:#b00000;letter-spacing:.06em;margin-bottom:8px'; cartFooter.insertBefore(bfNote, cartFooter.firstChild); }
            bfNote.textContent = 'BLACK FRIDAY -' + window.BF.percent + '% APPLIED';
        } else if (bfNote) { bfNote.remove(); }

        document.querySelectorAll('.cart-item-remove').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = parseInt(this.getAttribute('data-index'));
                cart.splice(idx, 1);
                saveCart();
                renderCart();
                updateCartBadge();
            });
        });
    }
}
    function openCart() {
        cartOverlay.classList.add('active');
        renderCart();
    }

    function closeCart() {
        cartOverlay.classList.remove('active');
        if (location.hash === '#cart') {
            history.replaceState(null, '', location.pathname + location.search);
        }
    }

document.querySelectorAll('.add-to-cart').forEach(button => {
    button.addEventListener('click', function () {
        const card = this.closest('.product-card');
        const sizeSelect = card.querySelector('.size-select:not(.color-select-dropdown)');
        const selectedSize = sizeSelect ? sizeSelect.value : null;

        if (sizeSelect && !selectedSize) {
            sizeSelect.classList.add('error');
            setTimeout(() => sizeSelect.classList.remove('error'), 2000);
            return;
        }
        if (sizeSelect) sizeSelect.classList.remove('error');

        const title = card.querySelector('.product-title').textContent.trim();
        const priceText = card.querySelector('.product-price').textContent;
        const price = priceText.replace('R', '').trim();

            // GET QUANTITY
            const qtyValue = card.querySelector('.qty-value');
            const quantity = qtyValue ? parseInt(qtyValue.textContent) : 1;

           // GET COLOUR — supports both dot swatches and <select> dropdowns
let color = null;
const activeSwatch = card.querySelector('.swatch.active');
const colorDropdown = card.querySelector('.color-select-dropdown');

if (activeSwatch) {
    color = activeSwatch.dataset.color;
} else if (colorDropdown && colorDropdown.value) {
    color = colorDropdown.value;
}


            // ADD ITEM WITH QUANTITY
            for (let i = 0; i < quantity; i++) {
                const item = { name: title, price: price };
if (selectedSize) item.size = selectedSize;
                if (color) item.color = color;
                cart.push(item);
            }

    saveCart();
            updateCartBadge();
            const sizePart = selectedSize ? selectedSize : '';
            const colorPart = color ? color : '';
            const detailPart = [sizePart, colorPart].filter(Boolean).join(', ');
            showToast(`${title}${detailPart ? ' (' + detailPart + ')' : ''} x${quantity} added to cart.`);
        });
    });
    const cartIcon = document.querySelector('a[href="#cart"]');
    if (cartIcon) {
        cartIcon.addEventListener('click', function(e) {
            e.preventDefault();
            openCart();
        });
    }

    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', closeCart);
    }

    cartOverlay.addEventListener('click', function(e) {
        if (e.target === cartOverlay) closeCart();
    });

    updateCartBadge();

    // Arriving from another page via index.html#cart opens the cart straight away
    function openFromHash() { if (location.hash === '#cart') openCart(); }
    openFromHash();
    window.addEventListener('hashchange', openFromHash);

})();
// ====================================================
// NAVIGATION HIDE ON SCROLL
// ====================================================
(function () {
    const nav = document.querySelector('nav');
    if (!nav) return;
    const announcementBar = document.querySelector('.announcement-bar');
    let lastScrollY = window.scrollY;
    let scrollTimer = null;

    window.addEventListener('scroll', function () {
        const currentScrollY = window.scrollY;

        if (currentScrollY > lastScrollY && currentScrollY > 80) {
            nav.style.transform = 'translateY(-100%)';
            if (announcementBar) announcementBar.style.transform = 'translateY(-100%)';
        }

        lastScrollY = currentScrollY;
        clearTimeout(scrollTimer);

        scrollTimer = setTimeout(function () {
            nav.style.transform = 'translateY(0)';
            if (announcementBar) announcementBar.style.transform = 'translateY(0)';
        }, 300);
    });
})();
// QUANTITY BUTTONS
document.querySelectorAll('.product-card').forEach(card => {
    const minus = card.querySelector('.qty-minus');
    const plus = card.querySelector('.qty-plus');
    const value = card.querySelector('.qty-value');

    if (!minus || !plus || !value) return;

    minus.addEventListener('click', () => {
        let current = parseInt(value.textContent);
        if (current > 1) value.textContent = current - 1;
    });

    plus.addEventListener('click', () => {
        let current = parseInt(value.textContent);
        const cap = card.dataset.stockLeft ? Number(card.dataset.stockLeft) : 10;   // limited items: never more than what is left
        if (current < Math.min(10, cap)) value.textContent = current + 1;
    });
});


// ====================================================
// HAMBURGER MENU
// ====================================================
(function () {
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('navLinks');

    if (!hamburger || !navLinks) return;

    hamburger.addEventListener('click', function () {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('open');
        document.body.style.overflow =
            navLinks.classList.contains('open') ? 'hidden' : '';
    });

    // Close on nav link click
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navLinks.classList.remove('open');
            document.body.style.overflow = '';
        });
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
        if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
            hamburger.classList.remove('active');
            navLinks.classList.remove('open');
            document.body.style.overflow = '';
        }
    });
})();


// ==========================================
    // 5. BACK TO TOP SCROLL ENGINE
    // ==========================================
    const backToTopBtn = document.getElementById('backToTop');

    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            // Show button after scrolling down 400px (past the hero area)
            if (window.scrollY > 400) {
                backToTopBtn.classList.add('is-visible');
            } else {
                backToTopBtn.classList.remove('is-visible');
            }
        });

        // Smoothly snap window viewpoint to top coordinates on interaction
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
// ==========================================
// 6. ACTIVE NAVIGATION LINK ENGINE
// ==========================================
(function () {
    const currentPath = window.location.pathname;
    const currentFile = currentPath.split('/').pop() || 'index.html';
    const links = document.querySelectorAll('.nav-links a, footer .footer-links a');

    links.forEach(link => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('mailto') || href.startsWith('http')) return;

        if (href === currentFile) {
            link.classList.add('active-link');
        }

        // Root path → treat as index.html
        if ((currentPath === '/' || currentPath.endsWith('/')) && href === 'index.html') {
            link.classList.add('active-link');
        }
    });
})();

// =============================================
// SEARCH OVERLAY
// =============================================
(function () {
    // Fallback catalogue (mirrors js/products.js) so search still works on any page
    // that doesn't load products.js. Keep the two in step.
    const FALLBACK = [
        { name: 'D19 — Off The Record Tee',            price: 'R450',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D18 — Keys to Origin Tee',            price: 'R450',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D14 — The Brand Carrier Tee',       price: 'R450',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D15 — The Founder’s Mark Tee',      price: 'R450',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D16 — The Unseen Archive Tee',      price: 'R450',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D17 — Discrete Check Flannel',      price: 'R500',  category: 'Shirts',      section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D20 — Fleur De Discrete Jacket', price: 'R950',  category: 'Jackets',     section: 'jackets',     page: 'jackets.html' },
        { name: 'D21 — Origin Jorts',             price: 'R550',  category: 'Shorts',      section: 'pants',       page: 'pants.html' },
        { name: 'D01 — Discrete Earth Guardian Tee', price: 'R400',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D02 — Discrete Archive Tee',        price: 'R400',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D05 — Discrete Petal Code Tee',     price: 'R400',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D13 — Discrete Halo Tee',           price: 'R400',  category: 'T-Shirts',    section: 't-shirts',    page: 't-shirts.html' },
        { name: 'D10 — Discrete Knitted Beanies',    price: 'R250',  category: 'Accessories', section: 'accessories', page: 'accessories.html' },
        { name: 'D11 — DSC Beanies',                 price: 'R150',  category: 'Accessories', section: 'accessories', page: 'accessories.html' },
    ];
    const PRODUCTS = (typeof ALL_PRODUCTS !== 'undefined' && Array.isArray(ALL_PRODUCTS) && ALL_PRODUCTS.length)
        ? ALL_PRODUCTS : FALLBACK;

    const skuOf = p => { const m = String(p.name).match(/^(D\d+)/i); return m ? m[1].toUpperCase() : ''; };

    // Find a product card on THIS page by its code (e.g. D05)
    function findCard(sku) {
        if (!sku) return null;
        return [...document.querySelectorAll('.product-card')].find(c => {
            const t = c.querySelector('.product-title');
            return t && t.textContent.trim().toUpperCase().startsWith(sku);
        }) || null;
    }
    function highlight(card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.outline = '2px solid #ff3b5c';
        card.style.outlineOffset = '8px';
        setTimeout(() => { card.style.outline = ''; card.style.outlineOffset = ''; }, 2500);
    }

    // Arriving from a search on another page (?find=D10): scroll to and flash that product
    (function jumpOnArrival() {
        const find = new URLSearchParams(window.location.search).get('find');
        if (!find) return;
        const card = findCard(String(find).toUpperCase());
        if (card) setTimeout(() => highlight(card), 600);
    })();

    const overlay       = document.getElementById('searchOverlay');
    const input         = document.getElementById('searchInput');
    const results       = document.getElementById('searchResults');
    const clearBtn      = document.getElementById('searchClearBtn');
    const closeBtn      = document.getElementById('searchCloseBtn');
    const searchTrigger = document.querySelector('a[href="#search"]');

    // Pages without the search box (checkout, policies, etc.) stop here, no errors.
    if (!overlay || !input || !results || !clearBtn || !closeBtn) return;

    let matches = [];

    function open() {
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        setTimeout(() => input.focus(), 80);
    }

    function close() {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        input.value = '';
        results.innerHTML = '';
        matches = [];
        clearBtn.classList.remove('visible');
    }

    function go(p) {
        const sku = skuOf(p);
        const card = findCard(sku);
        close();
        if (card) { setTimeout(() => highlight(card), 350); return; }
        const here = window.location.pathname.split('/').pop() || 'index.html';
        if (p.page && p.page !== here) {
            window.location.href = p.page + '?find=' + encodeURIComponent(sku);
            return;
        }
        const target = document.getElementById(p.section);
        if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 350);
    }

    // Matches product code (D05), name words, or category; every typed word must match
    function runSearch(query) {
        query = query.toLowerCase().trim();
        matches = [];
        if (!query) { results.innerHTML = ''; return; }

        const tokens = query.split(/\s+/);
        matches = PRODUCTS.filter(p => {
            const hay = (p.name + ' ' + p.category).toLowerCase();
            return tokens.every(t => hay.includes(t));
        }).slice(0, 8);

        if (!matches.length) {
            results.innerHTML = `<p class="search-no-results">No results for "${esc(query)}"</p>`;
            return;
        }

        results.innerHTML = matches.map((p, i) => `
            <a class="search-result-item" href="${esc(p.page || '#')}" data-i="${i}">
                <span class="search-result-name">${esc(p.name)}</span>
                <span class="search-result-meta">
                    <span class="search-result-category">${esc(p.category)}</span>
                    <span class="search-result-price">${window.bfPriceHtml ? window.bfPriceHtml(p.price) : esc(p.price)}${window.soldOutSkus && window.soldOutSkus[(/^D\d+/.exec(p.name) || [''])[0]] ? ' <b style="letter-spacing:.1em;font-size:10px;color:#b00000">SOLD OUT</b>' : ''}</span>
                </span>
            </a>
        `).join('');

        results.querySelectorAll('.search-result-item').forEach(item => {
            item.addEventListener('click', e => {
                e.preventDefault();
                go(matches[Number(item.dataset.i)]);
            });
        });
    }

    if (searchTrigger) {
        searchTrigger.addEventListener('click', e => { e.preventDefault(); open(); });
    }

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });

    input.addEventListener('input', () => {
        const q = input.value;
        clearBtn.classList.toggle('visible', q.length > 0);
        runSearch(q);
    });
    // Enter opens the top result
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && matches.length) { e.preventDefault(); go(matches[0]); }
    });

    clearBtn.addEventListener('click', () => {
        input.value = '';
        results.innerHTML = '';
        matches = [];
        clearBtn.classList.remove('visible');
        input.focus();
    });
})();