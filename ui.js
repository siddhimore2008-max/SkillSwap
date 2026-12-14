(function (global) {
  'use strict';

  var Seed = global.SkillSwapSeed;
  var Service = global.SkillSwapService;

  var appState = null;

  var uiState = {
    activeTab: 'marketplace',
    alert: null, // { type: 'success' | 'error' | 'info', message: string }
    filters: {
      search: '',
      category: 'All',
      level: 'All',
      sortBy: 'rating-desc'
    },
    sessionsStatusFilter: 'All',
    modal: {
      isOpen: false,
      offerId: null,
      selectedSlotId: null,
      alert: null
    },
    mentorDraft: {
      title: '',
      description: '',
      category: Seed.CATEGORIES[0],
      level: Seed.LEVELS[0],
      duration: '60',
      cost: '3',
      slots: []
    }
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function toLocalDateTimeInputValue(date) {
    var pad = function (n) {
      return n < 10 ? '0' + n : String(n);
    };
    return (
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      'T' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function defaultFutureSlotInputValue() {
    var d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return toLocalDateTimeInputValue(d);
  }

  function formatCreditDelta(amount) {
    if (amount > 0) return '+' + amount + ' cr';
    if (amount < 0) return amount + ' cr';
    return '0 cr';
  }

  function setAlert(type, message) {
    uiState.alert = { type: type, message: message };
    renderAlert();
  }

  function clearAlert() {
    uiState.alert = null;
    renderAlert();
  }

  function renderAlert() {
    var region = document.getElementById('globalAlert');
    if (!region) return;
    if (!uiState.alert) {
      region.innerHTML = '';
      return;
    }
    var cls =
      uiState.alert.type === 'success'
        ? 'alert-success'
        : uiState.alert.type === 'error'
          ? 'alert-error'
          : 'alert-info';

    region.innerHTML =
      '<div class="alert ' +
      cls +
      '" role="alert">' +
      '<span>' +
      escapeHtml(uiState.alert.message) +
      '</span>' +
      '<button type="button" class="alert-dismiss" id="dismissAlertBtn" aria-label="Dismiss notification">&times;</button>' +
      '</div>';

    var dismissBtn = document.getElementById('dismissAlertBtn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', clearAlert);
    }
  }

  function renderHeader() {
    var activeMember = Service.getActiveMember(appState);
    var switcher = document.getElementById('memberSwitcher');
    if (switcher) {
      switcher.innerHTML = appState.members
        .map(function (m) {
          var bal = Service.getMemberBalance(appState, m.id);
          var selected = m.id === activeMember.id ? ' selected' : '';
          return (
            '<option value="' +
            escapeHtml(m.id) +
            '"' +
            selected +
            '>' +
            escapeHtml(m.name) +
            ' (' +
            bal +
            ' cr)</option>'
          );
        })
        .join('');
    }

    var now = new Date();
    var activeBalance = Service.getMemberBalance(appState, activeMember.id);
    var activeBookings = Service.getActiveLearnerBookings(appState, activeMember.id);
    var mentorBookings = Service.getMentorBookings(appState, activeMember.id);

    var openOffersCount = appState.offers.filter(function (o) {
      return Service.getOfferStats(o, now).openSlots > 0;
    }).length;

    var navMarketplace = document.getElementById('navCountMarketplace');
    var navWallet = document.getElementById('navWalletBalance');
    var navSessions = document.getElementById('navCountSessions');
    var navMentor = document.getElementById('navCountMentor');

    if (navMarketplace) navMarketplace.textContent = String(openOffersCount);
    if (navWallet) navWallet.textContent = activeBalance + ' cr';
    if (navSessions) navSessions.textContent = activeBookings.length + '/' + Seed.MAX_ACTIVE_BOOKINGS;
    if (navMentor) navMentor.textContent = String(mentorBookings.length);

    var tabs = document.querySelectorAll('#navTabs .nav-tab');
    tabs.forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === uiState.activeTab;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });
  }

  function renderHeroSection() {
    var now = new Date();
    var activeMember = Service.getActiveMember(appState);
    var balance = Service.getMemberBalance(appState, activeMember.id);
    var activeBookings = Service.getActiveLearnerBookings(appState, activeMember.id);
    var learnerSessions = Service.getLearnerSessions(appState, activeMember.id);
    var completedCount = learnerSessions.filter(function (s) {
      return s.status === 'Completed';
    }).length;
    var openOffers = appState.offers.filter(function (o) {
      return Service.getOfferStats(o, now).openSlots > 0;
    }).length;

    return (
      '<section class="hero-banner" aria-label="SkillSwap Overview">' +
      '<div class="hero-content">' +
      '<div class="hero-brand-lockup">' +
      '<div class="hero-logo-frame">' +
      '<img src="assets/skillswap-logo.png" alt="SkillSwap emblem" class="hero-logo-img" />' +
      '</div>' +
      '<div class="hero-top-pills">' +
      '<span class="hero-pill hero-roll-pill">Student Roll No: <strong>' +
      escapeHtml(Seed.ROLL_NUMBER) +
      '</strong></span>' +
      '<span class="hero-pill">Active Member: <strong>' +
      escapeHtml(activeMember.name) +
      '</strong></span>' +
      '</div>' +
      '</div>' +
      '<h1 class="hero-title">Trade skills, earn time credits, learn directly from peers.</h1>' +
      '<p class="hero-copy">' +
      'Every member starts with 10 credits. Book 30 or 60 minute mentoring sessions (1–5 credits), ' +
      'cancel with transparent refund rules, and host your own sessions on the Mentor Desk.' +
      '</p>' +
      '<div class="hero-actions">' +
      '<button type="button" class="btn btn-hero-light" data-jump-tab="mentor">Offer a Skill</button>' +
      '<button type="button" class="btn btn-hero-ghost" data-jump-tab="wallet">Inspect Credit Ledger</button>' +
      '</div>' +
      '</div>' +
      '<div class="hero-stats-grid">' +
      '<div class="hero-stat-card">' +
      '<span class="hero-stat-label">Your Balance</span>' +
      '<span class="hero-stat-value">' +
      balance +
      ' cr</span>' +
      '</div>' +
      '<div class="hero-stat-card">' +
      '<span class="hero-stat-label">Active Bookings</span>' +
      '<span class="hero-stat-value">' +
      activeBookings.length +
      ' / ' +
      Seed.MAX_ACTIVE_BOOKINGS +
      '</span>' +
      '</div>' +
      '<div class="hero-stat-card">' +
      '<span class="hero-stat-label">Open Offers</span>' +
      '<span class="hero-stat-value">' +
      openOffers +
      ' / ' +
      appState.offers.length +
      '</span>' +
      '</div>' +
      '<div class="hero-stat-card">' +
      '<span class="hero-stat-label">Completed</span>' +
      '<span class="hero-stat-value">' +
      completedCount +
      '</span>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  function renderOfferCard(item, activeMemberId) {
    var offer = item.offer;
    var stats = item.stats;
    var isOwn = offer.mentorId === activeMemberId;
    var isFull = stats.openSlots === 0;
    var ratingLabel =
      stats.ratingCount > 0
        ? '&#9733; ' + stats.avgRating.toFixed(1) + ' (' + stats.ratingCount + ')'
        : '&#9733; New';
    var nextSlotText =
      stats.openSlots > 0
        ? 'Next open: ' + formatDateTime(stats.openSlotList[0].startTime)
        : 'No open slots remaining';

    var initials = offer.mentorName
      .split(' ')
      .map(function (p) {
        return p.charAt(0);
      })
      .join('')
      .slice(0, 2)
      .toUpperCase();

    var actionBtn = '';
    if (isFull) {
      actionBtn =
        '<button type="button" class="btn btn-secondary" disabled aria-disabled="true">Fully Booked</button>';
    } else if (isOwn) {
      actionBtn =
        '<button type="button" class="btn btn-secondary" data-open-offer="' +
        escapeHtml(offer.id) +
        '">Your Offer (Inspect Slots)</button>';
    } else {
      actionBtn =
        '<button type="button" class="btn btn-primary" data-open-offer="' +
        escapeHtml(offer.id) +
        '">Select Slot &amp; Book</button>';
    }

    return (
      '<article class="offer-card' +
      (isFull ? ' is-full' : '') +
      '" data-category="' +
      escapeHtml(offer.category) +
      '">' +
      '<div class="offer-badges">' +
      '<span class="badge badge-category">' +
      escapeHtml(offer.category) +
      '</span>' +
      '<span class="badge badge-level">' +
      escapeHtml(offer.level) +
      '</span>' +
      (isFull ? '<span class="badge badge-full">Fully Booked</span>' : '') +
      (isOwn ? '<span class="badge badge-own">Your Offer</span>' : '') +
      '</div>' +
      '<h3 class="offer-title">' +
      escapeHtml(offer.title) +
      '</h3>' +
      '<p class="offer-desc">' +
      escapeHtml(offer.description) +
      '</p>' +
      '<div class="offer-mentor-row">' +
      '<span class="mentor-identity">' +
      '<span class="avatar-circle" aria-hidden="true">' +
      escapeHtml(initials) +
      '</span>' +
      '<span>' +
      escapeHtml(offer.mentorName) +
      '</span>' +
      '</span>' +
      '<span class="rating-pill">' +
      ratingLabel +
      '</span>' +
      '</div>' +
      '<div class="offer-meta-grid">' +
      '<div>' +
      '<span class="meta-cell-label">Duration</span>' +
      '<span class="meta-cell-value">' +
      offer.duration +
      'm</span>' +
      '</div>' +
      '<div>' +
      '<span class="meta-cell-label">Cost</span>' +
      '<span class="meta-cell-value">' +
      offer.cost +
      ' cr</span>' +
      '</div>' +
      '<div>' +
      '<span class="meta-cell-label">Open Slots</span>' +
      '<span class="meta-cell-value">' +
      stats.openSlots +
      '</span>' +
      '</div>' +
      '</div>' +
      '<div class="offer-next-slot">' +
      escapeHtml(nextSlotText) +
      '</div>' +
      '<div class="offer-card-actions">' +
      actionBtn +
      '</div>' +
      '</article>'
    );
  }

  function renderMarketplaceGrid() {
    var container = document.getElementById('offersGridContainer');
    var countEl = document.getElementById('marketplaceResultsCount');
    if (!container) return;

    var activeMember = Service.getActiveMember(appState);
    var results = Service.queryOffers(appState, uiState.filters, new Date());

    if (countEl) {
      countEl.textContent =
        'Showing ' + results.length + ' of ' + appState.offers.length + ' skill offers';
    }

    if (results.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<h3>No matching skill offers found</h3>' +
        '<p>Try clearing your search query or adjusting the category and level filters.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="emptyResetFiltersBtn">Clear All Filters</button>' +
        '</div>';
      var clearEmptyBtn = document.getElementById('emptyResetFiltersBtn');
      if (clearEmptyBtn) {
        clearEmptyBtn.addEventListener('click', resetMarketplaceFilters);
      }
      return;
    }

    container.innerHTML =
      '<div class="offers-grid">' +
      results
        .map(function (item) {
          return renderOfferCard(item, activeMember.id);
        })
        .join('') +
      '</div>';

    container.querySelectorAll('[data-open-offer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openBookingModal(btn.getAttribute('data-open-offer'));
      });
    });
  }

  function resetMarketplaceFilters() {
    uiState.filters = {
      search: '',
      category: 'All',
      level: 'All',
      sortBy: 'rating-desc'
    };
    renderView();
  }

  function renderMarketplaceView(root) {
    var categoryOptions = ['All']
      .concat(Seed.CATEGORIES)
      .map(function (cat) {
        var selected = uiState.filters.category === cat ? ' selected' : '';
        var label = cat === 'All' ? 'All Categories' : cat;
        return '<option value="' + escapeHtml(cat) + '"' + selected + '>' + escapeHtml(label) + '</option>';
      })
      .join('');

    var levelOptions = ['All']
      .concat(Seed.LEVELS)
      .map(function (lvl) {
        var selected = uiState.filters.level === lvl ? ' selected' : '';
        var label = lvl === 'All' ? 'All Levels' : lvl;
        return '<option value="' + escapeHtml(lvl) + '"' + selected + '>' + escapeHtml(label) + '</option>';
      })
      .join('');

    var sortOptions = [
      { value: 'rating-desc', label: 'Rating: High to Low' },
      { value: 'rating-asc', label: 'Rating: Low to High' },
      { value: 'cost-asc', label: 'Credit Cost: Low to High' },
      { value: 'cost-desc', label: 'Credit Cost: High to Low' }
    ]
      .map(function (opt) {
        var selected = uiState.filters.sortBy === opt.value ? ' selected' : '';
        return '<option value="' + opt.value + '"' + selected + '>' + opt.label + '</option>';
      })
      .join('');

    root.innerHTML =
      renderHeroSection() +
      '<div class="section-header">' +
      '<div>' +
      '<h2 class="section-title">Skill Marketplace</h2>' +
      '<p class="section-subtitle" id="marketplaceResultsCount"></p>' +
      '</div>' +
      '</div>' +
      '<div class="filter-bar">' +
      '<div class="field-group">' +
      '<label class="field-label" for="marketSearch">Search Skill or Mentor</label>' +
      '<input id="marketSearch" class="input" type="search" placeholder="e.g. Figma, Aarav, Spanish..." value="' +
      escapeHtml(uiState.filters.search) +
      '" />' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="marketCategory">Category</label>' +
      '<select id="marketCategory" class="select">' +
      categoryOptions +
      '</select>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="marketLevel">Level</label>' +
      '<select id="marketLevel" class="select">' +
      levelOptions +
      '</select>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="marketSort">Sort By</label>' +
      '<select id="marketSort" class="select">' +
      sortOptions +
      '</select>' +
      '</div>' +
      '<div>' +
      '<button type="button" id="clearFiltersBtn" class="btn btn-secondary">Reset Filters</button>' +
      '</div>' +
      '</div>' +
      '<div id="offersGridContainer"></div>';

    root.querySelectorAll('[data-jump-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveTab(btn.getAttribute('data-jump-tab'));
      });
    });

    document.getElementById('marketSearch').addEventListener('input', function (e) {
      uiState.filters.search = e.target.value;
      renderMarketplaceGrid();
    });
    document.getElementById('marketCategory').addEventListener('change', function (e) {
      uiState.filters.category = e.target.value;
      renderMarketplaceGrid();
    });
    document.getElementById('marketLevel').addEventListener('change', function (e) {
      uiState.filters.level = e.target.value;
      renderMarketplaceGrid();
    });
    document.getElementById('marketSort').addEventListener('change', function (e) {
      uiState.filters.sortBy = e.target.value;
      renderMarketplaceGrid();
    });
    document.getElementById('clearFiltersBtn').addEventListener('click', resetMarketplaceFilters);

    renderMarketplaceGrid();
  }

  function renderWalletView(root) {
    var activeMember = Service.getActiveMember(appState);
    var summary = Service.getWalletSummary(appState, activeMember.id);

    var ledgerSumLabel = (summary.ledgerSum >= 0 ? '+' : '') + summary.ledgerSum;
    var netClass = summary.ledgerSum > 0 ? 'positive' : summary.ledgerSum < 0 ? 'negative' : '';

    var ledgerHtml = '';
    if (summary.entries.length === 0) {
      ledgerHtml =
        '<div class="empty-state">' +
        '<h3>No credit transactions yet</h3>' +
        '<p>' +
        escapeHtml(activeMember.name) +
        ' has not booked, cancelled, or completed any sessions yet. Starting credits (' +
        summary.startingCredits +
        ' cr) are ready to use in the Marketplace.' +
        '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="walletBrowseBtn">Browse Marketplace</button>' +
        '</div>';
    } else {
      var rows = summary.entries
        .map(function (entry) {
          var amtClass =
            entry.amount > 0 ? 'amount-pos' : entry.amount < 0 ? 'amount-neg' : 'amount-zero';
          return (
            '<tr>' +
            '<td class="mono">' +
            escapeHtml(entry.id) +
            '</td>' +
            '<td><span class="badge badge-' +
            escapeHtml(entry.type) +
            '">' +
            escapeHtml(entry.type) +
            '</span></td>' +
            '<td>' +
            escapeHtml(formatDateTime(entry.date)) +
            '</td>' +
            '<td class="mono">' +
            escapeHtml(entry.sessionId || '—') +
            '</td>' +
            '<td>' +
            escapeHtml(entry.description) +
            '</td>' +
            '<td class="' +
            amtClass +
            '">' +
            escapeHtml(formatCreditDelta(entry.amount)) +
            '</td>' +
            '</tr>'
          );
        })
        .join('');

      ledgerHtml =
        '<div class="card">' +
        '<div class="table-wrap">' +
        '<table class="data-table">' +
        '<thead>' +
        '<tr>' +
        '<th>Ledger ID</th>' +
        '<th>Type</th>' +
        '<th>Date &amp; Time</th>' +
        '<th>Session ID</th>' +
        '<th>Description</th>' +
        '<th>Amount</th>' +
        '</tr>' +
        '</thead>' +
        '<tbody>' +
        rows +
        '</tbody>' +
        '</table>' +
        '</div>' +
        '</div>';
    }

    root.innerHTML =
      '<div class="section-header">' +
      '<div>' +
      '<h2 class="section-title">Credit Wallet &mdash; ' +
      escapeHtml(activeMember.name) +
      '</h2>' +
      '<p class="section-subtitle">Exact ledger accounting: every booking, refund, and mentoring earning is reconciled in real time.</p>' +
      '</div>' +
      '</div>' +
      '<div class="wallet-kpis">' +
      '<div class="card kpi-card">' +
      '<span class="kpi-label">Current Balance</span>' +
      '<div class="kpi-value">' +
      summary.balance +
      ' cr</div>' +
      '</div>' +
      '<div class="card kpi-card">' +
      '<span class="kpi-label">Starting Credits</span>' +
      '<div class="kpi-value">' +
      summary.startingCredits +
      ' cr</div>' +
      '</div>' +
      '<div class="card kpi-card">' +
      '<span class="kpi-label">Ledger Net Change</span>' +
      '<div class="kpi-value ' +
      netClass +
      '">' +
      ledgerSumLabel +
      ' cr</div>' +
      '</div>' +
      '<div class="card kpi-card">' +
      '<span class="kpi-label">Ledger Entries</span>' +
      '<div class="kpi-value">' +
      summary.entries.length +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="reconcile-banner">' +
      '<div>' +
      '<strong>Ledger Reconciliation:</strong> ' +
      '<span class="reconcile-formula">' +
      summary.balance +
      ' cr = ' +
      summary.startingCredits +
      ' (Starting) + (' +
      ledgerSumLabel +
      ' Ledger Sum)' +
      '</span>' +
      '</div>' +
      '<div class="wallet-breakdown-row">' +
      '<span>Earned: <strong>+' +
      summary.totalEarned +
      ' cr</strong></span>' +
      '<span>Refunded: <strong>+' +
      summary.totalRefunded +
      ' cr</strong></span>' +
      '<span>Spent: <strong>-' +
      summary.totalSpent +
      ' cr</strong></span>' +
      '</div>' +
      '</div>' +
      ledgerHtml;

    var browseBtn = document.getElementById('walletBrowseBtn');
    if (browseBtn) {
      browseBtn.addEventListener('click', function () {
        setActiveTab('marketplace');
      });
    }
  }

  function renderSessionsView(root) {
    var now = new Date();
    var activeMember = Service.getActiveMember(appState);
    var allSessions = Service.getLearnerSessions(appState, activeMember.id);

    var counts = { All: allSessions.length, Booked: 0, Completed: 0, Cancelled: 0 };
    allSessions.forEach(function (s) {
      if (counts[s.status] !== undefined) counts[s.status] += 1;
    });

    var filtered = allSessions.filter(function (s) {
      return uiState.sessionsStatusFilter === 'All' || s.status === uiState.sessionsStatusFilter;
    });

    var pillsHtml = ['All', 'Booked', 'Completed', 'Cancelled']
      .map(function (status) {
        var activeClass = uiState.sessionsStatusFilter === status ? ' is-active' : '';
        return (
          '<button type="button" class="pill-btn' +
          activeClass +
          '" data-session-filter="' +
          status +
          '">' +
          status +
          ' (' +
          counts[status] +
          ')</button>'
        );
      })
      .join('');

    var listHtml = '';
    if (filtered.length === 0) {
      listHtml =
        '<div class="empty-state">' +
        '<h3>No sessions in this view</h3>' +
        '<p>' +
        (allSessions.length === 0
          ? escapeHtml(activeMember.name) + ' has not booked any sessions yet.'
          : 'No sessions match the "' + escapeHtml(uiState.sessionsStatusFilter) + '" filter.') +
        '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="sessionsBrowseBtn">Find a Mentor in Marketplace</button>' +
        '</div>';
    } else {
      listHtml =
        '<div class="sessions-list">' +
        filtered
          .map(function (s) {
            var actionArea = '';
            if (s.status === 'Booked') {
              var msUntil = new Date(s.startTime).getTime() - now.getTime();
              var isFullRefund = msUntil >= Seed.TWO_HOURS_MS;
              var previewRefund = isFullRefund ? s.credits : Math.floor(s.credits * 0.5);
              var policyText = isFullRefund
                ? '&ge; 2 hrs away: 100% refund (' + previewRefund + ' cr)'
                : '&lt; 2 hrs away: 50% rounded down (' + previewRefund + ' cr)';

              actionArea =
                '<div class="session-actions">' +
                '<button type="button" class="btn btn-outline-danger btn-sm" data-cancel-session="' +
                escapeHtml(s.id) +
                '">Cancel Session</button>' +
                '<span class="refund-hint">' +
                policyText +
                '</span>' +
                '</div>';
            } else if (s.status === 'Completed') {
              if (s.rating === null || s.rating === undefined) {
                actionArea =
                  '<div class="session-actions">' +
                  '<div class="rating-box">' +
                  '<label class="control-label" for="rating-' +
                  escapeHtml(s.id) +
                  '">Rate</label>' +
                  '<select id="rating-' +
                  escapeHtml(s.id) +
                  '" class="select rating-select" data-rating-select="' +
                  escapeHtml(s.id) +
                  '">' +
                  '<option value="5">5 &mdash; Excellent</option>' +
                  '<option value="4">4 &mdash; Very Good</option>' +
                  '<option value="3">3 &mdash; Good</option>' +
                  '<option value="2">2 &mdash; Fair</option>' +
                  '<option value="1">1 &mdash; Needs Work</option>' +
                  '</select>' +
                  '<button type="button" class="btn btn-emerald btn-sm" data-rate-session="' +
                  escapeHtml(s.id) +
                  '">Submit Rating</button>' +
                  '</div>' +
                  '</div>';
              } else {
                actionArea =
                  '<div class="session-actions">' +
                  '<span class="rated-display">&#9733; Rated ' +
                  s.rating +
                  '/5</span>' +
                  '</div>';
              }
            } else {
              actionArea =
                '<div class="session-actions">' +
                '<span class="refund-hint">Slot reopened &middot; Cancelled</span>' +
                '</div>';
            }

            return (
              '<article class="card session-card">' +
              '<div class="session-main">' +
              '<div class="session-top-row">' +
              '<span class="booking-id-chip">' +
              escapeHtml(s.id) +
              '</span>' +
              '<span class="badge badge-' +
              escapeHtml(s.status) +
              '">' +
              escapeHtml(s.status) +
              '</span>' +
              '</div>' +
              '<h3 class="session-title">' +
              escapeHtml(s.skillTitle) +
              '</h3>' +
              '<div class="session-meta">' +
              '<span>Mentor: <strong>' +
              escapeHtml(s.mentorName) +
              '</strong></span>' +
              '<span>Time: <strong>' +
              escapeHtml(formatDateTime(s.startTime)) +
              '</strong></span>' +
              '<span>Duration: <strong>' +
              s.duration +
              ' min</strong></span>' +
              '<span>Credits: <strong class="mono">' +
              s.credits +
              ' cr</strong></span>' +
              '</div>' +
              '</div>' +
              actionArea +
              '</article>'
            );
          })
          .join('') +
        '</div>';
    }

    root.innerHTML =
      '<div class="section-header">' +
      '<div>' +
      '<h2 class="section-title">My Sessions &mdash; ' +
      escapeHtml(activeMember.name) +
      '</h2>' +
      '<p class="section-subtitle">Manage your booked sessions, cancellations, and post-session mentor ratings (max 3 active Booked sessions).</p>' +
      '</div>' +
      '</div>' +
      '<div class="filter-pills">' +
      pillsHtml +
      '</div>' +
      listHtml;

    root.querySelectorAll('[data-session-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.sessionsStatusFilter = btn.getAttribute('data-session-filter');
        renderView();
      });
    });

    root.querySelectorAll('[data-cancel-session]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sessionId = btn.getAttribute('data-cancel-session');
        var result = Service.cancelSession(
          appState,
          { sessionId: sessionId, actorId: activeMember.id },
          new Date()
        );
        if (!result.ok) {
          setAlert('error', result.error);
          return;
        }
        appState = result.state;
        setAlert(
          'success',
          'Cancelled ' +
            result.session.id +
            ' (' +
            result.policyLabel +
            '). Refunded ' +
            result.refundAmount +
            ' credits and reopened the slot.'
        );
        renderAll();
      });
    });

    root.querySelectorAll('[data-rate-session]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sessionId = btn.getAttribute('data-rate-session');
        var selectEl = document.querySelector('[data-rating-select="' + sessionId + '"]');
        var ratingVal = selectEl ? Number(selectEl.value) : 5;
        var result = Service.rateSession(
          appState,
          { sessionId: sessionId, learnerId: activeMember.id, rating: ratingVal },
          new Date()
        );
        if (!result.ok) {
          setAlert('error', result.error);
          return;
        }
        appState = result.state;
        var offerStats = Service.getOfferStats(result.offer, new Date());
        setAlert(
          'success',
          'Thank you! Submitted ' +
            ratingVal +
            '/5 rating for "' +
            result.offer.title +
            '". Updated average rating: ' +
            offerStats.avgRating.toFixed(1) +
            ' (' +
            offerStats.ratingCount +
            ' ratings).'
        );
        renderAll();
      });
    });

    var browseBtn = document.getElementById('sessionsBrowseBtn');
    if (browseBtn) {
      browseBtn.addEventListener('click', function () {
        setActiveTab('marketplace');
      });
    }
  }

  function renderMentorDeskView(root) {
    var now = new Date();
    var activeMember = Service.getActiveMember(appState);
    var mentorBookings = Service.getMentorBookings(appState, activeMember.id);
    var mentorOffers = Service.getMentorOffers(appState, activeMember.id);

    var categoryOpts = Seed.CATEGORIES.map(function (c) {
      var sel = uiState.mentorDraft.category === c ? ' selected' : '';
      return '<option value="' + escapeHtml(c) + '"' + sel + '>' + escapeHtml(c) + '</option>';
    }).join('');

    var levelOpts = Seed.LEVELS.map(function (l) {
      var sel = uiState.mentorDraft.level === l ? ' selected' : '';
      return '<option value="' + escapeHtml(l) + '"' + sel + '>' + escapeHtml(l) + '</option>';
    }).join('');

    var durationOpts = Seed.DURATIONS.map(function (d) {
      var sel = String(uiState.mentorDraft.duration) === String(d) ? ' selected' : '';
      return '<option value="' + d + '"' + sel + '>' + d + ' minutes</option>';
    }).join('');

    var costOpts = [1, 2, 3, 4, 5]
      .map(function (c) {
        var sel = String(uiState.mentorDraft.cost) === String(c) ? ' selected' : '';
        return '<option value="' + c + '"' + sel + '>' + c + (c === 1 ? ' credit' : ' credits') + '</option>';
      })
      .join('');

    var draftSlotsHtml = '';
    if (uiState.mentorDraft.slots.length === 0) {
      draftSlotsHtml =
        '<p class="section-subtitle" style="margin-top:0.45rem;">No slots added yet. Add at least one future time slot above.</p>';
    } else {
      draftSlotsHtml =
        '<div class="slot-chips">' +
        uiState.mentorDraft.slots
          .map(function (iso, idx) {
            return (
              '<span class="slot-chip">' +
              '<span>' +
              escapeHtml(formatDateTime(iso)) +
              '</span>' +
              '<button type="button" data-remove-draft-slot="' +
              idx +
              '" aria-label="Remove time slot">&times;</button>' +
              '</span>'
            );
          })
          .join('') +
        '</div>';
    }

    var bookingsHtml = '';
    if (mentorBookings.length === 0) {
      bookingsHtml =
        '<div class="empty-state">' +
        '<h3>No incoming learner bookings yet</h3>' +
        '<p>When peers book slots on ' +
        escapeHtml(activeMember.name) +
        '\'s offers, they will appear here sorted by start time.</p>' +
        '</div>';
    } else {
      bookingsHtml =
        '<div class="sessions-list">' +
        mentorBookings
          .map(function (s) {
            var started = now.getTime() >= new Date(s.startTime).getTime();
            var actionHtml = '';
            if (s.status === 'Booked') {
              actionHtml =
                '<div class="session-actions">' +
                '<button type="button" class="btn btn-emerald btn-sm" data-complete-session="' +
                escapeHtml(s.id) +
                '">Mark Completed</button>' +
                '<span class="refund-hint">' +
                (started
                  ? 'Session started &mdash; ready to complete (+' + s.credits + ' cr)'
                  : 'Scheduled in future &mdash; locked until start time') +
                '</span>' +
                '</div>';
            } else if (s.status === 'Completed') {
              actionHtml =
                '<div class="session-actions">' +
                '<span class="rated-display" style="background:var(--emerald-soft);border-color:var(--emerald-border);color:var(--emerald);">Earned +' +
                s.credits +
                ' cr</span>' +
                '</div>';
            } else {
              actionHtml =
                '<div class="session-actions">' +
                '<span class="refund-hint">Cancelled by learner</span>' +
                '</div>';
            }

            return (
              '<article class="card session-card">' +
              '<div class="session-main">' +
              '<div class="session-top-row">' +
              '<span class="booking-id-chip">' +
              escapeHtml(s.id) +
              '</span>' +
              '<span class="badge badge-' +
              escapeHtml(s.status) +
              '">' +
              escapeHtml(s.status) +
              '</span>' +
              '</div>' +
              '<h3 class="session-title">' +
              escapeHtml(s.skillTitle) +
              '</h3>' +
              '<div class="session-meta">' +
              '<span>Learner: <strong>' +
              escapeHtml(s.learnerName) +
              '</strong></span>' +
              '<span>Start: <strong>' +
              escapeHtml(formatDateTime(s.startTime)) +
              '</strong></span>' +
              '<span>Duration: <strong>' +
              s.duration +
              ' min</strong></span>' +
              '<span>Payout: <strong class="mono">+' +
              s.credits +
              ' cr</strong></span>' +
              '</div>' +
              '</div>' +
              actionHtml +
              '</article>'
            );
          })
          .join('') +
        '</div>';
    }

    var offersListHtml = mentorOffers
      .map(function (offer) {
        var st = Service.getOfferStats(offer, now);
        var ratingText = st.ratingCount > 0 ? st.avgRating.toFixed(1) + ' (' + st.ratingCount + ')' : 'New';
        return (
          '<tr>' +
          '<td><strong>' +
          escapeHtml(offer.title) +
          '</strong></td>' +
          '<td>' +
          escapeHtml(offer.category) +
          ' &middot; ' +
          escapeHtml(offer.level) +
          '</td>' +
          '<td class="mono">' +
          offer.duration +
          'm</td>' +
          '<td class="mono">' +
          offer.cost +
          ' cr</td>' +
          '<td class="mono">' +
          st.openSlots +
          ' open / ' +
          offer.slots.length +
          ' total</td>' +
          '<td>&#9733; ' +
          ratingText +
          '</td>' +
          '</tr>'
        );
      })
      .join('');

    root.innerHTML =
      '<div class="section-header">' +
      '<div>' +
      '<h2 class="section-title">Mentor Desk &mdash; ' +
      escapeHtml(activeMember.name) +
      '</h2>' +
      '<p class="section-subtitle">Publish new skill offers with future slots and mark started sessions as completed to earn credits.</p>' +
      '</div>' +
      '</div>' +
      '<div class="mentor-grid">' +
      '<section class="card panel-card">' +
      '<h3 class="panel-title">Create Skill Offer</h3>' +
      '<p class="panel-subtitle">All fields and at least one future time slot are strictly validated.</p>' +
      '<form id="createOfferForm" novalidate>' +
      '<div class="form-grid">' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="offerTitleInput">Skill Title</label>' +
      '<input id="offerTitleInput" class="input" type="text" placeholder="e.g. React Hooks &amp; State Patterns" value="' +
      escapeHtml(uiState.mentorDraft.title) +
      '" required />' +
      '</div>' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="offerDescInput">Short Description (optional)</label>' +
      '<textarea id="offerDescInput" class="textarea" placeholder="What will the learner walk away with?">' +
      escapeHtml(uiState.mentorDraft.description) +
      '</textarea>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="offerCategoryInput">Category</label>' +
      '<select id="offerCategoryInput" class="select">' +
      categoryOpts +
      '</select>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="offerLevelInput">Level</label>' +
      '<select id="offerLevelInput" class="select">' +
      levelOpts +
      '</select>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="offerDurationInput">Duration</label>' +
      '<select id="offerDurationInput" class="select">' +
      durationOpts +
      '</select>' +
      '</div>' +
      '<div class="field-group">' +
      '<label class="field-label" for="offerCostInput">Credit Cost (1&ndash;5)</label>' +
      '<select id="offerCostInput" class="select">' +
      costOpts +
      '</select>' +
      '</div>' +
      '<div class="field-group form-full">' +
      '<label class="field-label" for="slotDateTimeInput">Add Future Time Slot</label>' +
      '<div class="slot-builder-row">' +
      '<input id="slotDateTimeInput" class="input" type="datetime-local" value="' +
      escapeHtml(defaultFutureSlotInputValue()) +
      '" />' +
      '<button type="button" id="addDraftSlotBtn" class="btn btn-secondary" style="white-space:nowrap;">+ Add Slot</button>' +
      '</div>' +
      draftSlotsHtml +
      '</div>' +
      '<div class="form-full">' +
      '<button type="submit" class="btn btn-primary" style="width:100%;">Publish Skill Offer</button>' +
      '</div>' +
      '</div>' +
      '</form>' +
      '</section>' +
      '<section>' +
      '<h3 class="panel-title" style="margin-bottom:0.25rem;">Incoming Mentor Bookings (Sorted by Start Time)</h3>' +
      '<p class="panel-subtitle">Mark a Booked session as Completed only after its scheduled start time to receive credits.</p>' +
      bookingsHtml +
      '</section>' +
      '</div>' +
      '<section class="card panel-card">' +
      '<h3 class="panel-title">Your Published Offers (' +
      mentorOffers.length +
      ')</h3>' +
      '<p class="panel-subtitle">Overview of offers hosted by ' +
      escapeHtml(activeMember.name) +
      '.</p>' +
      (mentorOffers.length === 0
        ? '<p class="section-subtitle">No offers published yet.</p>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category &amp; Level</th><th>Duration</th><th>Cost</th><th>Slots</th><th>Rating</th></tr></thead><tbody>' +
          offersListHtml +
          '</tbody></table></div>') +
      '</section>';

    // Bind draft inputs so typing stays preserved across slot additions
    document.getElementById('offerTitleInput').addEventListener('input', function (e) {
      uiState.mentorDraft.title = e.target.value;
    });
    document.getElementById('offerDescInput').addEventListener('input', function (e) {
      uiState.mentorDraft.description = e.target.value;
    });
    document.getElementById('offerCategoryInput').addEventListener('change', function (e) {
      uiState.mentorDraft.category = e.target.value;
    });
    document.getElementById('offerLevelInput').addEventListener('change', function (e) {
      uiState.mentorDraft.level = e.target.value;
    });
    document.getElementById('offerDurationInput').addEventListener('change', function (e) {
      uiState.mentorDraft.duration = e.target.value;
    });
    document.getElementById('offerCostInput').addEventListener('change', function (e) {
      uiState.mentorDraft.cost = e.target.value;
    });

    document.getElementById('addDraftSlotBtn').addEventListener('click', function () {
      var input = document.getElementById('slotDateTimeInput');
      var raw = input ? input.value : '';
      if (!raw) {
        setAlert('error', 'Please pick a date and time before adding a slot.');
        return;
      }
      var parsed = new Date(raw);
      if (isNaN(parsed.getTime())) {
        setAlert('error', 'Invalid date/time entered for the slot.');
        return;
      }
      if (parsed.getTime() <= Date.now()) {
        setAlert('error', 'Offer time slots must be in the future.');
        return;
      }
      var iso = parsed.toISOString();
      if (uiState.mentorDraft.slots.indexOf(iso) !== -1) {
        setAlert('error', 'That time slot has already been added.');
        return;
      }
      uiState.mentorDraft.slots.push(iso);
      clearAlert();
      renderView();
    });

    root.querySelectorAll('[data-remove-draft-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-remove-draft-slot'));
        uiState.mentorDraft.slots.splice(idx, 1);
        renderView();
      });
    });

    document.getElementById('createOfferForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var result = Service.createOffer(
        appState,
        {
          mentorId: activeMember.id,
          title: uiState.mentorDraft.title,
          description: uiState.mentorDraft.description,
          category: uiState.mentorDraft.category,
          level: uiState.mentorDraft.level,
          duration: Number(uiState.mentorDraft.duration),
          cost: Number(uiState.mentorDraft.cost),
          slots: uiState.mentorDraft.slots.slice()
        },
        new Date()
      );
      if (!result.ok) {
        setAlert('error', result.error);
        return;
      }
      appState = result.state;
      uiState.mentorDraft.title = '';
      uiState.mentorDraft.description = '';
      uiState.mentorDraft.slots = [];
      setAlert(
        'success',
        'Published "' +
          result.offer.title +
          '" (' +
          result.offer.cost +
          ' credits, ' +
          result.offer.slots.length +
          ' future slot' +
          (result.offer.slots.length === 1 ? '' : 's') +
          ') to the Marketplace!'
      );
      renderAll();
    });

    root.querySelectorAll('[data-complete-session]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sessionId = btn.getAttribute('data-complete-session');
        var result = Service.completeSession(
          appState,
          { sessionId: sessionId, mentorId: activeMember.id },
          new Date()
        );
        if (!result.ok) {
          setAlert('error', result.error);
          return;
        }
        appState = result.state;
        setAlert(
          'success',
          'Marked ' +
            result.session.id +
            ' as Completed! Added +' +
            result.session.credits +
            ' credits (earning ' +
            result.ledgerEntry.id +
            ') to ' +
            activeMember.name +
            '\'s wallet.'
        );
        renderAll();
      });
    });
  }

  function openBookingModal(offerId) {
    var offer = appState.offers.find(function (o) {
      return o.id === offerId;
    });
    if (!offer) return;
    var stats = Service.getOfferStats(offer, new Date());
    uiState.modal = {
      isOpen: true,
      offerId: offerId,
      selectedSlotId: stats.openSlotList.length > 0 ? stats.openSlotList[0].id : (stats.allSlots[0] ? stats.allSlots[0].id : null),
      alert: null
    };
    renderBookingModal();
  }

  function closeBookingModal() {
    uiState.modal.isOpen = false;
    uiState.modal.offerId = null;
    uiState.modal.selectedSlotId = null;
    uiState.modal.alert = null;
    var modal = document.getElementById('bookingModal');
    if (modal) modal.hidden = true;
  }

  function renderBookingModal() {
    var modal = document.getElementById('bookingModal');
    if (!modal || !uiState.modal.isOpen) return;

    var offer = appState.offers.find(function (o) {
      return o.id === uiState.modal.offerId;
    });
    if (!offer) {
      closeBookingModal();
      return;
    }

    var now = new Date();
    var activeMember = Service.getActiveMember(appState);
    var balance = Service.getMemberBalance(appState, activeMember.id);
    var stats = Service.getOfferStats(offer, now);
    var isOwn = offer.mentorId === activeMember.id;

    document.getElementById('bookingModalCategory').textContent =
      offer.category + ' · ' + offer.level + ' · ' + offer.duration + ' min';
    document.getElementById('bookingModalTitle').textContent = offer.title;

    var modalAlertEl = document.getElementById('bookingModalAlert');
    if (uiState.modal.alert) {
      modalAlertEl.innerHTML =
        '<div class="alert alert-error" role="alert"><span>' +
        escapeHtml(uiState.modal.alert) +
        '</span></div>';
    } else if (isOwn) {
      modalAlertEl.innerHTML =
        '<div class="alert alert-info"><span>This is your own offer. Self-booking is blocked by SkillSwap rules.</span></div>';
    } else {
      modalAlertEl.innerHTML = '';
    }

    var slotsHtml = stats.allSlots
      .map(function (slot) {
        var slotPast = new Date(slot.startTime).getTime() <= now.getTime();
        var takenOrPast = slot.isBooked || slotPast;
        var selected = uiState.modal.selectedSlotId === slot.id;
        var statusTag = slot.isBooked
          ? '<span class="badge badge-full">Taken</span>'
          : slotPast
            ? '<span class="badge badge-level">Past</span>'
            : '<span class="badge badge-Completed">Open</span>';

        return (
          '<button type="button" class="slot-option' +
          (selected ? ' is-selected' : '') +
          (takenOrPast ? ' is-taken' : '') +
          '" data-pick-slot="' +
          escapeHtml(slot.id) +
          '">' +
          '<span><strong>' +
          escapeHtml(formatDateTime(slot.startTime)) +
          '</strong></span>' +
          statusTag +
          '</button>'
        );
      })
      .join('');

    var body = document.getElementById('bookingModalBody');
    body.innerHTML =
      '<div class="modal-summary">' +
      '<div><strong>Mentor:</strong> ' +
      escapeHtml(offer.mentorName) +
      '</div>' +
      '<div><strong>Session Cost:</strong> <span class="mono">' +
      offer.cost +
      ' credits</span> (Your balance: <span class="mono">' +
      balance +
      ' credits</span>)</div>' +
      '<div><strong>Description:</strong> ' +
      escapeHtml(offer.description) +
      '</div>' +
      '</div>' +
      '<div class="field-label">Choose a Time Slot</div>' +
      '<div class="slot-list">' +
      slotsHtml +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancel</button>' +
      '<button type="button" class="btn btn-primary" id="confirmBookingBtn">Confirm Booking (' +
      offer.cost +
      ' cr)</button>' +
      '</div>';

    modal.hidden = false;

    body.querySelectorAll('[data-pick-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        uiState.modal.selectedSlotId = btn.getAttribute('data-pick-slot');
        uiState.modal.alert = null;
        renderBookingModal();
      });
    });

    document.getElementById('cancelModalBtn').addEventListener('click', closeBookingModal);
    document.getElementById('confirmBookingBtn').addEventListener('click', function () {
      var result = Service.bookSession(
        appState,
        {
          offerId: offer.id,
          slotId: uiState.modal.selectedSlotId,
          learnerId: activeMember.id
        },
        new Date()
      );
      if (!result.ok) {
        uiState.modal.alert = result.error;
        renderBookingModal();
        return;
      }
      appState = result.state;
      closeBookingModal();
      setAlert(
        'success',
        'Booking confirmed! ID: ' +
          result.session.id +
          ' for "' +
          result.session.skillTitle +
          '" on ' +
          formatDateTime(result.session.startTime) +
          '. Deducted ' +
          result.session.credits +
          ' credits.'
      );
      renderAll();
    });
  }

  function renderView() {
    var root = document.getElementById('viewRoot');
    if (!root) return;

    if (uiState.activeTab === 'marketplace') {
      renderMarketplaceView(root);
    } else if (uiState.activeTab === 'wallet') {
      renderWalletView(root);
    } else if (uiState.activeTab === 'sessions') {
      renderSessionsView(root);
    } else if (uiState.activeTab === 'mentor') {
      renderMentorDeskView(root);
    }
  }

  function renderAll() {
    renderHeader();
    renderAlert();
    renderView();
    if (uiState.modal.isOpen) {
      renderBookingModal();
    }
  }

  function setActiveTab(tabName) {
    uiState.activeTab = tabName;
    clearAlert();
    renderAll();
  }

  function init() {
    appState = Service.loadState();

    document.getElementById('memberSwitcher').addEventListener('change', function (e) {
      var result = Service.switchMember(appState, e.target.value);
      if (result.ok) {
        appState = result.state;
        closeBookingModal();
        var member = Service.getActiveMember(appState);
        setAlert(
          'info',
          'Switched active demo member to ' +
            member.name +
            ' (' +
            Service.getMemberBalance(appState, member.id) +
            ' credits).'
        );
        renderAll();
      }
    });

    document.getElementById('resetDemoBtn').addEventListener('click', function () {
      appState = Service.resetDemoState();
      closeBookingModal();
      uiState.filters = { search: '', category: 'All', level: 'All', sortBy: 'rating-desc' };
      uiState.sessionsStatusFilter = 'All';
      uiState.mentorDraft = {
        title: '',
        description: '',
        category: Seed.CATEGORIES[0],
        level: Seed.LEVELS[0],
        duration: '60',
        cost: '3',
        slots: []
      };
      setAlert('success', 'Demo data has been reset to initial seed state.');
      renderAll();
    });

    document.querySelectorAll('#navTabs .nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveTab(btn.getAttribute('data-tab'));
      });
    });

    document.getElementById('closeModalBtn').addEventListener('click', closeBookingModal);
    document.getElementById('bookingModal').addEventListener('click', function (e) {
      if (e.target && e.target.id === 'bookingModal') {
        closeBookingModal();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && uiState.modal.isOpen) {
        closeBookingModal();
      }
    });

    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
