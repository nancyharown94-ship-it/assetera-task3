/**
 * Asset registry screen: every asset as one line with its maintenance state
 * and its book value, plus a search box and two filters.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  var HEALTH_OPTIONS = [
    { value: '', label: 'كل الحالات' },
    { value: 'overdue', label: 'صيانة متأخرة' },
    { value: 'due-soon', label: 'صيانة قريبة' },
    { value: 'replacement', label: 'مرشح للاستبدال' },
    { value: 'ok', label: 'سليم' }
  ];

  /** Apply the toolbar filters to the portfolio rows. */
  function filterRows(rows, params) {
    var query = (params.get('q') || '').trim().toLowerCase();
    var category = params.get('category') || '';
    var health = params.get('health') || '';

    return rows.filter(function (row) {
      var asset = row.asset;

      if (category && asset.category !== category) {
        return false;
      }
      if (health === 'overdue' && !row.maintenance.overdue) {
        return false;
      }
      if (health === 'due-soon' && !row.maintenance.dueSoon) {
        return false;
      }
      if (health === 'replacement' && !row.needsReplacement) {
        return false;
      }
      if (health === 'ok' && (row.maintenance.overdue || row.maintenance.dueSoon || row.needsReplacement)) {
        return false;
      }
      if (query) {
        var haystack = [
          asset.name, asset.code, asset.id, asset.category,
          asset.department, asset.location, asset.custodian
        ].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  function categories(assets) {
    var seen = [];
    assets.forEach(function (asset) {
      if (seen.indexOf(asset.category) === -1) {
        seen.push(asset.category);
      }
    });
    return seen;
  }

  function optionsHtml(items, selected) {
    return items.map(function (item) {
      return '<option value="' + dom.escape(item.value) + '"' +
        (item.value === selected ? ' selected' : '') + '>' + dom.escape(item.label) + '</option>';
    }).join('');
  }

  function render(ctx) {
    var portfolio = ctx.portfolio();
    var params = ctx.params;
    var rows = filterRows(portfolio.rows, params);
    var categoryItems = categories(ctx.repo.assets()).map(function (name) {
      return { value: name, label: name };
    });

    var body = filtersHtml(params, categoryItems) +
      (rows.length > 0
        ? dom.rows(rows.map(assetRow))
        : dom.empty('لا توجد أصول تطابق البحث.'));

    return dom.panel({
      title: 'الأصول',
      meta: 'عرض ' + rows.length + ' من ' + portfolio.assetCount,
      body: body,
      foot: '<span class="panel-note" style="padding:0">إجمالي القيمة الدفترية ' +
        dom.moneyText(portfolio.totalBookValue) + '</span>'
    });
  }

  function filtersHtml(params, categoryItems) {
    return '<form class="filters" data-form="assets-filter">' +
      '<input class="input" type="search" name="q" value="' +
        dom.escape(params.get('q') || '') + '" placeholder="ابحث بالاسم أو الكود أو المسؤول">' +
      '<select class="select" name="category" aria-label="الفئة">' +
        optionsHtml([{ value: '', label: 'كل الفئات' }].concat(categoryItems), params.get('category') || '') +
      '</select>' +
      '<select class="select" name="health" aria-label="الحالة">' +
        optionsHtml(HEALTH_OPTIONS, params.get('health') || '') +
      '</select>' +
      '<button class="btn btn-sm" type="submit">تصفية</button>' +
      '<a class="btn-text is-quiet" href="#/assets">إلغاء</a>' +
      '<span class="spacer"></span>' +
      '<button class="btn-text" type="button" data-action="export-csv" data-kind="depreciation">تصدير CSV</button>' +
    '</form>';
  }

  function assetRow(row) {
    var asset = row.asset;

    return dom.row({
      href: '#/assets/' + encodeURIComponent(asset.id),
      title: asset.name,
      chips: dom.maintenanceChip(row) + (row.needsReplacement ? dom.replacementChip(row) : ''),
      meta: dom.escape(asset.code) + ' · ' + dom.escape(asset.category) + ' · ' +
        dom.escape(asset.location),
      value: dom.moneyValue(row.depreciation.bookValue),
      valueUnit: currency
    });
  }

  function bind(root, ctx) {
    var form = root.querySelector('[data-form="assets-filter"]');
    if (!form) {
      return;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var params = new URLSearchParams();
      var query = form.elements.q.value.trim();
      var category = form.elements.category.value;
      var health = form.elements.health.value;
      if (query) {
        params.set('q', query);
      }
      if (category) {
        params.set('category', category);
      }
      if (health) {
        params.set('health', health);
      }
      var suffix = params.toString();
      ctx.navigate('#/assets' + (suffix ? '?' + suffix : ''));
    });
  }

  pages.assets = {
    key: 'assets',
    title: 'سجل الأصول',
    meta: 'كل أصل بحالته التشغيلية وقيمته الدفترية',
    render: render,
    bind: bind
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
