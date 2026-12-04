/**
 * Dashboard: four numbers, the assets that need attention, the next visits and
 * the depreciation position. Nothing else, so the page stays readable.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  var ATTENTION_LIMIT = 6;
  var VISIT_LIMIT = 5;

  function render(ctx) {
    var portfolio = ctx.portfolio();
    var visits = domain.maintenanceRules.upcomingVisits(
      ctx.repo.assets(), ctx.repo.records(), ctx.asOf);

    return keyNumbers(portfolio) +
      attentionPanel(portfolio) +
      '<div class="duo">' + visitsPanel(visits) + depreciationPanel(portfolio) + '</div>' +
      noteHtml();
  }

  function keyNumbers(portfolio) {
    return dom.kpis([
      dom.kpi({
        label: 'الأصول المسجلة',
        value: dom.escape(portfolio.assetCount),
        foot: 'بتكلفة ' + dom.moneyText(portfolio.totalCost)
      }),
      dom.kpi({
        label: 'القيمة الدفترية',
        value: dom.moneyValue(portfolio.totalBookValue),
        unit: currency,
        foot: 'إهلاك متراكم ' + dom.moneyText(portfolio.totalAccumulated)
      }),
      dom.kpi({
        label: 'تحتاج انتباهك',
        value: dom.escape(portfolio.overdueCount + portfolio.dueSoonCount),
        foot: portfolio.overdueCount + ' متأخرة · ' + portfolio.dueSoonCount + ' خلال 30 يومًا'
      }),
      dom.kpi({
        label: 'مرشحة للاستبدال',
        value: dom.escape(portfolio.replacementCount),
        foot: 'حسب قاعدة 50% أو نهاية العمر'
      })
    ]);
  }

  function attentionPanel(portfolio) {
    var rows = portfolio.attentionRows.slice(0, ATTENTION_LIMIT);
    var body = rows.length > 0
      ? dom.rows(rows.map(attentionRow))
      : dom.empty('كل الأصول في حالة جيدة.');

    return dom.panel({
      title: 'يحتاج انتباهك',
      meta: portfolio.attentionRows.length + ' أصل يحتاج متابعة',
      action: '<a class="btn-text" href="#/reports">كل التقارير</a>',
      body: body
    });
  }

  function attentionRow(row) {
    var due = row.maintenance.nextDueOn
      ? ' · الموعد ' + dom.date(row.maintenance.nextDueOn)
      : '';

    return dom.row({
      href: '#/assets/' + encodeURIComponent(row.asset.id),
      title: row.asset.name,
      chips: dom.maintenanceChip(row) + (row.needsReplacement ? dom.replacementChip(row) : ''),
      meta: dom.escape(row.asset.code) + ' · ' + dom.escape(row.asset.location) + due,
      value: dom.moneyValue(row.depreciation.bookValue),
      valueUnit: currency
    });
  }

  function visitsPanel(visits) {
    var shown = visits.slice(0, VISIT_LIMIT);
    var body = shown.length > 0
      ? dom.rows(shown.map(function (visit) {
        return dom.row({
          href: '#/maintenance',
          title: visit.asset.name,
          chips: dom.dueChip(visit.daysUntil),
          meta: dom.escape(visit.asset.code) + ' · ' +
            dom.escape(domain.maintenanceForm.TYPES[visit.record.type] || visit.record.type)
        });
      }))
      : dom.empty('لا توجد زيارات مجدولة.');

    return dom.panel({
      title: 'زيارات قادمة',
      meta: visits.length > 0 ? visits.length + ' زيارة في الخطة' : 'خطة الصيانة',
      body: body
    });
  }

  function depreciationPanel(portfolio) {
    var ratio = portfolio.totalCost ? portfolio.totalAccumulated / portfolio.totalCost : 0;

    var body = '<div class="panel-body">' +
      dom.facts([
        dom.fact({
          label: 'التكلفة',
          value: dom.moneyValue(portfolio.totalCost),
          unit: currency
        }),
        dom.fact({
          label: 'الإهلاك المتراكم',
          value: dom.moneyValue(portfolio.totalAccumulated),
          unit: currency
        }),
        dom.fact({
          label: 'القسط السنوي',
          value: dom.moneyValue(portfolio.totalAnnual),
          unit: currency
        })
      ]) +
      '<div class="bar-block">' + dom.bar(ratio) +
        '<div class="bar-caption">' +
          '<span>نسبة الإهلاك ' + dom.percent(ratio) + '</span>' +
          '<span>' + dom.escape(portfolio.fullyDepreciatedCount) + ' أصول مكتملة</span>' +
        '</div>' +
      '</div>' +
    '</div>';

    return dom.panel({
      title: 'الإهلاك',
      meta: 'القسط الثابت حتى ' + dom.date(portfolio.asOf),
      action: '<a class="btn-text" href="#/accounting">الجدول</a>',
      body: body
    });
  }

  function noteHtml() {
    return dom.notice('<strong>ملاحظة</strong>' +
      '<span>بيانات الأصول تأتي من سجل الأصول (المهمة 1 و2)؛ ' +
      'هذا النظام يتابع الصيانة والإهلاك فقط.</span>');
  }

  pages.dashboard = {
    key: 'dashboard',
    title: 'لوحة التحكم',
    meta: 'نظرة سريعة على الأصول والصيانة والإهلاك',
    render: render
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
