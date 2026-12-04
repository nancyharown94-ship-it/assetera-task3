/**
 * Presentation helpers: Arabic dates, money and numbers.
 *
 * Kept out of the views so the same rules are used on every screen.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var ARABIC_MONTHS = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];
  var CURRENCY = 'ج.م';
  var EMPTY = '—';

  /** Accept a Date or an ISO string and return a Date, or null. */
  function toDate(value) {
    return domain.dates.parseIso(value);
  }

  /** Group the integer part with thousands separators: 458000 -> "458,000". */
  function groupThousands(value) {
    var rounded = Math.round(Number(value) || 0);
    var sign = rounded < 0 ? '-' : '';
    var digits = String(Math.abs(rounded));
    var out = '';
    for (var end = digits.length; end > 0; end -= 3) {
      var chunk = digits.slice(Math.max(0, end - 3), end);
      out = out ? chunk + ',' + out : chunk;
    }
    return sign + out;
  }

  /** 04 ديسمبر 2026 */
  function formatDate(value) {
    var date = toDate(value);
    if (!date) {
      return EMPTY;
    }
    return String(date.getDate()).padStart(2, '0') + ' ' + ARABIC_MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  }

  /** 18 */
  function formatDay(value) {
    var date = toDate(value);
    return date ? String(date.getDate()).padStart(2, '0') : EMPTY;
  }

  /** ديسمبر */
  function formatMonth(value) {
    var date = toDate(value);
    return date ? ARABIC_MONTHS[date.getMonth()] : EMPTY;
  }

  /** 458,000 ج.م */
  function formatMoney(value) {
    if (value === null || value === undefined || value === '') {
      return EMPTY;
    }
    return groupThousands(value) + ' ' + CURRENCY;
  }

  /**
   * 6,297.62 ج.م - two decimals.
   *
   * Accounting figures carry piastres, so the ledger and the depreciation
   * figures use this instead of the rounded format above.
   */
  function formatAmount(value) {
    var text = formatAmountValue(value);
    return text === EMPTY ? text : text + ' ' + CURRENCY;
  }

  /** 6,297.62 - the same amount without the currency. */
  function formatAmountValue(value) {
    if (value === null || value === undefined || value === '' || isNaN(Number(value))) {
      return EMPTY;
    }
    var rounded = Math.round(Number(value) * 100) / 100;
    var sign = rounded < 0 ? '-' : '';
    var absolute = Math.abs(rounded);
    var whole = Math.floor(absolute);
    var cents = Math.round((absolute - whole) * 100);
    if (cents === 100) {
      whole += 1;
      cents = 0;
    }
    return sign + groupThousands(whole) + '.' + String(cents).padStart(2, '0');
  }

  /** 458,000 */
  function formatNumber(value) {
    if (value === null || value === undefined || value === '') {
      return EMPTY;
    }
    return groupThousands(value);
  }

  /** 76% */
  function formatPercent(ratio) {
    if (ratio === null || ratio === undefined || isNaN(ratio)) {
      return EMPTY;
    }
    return Math.round(ratio * 100) + '%';
  }

  domain.formatting = {
    currency: CURRENCY,
    months: ARABIC_MONTHS,
    groupThousands: groupThousands,
    formatDate: formatDate,
    formatDay: formatDay,
    formatMonth: formatMonth,
    formatMoney: formatMoney,
    formatAmount: formatAmount,
    formatAmountValue: formatAmountValue,
    formatNumber: formatNumber,
    formatPercent: formatPercent
  };
}(window.AssetEra.domain));
