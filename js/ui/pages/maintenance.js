/**
 * Maintenance log: every visit as one timeline entry, with a search box, two
 * filters, and the actions that change a visit.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var maintenanceView = ui.maintenanceView;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  /** Records joined with their asset, newest first, with the filters applied. */
  function filterRecords(ctx) {
    var params = ctx.params;
    var query = (params.get('q') || '').trim().toLowerCase();
    var type = params.get('type') || '';
    var status = params.get('status') || '';
    var assets = {};
    ctx.repo.assets().forEach(function (asset) {
      assets[asset.id] = asset;
    });

    return ctx.repo.records().filter(function (record) {
      if (type && record.type !== type) {
        return false;
      }
      if (status && record.status !== status) {
        return false;
      }
      if (query) {
        var asset = assets[record.assetId];
        var haystack = [
          record.description, record.technician, record.vendor,
          ctx.repo.recordCode(record), asset ? asset.name : '', asset ? asset.code : ''
        ].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    }).sort(function (left, right) {
      if (left.performedOn === right.performedOn) {
        return right.id - left.id;
      }
      return left.performedOn < right.performedOn ? 1 : -1;
    }).map(function (record) {
      return { record: record, asset: assets[record.assetId] };
    }).filter(function (item) {
      return Boolean(item.asset);
    });
  }

  function render(ctx) {
    var portfolio = ctx.portfolio();
    var items = filterRecords(ctx);
    var params = ctx.params;

    var body = filtersHtml(params) +
      (items.length > 0
        ? dom.timeline(items.map(function (item) {
          return maintenanceView.entry(item.record, item.asset);
        }))
        : dom.empty('لا توجد سجلات صيانة تطابق البحث.'));

    return dom.kpis([
      dom.kpi({
        label: 'صيانة متأخرة',
        value: dom.escape(portfolio.overdueCount),
        foot: 'تجاوزت موعدها'
      }),
      dom.kpi({
        label: 'صيانة قريبة',
        value: dom.escape(portfolio.dueSoonCount),
        foot: 'خلال 30 يومًا'
      }),
      dom.kpi({
        label: 'تكلفة هذا العام',
        value: dom.moneyValue(portfolio.maintenanceCostThisYear),
        unit: currency,
        foot: 'الإجمالي ' + dom.moneyText(portfolio.maintenanceCost)
      })
    ]) + dom.panel({
      title: 'سجل الصيانة',
      meta: items.length + ' عملية',
      action: '<a class="btn btn-sm" href="#/maintenance/new">تسجيل صيانة</a>',
      body: body
    });
  }

  function filtersHtml(params) {
    return '<form class="filters" data-form="maintenance-filter">' +
      '<input class="input" type="search" name="q" value="' +
        dom.escape(params.get('q') || '') + '" placeholder="ابحث بالوصف أو الفني أو الأصل">' +
      '<select class="select" name="type" aria-label="النوع">' +
        selectOptions(domain.maintenanceForm.TYPES, 'كل الأنواع', params.get('type') || '') + '</select>' +
      '<select class="select" name="status" aria-label="الحالة">' +
        selectOptions(domain.maintenanceForm.STATUSES, 'كل الحالات', params.get('status') || '') + '</select>' +
      '<button class="btn btn-sm" type="submit">تصفية</button>' +
      '<a class="btn-text is-quiet" href="#/maintenance">إلغاء</a>' +
      '<span class="spacer"></span>' +
      '<button class="btn-text" type="button" data-action="export-csv" data-kind="maintenance">تصدير CSV</button>' +
    '</form>';
  }

  function selectOptions(options, firstLabel, selected) {
    var html = '<option value="">' + dom.escape(firstLabel) + '</option>';
    Object.keys(options).forEach(function (key) {
      html += '<option value="' + dom.escape(key) + '"' + (key === selected ? ' selected' : '') + '>' +
        dom.escape(options[key]) + '</option>';
    });
    return html;
  }

  function bind(root, ctx) {
    var form = root.querySelector('[data-form="maintenance-filter"]');
    if (!form) {
      return;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var params = new URLSearchParams();
      var query = form.elements.q.value.trim();
      if (query) {
        params.set('q', query);
      }
      if (form.elements.type.value) {
        params.set('type', form.elements.type.value);
      }
      if (form.elements.status.value) {
        params.set('status', form.elements.status.value);
      }
      var suffix = params.toString();
      ctx.navigate('#/maintenance' + (suffix ? '?' + suffix : ''));
    });
  }

  pages.maintenance = {
    key: 'maintenance',
    title: 'سجل الصيانة',
    meta: 'العمليات المسجلة والمواعيد القادمة',
    render: render,
    bind: bind
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
