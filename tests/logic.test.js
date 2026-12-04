/**
 * Domain tests: the business rules only, no browser and no data store.
 *
 * Run with:  node tests/logic.test.js
 *
 * The expected numbers come from the documented policy and match the Python
 * version of this module exactly, so the two builds stay in step.
 */
'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
global.window = {};

['dates', 'formatting', 'depreciation', 'maintenanceRules', 'health', 'maintenanceForm']
  .forEach(function (name) {
    load(path.join(ROOT, 'js', 'domain', name + '.js'));
  });
load(path.join(ROOT, 'js', 'data', 'seed.js'));

function load(file) {
  new Function(fs.readFileSync(file, 'utf8'))();
}

var domain = global.window.AssetEra.domain;
var seed = global.window.AssetEra.data.seed;

var assets = seed.assets;
var records = seed.records;
var asOf = new Date(2026, 11, 4); // 4 December 2026

var passed = 0;
var failed = 0;

function test(name, body) {
  try {
    body();
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL  ' + name + '\n      ' + error.message);
  }
}

function equal(actual, expected, label) {
  if (String(actual) !== String(expected)) {
    throw new Error((label || 'value') + ': expected ' + expected + ', got ' + actual);
  }
}

function close(actual, expected, label) {
  if (Math.abs(Number(actual) - Number(expected)) > 0.02) {
    throw new Error((label || 'value') + ': expected about ' + expected + ', got ' + actual);
  }
}

function find(list, id) {
  return list.filter(function (item) {
    return item.id === id;
  })[0];
}

function row(assetId) {
  return domain.health.rowFor(domain.health.portfolio(assets, records, asOf).rows, assetId);
}

/* ------------------------------------------------------------------ dates */

test('monthsBetween counts whole months only', function () {
  equal(domain.dates.monthsBetween(new Date(2022, 2, 15), asOf), 56, 'months');
  equal(domain.dates.monthsBetween(new Date(2026, 11, 4), new Date(2026, 11, 3)), 0, 'same day');
});

test('daysBetween counts calendar days', function () {
  equal(domain.dates.daysBetween(asOf, new Date(2026, 11, 18)), 14, 'days');
  equal(domain.dates.daysBetween(asOf, new Date(2026, 11, 1)), -3, 'negative days');
});

test('addMonths keeps the day and never overflows the month', function () {
  equal(domain.dates.toIso(domain.dates.addMonths(new Date(2026, 11, 4), 6)), '2027-06-04', 'six months');
  equal(domain.dates.toIso(domain.dates.addMonths(new Date(2026, 0, 31), 1)), '2026-02-28', '31 January');
  equal(domain.dates.toIso(domain.dates.addMonths(new Date(2026, 7, 31), 3)), '2026-11-30', '31 August');
});

/* ----------------------------------------------------------- depreciation */

test('depreciation of AST-0001 is fully charged after the useful life', function () {
  var dep = domain.depreciation.compute(find(assets, 'AST-0001'), asOf);
  close(dep.annualAmount, 7000, 'annual');
  close(dep.accumulated, 28000, 'accumulated');
  close(dep.bookValue, 4000, 'book value');
  equal(dep.remainingLifeMonths, 0, 'remaining months');
  equal(dep.fullyDepreciated, true, 'fully depreciated');
});

test('book value never falls below the salvage value', function () {
  var dep = domain.depreciation.compute(find(assets, 'AST-0003'), asOf);
  close(dep.bookValue, 2000, 'book value');
  equal(dep.bookValue >= 2000, true, 'floor at salvage');
});

test('depreciation of AST-0007 is mid-life', function () {
  var dep = domain.depreciation.compute(find(assets, 'AST-0007'), asOf);
  close(dep.accumulated, 14702.38, 'accumulated');
  close(dep.bookValue, 6297.62, 'book value');
  equal(dep.ageMonths, 65, 'age in months');
});

test('yearly schedule adds up to the depreciable base', function () {
  var asset = find(assets, 'AST-0001');
  var schedule = domain.depreciation.buildSchedule(asset);
  var total = schedule.reduce(function (sum, item) {
    return sum + item.depreciation;
  }, 0);

  close(total, asset.cost - asset.salvageValue, 'total charge');
  equal(schedule[0].year, 2022, 'first year');
  equal(schedule[schedule.length - 1].year, 2026, 'last year');
  close(schedule[schedule.length - 1].closingValue, asset.salvageValue, 'closing value');
});

/* -------------------------------------------------------------- maintenance */

test('next visit of AST-0001 comes from the last completed visit', function () {
  var summary = domain.maintenanceRules.summarize(find(assets, 'AST-0001'), records, asOf);
  equal(domain.dates.toIso(summary.nextDueOn), '2026-10-02', 'next due');
  equal(summary.state, 'overdue', 'state');
  close(summary.totalCost, 2150, 'total cost');
  close(summary.correctiveCost, 1800, 'corrective cost');
});

test('AST-0002 is scheduled and not overdue', function () {
  var summary = domain.maintenanceRules.summarize(find(assets, 'AST-0002'), records, asOf);
  equal(domain.dates.toIso(summary.nextDueOn), '2027-02-10', 'next due');
  equal(summary.state, 'scheduled', 'state');
});

test('a scheduled visit earlier than the promised date wins', function () {
  var asset = find(assets, 'AST-0004');
  var summary = domain.maintenanceRules.summarize(asset, records, asOf);
  equal(domain.dates.toIso(summary.nextDueOn), '2026-12-18', 'next due');
  equal(summary.state, 'due-soon', 'state');
  equal(summary.scheduled.length, 1, 'scheduled visits');
});

test('an asset without visits has no due date', function () {
  var summary = domain.maintenanceRules.summarize(find(assets, 'AST-0005'), records, asOf);
  equal(summary.nextDueOn, null, 'next due');
  equal(summary.state, 'none', 'state');
});

test('upcoming visits are listed soonest first', function () {
  var visits = domain.maintenanceRules.upcomingVisits(assets, records, asOf);
  equal(visits.length, 2, 'count');
  equal(visits[0].record.performedOn <= visits[1].record.performedOn, true, 'order');
});

/* ----------------------------------------------------------------- health */

test('AST-0003 is flagged by the 50% rule and by the end of its life', function () {
  var item = row('AST-0003');
  equal(item.needsReplacement, true, 'needs replacement');
  equal(item.replacementReasons.length, 2, 'reasons');
  close(item.repairRatio, 0.5389, 'corrective cost in the last 12 months / cost');
  close(item.singleRepairRatio, 0.2333, 'largest single repair / cost');
  equal(item.repairs.count, 3, 'corrective visits in the window');
});

test('AST-0001 is flagged because it is worn out, not because of the 50% rule', function () {
  var item = row('AST-0001');
  equal(item.needsReplacement, true, 'needs replacement');
  equal(item.replacementReasons.length, 1, 'reasons');
  equal(item.replacementReasons[0].indexOf('انتهى العمر'), 0, 'reason is end of life');
  close(item.repairRatio, 0.0563, 'repair ratio stays small');
});

test('a fully depreciated asset in good condition is not flagged', function () {
  var item = row('AST-0004');
  equal(item.depreciation.fullyDepreciated, true, 'fully depreciated');
  equal(item.needsReplacement, false, 'needs replacement');
  equal(item.replacementReasons.length, 0, 'reasons');
});

test('AST-0009 is flagged: life over and still being repaired', function () {
  var item = row('AST-0009');
  equal(item.needsReplacement, true, 'needs replacement');
  equal(item.replacementReasons.length, 1, 'reasons');
});

test('AST-0002 is healthy', function () {
  var item = row('AST-0002');
  equal(item.needsReplacement, false, 'needs replacement');
  equal(item.needsAttention, false, 'needs attention');
});

test('portfolio totals match the documented policy', function () {
  var portfolio = domain.health.portfolio(assets, records, asOf);
  close(portfolio.totalBookValue, 109003.45, 'book value');
  close(portfolio.totalAccumulated, 348996.55, 'accumulated');
  close(portfolio.totalAnnual, 78960.95, 'annual');
  equal(portfolio.overdueCount, 3, 'overdue');
  equal(portfolio.dueSoonCount, 2, 'due soon');
  equal(portfolio.replacementCount, 3, 'replacement');
  close(portfolio.maintenanceCost, 22950, 'maintenance cost');
  close(portfolio.maintenanceCostThisYear, 20700, 'cost this year');
  equal(portfolio.fullyDepreciatedCount, 5, 'fully depreciated');
  equal(portfolio.scheduledCount, 2, 'assets with a scheduled visit');
  equal(portfolio.assetCount, 12, 'assets');
});

test('the first-month convention is a switch, not a hidden assumption', function () {
  var asset = find(assets, 'AST-0002');

  var anniversary = domain.depreciation.compute(asset, asOf);
  equal(anniversary.ageMonths, 39, 'whole months used');
  close(anniversary.bookValue, 8000, 'book value');

  var purchaseMonth = domain.depreciation.compute(asset, asOf, { startMonth: 'purchase-month' });
  equal(purchaseMonth.ageMonths, 40, 'month of purchase counts');
  close(purchaseMonth.bookValue, 7500, 'book value');
});

/* ------------------------------------------------------------- formatting */

test('Arabic formatting of dates, money and percentages', function () {
  var formatting = domain.formatting;
  equal(formatting.formatDate('2026-12-04'), '04 ديسمبر 2026', 'date');
  equal(formatting.formatDate(null), '—', 'empty date');
  equal(formatting.formatMoney(458000), '458,000 ج.م', 'money');
  equal(formatting.formatNumber(109003.45), '109,003', 'number');
  equal(formatting.formatPercent(0.6444), '64%', 'percent');
  equal(formatting.formatDay('2026-12-04'), '04', 'day');
  equal(formatting.formatMonth('2026-12-04'), 'ديسمبر', 'month');
});

/* ------------------------------------------------------------------ forms */

test('the suggested next date follows the type of work', function () {
  var rules = domain.maintenanceForm;
  equal(rules.suggestNextDue('2026-12-04', 'preventive'), '2027-06-04', 'preventive');
  equal(rules.suggestNextDue('2026-12-04', 'corrective'), '2027-03-04', 'corrective');
  equal(rules.suggestNextDue('2026-12-04', 'inspection'), '2027-12-04', 'inspection');
  equal(rules.suggestNextDue('', 'preventive'), '', 'no date');
});

test('an empty form is rejected with Arabic messages', function () {
  var result = domain.maintenanceForm.buildValues({
    assetId: '', type: 'preventive', status: 'completed',
    performedOn: '', nextDueOn: '', description: '', cost: '', downtimeHours: ''
  }, function () {
    return false;
  });

  equal(Object.keys(result.errors).length, 3, 'error count');
  equal(Boolean(result.errors.assetId), true, 'asset error');
  equal(Boolean(result.errors.performedOn), true, 'date error');
  equal(Boolean(result.errors.description), true, 'description error');
});

test('a next date before the visit date is rejected', function () {
  var result = domain.maintenanceForm.buildValues({
    assetId: 'AST-0001', type: 'preventive', status: 'completed',
    performedOn: '2026-12-04', nextDueOn: '2026-11-01',
    description: 'فحص دوري', cost: '100', downtimeHours: '1'
  }, function () {
    return true;
  });

  equal(Boolean(result.errors.nextDueOn), true, 'next due error');
});

test('a negative cost is rejected', function () {
  var result = domain.maintenanceForm.buildValues({
    assetId: 'AST-0001', type: 'preventive', status: 'completed',
    performedOn: '2026-12-04', nextDueOn: '', description: 'فحص دوري',
    cost: '-50', downtimeHours: '0'
  }, function () {
    return true;
  });

  equal(Boolean(result.errors.cost), true, 'cost error');
});

test('a valid form is turned into typed values', function () {
  var result = domain.maintenanceForm.buildValues({
    assetId: 'AST-0005', type: 'corrective', status: 'completed',
    performedOn: '2026-12-04', nextDueOn: '2027-03-04', description: 'إصلاح الدرج',
    cost: '1,250', downtimeHours: '2'
  }, function (assetId) {
    return assetId === 'AST-0005';
  });

  equal(Object.keys(result.errors).length, 0, 'no errors');
  equal(result.values.cost, 1250, 'cost');
  equal(result.values.downtimeHours, 2, 'downtime');
  equal(result.values.nextDueOn, '2027-03-04', 'next due');
});

test('completing a visit keeps the original description and vendor', function () {
  var record = find(records, 9);
  var result = domain.maintenanceForm.buildCompletion(record, {
    performedOn: '2026-12-18', nextDueOn: '2027-06-18',
    cost: '350', downtimeHours: '2', technician: ''
  });

  equal(Object.keys(result.errors).length, 0, 'no errors');
  equal(result.values.status, 'completed', 'status');
  equal(result.values.description, record.description, 'description');
  equal(result.values.vendor, record.vendor, 'vendor');
  equal(result.values.technician, record.technician, 'technician kept');
});

/* ------------------------------------------------------------------ report */

console.log(passed + ' passed, ' + failed + ' failed');
if (failed > 0) {
  process.exit(1);
}
