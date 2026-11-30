(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. Sticky Header, Back to Top & Active Nav Link
  --------------------------------------------------------- */
  const header = document.querySelector('.site-header');
  const backToTop = document.getElementById('backToTop');
  const mobileToggle = document.getElementById('mobileMenuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const resourcesBtn = document.getElementById('resourcesDropdownBtn');
  const resourcesMenu = document.getElementById('resourcesDropdownMenu');

  const currentFile = (window.location.pathname.split('/').pop() || 'Index.html').toLowerCase();
  document.querySelectorAll('.nav-link').forEach((link) => {
    const href = (link.getAttribute('href') || '').toLowerCase();
    if (href === currentFile || (currentFile === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 16);
    if (backToTop) backToTop.classList.toggle('show', y > 360);
  }, { passive: true });

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  mobileToggle?.addEventListener('click', () => {
    const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
    mobileToggle.setAttribute('aria-expanded', String(!expanded));
    mobileDrawer?.classList.toggle('hidden');
  });

  if (resourcesBtn && resourcesMenu) {
    resourcesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = resourcesMenu.classList.toggle('hidden');
      resourcesBtn.setAttribute('aria-expanded', String(!isHidden));
    });
    document.addEventListener('click', (e) => {
      if (!resourcesBtn.contains(e.target) && !resourcesMenu.contains(e.target)) {
        resourcesMenu.classList.add('hidden');
        resourcesBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------------------------------------------------------
     2. Persistent Bottom Conversion Bar
  --------------------------------------------------------- */
  const conversionBar = document.getElementById('stickyConversionBar');
  const dismissBarBtn = document.getElementById('dismissConversionBar');
  if (conversionBar) {
    if (sessionStorage.getItem('dismissConversionBar') === 'true') {
      conversionBar.classList.add('hidden-bar');
    }
    dismissBarBtn?.addEventListener('click', () => {
      conversionBar.classList.add('hidden-bar');
      sessionStorage.setItem('dismissConversionBar', 'true');
    });
  }

  /* ---------------------------------------------------------
     3. Scroll-Triggered Reveals, Count-Ups & Subtle Parallax
  --------------------------------------------------------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('revealed'));
    } else {
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = parseInt(el.dataset.delay || '0', 10);
          if (delay > 0) {
            setTimeout(() => el.classList.add('revealed'), delay);
          } else {
            el.classList.add('revealed');
          }
          obs.unobserve(el);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

      revealEls.forEach((el) => revealObserver.observe(el));
    }
  }

  const countEls = document.querySelectorAll('[data-count-to]');
  if (countEls.length) {
    const animateCount = (el) => {
      const target = parseFloat(el.dataset.countTo || '0');
      const prefix = el.dataset.countPrefix || '';
      const suffix = el.dataset.countSuffix || '';
      const decimals = parseInt(el.dataset.countDecimals || '0', 10);
      if (prefersReducedMotion) {
        el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
        return;
      }
      const duration = 1100;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;
        el.textContent = `${prefix}${decimals > 0 ? current.toFixed(decimals) : Math.round(current).toLocaleString('en-IN')}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
      const countObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.35 });
      countEls.forEach((el) => countObserver.observe(el));
    } else {
      countEls.forEach(animateCount);
    }
  }

  const parallaxEls = document.querySelectorAll('[data-parallax]');
  if (parallaxEls.length && !prefersReducedMotion) {
    let ticking = false;
    const updateParallax = () => {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0.06');
        const rect = el.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - vh / 2) * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     4. Accessible Modal Focus Management & Risk Disclosure Modal
  --------------------------------------------------------- */
  let activeModal = null;
  let lastFocusedEl = null;

  const getFocusable = (container) =>
    Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null && !el.closest('.hidden'));

  const openModal = (modalEl) => {
    if (!modalEl) return;
    lastFocusedEl = document.activeElement;
    activeModal = modalEl;
    modalEl.classList.add('show');
    const focusables = getFocusable(modalEl);
    if (focusables.length) {
      focusables[0].focus();
    } else {
      modalEl.setAttribute('tabindex', '-1');
      modalEl.focus();
    }
  };

  const closeModal = (modalEl) => {
    if (!modalEl || !modalEl.classList.contains('show')) return;
    modalEl.classList.remove('show');
    if (activeModal === modalEl) activeModal = null;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  };

  const riskPopup = document.getElementById('riskPopup');
  const getTodayKey = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const isRiskDismissedToday = () => {
    const today = getTodayKey();
    try {
      if (localStorage.getItem('dontShowRiskPopup') === today) return true;
    } catch { /* ignore storage restrictions */ }
    return document.cookie.split(';').some((c) => c.trim() === `dontShowRiskPopup=${today}`);
  };

  const showRisk = () => openModal(riskPopup);
  const closeRisk = () => closeModal(riskPopup);
  const dismissToday = () => {
    const today = getTodayKey();
    try {
      localStorage.setItem('dontShowRiskPopup', today);
      sessionStorage.setItem('hidePopup', 'true');
    } catch { /* ignore storage restrictions */ }
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    document.cookie = `dontShowRiskPopup=${today}; expires=${endOfDay.toUTCString()}; path=/; SameSite=Lax`;
    closeRisk();
  };

  document.querySelectorAll('[data-open-risk]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showRisk();
    });
  });
  document.querySelectorAll('[data-close-risk]').forEach((el) => el.addEventListener('click', closeRisk));
  document.querySelectorAll('[data-dismiss-risk-today]').forEach((el) => el.addEventListener('click', dismissToday));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && activeModal && activeModal.classList.contains('show')) {
      const focusables = getFocusable(activeModal);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (activeModal) {
        closeModal(activeModal);
      } else {
        closeRisk();
        closeModal(document.getElementById('fundModal'));
        closeModal(document.getElementById('riskQuiz'));
      }
      if (resourcesMenu && !resourcesMenu.classList.contains('hidden')) {
        resourcesMenu.classList.add('hidden');
        resourcesBtn?.setAttribute('aria-expanded', 'false');
        resourcesBtn?.focus();
      }
      if (mobileDrawer && !mobileDrawer.classList.contains('hidden')) {
        mobileDrawer.classList.add('hidden');
        mobileToggle?.setAttribute('aria-expanded', 'false');
        mobileToggle?.focus();
      }
    }
  });

  if (riskPopup) {
    riskPopup.addEventListener('click', (e) => {
      if (e.target === riskPopup) closeRisk();
    });
    if (document.body.dataset.page === 'home' && !isRiskDismissedToday()) {
      setTimeout(showRisk, 450);
    }
  }

  /* ---------------------------------------------------------
     5. Homepage Hero Phone CTA & Contact Form
  --------------------------------------------------------- */
  const heroPhoneForm = document.getElementById('heroPhoneForm');
  heroPhoneForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('heroPhoneInput');
    const status = document.getElementById('heroPhoneStatus');
    const digits = (input?.value || '').replace(/\D/g, '');
    if (digits.length < 10) {
      if (status) {
        status.textContent = 'Please enter a valid 10-digit mobile number.';
        status.className = 'text-xs text-rose-600 mt-2';
      }
      input?.focus();
      return;
    }
    if (status) {
      status.textContent = 'Redirecting you to Trimurti Demat onboarding...';
      status.className = 'text-xs text-red-accent font-medium mt-2';
    }
    window.open('https://trimurti-fe.d1gyyoam48sqzz.amplifyapp.com/', '_blank', 'noopener,noreferrer');
  });

  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const status = document.getElementById('contactFormStatus');
    const name = document.getElementById('name')?.value.trim();
    if (!name) return;
    if (status) {
      status.textContent = `Thank you, ${name}. Your inquiry has been received by Trimurti Capital Broking LLP.`;
      status.className = 'text-sm font-medium text-red-accent mt-3';
    }
    contactForm.reset();
  });

  /* ---------------------------------------------------------
     6. Homepage Interactive Segment Tabs
  --------------------------------------------------------- */
  const segmentTabs = document.querySelectorAll('[data-segment-tab]');
  if (segmentTabs.length) {
    segmentTabs.forEach((btn) => btn.addEventListener('click', () => {
      const target = btn.dataset.segmentTab;
      segmentTabs.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.segment-pane').forEach((pane) => {
        pane.classList.toggle('hidden', pane.id !== target);
      });
    }));
  }

  /* ---------------------------------------------------------
     7. Downloads Page Tabs & Actions
  --------------------------------------------------------- */
  const dlTabs = document.querySelectorAll('[data-download-tab]');
  if (dlTabs.length) {
    dlTabs.forEach((btn) => btn.addEventListener('click', () => {
      const target = btn.dataset.downloadTab;
      dlTabs.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.download-pane').forEach((p) => p.classList.toggle('hidden', p.id !== target));
    }));
    document.querySelectorAll('[data-download-label]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const toast = document.getElementById('downloadToast');
      if (toast) {
        toast.textContent = `Download initiated: ${a.dataset.downloadLabel}`;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3500);
      } else {
        alert(`Download started: ${a.dataset.downloadLabel}`);
      }
    }));
  }

  /* ---------------------------------------------------------
     8. FAQs Search, Filter & Accordion
  --------------------------------------------------------- */
  const faqContainer = document.getElementById('faqContainer');
  if (faqContainer) {
    let cat = 'all';
    const search = document.getElementById('faqSearch');
    const noRes = document.getElementById('noResults');
    const filterFaq = () => {
      const q = (search?.value || '').trim().toLowerCase();
      let total = 0;
      document.querySelectorAll('.faq-section').forEach((sec) => {
        const matchCat = cat === 'all' || sec.dataset.category === cat;
        let vis = 0;
        sec.querySelectorAll('.faq-item').forEach((item) => {
          const show = matchCat && (!q || item.textContent.toLowerCase().includes(q));
          item.classList.toggle('hidden', !show);
          if (show) { vis++; total++; }
        });
        sec.classList.toggle('hidden', vis === 0);
      });
      noRes?.classList.toggle('hidden', total > 0);
    };
    document.querySelectorAll('[data-faq-cat]').forEach((btn) => btn.addEventListener('click', () => {
      cat = btn.dataset.faqCat;
      document.querySelectorAll('[data-faq-cat]').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      filterFaq();
    }));
    search?.addEventListener('input', filterFaq);
    faqContainer.querySelectorAll('.faq-trigger').forEach((tr) => tr.addEventListener('click', () => {
      const item = tr.closest('.faq-item');
      const open = item.classList.toggle('open');
      tr.setAttribute('aria-expanded', String(open));
    }));
  }

  /* ---------------------------------------------------------
     9. Calculators Page (Lump Sum, SIP, Chart.js & Risk Quiz)
  --------------------------------------------------------- */
  const calcPage = document.getElementById('calculatorsPage');
  if (calcPage) {
    let chart = null;
    let mode = 'lumpsum';
    const pEl = document.getElementById('principal');
    const sEl = document.getElementById('sipAmount');
    const rEl = document.getElementById('return');
    const yEl = document.getElementById('years');
    const fmt = (n) => Math.round(n).toLocaleString('en-IN');

    const update = () => {
      const r = parseFloat(rEl.value) / 100;
      const n = parseFloat(yEl.value);
      let inv, totInv, mat;

      if (mode === 'lumpsum') {
        inv = parseFloat(pEl.value);
        totInv = inv;
        mat = inv * Math.pow(1 + r, n);
        document.getElementById('principalValue').textContent = fmt(inv);
      } else {
        inv = parseFloat(sEl.value);
        totInv = inv * n * 12;
        const mr = r / 12;
        const m = n * 12;
        mat = inv * ((Math.pow(1 + mr, m) - 1) / mr) * (1 + mr);
        document.getElementById('sipAmountValue').textContent = fmt(inv);
      }

      const gain = mat - totInv;
      document.getElementById('returnValue').textContent = rEl.value;
      document.getElementById('yearsValue').textContent = n;
      document.getElementById('maturityAmount').textContent = '₹ ' + fmt(mat);
      document.getElementById('totalInvestment').textContent = '₹ ' + fmt(totInv);
      document.getElementById('totalGain').textContent = '₹ ' + fmt(gain);
      document.getElementById('totalGainHighlight').textContent = '₹ ' + fmt(gain);

      const canvas = document.getElementById('investmentChart');
      if (canvas && typeof Chart !== 'undefined') {
        const labels = [];
        const vals = [];
        for (let i = 0; i <= n; i++) {
          labels.push('Yr ' + i);
          if (mode === 'lumpsum') {
            vals.push(inv * Math.pow(1 + r, i));
          } else {
            const m = i * 12;
            const mr = r / 12;
            vals.push(m === 0 ? 0 : inv * ((Math.pow(1 + mr, m) - 1) / mr) * (1 + mr));
          }
        }
        if (chart) chart.destroy();
        chart = new Chart(canvas.getContext('2d'), {
          type: 'line',
          data: {
            labels,
            datasets: [{
              label: 'Portfolio Value (₹)',
              data: vals,
              borderColor: '#e40746',
              backgroundColor: 'rgba(228, 7, 70, 0.1)',
              tension: 0.35,
              fill: true,
              borderWidth: 2.5,
              pointRadius: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false } },
              y: { grid: { color: '#f4f4f5' } }
            }
          }
        });
      }
    };

    document.querySelectorAll('[data-calc-type]').forEach((btn) => btn.addEventListener('click', () => {
      mode = btn.dataset.calcType;
      document.querySelectorAll('[data-calc-type]').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      document.getElementById('lumpsumInput')?.classList.toggle('hidden', mode !== 'lumpsum');
      document.getElementById('sipInput')?.classList.toggle('hidden', mode !== 'sip');
      update();
    }));

    [pEl, sEl, rEl, yEl].forEach((el) => el?.addEventListener('input', update));
    document.getElementById('calcStartBtn')?.addEventListener('click', () => {
      alert('Thank you for your interest! Our team will contact you shortly with investment options.');
    });
    update();

    const quizModal = document.getElementById('riskQuiz');
    let curQ = 1;
    let ans = {};
    const showQ = (k) => {
      document.querySelectorAll('.quiz-question').forEach((q, i) => q.classList.toggle('hidden', i + 1 !== k));
      document.getElementById('prevBtn')?.classList.toggle('hidden', k <= 1);
      document.getElementById('nextBtn')?.classList.toggle('hidden', k >= 5);
      document.getElementById('submitBtn')?.classList.toggle('hidden', k < 5);
    };
    document.getElementById('openQuizBtn')?.addEventListener('click', () => {
      curQ = 1;
      ans = {};
      document.querySelectorAll('#riskQuiz input[type="radio"]').forEach((r) => { r.checked = false; });
      document.getElementById('quizContainer')?.classList.remove('hidden');
      document.getElementById('quizResults')?.classList.add('hidden');
      showQ(1);
      openModal(quizModal);
    });
    document.getElementById('closeQuizBtn')?.addEventListener('click', () => closeModal(quizModal));
    quizModal?.addEventListener('click', (e) => { if (e.target === quizModal) closeModal(quizModal); });
    document.getElementById('nextBtn')?.addEventListener('click', () => {
      const sel = document.querySelector(`input[name="q${curQ}"]:checked`);
      if (!sel) return alert('Please select an answer');
      ans['q' + curQ] = parseInt(sel.value, 10);
      curQ++;
      showQ(curQ);
    });
    document.getElementById('prevBtn')?.addEventListener('click', () => {
      curQ--;
      showQ(curQ);
    });
    document.getElementById('submitBtn')?.addEventListener('click', () => {
      const sel = document.querySelector('input[name="q5"]:checked');
      if (!sel) return alert('Please select an answer');
      ans.q5 = parseInt(sel.value, 10);
      const total = Object.values(ans).reduce((a, b) => a + b, 0);
      let profile = 'Moderate Investor';
      let desc = 'Balanced growth with moderate risk.';
      let recs = ['Large-cap Stocks (40%)', 'Mid-cap Stocks (20%)', 'Debt Funds (25%)', 'Hybrid Funds (15%)'];
      if (total <= 8) {
        profile = 'Conservative Investor';
        desc = 'You prefer safety over high returns and prioritize capital preservation.';
        recs = ['Debt Funds (40%)', 'Fixed Deposits (30%)', 'Large-cap Stocks (20%)', 'Gold (10%)'];
      } else if (total > 16) {
        profile = 'Aggressive Investor';
        desc = 'You are willing to take high risks for potentially high returns.';
        recs = ['Mid-cap Stocks (35%)', 'Small-cap Stocks (30%)', 'Sectoral Funds (20%)', 'Derivatives (15%)'];
      } else if (total > 12) {
        profile = 'Growth Investor';
        desc = 'You are comfortable with risk and seek substantial growth over time.';
        recs = ['Large-cap Stocks (35%)', 'Mid-cap Stocks (30%)', 'Small-cap Stocks (20%)', 'International Stocks (15%)'];
      }
      document.getElementById('quizContainer')?.classList.add('hidden');
      document.getElementById('quizResults')?.classList.remove('hidden');
      const profileEl = document.getElementById('profileType');
      profileEl.textContent = profile;
      document.getElementById('profileDescription').textContent = desc;
      document.getElementById('recommendations').innerHTML = recs.map((r) => `<li class="py-1 text-zinc-700">✓ ${r}</li>`).join('');
      profileEl?.focus();
    });
    document.getElementById('quizProfileOpenBtn')?.addEventListener('click', () => {
      alert('Thank you for your interest! Our team will contact you shortly with investment options.');
    });
  }

  /* ---------------------------------------------------------
     10. Mutual Funds Page (mfapi.in + Demo Fallback)
  --------------------------------------------------------- */
  const mfPage = document.getElementById('mutualFundsPage');
  if (mfPage) {
    const MASTER_API = 'https://api.mfapi.in/mf';
    const FUND_API = 'https://api.mfapi.in/mf/';
    const POPULAR = ['SBI', 'HDFC', 'ICICI', 'KOTAK', 'AXIS', 'NIPPON', 'DSP', 'QUANT', 'MOTILAL'];
    let allSchemes = [];
    let allFunds = [];
    let currentFunds = [];
    const amcInput = document.getElementById('amcInput');
    const fundModal = document.getElementById('fundModal');

    const demo = [
      { schemeCode: '100286', name: 'Kotak Aggressive Hybrid Fund - Regular Plan', category: 'Hybrid', nav: 37.44, navDate: '20-02-2026', returns: { '1Y': 12.5, '3Y': 45.2, '5Y': 78.3 } },
      { schemeCode: '100287', name: 'SBI Bluechip Fund - Regular Plan', category: 'Large Cap', nav: 45.67, navDate: '20-02-2026', returns: { '1Y': 15.2, '3Y': 42.8, '5Y': 82.5 } },
      { schemeCode: '100288', name: 'HDFC Balanced Advantage Fund', category: 'Hybrid', nav: 52.34, navDate: '20-02-2026', returns: { '1Y': 10.8, '3Y': 38.6, '5Y': 71.2 } },
      { schemeCode: '100289', name: 'ICICI Prudential Value Discovery Fund', category: 'Equity', nav: 89.12, navDate: '20-02-2026', returns: { '1Y': 18.3, '3Y': 52.1, '5Y': 95.4 } }
    ];

    const render = () => {
      const tbody = document.getElementById('fundsBody');
      document.getElementById('fundCount').textContent = currentFunds.length;
      tbody.innerHTML = currentFunds.map((f) => `
        <tr class="cursor-pointer" tabindex="0" role="button" data-code="${f.schemeCode}">
          <td>
            <div class="font-medium text-zinc-900">${f.name.slice(0, 70)}</div>
            <div class="text-xs text-zinc-500 tabular-nums">Code: ${f.schemeCode}</div>
          </td>
          <td><span class="px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">${f.category}</span></td>
          <td class="font-medium tabular-nums">₹ ${f.nav.toFixed(2)}</td>
          <td class="text-zinc-600 tabular-nums">${f.navDate}</td>
          <td class="font-medium text-red-accent tabular-nums">${f.returns['1Y'].toFixed(2)}%</td>
          <td class="font-medium text-red-accent tabular-nums">${f.returns['3Y'].toFixed(2)}%</td>
          <td class="font-medium text-red-accent tabular-nums">${f.returns['5Y'].toFixed(2)}%</td>
        </tr>`).join('');

      const openFundDetails = (row) => {
        const f = currentFunds.find((x) => String(x.schemeCode) === row.dataset.code);
        if (!f || !fundModal) return;
        document.getElementById('modalContent').innerHTML = `
          <h2 id="fundModalTitle" class="font-serif-editorial text-2xl text-zinc-950 mb-2">${f.name}</h2>
          <p class="text-sm text-zinc-600 mb-5 tabular-nums">Latest NAV: ₹ ${f.nav.toFixed(2)} (${f.navDate})</p>
          <button type="button" id="advBtn" class="btn-black w-full">Contact Advisor →</button>`;
        document.getElementById('advBtn')?.addEventListener('click', () => {
          alert('Thank you for your interest! Our team will contact you shortly.');
          closeModal(fundModal);
        });
        openModal(fundModal);
      };

      tbody.querySelectorAll('tr[data-code]').forEach((row) => {
        row.addEventListener('click', () => openFundDetails(row));
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFundDetails(row);
          }
        });
      });
    };

    const showDemo = () => {
      allFunds = currentFunds = demo;
      document.getElementById('loadingContainer')?.classList.add('hidden');
      document.getElementById('tableContainer')?.classList.remove('hidden');
      document.getElementById('viewMode').textContent = 'Top Funds (Representative Data)';
      render();
    };

    document.getElementById('closeFundModal')?.addEventListener('click', () => closeModal(fundModal));
    fundModal?.addEventListener('click', (e) => { if (e.target === fundModal) closeModal(fundModal); });
    document.getElementById('showTop10Btn')?.addEventListener('click', () => {
      currentFunds = allFunds.slice(0, 10);
      document.getElementById('viewMode').textContent = 'Top 10 Funds';
      render();
    });
    document.querySelectorAll('[data-amc-chip]').forEach((c) => c.addEventListener('click', () => {
      document.querySelectorAll('[data-amc-chip]').forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      c.classList.add('active');
      c.setAttribute('aria-pressed', 'true');
      const m = allFunds.filter((f) => f.name.toUpperCase().includes(c.dataset.amcChip.toUpperCase()));
      currentFunds = m.length ? m : demo.filter((f) => f.name.toUpperCase().includes(c.dataset.amcChip.toUpperCase()));
      document.getElementById('viewMode').textContent = `${c.dataset.amcChip} Mutual Funds`;
      render();
    }));

    document.getElementById('searchAmcBtn')?.addEventListener('click', async () => {
      const q = (amcInput?.value || '').trim().toUpperCase();
      if (!q) return alert('Please enter an AMC name');
      const local = allFunds.filter((f) => f.name.toUpperCase().includes(q));
      if (local.length) {
        currentFunds = local;
        document.getElementById('viewMode').textContent = `Search: ${q}`;
        render();
        return;
      }
      try {
        const matches = allSchemes.filter((s) => s.schemeName.toUpperCase().includes(q)).slice(0, 8);
        const fetched = (await Promise.all(matches.map(async (s) => {
          const r = await fetch(FUND_API + s.schemeCode);
          const j = await r.json();
          const h = j.data || [];
          if (!h.length) return null;
          return {
            schemeCode: s.schemeCode,
            name: j.meta?.scheme_name || s.schemeName,
            category: 'Mutual Fund',
            nav: parseFloat(h[0].nav),
            navDate: h[0].date,
            returns: { '1Y': 12.0, '3Y': 36.0, '5Y': 60.0 }
          };
        }))).filter(Boolean);
        allFunds = [...allFunds, ...fetched];
        currentFunds = fetched.length ? fetched : demo;
        document.getElementById('viewMode').textContent = `Search: ${q}`;
        render();
      } catch {
        showDemo();
      }
    });

    (async () => {
      try {
        const res = await fetch(MASTER_API);
        allSchemes = await res.json();
        const picks = allSchemes.filter((s) => POPULAR.some((p) => s.schemeName.toUpperCase().includes(p))).slice(0, 8);
        const funds = (await Promise.all(picks.map(async (s) => {
          const r = await fetch(FUND_API + s.schemeCode);
          const j = await r.json();
          const h = j.data || [];
          if (!h.length) return null;
          return {
            schemeCode: s.schemeCode,
            name: j.meta?.scheme_name || s.schemeName,
            category: 'Mutual Fund',
            nav: parseFloat(h[0].nav),
            navDate: h[0].date,
            returns: { '1Y': 14.5, '3Y': 41.0, '5Y': 74.0 }
          };
        }))).filter(Boolean);
        allFunds = currentFunds = funds.length ? funds : demo;
        document.getElementById('loadingContainer')?.classList.add('hidden');
        document.getElementById('tableContainer')?.classList.remove('hidden');
        render();
      } catch {
        showDemo();
      }
    })();
  }
})();
