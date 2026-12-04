/**
 * Straight-line depreciation.
 *
 * Policy (IAS 16: depreciable amount = cost - residual value, allocated
 * systematically over the useful life; depreciation stops at the residual
 * value and never goes below it):
 *
 * - depreciable base = purchase cost - salvage value
 * - the annual charge is base / useful life, charged monthly
 * - accumulated depreciation never exceeds the base, so the book value never
 *   falls below the salvage value
 *
 * Partial periods: the convention is a policy decision, not a formula one.
 * Two options are supported here and both are documented in the Arabic note:
 *
 * - 'anniversary'    (default) a month is charged only once its day-of-month
 *                     anniversary is reached, i.e. whole months actually used.
 * - 'purchase-month' the month of purchase counts as a full month, which is
 *                     what many course textbooks do.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var dates = domain.dates;

  /** The one place to change the accounting conventions used by the app. */
  var POLICY = {
    startMonth: 'anniversary',
    annualReview: true
  };

  /**
   * Months of depreciation to charge between the purchase date and a date.
   *
   * @param {Date} purchase purchase date
   * @param {Date} asOf     date of the snapshot
   * @param {object} policy optional policy override (startMonth)
   */
  function monthsCharged(purchase, asOf, policy) {
    var startMonth = (policy && policy.startMonth) || POLICY.startMonth;

    if (startMonth === 'purchase-month') {
      var months = (asOf.getFullYear() - purchase.getFullYear()) * 12 +
        (asOf.getMonth() - purchase.getMonth()) + 1;
      return Math.max(0, months);
    }

    return dates.monthsBetween(purchase, asOf);
  }

  /**
   * Depreciation snapshot of one asset at a given date.
   *
   * @param {object} asset  asset record (cost, salvageValue, purchaseDate, usefulLifeYears)
   * @param {Date}   asOf   the date the snapshot is taken
   * @param {object} policy optional policy override
   */
  function compute(asset, asOf, policy) {
    var purchase = dates.parseIso(asset.purchaseDate);
    var base = Math.max(0, asset.cost - asset.salvageValue);
    var lifeMonths = Math.max(0, Math.round(asset.usefulLifeYears * 12));
    var ageMonths = purchase ? monthsCharged(purchase, asOf, policy) : 0;

    var annual = asset.usefulLifeYears > 0 ? base / asset.usefulLifeYears : 0;
    var monthly = lifeMonths > 0 ? annual / 12 : 0;
    var chargedMonths = Math.min(ageMonths, lifeMonths);
    var accumulated = Math.min(monthly * chargedMonths, base);

    return {
      cost: asset.cost,
      salvageValue: asset.salvageValue,
      depreciableBase: base,
      lifeMonths: lifeMonths,
      ageMonths: ageMonths,
      ageYears: Math.floor(ageMonths / 12),
      chargedMonths: chargedMonths,
      annualAmount: annual,
      monthlyAmount: monthly,
      accumulated: accumulated,
      bookValue: Math.max(asset.salvageValue, asset.cost - accumulated),
      remainingLifeMonths: Math.max(0, lifeMonths - ageMonths),
      depreciatedRatio: base > 0 ? accumulated / base : 1,
      lifeEnded: lifeMonths === 0 || ageMonths >= lifeMonths,
      fullyDepreciated: lifeMonths === 0 || ageMonths >= lifeMonths || accumulated >= base - 0.5
    };
  }

  /**
   * Year-by-year schedule from the purchase date to the end of the useful life.
   *
   * @returns {Array<object>} one row per calendar year
   */
  function buildSchedule(asset) {
    var purchase = dates.parseIso(asset.purchaseDate);
    var base = Math.max(0, asset.cost - asset.salvageValue);
    var lifeMonths = Math.max(0, Math.round(asset.usefulLifeYears * 12));
    if (!purchase || base <= 0 || lifeMonths === 0) {
      return [];
    }

    var monthly = base / lifeMonths;
    var accumulated = 0;
    var perYear = {};
    var order = [];

    for (var offset = 0; offset < lifeMonths; offset += 1) {
      var charge = Math.min(monthly, base - accumulated);
      accumulated += charge;

      var monthIndex = purchase.getMonth() + offset;
      var year = purchase.getFullYear() + Math.floor(monthIndex / 12);

      if (!perYear[year]) {
        perYear[year] = { depreciation: 0, accumulated: 0 };
        order.push(year);
      }
      perYear[year].depreciation += charge;
      perYear[year].accumulated = accumulated;
    }

    return order.map(function (year) {
      var entry = perYear[year];
      return {
        year: year,
        openingValue: asset.cost - (entry.accumulated - entry.depreciation),
        depreciation: entry.depreciation,
        accumulated: entry.accumulated,
        closingValue: asset.cost - entry.accumulated
      };
    });
  }

  /** Portfolio totals used by the accounting page and the dashboard. */
  function summarize(assets, asOf, policy) {
    var snapshots = assets.map(function (asset) {
      return compute(asset, asOf, policy);
    });

    return {
      totalCost: sum(snapshots, 'cost'),
      totalSalvage: sum(snapshots, 'salvageValue'),
      totalAccumulated: sum(snapshots, 'accumulated'),
      totalBookValue: sum(snapshots, 'bookValue'),
      totalAnnual: sum(snapshots, 'annualAmount'),
      fullyDepreciatedCount: snapshots.filter(function (item) {
        return item.fullyDepreciated;
      }).length
    };
  }

  function sum(items, key) {
    return items.reduce(function (total, item) {
      return total + item[key];
    }, 0);
  }

  domain.depreciation = {
    POLICY: POLICY,
    monthsCharged: monthsCharged,
    compute: compute,
    buildSchedule: buildSchedule,
    summarize: summarize
  };
}(window.AssetEra.domain));
