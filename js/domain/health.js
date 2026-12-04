/**
 * Asset health: maintenance state, the repair-versus-replace decision, and the
 * portfolio numbers every screen reads.
 *
 * Depreciation answers an accounting question (how much of the cost is left on
 * the books); it is not by itself a reason to replace an asset. Replacement is
 * a spending decision, so it uses the maintenance record:
 *
 * 1. the "50% rule" - a single corrective repair, or the corrective spending of
 *    the last 12 months, reaching half of what the asset cost. Above that the
 *    money is better spent on a replacement. The threshold is a documented rule
 *    of thumb, not an accounting standard, so it lives in POLICY below.
 * 2. the end of the useful life combined with continued corrective work - the
 *    asset is fully depreciated and still breaking down.
 *
 * A fully depreciated asset that needs no repairs is not flagged: it is still
 * doing its job, and its book value being at the salvage value is expected.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var depreciation = domain.depreciation;
  var maintenanceRules = domain.maintenanceRules;

  var MAINTENANCE_STATES = {
    'overdue': { label: 'صيانة متأخرة', tone: 'danger' },
    'due-soon': { label: 'صيانة قريبة', tone: 'warn' },
    'scheduled': { label: 'صيانة مجدولة', tone: 'info' },
    'none': { label: 'لا توجد صيانة مسجلة', tone: 'muted' }
  };

  /** The numbers behind the replacement decision, in one place. */
  var POLICY = {
    repairRatioLimit: 0.5,
    repairWindowMonths: 12,
    dueSoonDays: 30
  };

  /**
   * Derived state of one asset: depreciation + maintenance + decision.
   */
  function evaluate(asset, records, asOf, options) {
    var policy = assign({}, POLICY, options || {});
    var dep = depreciation.compute(asset, asOf, policy);
    var mnt = maintenanceRules.summarize(asset, records, asOf, policy.dueSoonDays);
    var repairs = maintenanceRules.correctiveWindow(asset, records, asOf, policy.repairWindowMonths);

    var repairRatio = asset.cost > 0 ? repairs.cost / asset.cost : 0;
    var singleRatio = asset.cost > 0 ? repairs.maxSingle / asset.cost : 0;

    var reasons = [];
    if (singleRatio >= policy.repairRatioLimit) {
      reasons.push('إصلاح واحد بلغ ' + percent(singleRatio) + ' من قيمة الأصل (قاعدة 50%)');
    } else if (repairRatio >= policy.repairRatioLimit) {
      reasons.push('صيانة تصحيحية في آخر ' + policy.repairWindowMonths + ' شهرًا بلغت ' +
        percent(repairRatio) + ' من قيمة الأصل (قاعدة 50%)');
    }
    if (dep.lifeEnded && repairs.count > 0) {
      reasons.push('انتهى العمر الافتراضي وما زال يحتاج إصلاحات');
    }

    var state = MAINTENANCE_STATES[mnt.state];

    return {
      asset: asset,
      depreciation: dep,
      maintenance: mnt,
      repairs: repairs,
      repairRatio: repairRatio,
      singleRepairRatio: singleRatio,
      needsReplacement: reasons.length > 0,
      replacementReasons: reasons,
      maintenanceLabel: state.label,
      maintenanceTone: state.tone,
      needsAttention: reasons.length > 0 || mnt.overdue || mnt.dueSoon
    };
  }

  /** Evaluate every asset of the portfolio. */
  function evaluateAll(assets, records, asOf, options) {
    return assets.map(function (asset) {
      return evaluate(asset, records, asOf, options);
    });
  }

  /** Aggregate health of the whole portfolio. */
  function portfolio(assets, records, asOf, options) {
    var policy = assign({}, POLICY, options || {});
    var rows = evaluateAll(assets, records, asOf, policy);
    var dep = depreciation.summarize(assets, asOf, policy);

    var attention = rows.filter(function (row) {
      return row.needsAttention;
    }).sort(function (left, right) {
      return attentionRank(left) - attentionRank(right);
    });

    return {
      rows: rows,
      asOf: asOf,
      policy: policy,
      assetCount: rows.length,
      totalCost: dep.totalCost,
      totalSalvage: dep.totalSalvage,
      totalBookValue: dep.totalBookValue,
      totalAccumulated: dep.totalAccumulated,
      totalAnnual: dep.totalAnnual,
      fullyDepreciatedCount: dep.fullyDepreciatedCount,
      maintenanceCost: rows.reduce(function (total, row) {
        return total + row.maintenance.totalCost;
      }, 0),
      maintenanceCostThisYear: rows.reduce(function (total, row) {
        return total + row.maintenance.currentYearCost;
      }, 0),
      correctiveCostThisYear: rows.reduce(function (total, row) {
        return total + row.maintenance.correctiveCost;
      }, 0),
      currentYear: asOf.getFullYear(),
      overdueCount: rows.filter(function (row) {
        return row.maintenance.overdue;
      }).length,
      dueSoonCount: rows.filter(function (row) {
        return row.maintenance.dueSoon;
      }).length,
      replacementCount: rows.filter(function (row) {
        return row.needsReplacement;
      }).length,
      scheduledCount: rows.filter(function (row) {
        return row.maintenance.scheduled.length > 0;
      }).length,
      attentionRows: attention
    };
  }

  /** Overdue first, then replacement candidates, then everything else. */
  function attentionRank(row) {
    if (row.maintenance.overdue) {
      return 0;
    }
    return row.needsReplacement ? 1 : 2;
  }

  /** Health row of one asset, or null when the asset does not exist. */
  function rowFor(portfolioRows, assetId) {
    for (var index = 0; index < portfolioRows.length; index += 1) {
      if (portfolioRows[index].asset.id === assetId) {
        return portfolioRows[index];
      }
    }
    return null;
  }

  function percent(ratio) {
    return Math.round(ratio * 100) + '%';
  }

  function assign(target, source) {
    Object.keys(source).forEach(function (key) {
      target[key] = source[key];
    });
    return target;
  }

  domain.health = {
    MAINTENANCE_STATES: MAINTENANCE_STATES,
    POLICY: POLICY,
    evaluate: evaluate,
    evaluateAll: evaluateAll,
    portfolio: portfolio,
    rowFor: rowFor
  };
}(window.AssetEra.domain));
