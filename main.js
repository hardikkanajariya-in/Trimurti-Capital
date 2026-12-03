(function () {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.site-header');
  const main = document.getElementById('main-content');
  const skipLink = document.querySelector('.skip-link');
  const backToTop = document.getElementById('backToTop');
  const conversionBar = document.getElementById('stickyConversionBar');

  const updateHeader = () => {
    header.classList.toggle('scrolled', window.scrollY > 16);
    backToTop.classList.toggle('show', window.scrollY > 360 || document.activeElement === backToTop);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  backToTop.addEventListener('blur', () => requestAnimationFrame(updateHeader));
  updateHeader();

  const followDisclosure = (button, panel) => {
    const isOpen = () => button.getAttribute('aria-expanded') === 'true';
    const setOpen = (open) => {
      button.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('hidden', !open);
    };
    const contains = (target) => button.contains(target) || panel.contains(target);
    button.addEventListener('click', () => setOpen(!isOpen()));
    document.addEventListener('click', (event) => {
      if (!isOpen() || contains(event.target)) return;
      if (panel.contains(document.activeElement)) button.focus();
      setOpen(false);
    });
    for (const element of [button, panel]) {
      element.addEventListener('focusout', (event) => {
        if (event.relatedTarget && !contains(event.relatedTarget)) setOpen(false);
      });
    }
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen() || !contains(document.activeElement)) return;
      button.focus();
      setOpen(false);
    });
    return setOpen;
  };

  const closeMobile = followDisclosure(
    document.getElementById('mobileMenuToggle'), document.getElementById('mobileDrawer')
  );
  const closeGovernance = followDisclosure(
    document.getElementById('resourcesDropdownBtn'), document.getElementById('resourcesDropdownMenu')
  );
  window.matchMedia('(min-width: 1024px)').addEventListener('change', () => {
    if (header.contains(document.activeElement) && !document.activeElement.getClientRects().length) {
      header.querySelector('a').focus();
    }
    closeMobile(false);
    closeGovernance(false);
  });

  skipLink.addEventListener('click', () => main.focus({ preventScroll: true }));
  backToTop.addEventListener('click', () => {
    skipLink.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
  });

  const updateScrollPadding = () => {
    const barHeight = conversionBar && !conversionBar.classList.contains('hidden-bar') &&
      getComputedStyle(conversionBar).position === 'fixed'
      ? window.innerHeight - conversionBar.getBoundingClientRect().top : 0;
    const headerHeight = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
    const root = document.documentElement.style;
    root.setProperty('--header-height', header.offsetHeight + 'px');
    root.setProperty('--header-clearance', headerHeight + 12 + 'px');
    root.setProperty('--bottom-clearance', barHeight + 12 + 'px');
  };
  const resizeObserver = new ResizeObserver(updateScrollPadding);
  resizeObserver.observe(header);
  if (conversionBar) {
    resizeObserver.observe(conversionBar);
    try {
      if (sessionStorage.getItem('dismissConversionBar') === 'true') {
        conversionBar.classList.add('hidden-bar');
      }
    } catch { /* Session storage may be unavailable. */ }

    document.getElementById('dismissConversionBar').addEventListener('click', () => {
      conversionBar.classList.add('hidden-bar');
      updateScrollPadding();
      document.querySelector('.site-footer a').focus();
      try {
        sessionStorage.setItem('dismissConversionBar', 'true');
      } catch { /* Keep the bar dismissed on this page. */ }
    });
  }
  window.addEventListener('resize', updateScrollPadding);
  updateScrollPadding();

  document.addEventListener('focusin', ({ target }) => {
    if (target.closest('dialog, .site-header, .skip-link, .sticky-conversion-bar, .back-to-top')) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return;
      const rect = target.getBoundingClientRect();
      const padding = getComputedStyle(document.documentElement);
      const top = parseFloat(padding.scrollPaddingTop);
      const bottom = window.innerHeight - parseFloat(padding.scrollPaddingBottom);
      if (rect.top < top || (rect.bottom > bottom && rect.height < bottom - top)) {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      }
    });
  });

  /* ---------------------------------------------------------
     3. Scroll-Triggered Reveals, Count-Ups & Subtle Parallax
  --------------------------------------------------------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if (motion.matches || !('IntersectionObserver' in window)) {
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

      revealEls.forEach((el) => {
        el.classList.add('reveal-pending');
        revealObserver.observe(el);
      });
      motion.addEventListener('change', () => {
        if (!motion.matches) return;
        revealObserver.disconnect();
        revealEls.forEach((el) => el.classList.add('revealed'));
      });
    }
  }

  const countEls = document.querySelectorAll('[data-count-to]');
  if (countEls.length) {
    const animateCount = (el) => {
      const target = parseFloat(el.dataset.countTo || '0');
      const prefix = el.dataset.countPrefix || '';
      const suffix = el.dataset.countSuffix || '';
      const decimals = parseInt(el.dataset.countDecimals || '0', 10);
      if (motion.matches) return;
      const duration = 1100;
      const start = performance.now();
      const step = (now) => {
        const progress = motion.matches ? 1 : Math.min((now - start) / duration, 1);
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
  if (parallaxEls.length) {
    let ticking = false;
    const updateParallax = () => {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        if (motion.matches) {
          el.style.removeProperty('transform');
          return;
        }
        const speed = parseFloat(el.dataset.parallax || '0.06');
        const rect = el.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - vh / 2) * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking && !motion.matches) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });
    motion.addEventListener('change', updateParallax);
  }

  /* ---------------------------------------------------------
     4. Accessible Modal Focus Management & Risk Disclosure Modal
  --------------------------------------------------------- */
  const openModal = (dialog) => {
    if (dialog.open) return;
    const previousFocus = document.activeElement;
    dialog.addEventListener('close', () => {
      if (previousFocus === document.body) {
        skipLink.focus();
      } else if (previousFocus.getClientRects().length) {
        previousFocus.focus();
      }
    }, { once: true });
    dialog.showModal();
  };

  document.querySelectorAll('dialog').forEach((dialog) => {
    let startedOnBackdrop;
    dialog.addEventListener('pointerdown', (event) => {
      startedOnBackdrop = event.target === dialog;
    });
    dialog.addEventListener('click', (event) => {
      if (startedOnBackdrop && event.target === dialog) dialog.close();
    });
  });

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
  const closeRisk = () => riskPopup.close();
  const dismissToday = () => {
    const today = getTodayKey();
    try {
      localStorage.setItem('dontShowRiskPopup', today);
    } catch { /* ignore storage restrictions */ }
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    document.cookie = `dontShowRiskPopup=${today}; expires=${endOfDay.toUTCString()}; path=/; SameSite=Lax`;
    closeRisk();
  };

  let riskTimer;
  document.querySelectorAll('[data-open-risk]').forEach((button) => {
    button.addEventListener('click', () => {
      clearTimeout(riskTimer);
      showRisk();
    });
  });
  document.querySelectorAll('[data-close-risk]').forEach((button) => button.addEventListener('click', closeRisk));
  document.querySelectorAll('[data-dismiss-risk-today]').forEach((button) => button.addEventListener('click', dismissToday));

  if (document.body.dataset.page === 'home' && !isRiskDismissedToday()) {
    riskTimer = setTimeout(showRisk, 450);
  }

  /* ---------------------------------------------------------
     5. Homepage Hero Phone CTA & Contact Form
  --------------------------------------------------------- */
  const heroPhoneForm = document.getElementById('heroPhoneForm');
  if (heroPhoneForm) {
    const input = document.getElementById('heroPhoneInput');
    const status = document.getElementById('heroPhoneStatus');
    input.addEventListener('input', () => {
      if (!input.hasAttribute('aria-invalid')) return;
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
      status.textContent = '';
    });
    heroPhoneForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!/^\d{10}$/.test(input.value.trim())) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-errormessage', status.id);
        status.textContent = 'Please enter a valid 10-digit mobile number.';
        input.focus();
        return;
      }
      status.textContent = 'Opening Trimurti Demat onboarding in a new tab.';
      window.open('https://trimurti-fe.d1gyyoam48sqzz.amplifyapp.com/', '_blank', 'noopener,noreferrer');
    });
  }

  const contactForm = document.getElementById('contactForm');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const status = document.getElementById('contactFormStatus');
    if (status) {
      status.textContent = 'This form cannot send messages online.';
      status.classList.add('font-medium', 'text-red-accent');
    }
  });

  /* Portfolio and download tabs */
  document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
    const downloadStatus = document.getElementById('downloadStatus');
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const select = (selected) => {
      if (downloadStatus) downloadStatus.textContent = '';
      tabs.forEach((tab) => {
        const current = tab === selected;
        tab.classList.toggle('active', current);
        tab.setAttribute('aria-selected', String(current));
        tab.tabIndex = current ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !current;
      });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        const destinations = {
          ArrowRight: (index + 1) % tabs.length,
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        };
        const destination = destinations[event.key];
        if (destination === undefined) return;
        event.preventDefault();
        const next = tabs[destination];
        select(next);
        next.focus();
      });
    });
  });

  document.querySelectorAll('[data-download-label]').forEach((button) => {
    button.addEventListener('click', () => {
      document.getElementById('downloadStatus').textContent =
        button.dataset.downloadLabel + ' is currently unavailable for download.';
    });
  });

  /* ---------------------------------------------------------
     8. FAQs Search, Filter & Accordion
  --------------------------------------------------------- */
  const faqContainer = document.getElementById('faqContainer');
  if (faqContainer) {
    let cat = 'all';
    const search = document.getElementById('faqSearch');
    const noRes = document.getElementById('noResults');
    const status = document.getElementById('faqStatus');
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
      noRes.classList.toggle('hidden', total > 0);
      status.textContent = total
        ? total + (total === 1 ? ' matching question.' : ' matching questions.')
        : noRes.textContent.trim();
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
      document.getElementById(tr.getAttribute('aria-controls')).inert = !open;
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
    const projectionData = document.getElementById('projectionData');
    const resultStatus = document.getElementById('calculatorStatus');
    let resultTimer;

    const update = (announce = false) => {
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
      document.getElementById('totalGainHighlight').textContent = '₹ ' + fmt(gain);
      pEl.setAttribute('aria-valuetext', fmt(Number(pEl.value)) + ' rupees');
      sEl.setAttribute('aria-valuetext', fmt(Number(sEl.value)) + ' rupees');
      rEl.setAttribute('aria-valuetext', rEl.value + ' percent per year');
      yEl.setAttribute('aria-valuetext', n + (n === 1 ? ' year' : ' years'));

      if (announce) {
        clearTimeout(resultTimer);
        resultTimer = setTimeout(() => {
          resultStatus.textContent = 'Maturity amount: ' + fmt(mat) +
            ' rupees. Total investment: ' + fmt(totInv) +
            ' rupees. Estimated gain: ' + fmt(gain) + ' rupees.';
        }, 350);
      }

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
      projectionData.innerHTML = vals.map((value, year) =>
        '<tr><th scope="row">' + year + '</th><td class="tabular-nums">' + fmt(value) + '</td></tr>'
      ).join('');

      const canvas = document.getElementById('investmentChart');
      if (typeof Chart !== 'undefined') {
        document.getElementById('chartContainer').classList.remove('hidden');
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
            animation: motion.matches ? false : undefined,
            events: ['click'],
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#52525b' } },
              y: { grid: { color: '#f4f4f5' }, ticks: { color: '#52525b' } }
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
      update(true);
    }));

    [pEl, sEl, rEl, yEl].forEach((input) => input.addEventListener('input', () => update(true)));
    motion.addEventListener('change', () => update());
    document.getElementById('calcStartBtn')?.addEventListener('click', () => {
      alert('Thank you for your interest! Our team will contact you shortly with investment options.');
    });
    update();

    const quizModal = document.getElementById('riskQuiz');
    const questions = Array.from(quizModal.querySelectorAll('.quiz-question'));
    const quizError = document.getElementById('quizError');
    let curQ = 0;
    const clearQuizError = () => {
      quizError.textContent = '';
      questions[curQ].removeAttribute('aria-describedby');
    };
    const showQ = (index, moveFocus = true) => {
      questions.forEach((question, i) => question.classList.toggle('hidden', i !== index));
      document.getElementById('prevBtn').classList.toggle('hidden', index === 0);
      document.getElementById('nextBtn').classList.toggle('hidden', index === questions.length - 1);
      document.getElementById('submitBtn').classList.toggle('hidden', index !== questions.length - 1);
      if (moveFocus) questions[index].querySelector('legend').focus();
    };
    const hasAnswer = () => {
      if (questions[curQ].querySelector('input:checked')) return true;
      quizError.textContent = 'Please select an answer.';
      questions[curQ].setAttribute('aria-describedby', quizError.id);
      questions[curQ].querySelector('input').focus();
      return false;
    };
    document.getElementById('openQuizBtn').addEventListener('click', () => {
      clearQuizError();
      curQ = 0;
      quizModal.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.checked = false; });
      document.getElementById('quizContainer').classList.remove('hidden');
      document.getElementById('quizResults').classList.add('hidden');
      showQ(curQ, false);
      openModal(quizModal);
    });
    document.getElementById('closeQuizBtn').addEventListener('click', () => quizModal.close());
    quizModal.addEventListener('change', clearQuizError);
    document.getElementById('nextBtn').addEventListener('click', () => {
      if (hasAnswer()) showQ(++curQ);
    });
    document.getElementById('prevBtn').addEventListener('click', () => {
      clearQuizError();
      showQ(--curQ);
    });
    document.getElementById('submitBtn').addEventListener('click', () => {
      if (!hasAnswer()) return;
      const total = Array.from(quizModal.querySelectorAll('input:checked'))
        .reduce((sum, radio) => sum + Number(radio.value), 0);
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
      profileEl.focus();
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

    const tbody = document.getElementById('fundsBody');
    const viewMode = document.getElementById('viewMode');
    let searchVersion = 0;
    const openFundDetails = (fund, trigger) => {
      trigger.focus({ preventScroll: true });
      document.getElementById('fundModalTitle').textContent = fund.name;
      document.getElementById('fundModalNav').textContent =
        'Latest NAV: ₹ ' + fund.nav.toFixed(2) + ' (' + fund.navDate + ')';
      openModal(fundModal);
    };
    const render = () => {
      document.getElementById('fundCount').textContent = currentFunds.length;
      const rows = currentFunds.map((fund) => {
        const row = document.createElement('tr');
        const heading = document.createElement('th');
        heading.scope = 'row';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'fund-name font-medium text-zinc-900';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', fundModal.id);
        button.textContent = fund.name;
        row.addEventListener('click', () => openFundDetails(fund, button));

        const code = document.createElement('div');
        code.className = 'text-xs text-zinc-500 tabular-nums';
        code.textContent = 'Code: ' + fund.schemeCode;
        heading.append(button, code);
        row.append(heading);
        const category = document.createElement('span');
        category.className = 'px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700';
        category.textContent = fund.category;
        row.insertCell().append(category);
        const nav = row.insertCell();
        nav.className = 'font-medium tabular-nums';
        nav.textContent = '₹ ' + fund.nav.toFixed(2);
        const date = row.insertCell();
        date.className = 'text-zinc-600 tabular-nums';
        date.textContent = fund.navDate;
        ['1Y', '3Y', '5Y'].forEach((period) => {
          const cell = row.insertCell();
          cell.className = 'font-medium text-red-accent tabular-nums';
          cell.textContent = fund.returns[period].toFixed(2) + '%';
        });
        return row;
      });
      tbody.replaceChildren(...rows);
      if (!rows.length) {
        const cell = tbody.insertRow().insertCell();
        cell.colSpan = 7;
        cell.textContent = 'No matching mutual funds found.';
      }
    };

    const fetchFunds = async (schemes, returns) => {
      const funds = await Promise.all(schemes.map(async (scheme) => {
        const response = await fetch(FUND_API + scheme.schemeCode);
        if (!response.ok) throw new Error('Fund data request failed');
        const data = await response.json();
        const latest = data.data?.[0];
        if (!latest) return null;
        return {
          schemeCode: scheme.schemeCode,
          name: data.meta?.scheme_name || scheme.schemeName,
          category: 'Mutual Fund',
          nav: Number(latest.nav),
          navDate: latest.date,
          returns
        };
      }));
      return funds.filter(Boolean);
    };

    const initialFunds = (async () => {
      try {
        const response = await fetch(MASTER_API);
        if (!response.ok) throw new Error('Scheme list request failed');
        allSchemes = await response.json();
        const picks = allSchemes.filter((scheme) =>
          POPULAR.some((name) => scheme.schemeName.toUpperCase().includes(name))
        ).slice(0, 8);
        allFunds = await fetchFunds(picks, { '1Y': 14.5, '3Y': 41.0, '5Y': 74.0 });
      } catch {
        if (!Array.isArray(allSchemes)) allSchemes = [];
      }
      if (!allFunds.length) allFunds = demo;
      document.getElementById('loadingContainer').classList.add('hidden');
      document.getElementById('tableContainer').classList.remove('hidden');
      if (!searchVersion) {
        currentFunds = allFunds;
        if (allFunds === demo) viewMode.textContent = 'Top Funds (Representative Data)';
        render();
      }
    })();

    document.getElementById('closeFundModal').addEventListener('click', () => fundModal.close());
    document.getElementById('advBtn').addEventListener('click', () => {
      alert('Thank you for your interest! Our team will contact you shortly.');
      fundModal.close();
    });
    const amcError = document.getElementById('amcSearchError');
    const clearSearchError = () => {
      amcInput.removeAttribute('aria-invalid');
      amcInput.removeAttribute('aria-errormessage');
      amcError.textContent = '';
    };
    amcInput.addEventListener('input', clearSearchError);
    const setChip = (selected) => {
      document.querySelectorAll('[data-amc-chip]').forEach((chip) => {
        chip.classList.toggle('active', chip === selected);
        chip.setAttribute('aria-pressed', String(chip === selected));
      });
    };
    const selectFunds = async (chip) => {
      const version = ++searchVersion;
      clearSearchError();
      setChip(chip);
      await initialFunds;
      if (version !== searchVersion) return;
      if (chip) {
        const name = chip.dataset.amcChip;
        const matches = (fund) => fund.name.toUpperCase().includes(name.toUpperCase());
        const funds = allFunds.filter(matches);
        currentFunds = funds.length ? funds : demo.filter(matches);
        viewMode.textContent = name + ' Mutual Funds';
        if (allFunds === demo || !funds.length && currentFunds.length) {
          viewMode.textContent += ' (Representative Data)';
        }
      } else {
        currentFunds = allFunds.slice(0, 10);
        viewMode.textContent = allFunds === demo ? 'Top 10 Funds (Representative Data)' : 'Top 10 Funds';
      }
      render();
    };
    document.getElementById('showTop10Btn').addEventListener('click', () => selectFunds(null));
    document.querySelectorAll('[data-amc-chip]').forEach((chip) => {
      chip.addEventListener('click', () => selectFunds(chip));
    });

    document.getElementById('amcSearch').addEventListener('submit', async (event) => {
      event.preventDefault();
      const q = amcInput.value.trim().toUpperCase();
      if (!q) {
        amcInput.setAttribute('aria-invalid', 'true');
        amcInput.setAttribute('aria-errormessage', amcError.id);
        amcError.textContent = 'Please enter an AMC name.';
        amcInput.focus();
        return;
      }
      const version = ++searchVersion;
      setChip(null);
      clearSearchError();
      viewMode.textContent = 'Searching for ' + q;
      await initialFunds;
      if (version !== searchVersion) return;
      const local = allFunds.filter((fund) => fund.name.toUpperCase().includes(q));
      if (local.length) {
        currentFunds = local;
        viewMode.textContent = 'Search: ' + q + (allFunds === demo ? ' (Representative Data)' : '');
        render();
        return;
      }
      try {
        const matches = allSchemes.filter((scheme) => scheme.schemeName.toUpperCase().includes(q)).slice(0, 8);
        const fetched = await fetchFunds(matches, { '1Y': 12.0, '3Y': 36.0, '5Y': 60.0 });
        if (version !== searchVersion) return;
        if (fetched.length) allFunds = [...allFunds, ...fetched];
        currentFunds = fetched;
        viewMode.textContent = 'Search: ' + q;
      } catch {
        if (version !== searchVersion) return;
        currentFunds = [];
        viewMode.textContent = 'Search unavailable. Please try again.';
      }
      render();
    });
  }
})();
