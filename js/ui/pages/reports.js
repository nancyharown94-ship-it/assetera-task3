/**
 * Reports: three short lists - what needs maintenance, what should be
 * replaced, and what maintenance has cost per asset.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var exports = ui.exports;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  function render(ctx) {
    var portfolio = ctx.portfolio();
    return duePanel(portfolio) + replacementPanel(ctx) + costPanel(ctx, portfolio);
  }

  function duePanel(portfolio) {
    var rows = portfolio.rows.filter(function (row) {
      return row.maintenance.overdue || row.maintenance.dueSoon;
    }).sort(function (left, right) {
      var a = left.maintenance.nextDueOn ? left.maintenance.nextDueOn.getTime() : Infinity;
      var b = right.maintenance.nextDueOn ? right.maintenance.nextDueOn.getTime() : Infinity;
      return a - b;
    });

    var body = rows.length > 0
      ? dom.rows(rows.map(function (row) {
        return dom.row({
          href: '#/assets/' + encodeURIComponent(row.asset.id),
          title: row.asset.name,
          chips: dom.maintenanceChip(row) + dom.dueChip(row.maintenance.daysUntilDue),
          meta: dom.escape(row.asset.location) + ' · الموعد ' +
            dom.date(row.maintenance.nextDueOn),
          value: dom.moneyValue(row.maintenance.totalCost),
          valueUnit: currency
        });
      }))
      : dom.empty('لا توجد أصول تحتاج صيانة حاليًا.');

    return dom.panel({
      title: 'تحتاج صيانة',
      meta: 'متأخرة أو مستحقة خلال 30 يومًا',
      action: '<button class="btn-text" type="button" data-action="export-csv" data-kind="maintenance">CSV</button>' +
        '<button class="btn-text is-quiet" type="button" data-action="print">طباعة</button>',
      body: body
    });
  }

  function replacementPanel(ctx) {
    var rows = exports.replacementRows(ctx);
    var body = rows.length > 0
      ? dom.rows(rows.map(function (row) {
        return dom.row({
          href: '#/assets/' + encodeURIComponent(row.asset.id),
          title: row.asset.name,
          chips: dom.replacementChip(row) +
            dom.chip('صيانة ' + dom.percent(row.repairRatio), 'warn') +
            (row.depreciation.lifeEnded ? dom.chip('انتهى العمر', 'muted') : ''),
          meta: dom.escape(row.asset.category) + ' · ' + dom.escape(row.asset.location),
          value: dom.moneyValue(row.depreciation.bookValue),
          valueUnit: currency
        });
      }))
      : dom.empty('لا توجد أصول مرشحة للاستبدال حاليًا.');

    return dom.panel({
      title: 'مرشحة للاستبدال',
      meta: 'قاعدة 50% على الصيانة التصحيحية أو نهاية العمر مع استمرار الإصلاح',
      action: '<button class="btn-text" type="button" data-action="export-csv" data-kind="replacements">CSV</button>',
      body: body
    });
  }

  function costPanel(ctx, portfolio) {
    var rows = exports.costRows(ctx);
    var total = rows.reduce(function (sum, item) {
      return sum + item.total;
    }, 0);

    var body = rows.length > 0
      ? dom.rows(rows.map(function (item) {
        return dom.row({
          href: '#/assets/' + encodeURIComponent(item.asset.id),
          title: item.asset.name,
          meta: dom.escape(item.visits) + ' زيارة · تصحيحية ' +
            dom.moneyText(item.corrective) + ' · ' + dom.percent(item.ratio) + ' من قيمة الأصل',
          value: dom.moneyValue(item.total),
          valueUnit: currency
        });
      }))
      : dom.empty('لا توجد تكاليف صيانة مسجلة.');

    return dom.panel({
      title: 'تكاليف الصيانة',
      meta: 'إجمالي المصروف لكل أصل',
      action: '<button class="btn-text" type="button" data-action="export-csv" data-kind="costs">CSV</button>',
      body: body,
      foot: rows.length > 0
        ? '<p class="panel-note" style="padding:0">الإجمالي ' + dom.moneyText(total) +
          ' · هذا العام ' + dom.moneyText(portfolio.maintenanceCostThisYear) + '</p>'
        : ''
    });
  }

  pages.reports = {
    key: 'reports',
    title: 'التقارير',
    meta: 'الصيانة والاستبدال والتكاليف',
    render: render
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
