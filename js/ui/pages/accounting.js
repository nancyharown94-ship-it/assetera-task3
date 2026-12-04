/**
 * Accounting screen: the depreciation table of the whole portfolio, straight
 * line, with the yearly charge, the accumulated depreciation and the book
 * value. This is the one dense screen, because it is a ledger.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  function render(ctx) {
    var portfolio = ctx.portfolio();
    var ratio = portfolio.totalCost ? portfolio.totalAccumulated / portfolio.totalCost : 0;

    return dom.kpis([
      dom.kpi({
        label: 'تكلفة الأصول',
        value: dom.moneyValue(portfolio.totalCost),
        unit: currency,
        foot: portfolio.assetCount + ' أصل'
      }),
      dom.kpi({
        label: 'الإهلاك المتراكم',
        value: dom.moneyValue(portfolio.totalAccumulated),
        unit: currency,
        foot: dom.percent(ratio) + ' من التكلفة'
      }),
      dom.kpi({
        label: 'القيمة الدفترية',
        value: dom.moneyValue(portfolio.totalBookValue),
        unit: currency,
        foot: 'صافي القيمة الحالية'
      }),
      dom.kpi({
        label: 'القسط السنوي',
        value: dom.moneyValue(portfolio.totalAnnual),
        unit: currency,
        foot: 'إجمالي قسط السنة'
      })
    ]) + ledgerPanel(portfolio) + noteHtml();
  }

  function ledgerPanel(portfolio) {
    var rows = portfolio.rows.map(function (row) {
      var dep = row.depreciation;

      return [
        { html: '<span class="name">' + dom.escape(row.asset.name) + '</span>' +
            '<span class="code">' + dom.escape(row.asset.code) + '</span>' },
        { html: dom.date(row.asset.purchaseDate) },
        { html: dom.moneyValue(dep.cost), num: true },
        { html: dom.moneyValue(dep.salvageValue), num: true },
        { html: dom.escape(row.asset.usefulLifeYears), num: true },
        { html: dom.moneyValue(dep.annualAmount), num: true },
        { html: dom.moneyValue(dep.accumulated), num: true },
        { html: dom.moneyValue(dep.bookValue), num: true },
        { html: dep.lifeEnded ? dom.chip('انتهى', 'danger')
            : dom.escape(dep.remainingLifeMonths), num: !dep.lifeEnded }
      ];
    });

    var foot = [
      { html: 'الإجمالي', colspan: 2 },
      { html: dom.moneyValue(portfolio.totalCost), num: true },
      { html: dom.moneyValue(portfolio.totalSalvage), num: true },
      { html: '' },
      { html: dom.moneyValue(portfolio.totalAnnual), num: true },
      { html: dom.moneyValue(portfolio.totalAccumulated), num: true },
      { html: dom.moneyValue(portfolio.totalBookValue), num: true },
      { html: '' }
    ];

    return dom.panel({
      title: 'جدول الإهلاك',
      meta: 'القسط الثابت حتى ' + dom.date(portfolio.asOf) + ' · القيم بالجنيه المصري',
      action: '<button class="btn-text" type="button" data-action="export-csv" data-kind="depreciation">CSV</button>' +
        '<button class="btn-text is-quiet" type="button" data-action="print">طباعة</button>',
      body: dom.ledger([
        { label: 'الأصل' },
        { label: 'الشراء' },
        { label: 'التكلفة', num: true },
        { label: 'التخريدية', num: true },
        { label: 'العمر', num: true },
        { label: 'القسط السنوي', num: true },
        { label: 'المتراكم', num: true },
        { label: 'الدفترية', num: true },
        { label: 'المتبقي', num: true }
      ], rows, foot),
      foot: '<p class="panel-note" style="padding:0">المتبقي: عدد الأشهر حتى نهاية العمر الافتراضي.</p>'
    });
  }

  function noteHtml() {
    return dom.notice('<strong>طريقة الحساب</strong>' +
      '<span>القسط السنوي = (التكلفة − القيمة التخريدية) ÷ العمر الافتراضي بالسنوات، ' +
      'ويُحمَّل شهريًا. يتوقف الإهلاك عند القيمة التخريدية، فلا تقل القيمة الدفترية عنها.</span>');
  }

  pages.accounting = {
    key: 'accounting',
    title: 'الإهلاك',
    meta: 'القسط الثابت والقيمة الدفترية لكل أصل',
    render: render
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
