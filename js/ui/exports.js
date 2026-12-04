/**
 * CSV and JSON exports.
 *
 * The columns match the Python version one for one, so a file downloaded from
 * this page and one from the Flask version open the same way in Excel.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};

(function (ui) {
  'use strict';

  var domain = window.AssetEra.domain;
  var formatting = domain.formatting;

  /** Build one export by kind: depreciation, maintenance, replacements, costs. */
  function build(kind, ctx) {
    if (kind === 'maintenance') {
      return maintenance(ctx);
    }
    if (kind === 'replacements') {
      return replacements(ctx);
    }
    if (kind === 'costs') {
      return costs(ctx);
    }
    return depreciation(ctx);
  }

  function depreciation(ctx) {
    var rows = ctx.portfolio().rows.map(function (row) {
      var dep = row.depreciation;
      return [
        row.asset.code,
        row.asset.name,
        row.asset.category,
        formatting.formatDate(row.asset.purchaseDate),
        round2(dep.cost),
        round2(dep.salvageValue),
        Math.round(dep.lifeMonths / 12),
        round2(dep.annualAmount),
        round2(dep.accumulated),
        round2(dep.bookValue),
        dep.remainingLifeMonths
      ];
    });

    return {
      filename: 'depreciation.csv',
      headers: ['الكود', 'الأصل', 'الفئة', 'تاريخ الشراء', 'التكلفة', 'القيمة التخريدية',
        'العمر الافتراضي (سنوات)', 'الإهلاك السنوي', 'الإهلاك المتراكم',
        'القيمة الدفترية', 'العمر المتبقي (شهر)'],
      rows: rows
    };
  }

  function maintenance(ctx) {
    var types = domain.maintenanceForm.TYPES;
    var statuses = domain.maintenanceForm.STATUSES;
    var assets = {};
    ctx.repo.assets().forEach(function (asset) {
      assets[asset.id] = asset;
    });

    var rows = ctx.repo.records().map(function (record) {
      var asset = assets[record.assetId];
      return [
        ctx.repo.recordCode(record),
        asset ? asset.code : record.assetId,
        asset ? asset.name : '',
        types[record.type] || record.type,
        statuses[record.status] || record.status,
        formatting.formatDate(record.performedOn),
        formatting.formatDate(record.nextDueOn),
        record.technician,
        record.vendor,
        record.description,
        round2(record.cost),
        record.downtimeHours
      ];
    });

    return {
      filename: 'maintenance.csv',
      headers: ['المرجع', 'كود الأصل', 'الأصل', 'النوع', 'الحالة', 'التاريخ',
        'الصيانة القادمة', 'الفني', 'المورد', 'الوصف', 'التكلفة', 'ساعات التوقف'],
      rows: rows
    };
  }

  function replacements(ctx) {
    var rows = replacementRows(ctx).map(function (row) {
      return [
        row.asset.code,
        row.asset.name,
        row.asset.category,
        round2(row.depreciation.cost),
        round2(row.depreciation.bookValue),
        Math.round(row.repairRatio * 100),
        row.replacementReasons.join(' / ')
      ];
    });

    return {
      filename: 'replacements.csv',
      headers: ['كود الأصل', 'الأصل', 'الفئة', 'التكلفة', 'القيمة الدفترية',
        'نسبة الصيانة التصحيحية %', 'أسباب الاستبدال'],
      rows: rows
    };
  }

  function costs(ctx) {
    var rows = costRows(ctx).map(function (item) {
      return [
        item.asset.code,
        item.asset.name,
        item.visits,
        round2(item.total),
        round2(item.corrective),
        round2(item.preventive),
        Math.round(item.ratio * 100),
        formatting.formatDate(item.lastCompletedOn)
      ];
    });

    return {
      filename: 'maintenance-costs.csv',
      headers: ['كود الأصل', 'الأصل', 'عدد الزيارات', 'إجمالي التكلفة',
        'تكلفة تصحيحية', 'تكلفة وقائية', 'نسبة من قيمة الأصل %', 'آخر صيانة'],
      rows: rows
    };
  }

  /** Two decimals, so a CSV cell matches the figure on the screen. */
  function round2(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  /** Assets flagged by the replacement policy, cheapest book value first. */
  function replacementRows(ctx) {
    return ctx.portfolio().rows.filter(function (row) {
      return row.needsReplacement;
    }).sort(function (left, right) {
      if (left.depreciation.bookValue === right.depreciation.bookValue) {
        return left.asset.id < right.asset.id ? -1 : 1;
      }
      return left.depreciation.bookValue - right.depreciation.bookValue;
    });
  }

  /** Maintenance spending per asset, largest first. */
  function costRows(ctx) {
    return ctx.portfolio().rows.filter(function (row) {
      return row.maintenance.count > 0;
    }).map(function (row) {
      return {
        asset: row.asset,
        visits: row.maintenance.count,
        total: row.maintenance.totalCost,
        corrective: row.maintenance.correctiveCost,
        preventive: row.maintenance.preventiveCost,
        ratio: row.asset.cost ? row.maintenance.totalCost / row.asset.cost : 0,
        lastCompletedOn: row.maintenance.lastCompletedOn
      };
    }).sort(function (left, right) {
      return right.total - left.total;
    });
  }

  ui.exports = {
    build: build,
    replacementRows: replacementRows,
    costRows: costRows
  };
}(window.AssetEra.ui));
