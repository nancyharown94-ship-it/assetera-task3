/**
 * Application entry point: routing, the shared context every screen receives,
 * and the few actions that belong to the frame (reset, exports, print).
 */
(function (AssetEra) {
  'use strict';

  var domain = AssetEra.domain;
  var data = AssetEra.data;
  var ui = AssetEra.ui;
  var pages = ui.pages;

  var root = document.getElementById('root');
  var toastArea = document.getElementById('toasts');
  var repo = data.repository;

  /** Every address the app understands. Order matters only for readability. */
  var ROUTES = [
    { pattern: /^\/dashboard$/, page: 'dashboard' },
    { pattern: /^\/assets$/, page: 'assets' },
    { pattern: /^\/assets\/([^/]+)$/, page: 'assetDetail', id: 1 },
    { pattern: /^\/maintenance$/, page: 'maintenance' },
    { pattern: /^\/maintenance\/new$/, page: 'maintenanceForm', action: 'create' },
    { pattern: /^\/maintenance\/(\d+)\/edit$/, page: 'maintenanceForm', action: 'edit', id: 1 },
    { pattern: /^\/maintenance\/(\d+)\/complete$/, page: 'maintenanceComplete', id: 1 },
    { pattern: /^\/accounting$/, page: 'accounting' },
    { pattern: /^\/reports$/, page: 'reports' }
  ];

  /** Read the current address: "#/assets?q=laptop" -> page, id and params. */
  function parseHash() {
    var raw = window.location.hash.replace(/^#/, '') || '/dashboard';
    var split = raw.split('?');
    var path = split[0] || '/dashboard';
    var params = new URLSearchParams(split[1] || '');

    for (var index = 0; index < ROUTES.length; index += 1) {
      var route = ROUTES[index];
      var match = path.match(route.pattern);
      if (match) {
        return {
          page: route.page,
          action: route.action || '',
          id: route.id ? decodeURIComponent(match[route.id]) : '',
          params: params
        };
      }
    }

    return { page: 'dashboard', action: '', id: '', params: params, unknown: true };
  }

  /** Everything a screen needs: data, the reference date, navigation, toasts. */
  function context(route) {
    var asOf = domain.dates.today();
    var cachedPortfolio = null;

    return {
      route: route,
      params: route.params,
      repo: repo,
      asOf: asOf,
      portfolio: function () {
        if (!cachedPortfolio) {
          cachedPortfolio = domain.health.portfolio(repo.assets(), repo.records(), asOf);
        }
        return cachedPortfolio;
      },
      navigate: function (hash) {
        window.location.hash = hash;
      },
      toast: toast
    };
  }

  /** Draw the current screen inside the frame. */
  function render() {
    var route = parseHash();
    var page = pages[route.page] || pages.dashboard;
    var ctx = context(route);
    var title = page.titleFor ? page.titleFor(ctx) : page.title;
    var meta = page.metaFor ? page.metaFor(ctx) : page.meta;

    root.innerHTML = ui.layout.shell({
      page: page.key,
      title: title,
      meta: meta,
      content: page.render(ctx)
    });

    if (!data.storage.isAvailable()) {
      root.querySelector('#view').insertAdjacentHTML('afterbegin', ui.layout.storageWarning());
    }

    if (page.bind) {
      page.bind(root, ctx);
    }

    window.scrollTo(0, 0);
  }

  /** Short message in the corner after a change. */
  function toast(message, tone) {
    var node = document.createElement('div');
    node.className = 'toast toast-' + (tone || 'success');
    node.textContent = message;
    toastArea.appendChild(node);

    window.setTimeout(function () {
      node.classList.add('is-leaving');
      window.setTimeout(function () {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      }, 300);
    }, 2600);
  }

  /** Actions offered by the frame and by buttons inside the screens. */
  function handleAction(node) {
    var action = node.getAttribute('data-action');
    var ctx = context(parseHash());

    if (action === 'reset-data') {
      if (window.confirm('إعادة البيانات التجريبية إلى حالتها الأصلية؟')) {
        repo.reset();
        toast('تمت إعادة البيانات التجريبية إلى حالتها الأصلية.', 'success');
        render();
      }
      return;
    }

    if (action === 'export-backup') {
      ui.dom.download('assetera-backup.json', repo.backupJson(), 'application/json;charset=utf-8');
      toast('تم تنزيل نسخة البيانات.', 'success');
      return;
    }

    if (action === 'export-csv') {
      var file = ui.exports.build(node.getAttribute('data-kind'), ctx);
      ui.dom.downloadCsv(file.filename, file.headers, file.rows);
      toast('تم تصدير ' + file.filename + '.', 'success');
      return;
    }

    if (action === 'delete-record') {
      var record = repo.record(node.getAttribute('data-id'));
      if (!record) {
        return;
      }
      if (window.confirm('حذف سجل الصيانة ' + repo.recordCode(record) + '؟')) {
        repo.deleteRecord(record.id);
        toast('تم حذف سجل الصيانة.', 'success');
        render();
      }
      return;
    }

    if (action === 'print') {
      window.print();
    }
  }

  /** Open the screen behind a clickable row. */
  function followRow(node) {
    var href = node.getAttribute('data-href');
    if (href) {
      window.location.hash = href;
    }
  }

  root.addEventListener('click', function (event) {
    var actionNode = event.target.closest('[data-action]');
    if (actionNode) {
      handleAction(actionNode);
      return;
    }

    var row = event.target.closest('[data-href]');
    if (row && !event.target.closest('a, button')) {
      followRow(row);
    }
  });

  root.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    var row = event.target.closest('[data-href]');
    if (row && event.target === row) {
      event.preventDefault();
      followRow(row);
    }
  });

  window.addEventListener('hashchange', render);

  if (!window.location.hash) {
    window.location.hash = '#/dashboard';
  } else {
    render();
  }

  AssetEra.app = { render: render, parseHash: parseHash };
}(window.AssetEra = window.AssetEra || {}));
