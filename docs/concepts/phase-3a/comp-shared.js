/* ==========================================================================
   TIỆM NGÀY XƯA — Giai đoạn 3A Final Visual Refinement (Phương án A: Dark Cinematic Luxury)
   Dữ liệu phản chiếu từ mockProducts.ts (bản mẫu xem trước độc lập, không chỉnh sửa frontend/).
   ========================================================================== */

window.TNX_COMP_DATA = {
  assetsBase: 'assets/',
  products: [
    {
      id: 101,
      slug: 'robusta-buon-ma-thuot-rang-moc',
      name: 'Robusta Buôn Ma Thuột',
      format: 'ground',
      formatLabel: 'Rang xay sẵn',
      origin: 'Buôn Ma Thuột, Đắk Lắk',
      regionId: 'buon-ma-thuot',
      beanType: '100% Robusta',
      processMethod: 'Sơ chế khô tự nhiên',
      roastLabel: 'Rang vừa đậm',
      brews: ['phin', 'espresso'],
      brewLabels: ['Phin', 'Pha máy'],
      description:
        'Thể chất đậm đà, vị đắng dịu và hậu ngọt thanh — phù hợp cho tách cà phê phin sáng quen thuộc.',
      notes: 'Hương thơm nồng · Đắng dịu · Hậu ngọt thanh',
      price: '145.000₫',
      priceNum: 145000,
      variants: [
        { label: '250g · 145.000₫', price: '145.000₫' },
        { label: '500g · 275.000₫', price: '275.000₫' },
        { label: '1kg · 520.000₫', price: '520.000₫' },
      ],
      grinds: ['Xay vừa — Pha phin', 'Xay mịn — Pha máy / Moka'],
      acidity: 1,
      bitterness: 4,
      body: 5,
      image: 'beans-robusta-bmt.webp',
      caption: 'Ảnh minh họa hạt Robusta rang vừa đậm · Nguồn Wikimedia Commons (CC BY-SA 4.0)',
      outOfStock: false,
    },
    {
      id: 102,
      slug: 'arabica-cau-dat-da-lat',
      name: 'Arabica Cầu Đất',
      format: 'whole_bean',
      formatLabel: 'Nguyên hạt',
      origin: 'Cầu Đất, Đà Lạt',
      regionId: 'cau-dat',
      beanType: '100% Arabica',
      processMethod: 'Sơ chế ướt',
      roastLabel: 'Rang vừa',
      brews: ['pour_over', 'cold_brew'],
      brewLabels: ['Pha giấy lọc', 'Ủ lạnh'],
      description:
        'Hương hoa nhẹ và vị chua thanh trái cây tự nhiên, hậu ngọt dịu và trong trẻo khi pha giấy lọc hoặc ủ lạnh.',
      notes: 'Chua thanh trái cây · Hương hoa nhẹ · Hậu ngọt dịu',
      price: '185.000₫',
      priceNum: 185000,
      variants: [
        { label: '250g · 185.000₫', price: '185.000₫' },
        { label: '500g · 350.000₫', price: '350.000₫' },
      ],
      grinds: ['Nguyên hạt (tự xay tại nhà)'],
      acidity: 4,
      bitterness: 2,
      body: 3,
      image: 'beans-arabica-caudat.webp',
      caption: 'Ảnh minh họa hạt Arabica rang vừa · Nguồn Wikimedia Commons (CC BY-SA 3.0)',
      outOfStock: false,
    },
    {
      id: 103,
      slug: 'phoi-tron-ngay-xua-son-la-dak-lak',
      name: 'Phối Trộn Ngày Xưa (70/30)',
      format: 'ground',
      formatLabel: 'Rang xay sẵn',
      origin: 'Đắk Lắk & Sơn La',
      regionId: 'son-la',
      beanType: 'Công thức dự kiến: 70% Robusta · 30% Arabica',
      processMethod: 'Sơ chế khô & sơ chế ướt',
      roastLabel: 'Rang vừa',
      brews: ['espresso', 'phin'],
      brewLabels: ['Pha máy', 'Phin'],
      description:
        'Kết hợp độ đậm của Robusta Tây Nguyên và hương thơm dịu của Arabica Tây Bắc — tròn vị cho cả pha máy lẫn pha phin.',
      notes: 'Đậm vừa · Hương dịu nhẹ · Hậu cân bằng',
      price: '165.000₫',
      priceNum: 165000,
      variants: [
        { label: '250g · 165.000₫', price: '165.000₫' },
        { label: '500g · 310.000₫', price: '310.000₫' },
        { label: '1kg · 590.000₫', price: '590.000₫' },
      ],
      grinds: ['Xay mịn — Pha máy', 'Xay vừa — Pha phin'],
      acidity: 2,
      bitterness: 3,
      body: 4,
      image: 'beans-blend-ngayxua.webp',
      caption: 'Ảnh minh họa hạt cà phê rang · Nguồn Wikimedia Commons (CC0 1.0)',
      outOfStock: false,
    },
    {
      id: 104,
      slug: 'arabica-khe-sanh-honey',
      name: 'Arabica Khe Sanh sơ chế mật',
      format: 'ground',
      formatLabel: 'Rang xay sẵn',
      origin: 'Khe Sanh, Quảng Trị',
      regionId: 'khe-sanh',
      beanType: '100% Arabica Catimor',
      processMethod: 'Sơ chế mật ong',
      roastLabel: 'Rang sáng vừa',
      brews: ['pour_over', 'cold_brew'],
      brewLabels: ['Pha giấy lọc', 'Ủ lạnh'],
      description:
        'Giữ lại một phần lớp nhầy khi phơi giúp tách cà phê có vị trái cây chín thanh sáng cùng hậu ngọt êm.',
      notes: 'Trái cây chín · Chua thanh · Hậu ngọt mật',
      price: '195.000₫',
      priceNum: 195000,
      variants: [
        { label: '250g · 195.000₫', price: '195.000₫' },
        { label: '500g · 370.000₫', price: '370.000₫' },
      ],
      grinds: ['Xay thô vừa — Pha giấy lọc', 'Xay thô — Ủ lạnh'],
      acidity: 4,
      bitterness: 1,
      body: 3,
      image: 'beans-arabica-khesanh.webp',
      caption: 'Ảnh minh họa hạt Arabica rang · Nguồn Wikimedia Commons (CC0 1.0)',
      outOfStock: true,
    },
  ],
  regions: [
    {
      id: 'cau-dat',
      name: 'Cầu Đất',
      province: 'Đà Lạt, Lâm Đồng',
      beans: 'Arabica (chủ lực Catimor; một phần nhỏ Bourbon, Typica)',
      character: 'Chua thanh trái cây, đắng rất nhẹ, hương hoa và hậu ngọt dịu.',
      story:
        'Khí hậu cao nguyên mát mẻ quanh năm giúp trái cà phê chín chậm, tích lũy vị ngọt tự nhiên và hương thơm thanh tao.',
      image: 'region-caudat.webp',
      imageAlt: 'Đồi xanh vùng Cầu Đất, gần Đà Lạt, tỉnh Lâm Đồng',
      imageCaption: 'Đồi Cầu Đất, Đà Lạt — Ảnh: Hmoong (Wikimedia Commons, CC BY 2.0)',
    },
    {
      id: 'buon-ma-thuot',
      name: 'Buôn Ma Thuột',
      province: 'Đắk Lắk',
      beans: 'Robusta (Cà phê vối) · Chỉ dẫn địa lý 00004',
      character: 'Hương thơm nồng, đắng dịu, thể chất đậm đà và hậu ngọt thanh.',
      story:
        'Vùng đất đỏ bazan Tây Nguyên gắn bó lâu năm với ly cà phê phin Việt, mang lại độ sánh đậm quen thuộc mỗi buổi sáng.',
      image: 'region-bmt.webp',
      imageAlt: 'Cảnh quan cao nguyên xanh vùng Đắk Lắk',
      imageCaption: 'Cao nguyên Đắk Lắk — Ảnh: ASM (Wikimedia Commons, CC BY-SA 3.0)',
    },
    {
      id: 'son-la',
      name: 'Sơn La',
      province: 'Tây Bắc',
      beans: 'Arabica Catimor · Chỉ dẫn địa lý 00058',
      character: 'Nước màu nâu cánh gián trong, chua thanh sáng, đắng nhẹ và hương trái cây tươi.',
      story:
        'Vùng trồng Arabica tiêu biểu phía Bắc với biên độ nhiệt ngày đêm rõ rệt, hài hòa cho cả đơn nguồn lẫn phối trộn.',
      image: 'region-sonla.webp',
      imageAlt: 'Núi đồi và thung lũng xanh tỉnh Sơn La, Tây Bắc',
      imageCaption: 'Cảnh quan núi đồi Sơn La — Ảnh: Tycho (Wikimedia Commons, CC BY-SA 3.0)',
    },
    {
      id: 'khe-sanh',
      name: 'Khe Sanh',
      province: 'Hướng Hóa, Quảng Trị',
      beans: 'Arabica Catimor sơ chế mật ong',
      character: 'Chua thanh sáng kết hợp hậu ngọt dịu, nổi bật khi phơi giữ một phần lớp nhầy.',
      story:
        'Vùng đất bazan miền Trung có khí hậu đồi núi mát lành ở Hướng Hóa, phù hợp với những mẻ Arabica sơ chế kỹ.',
      image: 'region-khesanh.webp',
      imageAlt: 'Sườn đồi xanh vùng quê Hướng Hóa trên đường vào Khe Sanh, Quảng Trị',
      imageCaption: 'Đồi xanh vùng Khe Sanh, Quảng Trị — Ảnh: Clay Gilliland (Wikimedia Commons, CC BY-SA 2.0)',
    },
  ],
  brewIcons: {
    phin: `<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="8" y1="8" x2="24" y2="8" />
      <path d="M13 8V6.2c0-.7.6-1.2 1.3-1.2h3.4c.7 0 1.3.5 1.3 1.2V8" />
      <path d="M10.5 8l1.2 9h8.6l1.2-9" />
      <line x1="7" y1="17" x2="25" y2="17" />
      <path d="M16 20.5c0 0-2.2 2.4-2.2 3.9a2.2 2.2 0 1 0 4.4 0c0-1.5-2.2-3.9-2.2-3.9Z" />
    </svg>`,
    espresso: `<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7 10h13v5a6.5 6.5 0 0 1-13 0v-5Z" />
      <path d="M20 12h2.2a2.8 2.8 0 0 1 0 5.6H20" />
      <line x1="5.5" y1="24.5" x2="21.5" y2="24.5" />
      <path d="M11 6.5c0-1.2 1-1.6 1-2.8M15.5 6.5c0-1.2 1-1.6 1-2.8" />
    </svg>`,
    pour_over: `<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 7h16l-5.5 9.5h-5L8 7Z" />
      <path d="M13.5 16.5l-3.2 7.5a2 2 0 0 0 1.8 2.8h7.8a2 2 0 0 0 1.8-2.8l-3.2-7.5" />
      <line x1="11.5" y1="22.5" x2="20.5" y2="22.5" />
    </svg>`,
    cold_brew: `<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 6h10l1.5 18.5a2 2 0 0 1-2 2.2h-9a2 2 0 0 1-2-2.2L11 6Z" />
      <line x1="10.2" y1="14" x2="21.8" y2="14" />
      <rect x="13" y="16.8" width="3.8" height="3.8" rx="0.6" transform="rotate(-12 13 16.8)" />
      <rect x="17.2" y="19.2" width="3.2" height="3.2" rx="0.6" transform="rotate(14 17.2 19.2)" />
    </svg>`,
  },
  tasteGuides: [
    {
      id: 'phin',
      title: 'Phin truyền thống',
      subtitle: 'Đậm đà, sánh vừa · hợp đen đá hoặc sữa đá',
      roast: 'Rang vừa đậm',
      grind: 'Xay vừa cho phin (cỡ đường cát mịn)',
      vesselNote: 'Chiết xuất chậm từng giọt qua phin nhôm truyền thống.',
      summary: 'Đậm vị, đắng dịu, ít chua và hậu ngọt thanh — gần gũi với khẩu vị cà phê phin Việt.',
      acidity: 1,
      bitterness: 4,
      body: 5,
      productId: 101,
    },
    {
      id: 'espresso',
      title: 'Pha máy cân bằng',
      subtitle: 'Hài hòa độ đậm và hương thơm dịu nhẹ',
      roast: 'Rang vừa',
      grind: 'Xay mịn cho máy pha hoặc bình Moka',
      vesselNote: 'Áp suất cao giúp lớp crema dày, gọn vị khi uống đen hay pha sữa tươi.',
      summary: 'Cân bằng giữa thể chất đậm của Robusta và hương dịu của Arabica, tròn vị và sạch hậu.',
      acidity: 2,
      bitterness: 3,
      body: 4,
      productId: 103,
    },
    {
      id: 'pour_over',
      title: 'Pha giấy lọc thanh sáng',
      subtitle: 'Trong trẻo · nổi rõ vị chua thanh và hương hoa quả',
      roast: 'Rang sáng vừa đến vừa',
      grind: 'Xay thô vừa cho phễu lọc giấy',
      vesselNote: 'Rót nước chậm qua phễu giấy lọc để giữ tách cà phê trong và sáng hương.',
      summary: 'Vị chua thanh nhẹ, ít đắng, cảm nhận rõ mùi hương tự nhiên của hạt Arabica.',
      acidity: 4,
      bitterness: 2,
      body: 3,
      productId: 102,
    },
    {
      id: 'cold_brew',
      title: 'Ủ lạnh êm dịu',
      subtitle: 'Mượt mát · giảm vị đắng gắt, dễ uống trong ngày',
      roast: 'Rang vừa',
      grind: 'Xay thô cho bình ủ lạnh (cỡ muối biển)',
      vesselNote: 'Ủ chậm trong nước mát nhiều giờ cho tách cà phê dịu êm, ít gắt.',
      summary: 'Chiết xuất chậm bằng nước mát giúp tách cà phê mượt dịu, hậu ngọt sạch và dễ uống.',
      acidity: 3,
      bitterness: 1,
      body: 3,
      productId: 102,
    },
  ],
};

function isReducedMotionActive() {
  return (
    document.body.classList.contains('is-reduced-motion') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

function initCompInteractions() {
  // 1. Scroll Progress Indicator + Header Scroll Morph + Subtle Hero Parallax
  const progressBar = document.getElementById('scroll-progress');
  const siteHeader = document.getElementById('comp-header');
  const parallaxImg = document.querySelector('[data-parallax]');

  let scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${pct})`;
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', scrollTop > 28);
    if (parallaxImg) {
      if (isReducedMotionActive() || document.body.classList.contains('is-mobile-preview') || window.innerWidth < 960) {
        parallaxImg.style.transform = 'scale(1.02)';
      } else if (scrollTop < 880) {
        parallaxImg.style.transform = `translate3d(0, ${Math.round(scrollTop * 0.06)}px, 0) scale(1.03)`;
      }
    }
  }
  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  updateOnScroll();

  // 2. Ripple Effect (Mouse/Touch & Keyboard Enter/Space)
  function spawnRipple(btn, clientX, clientY) {
    if (isReducedMotionActive() || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const x = typeof clientX === 'number' ? clientX - rect.left : rect.width / 2;
    const y = typeof clientY === 'number' ? clientY - rect.top : rect.height / 2;
    const size = Math.ceil(Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2);
    const wave = document.createElement('span');
    wave.className = 'ripple-wave';
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    btn.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
  }

  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-ripple]');
    if (btn) spawnRipple(btn, e.clientX, e.clientY);
  });

  document.addEventListener('keydown', (e) => {
    const btn = e.target.closest && e.target.closest('[data-ripple]');
    if (!btn) return;
    const isLink = btn.tagName === 'A';
    if (e.key === 'Enter' || (!isLink && e.key === ' ')) {
      spawnRipple(btn);
    }
  });

  // 3. Header Search Drawer & Mobile Menu Drawer (Mutex + Escape)
  const searchBtn = document.getElementById('comp-search-toggle');
  const searchDrawer = document.getElementById('comp-search-drawer');
  const searchInput = document.getElementById('comp-search-input');
  const menuBtn = document.getElementById('comp-menu-toggle');
  const menuDrawer = document.getElementById('comp-mobile-drawer');

  function closeDrawers() {
    if (searchDrawer) searchDrawer.hidden = true;
    if (menuDrawer) menuDrawer.hidden = true;
    if (searchBtn) searchBtn.setAttribute('aria-expanded', 'false');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  if (searchBtn && searchDrawer) {
    searchBtn.addEventListener('click', () => {
      const opening = searchDrawer.hidden;
      closeDrawers();
      if (opening) {
        searchDrawer.hidden = false;
        searchBtn.setAttribute('aria-expanded', 'true');
        if (searchInput) searchInput.focus();
      }
    });
  }

  if (menuBtn && menuDrawer) {
    menuBtn.addEventListener('click', () => {
      const opening = menuDrawer.hidden;
      closeDrawers();
      if (opening) {
        menuDrawer.hidden = false;
        menuBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (searchDrawer && !searchDrawer.hidden) {
      closeDrawers();
      if (searchBtn) searchBtn.focus();
    } else if (menuDrawer && !menuDrawer.hidden) {
      closeDrawers();
      if (menuBtn) menuBtn.focus();
    }
  });

  // 4. Header Click Bounce & View Routing
  document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      const label = link.querySelector('.nav-label');
      if (label && !isReducedMotionActive()) {
        label.classList.remove('is-bouncing');
        void label.offsetWidth;
        label.classList.add('is-bouncing');
      }
      closeDrawers();
      const targetView = link.getAttribute('data-switch-view');
      if (targetView) {
        e.preventDefault();
        switchView(targetView);
      } else {
        const href = link.getAttribute('href') || '';
        if (href.startsWith('#')) {
          switchView('home', false);
        }
      }
    });
  });

  // 5. Scroll Reveal (IntersectionObserver — plays once on main sections)
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!isReducedMotionActive() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06 },
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 6. Studio View Switcher
  function switchView(viewId, scrollTopNow = true) {
    closeDrawers();
    document.querySelectorAll('[data-view]').forEach((panel) => {
      const match = panel.getAttribute('data-view') === viewId;
      panel.hidden = !match;
      if (match && !isReducedMotionActive()) {
        panel.classList.remove('is-route-fade');
        void panel.offsetWidth;
        panel.classList.add('is-route-fade');
      }
    });
    document.querySelectorAll('[data-view-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-view-btn') === viewId;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
    });
    if (scrollTopNow) {
      window.scrollTo({ top: 0, behavior: isReducedMotionActive() ? 'auto' : 'smooth' });
    }
  }
  window.switchCompView = switchView;

  document.querySelectorAll('[data-view-btn]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.getAttribute('data-view-btn')));
  });

  // 7. Desktop / Mobile (375px) Viewport Simulator + Reduced Motion Simulator
  document.querySelectorAll('[data-viewport-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-viewport-btn');
      document.body.classList.toggle('is-mobile-preview', mode === 'mobile');
      document.querySelectorAll('[data-viewport-btn]').forEach((b) => {
        const isOn = b.getAttribute('data-viewport-btn') === mode;
        b.setAttribute('aria-pressed', String(isOn));
        b.classList.toggle('is-active', isOn);
      });
      closeDrawers();
      updateOnScroll();
    });
  });

  const reducedToggle = document.getElementById('toggle-reduced-motion');
  if (reducedToggle) {
    reducedToggle.addEventListener('click', () => {
      const next = !document.body.classList.contains('is-reduced-motion');
      document.body.classList.toggle('is-reduced-motion', next);
      reducedToggle.classList.toggle('is-active', next);
      reducedToggle.setAttribute('aria-pressed', String(next));
      if (next) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }
      updateOnScroll();
    });
  }

  // 8. Product Detail Hydrator (so clicking any card opens its exact data)
  let previewCartCount = 0;
  let activeDetailProduct = window.TNX_COMP_DATA.products[0];

  function openProductDetail(productId) {
    const p =
      window.TNX_COMP_DATA.products.find((x) => x.id === Number(productId)) ||
      window.TNX_COMP_DATA.products[0];
    activeDetailProduct = p;

    const base = window.TNX_COMP_DATA.assetsBase;
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    const img = document.getElementById('detail-img');
    if (img) {
      img.src = `${base}${p.image}`;
      img.alt = p.name;
      img.classList.toggle('is-oos', p.outOfStock);
    }
    set('detail-breadcrumb-name', p.name);
    set('detail-caption', p.caption);
    set('detail-status-badge', p.outOfStock ? `${p.formatLabel} · Tạm hết hàng` : `${p.formatLabel} · Còn hàng`);
    const badgeEl = document.getElementById('detail-status-badge');
    if (badgeEl) {
      badgeEl.className = p.outOfStock ? 'detail-badge is-oos' : 'detail-badge';
    }
    set('detail-title', p.name);
    set('detail-origin', `${p.origin} · ${p.roastLabel}`);
    set('detail-price', p.variants[0].price);
    set('detail-desc', p.description);

    const varWrap = document.getElementById('detail-variants-wrap');
    if (varWrap) {
      varWrap.innerHTML = p.variants
        .map(
          (v, i) =>
            `<button class="chip ${i === 0 ? 'is-active' : ''}" role="radio" aria-checked="${i === 0}" data-ripple data-detail-variant data-price="${v.price}" ${p.outOfStock ? 'disabled' : ''}>${v.label}</button>`,
        )
        .join('');
      varWrap.querySelectorAll('[data-detail-variant]').forEach((btn) => {
        btn.addEventListener('click', () => {
          varWrap.querySelectorAll('[data-detail-variant]').forEach((b) => {
            b.classList.remove('is-active');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('is-active');
          btn.setAttribute('aria-checked', 'true');
          set('detail-price', btn.getAttribute('data-price'));
        });
      });
    }

    const grindWrap = document.getElementById('detail-grinds-wrap');
    if (grindWrap) {
      grindWrap.innerHTML = p.grinds
        .map(
          (g, i) =>
            `<button class="chip ${i === 0 ? 'is-active' : ''}" role="radio" aria-checked="${i === 0}" data-ripple data-detail-grind ${p.outOfStock ? 'disabled' : ''}>${g}</button>`,
        )
        .join('');
      grindWrap.querySelectorAll('[data-detail-grind]').forEach((btn) => {
        btn.addEventListener('click', () => {
          grindWrap.querySelectorAll('[data-detail-grind]').forEach((b) => {
            b.classList.remove('is-active');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('is-active');
          btn.setAttribute('aria-checked', 'true');
        });
      });
    }

    const addBtn = document.getElementById('detail-add-btn');
    if (addBtn) {
      addBtn.disabled = p.outOfStock;
      addBtn.textContent = p.outOfStock ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng';
    }
    const feedback = document.getElementById('detail-feedback');
    if (feedback) feedback.hidden = true;

    switchView('detail');
  }
  window.openCompProduct = openProductDetail;

  // 9. Product Card Renderer (Clean Airy Frame, Soft OOS, Streamlined Copy)
  function cardHtml(p) {
    const base = window.TNX_COMP_DATA.assetsBase;
    return `
      <article class="product-card" tabindex="0" role="button" aria-label="Xem chi tiết ${p.name}" data-open-product="${p.id}">
        <div class="product-media">
          <img src="${base}${p.image}" alt="${p.name}" loading="lazy" class="${p.outOfStock ? 'is-oos' : ''}" />
          ${p.outOfStock ? '<span class="oos-tag">Tạm hết hàng</span>' : ''}
        </div>
        <div class="product-meta">
          <p class="product-origin">${p.origin} · ${p.formatLabel}</p>
          <h3 class="product-title">${p.name}</h3>
          <div class="product-footer">
            <span class="product-price">Từ ${p.price}</span>
            <span class="product-cta">Xem chi tiết <span class="chev" aria-hidden="true">›</span></span>
          </div>
        </div>
      </article>`;
  }

  function bindCardClicks(container) {
    if (!container) return;
    container.querySelectorAll('[data-open-product]').forEach((card) => {
      const id = card.getAttribute('data-open-product');
      card.addEventListener('click', () => openProductDetail(id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProductDetail(id);
        }
      });
    });
  }

  // Homepage Product Grid + Filter Chips
  const homeGrid = document.getElementById('home-products-grid');
  function renderHomeProducts(filterKey) {
    if (!homeGrid) return;
    const items = window.TNX_COMP_DATA.products.filter((p) => {
      if (filterKey === 'all') return true;
      if (filterKey === 'whole_bean') return p.format === 'whole_bean';
      return p.brews.includes(filterKey);
    });
    homeGrid.innerHTML = items.map(cardHtml).join('');
    bindCardClicks(homeGrid);
  }
  renderHomeProducts('all');

  document.querySelectorAll('[data-product-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.getAttribute('data-product-filter');
      document.querySelectorAll('[data-product-filter]').forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });
      renderHomeProducts(key);
    });
  });

  // Catalog (/products) Interactive Filter + Region Filter + Sort
  const catalogGrid = document.getElementById('catalog-products-grid');
  const catalogCount = document.getElementById('catalog-result-count');
  const catalogRegionBanner = document.getElementById('catalog-active-region');
  const catalogState = { format: 'all', brew: 'all', region: 'all', inStockOnly: false, sort: 'default' };

  function renderCatalogProducts() {
    if (!catalogGrid) return;
    let items = window.TNX_COMP_DATA.products.filter((p) => {
      if (catalogState.format !== 'all' && p.format !== catalogState.format) return false;
      if (catalogState.brew !== 'all' && !p.brews.includes(catalogState.brew)) return false;
      if (catalogState.region !== 'all' && p.regionId !== catalogState.region) return false;
      if (catalogState.inStockOnly && p.outOfStock) return false;
      return true;
    });
    if (catalogState.sort === 'price_asc') items = [...items].sort((a, b) => a.priceNum - b.priceNum);
    if (catalogState.sort === 'price_desc') items = [...items].sort((a, b) => b.priceNum - a.priceNum);
    if (catalogCount) catalogCount.textContent = `${items.length} / 4`;

    if (catalogRegionBanner) {
      if (catalogState.region !== 'all') {
        const reg = window.TNX_COMP_DATA.regions.find((r) => r.id === catalogState.region);
        catalogRegionBanner.hidden = false;
        const nameEl = catalogRegionBanner.querySelector('strong');
        if (nameEl && reg) nameEl.textContent = reg.name;
      } else {
        catalogRegionBanner.hidden = true;
      }
    }

    catalogGrid.innerHTML =
      items.length > 0
        ? items.map(cardHtml).join('')
        : '<div style="grid-column: 1 / -1; padding: 48px 24px; text-align: center; background: var(--warm-be); border: 1px solid var(--border-light); border-radius: 4px; color: var(--muted-light)">Không có dòng cà phê khớp bộ lọc hiện tại. Hãy đặt lại bộ lọc để xem toàn bộ danh mục.</div>';
    bindCardClicks(catalogGrid);
  }
  renderCatalogProducts();

  window.filterCatalogByRegion = function (regionId) {
    catalogState.region = regionId;
    catalogState.format = 'all';
    catalogState.brew = 'all';
    document.querySelectorAll('[data-cat-format], [data-cat-brew]').forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
    renderCatalogProducts();
    switchView('catalog');
  };

  const clearRegionBtn = document.getElementById('clear-catalog-region');
  if (clearRegionBtn) {
    clearRegionBtn.addEventListener('click', () => {
      catalogState.region = 'all';
      renderCatalogProducts();
    });
  }

  document.querySelectorAll('[data-cat-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-cat-format');
      catalogState.format = catalogState.format === val ? 'all' : val;
      document.querySelectorAll('[data-cat-format]').forEach((b) => {
        const on = b.getAttribute('data-cat-format') === catalogState.format;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      renderCatalogProducts();
    });
  });

  document.querySelectorAll('[data-cat-brew]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-cat-brew');
      catalogState.brew = catalogState.brew === val ? 'all' : val;
      document.querySelectorAll('[data-cat-brew]').forEach((b) => {
        const on = b.getAttribute('data-cat-brew') === catalogState.brew;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      renderCatalogProducts();
    });
  });

  const stockCheckbox = document.getElementById('cat-stock-only');
  if (stockCheckbox) {
    stockCheckbox.addEventListener('change', (e) => {
      catalogState.inStockOnly = e.target.checked;
      renderCatalogProducts();
    });
  }

  const sortSelect = document.getElementById('cat-sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      catalogState.sort = e.target.value;
      renderCatalogProducts();
    });
  }

  // 10. Interactive Origin Atlas (Real Landscape Photos + Smooth Crossfade + Arrow Keys + Catalog Link)
  const regionBtns = Array.from(document.querySelectorAll('[data-region-btn]'));
  const originStage = document.getElementById('origin-preview-stage');
  const originCtaBtn = document.getElementById('origin-preview-cta');
  let currentRegionId = 'cau-dat';

  function selectRegion(regionId, animate = true) {
    const region = window.TNX_COMP_DATA.regions.find((r) => r.id === regionId) || window.TNX_COMP_DATA.regions[0];
    currentRegionId = region.id;
    regionBtns.forEach((b) => {
      const active = b.getAttribute('data-region-btn') === region.id;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
    });
    const set = (id, val) => {
      const n = document.getElementById(id);
      if (n) n.textContent = val;
    };
    const img = document.getElementById('origin-preview-img');
    if (img) {
      img.src = `${window.TNX_COMP_DATA.assetsBase}${region.image}`;
      img.alt = region.imageAlt;
    }
    set('origin-preview-title', region.name);
    set('origin-preview-province', region.province);
    set('origin-preview-beans', region.beans);
    set('origin-preview-story', region.story);
    set('origin-preview-character', region.character);
    set('origin-preview-caption', region.imageCaption);
    set('origin-preview-cta-label', `Xem cà phê vùng ${region.name}`);

    if (animate && originStage && !isReducedMotionActive()) {
      originStage.classList.remove('is-switching');
      void originStage.offsetWidth;
      originStage.classList.add('is-switching');
    }
  }

  if (originCtaBtn) {
    originCtaBtn.addEventListener('click', () => window.filterCatalogByRegion(currentRegionId));
  }

  regionBtns.forEach((b, idx) => {
    b.addEventListener('click', () => selectRegion(b.getAttribute('data-region-btn'), true));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = regionBtns[(idx + 1) % regionBtns.length];
        selectRegion(next.getAttribute('data-region-btn'), true);
        next.focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = regionBtns[(idx - 1 + regionBtns.length) % regionBtns.length];
        selectRegion(prev.getAttribute('data-region-btn'), true);
        prev.focus();
      }
    });
  });
  selectRegion('cau-dat', false);

  // 11. Interactive Taste Guide (Brewing Vessel Icons + Editorial Tasting Sheet + Brass Flavor Bars)
  const tasteTabs = Array.from(document.querySelectorAll('[data-taste-tab]'));
  const tastePanel = document.getElementById('taste-editorial-panel');
  const tasteDetailBtn = document.getElementById('taste-detail-btn');
  let currentTasteProductId = 101;

  // Inject crisp SVG brewing icons into each tab
  tasteTabs.forEach((tab) => {
    const id = tab.getAttribute('data-taste-tab');
    const slot = tab.querySelector('.taste-tab-icon');
    if (slot && window.TNX_COMP_DATA.brewIcons[id]) {
      slot.innerHTML = window.TNX_COMP_DATA.brewIcons[id];
    }
  });

  function renderFlavorRow(elId, score) {
    const row = document.getElementById(elId);
    if (!row) return;
    row.setAttribute('aria-valuenow', String(score));
    row.querySelectorAll('.bar-fill').forEach((bar, idx) => {
      const filled = idx < score;
      bar.style.transitionDelay = filled && !isReducedMotionActive() ? `${idx * 38}ms` : '0ms';
      bar.style.transform = filled ? 'scaleX(1)' : 'scaleX(0)';
    });
    const num = row.querySelector('.bar-score');
    if (num) num.textContent = `${score}/5`;
  }

  function selectTaste(id, animate = true) {
    const g = window.TNX_COMP_DATA.tasteGuides.find((x) => x.id === id) || window.TNX_COMP_DATA.tasteGuides[0];
    const prod = window.TNX_COMP_DATA.products.find((p) => p.id === g.productId);
    if (prod) currentTasteProductId = prod.id;

    tasteTabs.forEach((tab) => {
      const active = tab.getAttribute('data-taste-tab') === g.id;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    const set = (sel, txt) => {
      const n = document.getElementById(sel);
      if (n) n.textContent = txt;
    };
    const emblem = document.getElementById('taste-vessel-emblem');
    if (emblem && window.TNX_COMP_DATA.brewIcons[g.id]) {
      emblem.innerHTML = window.TNX_COMP_DATA.brewIcons[g.id];
    }
    set('taste-title', g.title);
    set('taste-vessel-note', g.vesselNote);
    set('taste-summary', g.summary);
    set('taste-roast', g.roast);
    set('taste-grind', g.grind);
    renderFlavorRow('bar-acidity', g.acidity);
    renderFlavorRow('bar-bitterness', g.bitterness);
    renderFlavorRow('bar-body', g.body);

    if (prod) {
      const img = document.getElementById('taste-prod-img');
      if (img) {
        img.src = `${window.TNX_COMP_DATA.assetsBase}${prod.image}`;
        img.alt = prod.name;
      }
      set('taste-prod-name', prod.name);
      set('taste-prod-price', `Từ ${prod.price} · ${prod.formatLabel}`);
    }

    if (animate && tastePanel && !isReducedMotionActive()) {
      tastePanel.classList.remove('is-switching');
      void tastePanel.offsetWidth;
      tastePanel.classList.add('is-switching');
    }
  }

  if (tasteDetailBtn) {
    tasteDetailBtn.addEventListener('click', () => openProductDetail(currentTasteProductId));
  }

  tasteTabs.forEach((t, idx) => {
    t.addEventListener('click', () => selectTaste(t.getAttribute('data-taste-tab'), true));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = tasteTabs[(idx + 1) % tasteTabs.length];
        selectTaste(next.getAttribute('data-taste-tab'), true);
        next.focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = tasteTabs[(idx - 1 + tasteTabs.length) % tasteTabs.length];
        selectTaste(prev.getAttribute('data-taste-tab'), true);
        prev.focus();
      }
    });
  });
  selectTaste('phin', false);

  // 12. Product Detail Add-to-Cart & Motion Lab Replay
  const addBtn = document.getElementById('detail-add-btn');
  const cartBadge = document.getElementById('header-cart-count');
  const detailFeedback = document.getElementById('detail-feedback');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (activeDetailProduct && activeDetailProduct.outOfStock) return;
      previewCartCount += 1;
      if (cartBadge) {
        cartBadge.textContent = `(${previewCartCount})`;
        if (!isReducedMotionActive()) {
          cartBadge.classList.remove('is-popping');
          void cartBadge.offsetWidth;
          cartBadge.classList.add('is-popping');
        }
      }
      if (detailFeedback) detailFeedback.hidden = false;
    });
  }

  // Hydrate initial detail view silently
  openProductDetail(101);
  switchView('home', false);

  const replayCheckBtn = document.getElementById('replay-checkmark-btn');
  const checkSvg = document.getElementById('lab-checkmark-svg');
  if (replayCheckBtn && checkSvg) {
    replayCheckBtn.addEventListener('click', () => {
      const circle = checkSvg.closest('.checkmark-circle');
      const path = checkSvg.querySelector('.checkmark-path');
      if (circle && path && !isReducedMotionActive()) {
        circle.classList.remove('is-animating');
        path.classList.remove('is-animating');
        void circle.offsetWidth;
        circle.classList.add('is-animating');
        path.classList.add('is-animating');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', initCompInteractions);
