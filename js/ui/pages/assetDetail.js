/**
 * One asset's file: the headline numbers, the registry data, the replacement
 * decision, the maintenance history and the yearly depreciation schedule.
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

  function render(ctx) {
    var asset = ctx.repo.asset(ctx.route.id);
    if (!asset) {
      return '<a class="back-link" href="#/assets">رجوع إلى سجل الأصول</a>' +
        dom.panel({ title: 'ملف الأصل', body: dom.empty('الأصل غير موجود.') });
    }

    var row = domain.health.rowFor(ctx.portfolio().rows, asset.id);
    var records = ctx.repo.recordsForAsset(asset.id);

    return '<a class="back-link" href="#/assets">رجوع إلى سجل الأصول</a>' +
      hero(asset, row) +
      registryPanel(asset) +
      replacementPanel(row) +
      historyPanel(records, asset) +
      schedulePanel(asset);
  }

  function hero(asset, row) {
    var dep = row.depreciation;
    var tone = dep.depreciatedRatio > 0.75 ? 'warn' : '';

    return '<section class="panel"><div class="hero">' +
      '<div class="hero-top">' +
        '<div>' +
          '<h2 class="hero-title">' + dom.escape(asset.name) + '</h2>' +
          '<p class="hero-meta">' + dom.escape(asset.code) + ' · ' +
            dom.escape(asset.category) + ' · ' + dom.escape(asset.location) + '</p>' +
          '<div class="hero-chips">' + dom.maintenanceChip(row) +
            (row.needsReplacement ? dom.replacementChip(row) : dom.chip('لا يستوفي شروط الاستبدال', 'ok')) +
          '</div>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<a class="btn" href="#/maintenance/new?asset=' + encodeURIComponent(asset.id) + '">تسجيل صيانة</a>' +
        '</div>' +
      '</div>' +
      dom.facts([
        dom.fact({ label: 'القيمة الدفترية', value: dom.moneyValue(dep.bookValue), unit: currency }),
        dom.fact({ label: 'الإهلاك المتراكم', value: dom.moneyValue(dep.accumulated), unit: currency }),
        dom.fact({ label: 'القسط السنوي', value: dom.moneyValue(dep.annualAmount), unit: currency })
      ]) +
      '<div class="bar-block">' + dom.bar(dep.depreciatedRatio, tone) +
        '<div class="bar-caption">' +
          '<span>استُهلك ' + dom.percent(dep.depreciatedRatio) + ' من القيمة القابلة للإهلاك</span>' +
          '<span>' + (dep.lifeEnded ? 'انتهى العمر الافتراضي'
            : 'العمر المتبقي ' + dom.escape(dep.remainingLifeMonths) + ' شهرًا') + '</span>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function registryPanel(asset) {
    return dom.panel({
      title: 'بيانات الأصل',
      meta: 'من سجل الأصول (المهمة 1 و2)',
      body: '<div class="panel-body">' + dom.facts([
        dom.fact({ label: 'الإدارة', value: dom.escape(asset.department) }),
        dom.fact({ label: 'الموقع', value: dom.escape(asset.location) }),
        dom.fact({ label: 'الموظف المسؤول', value: dom.escape(asset.custodian) }),
        dom.fact({ label: 'تاريخ الشراء', value: dom.date(asset.purchaseDate) }),
        dom.fact({ label: 'التكلفة', value: dom.moneyValue(asset.cost), unit: currency }),
        dom.fact({ label: 'القيمة التخريدية', value: dom.moneyValue(asset.salvageValue), unit: currency }),
        dom.fact({ label: 'العمر الافتراضي', value: dom.escape(asset.usefulLifeYears) + ' سنوات' }),
        dom.fact({ label: 'حالة الأصل',
          value: dom.escape(domain.maintenanceForm.ASSET_STATUSES[asset.status] || asset.status) })
      ], { four: true }) + '</div>'
    });
  }

  function replacementPanel(row) {
    var body = '<div class="panel-body">';

    if (row.needsReplacement) {
      body += '<ul class="reasons">' + row.replacementReasons.map(function (reason) {
        return '<li>' + dom.escape(reason) + '</li>';
      }).join('') + '</ul>';
    } else {
      body += '<p class="panel-meta" style="padding:0">لا يستوفي شروط الاستبدال: ' +
        'تكلفة الإصلاح أقل من نصف قيمة الأصل، والعمر الافتراضي لم ينتهِ.</p>';
    }

    body += '<div class="bar-block">' + dom.facts([
      dom.fact({
        label: 'صيانة تصحيحية في 12 شهرًا',
        value: dom.moneyValue(row.repairs.cost),
        unit: currency,
        foot: row.repairs.count + ' زيارة'
      }),
      dom.fact({
        label: 'نسبتها من قيمة الأصل',
        value: dom.percent(row.repairRatio),
        foot: 'الحد 50% · أكبر إصلاح ' + dom.percent(row.singleRepairRatio)
      })
    ], { two: true }) + '</div>';

    body += '</div>';

    return dom.panel({
      title: 'قرار الاستبدال',
      meta: 'قاعدة 50% على الصيانة التصحيحية',
      body: body
    });
  }

  function historyPanel(records, asset) {
    var body = records.length > 0
      ? dom.timeline(records.map(function (record) {
        return maintenanceView.entry(record);
      }))
      : dom.empty('لا توجد عمليات صيانة مسجلة لهذا الأصل.');

    return dom.panel({
      title: 'سجل الصيانة',
      meta: records.length + ' عملية',
      action: '<a class="btn-text" href="#/maintenance/new?asset=' +
        encodeURIComponent(asset.id) + '">إضافة عملية</a>',
      body: body
    });
  }

  function schedulePanel(asset) {
    var schedule = domain.depreciation.buildSchedule(asset);
    if (schedule.length === 0) {
      return dom.panel({
        title: 'جدول الإهلاك',
        body: dom.empty('لا يوجد جدول إهلاك لهذا الأصل.')
      });
    }

    var rows = schedule.map(function (item) {
      return [
        { html: dom.escape(item.year) },
        { html: dom.moneyValue(item.openingValue), num: true },
        { html: dom.moneyValue(item.depreciation), num: true },
        { html: dom.moneyValue(item.accumulated), num: true },
        { html: dom.moneyValue(item.closingValue), num: true }
      ];
    });

    return dom.panel({
      title: 'جدول الإهلاك',
      meta: 'القسط الثابت سنة بسنة · بالجنيه المصري',
      body: dom.ledger([
        { label: 'السنة' },
        { label: 'قيمة أول المدة', num: true },
        { label: 'قسط السنة', num: true },
        { label: 'متراكم', num: true },
        { label: 'قيمة آخر المدة', num: true }
      ], rows)
    });
  }

  pages.assetDetail = {
    key: 'assets',
    title: 'ملف الأصل',
    meta: 'الصيانة والإهلاك المحاسبي للأصل',
    render: render
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
