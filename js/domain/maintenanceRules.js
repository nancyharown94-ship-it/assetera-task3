/**
 * Maintenance rules: history per asset, next due date, overdue detection, costs.
 *
 * Policy (same as the documented Python version):
 *
 * - the next due date is the earliest of: the first scheduled visit, or the
 *   next date promised by the most recent completed visit
 * - a date in the past means the maintenance is overdue
 * - a date within "due soon days" means it is due soon
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var dates = domain.dates;

  var STATE = {
    OVERDUE: 'overdue',
    DUE_SOON: 'due-soon',
    SCHEDULED: 'scheduled',
    NONE: 'none'
  };

  var DEFAULT_DUE_SOON_DAYS = 30;

  /** Every record of one asset, newest first. */
  function recordsForAsset(records, assetId) {
    return records.filter(function (record) {
      return record.assetId === assetId;
    }).sort(function (left, right) {
      return right.performedOn < left.performedOn ? -1 : right.performedOn > left.performedOn ? 1 : 0;
    });
  }

  /**
   * Maintenance snapshot of one asset on a given date.
   *
   * @param {object} asset    asset record
   * @param {Array}  records  all maintenance records
   * @param {Date}   asOf     reference date
   * @param {number} dueSoonDays how many days ahead count as "due soon"
   */
  function summarize(asset, records, asOf, dueSoonDays) {
    var dueSoonWindow = dueSoonDays === undefined ? DEFAULT_DUE_SOON_DAYS : dueSoonDays;
    var own = recordsForAsset(records, asset.id);
    var completed = own.filter(function (record) {
      return record.status === 'completed';
    });
    var scheduled = own.filter(function (record) {
      return record.status === 'scheduled';
    });

    var candidates = [];
    if (scheduled.length > 0) {
      candidates.push(dates.earliest(scheduled.map(function (record) {
        return record.performedOn;
      })));
    }
    var promised = completed.map(function (record) {
      return record.nextDueOn;
    }).filter(Boolean);
    if (promised.length > 0) {
      candidates.push(dates.latest(promised));
    }

    var nextDueIso = candidates.length > 0 ? dates.earliest(candidates) : null;
    var nextDueOn = nextDueIso ? dates.parseIso(nextDueIso) : null;
    var daysUntilDue = nextDueOn ? dates.daysBetween(asOf, nextDueOn) : null;

    var state = STATE.NONE;
    if (nextDueOn) {
      if (daysUntilDue < 0) {
        state = STATE.OVERDUE;
      } else if (daysUntilDue <= dueSoonWindow) {
        state = STATE.DUE_SOON;
      } else {
        state = STATE.SCHEDULED;
      }
    }

    var currentYear = asOf.getFullYear();

    return {
      records: own,
      completed: completed,
      scheduled: scheduled,
      nextDueOn: nextDueOn,
      daysUntilDue: daysUntilDue,
      state: state,
      totalCost: sumBy(completed, 'cost'),
      correctiveCost: sumBy(completed.filter(function (record) {
        return record.type === 'corrective';
      }), 'cost'),
      preventiveCost: sumBy(completed.filter(function (record) {
        return record.type !== 'corrective';
      }), 'cost'),
      currentYearCost: sumBy(completed.filter(function (record) {
        return Number(record.performedOn.slice(0, 4)) === currentYear;
      }), 'cost'),
      downtimeHours: sumBy(completed, 'downtimeHours'),
      lastCompletedOn: latestPerformed(completed),
      count: own.length,
      overdue: state === STATE.OVERDUE,
      dueSoon: state === STATE.DUE_SOON
    };
  }

  /**
   * Corrective maintenance inside a trailing window (default: last 12 months).
   *
   * This is what the repair-versus-replace decision needs: how much corrective
   * work an asset needed recently, how many visits, and the largest single
   * repair bill.
   *
   * @param {object} asset   asset record
   * @param {Array}  records all maintenance records
   * @param {Date}   asOf    end of the window
   * @param {number} months  window length in months
   */
  function correctiveWindow(asset, records, asOf, months) {
    var length = months === undefined ? 12 : months;
    var since = new Date(asOf.getFullYear(), asOf.getMonth() - length, asOf.getDate());

    var inWindow = recordsForAsset(records, asset.id).filter(function (record) {
      if (record.status !== 'completed' || record.type !== 'corrective') {
        return false;
      }
      var performed = dates.parseIso(record.performedOn);
      return Boolean(performed) && performed >= since;
    });

    var costs = inWindow.map(function (record) {
      return Number(record.cost) || 0;
    });

    return {
      since: since,
      records: inWindow,
      count: inWindow.length,
      cost: costs.reduce(function (total, cost) {
        return total + cost;
      }, 0),
      maxSingle: costs.length > 0 ? Math.max.apply(null, costs) : 0
    };
  }

  /** Scheduled visits across the portfolio, soonest first. */
  function upcomingVisits(assets, records, asOf) {
    var assetsById = indexById(assets);
    return records.filter(function (record) {
      return record.status === 'scheduled' && assetsById[record.assetId];
    }).map(function (record) {
      return {
        record: record,
        asset: assetsById[record.assetId],
        daysUntil: dates.daysBetween(asOf, dates.parseIso(record.performedOn))
      };
    }).sort(function (left, right) {
      return left.record.performedOn < right.record.performedOn ? -1 : 1;
    });
  }

  /** Completed maintenance cost grouped by asset category, largest first. */
  function costByCategory(assets, records) {
    var assetsById = indexById(assets);
    var totals = {};
    var order = [];

    records.forEach(function (record) {
      if (record.status !== 'completed') {
        return;
      }
      var asset = assetsById[record.assetId];
      if (!asset) {
        return;
      }
      if (!Object.prototype.hasOwnProperty.call(totals, asset.category)) {
        totals[asset.category] = 0;
        order.push(asset.category);
      }
      totals[asset.category] += record.cost;
    });

    return order.map(function (category) {
      return { category: category, cost: totals[category] };
    }).sort(function (left, right) {
      return right.cost - left.cost;
    });
  }

  function indexById(assets) {
    var map = {};
    assets.forEach(function (asset) {
      map[asset.id] = asset;
    });
    return map;
  }

  function sumBy(items, key) {
    return items.reduce(function (total, item) {
      return total + (Number(item[key]) || 0);
    }, 0);
  }

  function latestPerformed(records) {
    var iso = dates.latest(records.map(function (record) {
      return record.performedOn;
    }));
    return iso ? dates.parseIso(iso) : null;
  }

  domain.maintenanceRules = {
    STATE: STATE,
    DEFAULT_DUE_SOON_DAYS: DEFAULT_DUE_SOON_DAYS,
    recordsForAsset: recordsForAsset,
    summarize: summarize,
    correctiveWindow: correctiveWindow,
    upcomingVisits: upcomingVisits,
    costByCategory: costByCategory
  };
}(window.AssetEra.domain));
