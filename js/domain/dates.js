/**
 * Pure date helpers.
 *
 * Every date in this app is a calendar day, never an instant: values are stored
 * as ISO strings ("2026-12-04") and only turned into a local Date at midnight
 * when arithmetic is needed. That keeps a date from shifting by timezone.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var MS_PER_DAY = 24 * 60 * 60 * 1000;

  /** Parse "2026-12-04" into a local Date, or return null when it is invalid. */
  function parseIso(value) {
    if (value instanceof Date) {
      return isNaN(value.getTime()) ? null : value;
    }
    if (typeof value !== 'string') {
      return null;
    }
    var parts = value.split('-');
    if (parts.length !== 3) {
      return null;
    }
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    if (!year || !month || !day) {
      return null;
    }
    var date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return null;
    }
    return date;
  }

  /** Format a Date as "2026-12-04". */
  function toIso(date) {
    if (!date) {
      return '';
    }
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  /** Today at local midnight. */
  function today() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /** Whole months between two dates; a month counts only once its day arrives. */
  function monthsBetween(start, end) {
    var months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    if (end.getDate() < start.getDate()) {
      months -= 1;
    }
    return Math.max(0, months);
  }

  /** Whole days from start to end; negative when end is in the past. */
  function daysBetween(start, end) {
    return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  }

  /** Number of days in a month, where month is 1-12. */
  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  /** Add months to a date, keeping the day but never overflowing the month. */
  function addMonths(date, months) {
    var index = date.getMonth() + months;
    var year = date.getFullYear() + Math.floor(index / 12);
    var month = ((index % 12) + 12) % 12 + 1;
    var day = Math.min(date.getDate(), daysInMonth(year, month));
    return new Date(year, month - 1, day);
  }

  /** Smallest ISO date string in a list, or null for an empty list. */
  function earliest(values) {
    return values.reduce(function (best, value) {
      if (!value) {
        return best;
      }
      return best === null || value < best ? value : best;
    }, null);
  }

  /** Largest ISO date string in a list, or null for an empty list. */
  function latest(values) {
    return values.reduce(function (best, value) {
      if (!value) {
        return best;
      }
      return best === null || value > best ? value : best;
    }, null);
  }

  domain.dates = {
    parseIso: parseIso,
    toIso: toIso,
    today: today,
    monthsBetween: monthsBetween,
    daysBetween: daysBetween,
    daysInMonth: daysInMonth,
    addMonths: addMonths,
    earliest: earliest,
    latest: latest
  };
}(window.AssetEra.domain));
