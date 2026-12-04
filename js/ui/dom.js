/**
 * HTML building blocks shared by every screen.
 *
 * Each helper returns an HTML string and escapes whatever it prints, so a value
 * typed by the user can never break the page. The vocabulary is deliberately
 * small: a number, a chip, a row, a panel, a fact, a bar, a ledger row.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};

(function (ui) {
  'use strict';

  var formatting = window.AssetEra.domain.formatting;

  /* ------------------------------------------------------------------ text */

  /** Escape a value for use in HTML text or an attribute. */
  function escape(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** "4,000.00 ج.م" - for table cells and small print. */
  function money(value) {
    return escape(formatting.formatAmount(value));
  }

  /**
   * "4,000" or "6,297.62" - for big numbers that carry their unit in a
   * separate span. Whole amounts drop the empty decimals.
   */
  function moneyValue(value) {
    return escape(formatting.formatAmountValue(value).replace(/\.00$/, ''));
  }

  /** "4,000 ج.م" - money inside a sentence, without empty decimals. */
  function moneyText(value) {
    return moneyValue(value) + ' ' + escape(formatting.currency);
  }

  function number(value) {
    return escape(formatting.formatNumber(value));
  }

  function date(value) {
    return escape(formatting.formatDate(value));
  }

  function percent(value) {
    return escape(formatting.formatPercent(value));
  }

  function unit() {
    return '<span class="unit">' + escape(formatting.currency) + '</span>';
  }

  /* ----------------------------------------------------------------- icons */

  var ICONS = {
    dashboard: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/>' +
      '<rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    assets: '<path d="M20.5 8 12 3.5 3.5 8v8l8.5 4.5 8.5-4.5V8Z"/><path d="m3.5 8 8.5 4.5L20.5 8"/><path d="M12 20.5V12.5"/>',
    maintenance: '<path d="M15.2 4.6a4.2 4.2 0 0 0-5.6 5.6l-6 6a1.7 1.7 0 0 0 2.4 2.4l6-6a4.2 4.2 0 0 0 5.6-5.6l-2.6 2.6-2.4-2.4 2.6-2.6Z"/>',
    accounting: '<path d="M4 20h16"/><path d="M7 20V9"/><path d="M12 20V4.5"/><path d="M17 20v-7"/>',
    reports: '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8l-4.5-4.5Z"/>' +
      '<path d="M14 3.5V8h4.5"/><path d="M9 13h6"/><path d="M9 16.5h4"/>',
    back: '<path d="m9.5 5.5 7 6.5-7 6.5"/>',
    chevron: '<path d="m14 6-6 6 6 6"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    check: '<path d="m20 6.5-11 11-5-5"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="6.5" y="14" width="11" height="7" rx="1.5"/>' +
      '<path d="M6.5 18.5h-2A1.5 1.5 0 0 1 3 17v-5.5A1.5 1.5 0 0 1 4.5 10h15a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5h-2"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>'
  };

  /** Inline stroke icon. */
  function icon(name, extraClass) {
    return '<svg class="' + escape(extraClass || 'icon') + '" viewBox="0 0 24 24" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  /* ---------------------------------------------------------------- pieces */

  /** A small pill. */
  function chip(text, tone) {
    return '<span class="chip chip-' + escape(tone || 'muted') + '">' + escape(text) + '</span>';
  }

  /** Maintenance state of one asset row. */
  function maintenanceChip(row) {
    return chip(row.maintenanceLabel, row.maintenanceTone);
  }

  /** Replacement decision of one asset row. */
  function replacementChip(row) {
    return row.needsReplacement ? chip('مرشح للاستبدال', 'danger') : chip('سليم', 'ok');
  }

  /** Days remaining until a date, as a chip. */
  function dueChip(days) {
    if (days === null || days === undefined) {
      return chip('غير مجدولة', 'muted');
    }
    if (days < 0) {
      return chip('متأخرة ' + (-days) + ' يوم', 'danger');
    }
    if (days === 0) {
      return chip('اليوم', 'warn');
    }
    return chip('بعد ' + days + ' يوم', 'info');
  }

  /** A big number at the top of a page. */
  function kpi(options) {
    return '<div class="kpi">' +
      '<span class="kpi-label">' + escape(options.label) + '</span>' +
      '<span class="kpi-value' + (options.small ? ' is-small' : '') + '">' +
        (options.value === undefined ? '' : options.value) +
        (options.unit ? '<span class="kpi-unit">' + escape(options.unit) + '</span>' : '') +
      '</span>' +
      (options.foot ? '<span class="kpi-foot">' + options.foot + '</span>' : '') +
    '</div>';
  }

  function kpis(items, options) {
    return '<section class="kpis' + (options && options.three ? ' is-three' : '') + '">' +
      items.join('') + '</section>';
  }

  /** A labelled panel with an optional action on the left of its head. */
  function panel(options) {
    return '<section class="panel">' +
      '<div class="panel-head">' +
        '<div><h2 class="panel-title">' + escape(options.title) + '</h2>' +
        (options.meta ? '<p class="panel-meta">' + options.meta + '</p>' : '') + '</div>' +
        (options.action ? '<div class="page-actions">' + options.action + '</div>' : '') +
      '</div>' +
      (options.body || '') +
      (options.foot ? '<div class="panel-foot">' + options.foot + '</div>' : '') +
    '</section>';
  }

  /**
   * One line of a list: title, meta, and a value on the other side.
   *
   * @param {object} options href, title, meta, chips, value, valueUnit, actions, chevron
   */
  function row(options) {
    var title = '<span class="row-title">' + escape(options.title) + (options.chips || '') + '</span>';
    var meta = options.meta ? '<span class="row-meta">' + options.meta + '</span>' : '';
    var value = options.value === undefined ? '' :
      '<span class="row-value">' + options.value +
      (options.valueUnit ? '<span class="unit">' + escape(options.valueUnit) + '</span>' : '') + '</span>';

    return '<div class="row' + (options.href ? ' is-link' : '') + '"' +
      (options.href ? ' data-href="' + escape(options.href) + '" tabindex="0"' : '') + '>' +
      '<div class="row-main">' + title + meta + '</div>' +
      '<div class="row-side">' + value + (options.actions || '') +
        (options.href ? icon('chevron', 'chevron') : '') +
      '</div>' +
    '</div>';
  }

  function rows(items) {
    return '<div class="rows">' + items.join('') + '</div>';
  }

  /** A label and a value, used in threes. */
  function fact(options) {
    return '<div class="fact">' +
      '<span class="fact-label">' + escape(options.label) + '</span>' +
      '<span class="fact-value">' + (options.value === undefined ? '' : options.value) +
        (options.unit ? '<span class="unit">' + escape(options.unit) + '</span>' : '') + '</span>' +
      (options.foot ? '<span class="fact-foot">' + options.foot + '</span>' : '') +
    '</div>';
  }

  function facts(items, options) {
    var modifier = '';
    if (options && options.four) {
      modifier = ' is-four';
    } else if (options && options.two) {
      modifier = ' is-two';
    }
    return '<div class="facts' + modifier + '">' + items.join('') + '</div>';
  }

  /** A thin progress bar for a 0..1 ratio. */
  function bar(ratio, tone) {
    var width = Math.round(Math.max(0, Math.min(1, ratio || 0)) * 100);
    return '<div class="bar' + (tone ? ' is-' + escape(tone) : '') + '"><span style="width: ' +
      width + '%"></span></div>';
  }

  /** An entry of the maintenance timeline. */
  function entry(options) {
    return '<div class="entry">' +
      '<span class="entry-date">' + options.date + '</span>' +
      '<div class="entry-main">' +
        '<span class="entry-title">' + escape(options.title) + '</span>' +
        '<span class="entry-meta">' + (options.meta || '') + '</span>' +
      '</div>' +
      '<div class="entry-side">' + (options.side || '') +
        (options.actions ? '<span class="entry-actions">' + options.actions + '</span>' : '') +
      '</div>' +
    '</div>';
  }

  function timeline(items) {
    return '<div class="timeline">' + items.join('') + '</div>';
  }

  /** A quiet inline notice. */
  function notice(html, extraClass) {
    return '<div class="notice' + (extraClass ? ' ' + escape(extraClass) : '') + '">' + html + '</div>';
  }

  function empty(message) {
    return '<div class="empty">' + escape(message) + '</div>';
  }

  /** A text button that triggers a page action. */
  function textButton(options) {
    return '<button type="button" class="btn-text' + (options.quiet ? ' is-quiet' : '') + '"' +
      (options.action ? ' data-action="' + escape(options.action) + '"' : '') +
      (options.kind ? ' data-kind="' + escape(options.kind) + '"' : '') +
      (options.id ? ' data-id="' + escape(options.id) + '"' : '') + '>' +
      escape(options.label) + '</button>';
  }

  /** A table for the accounting page, with a totals row. */
  function ledger(headers, bodyRows, footRow) {
    var head = headers.map(function (header) {
      return '<th' + (header.num ? ' class="num"' : '') + '>' + escape(header.label) + '</th>';
    }).join('');

    var body = bodyRows.map(function (cells) {
      return '<tr>' + cells.map(function (cell) {
        return '<td' + (cell.num ? ' class="num"' : '') + '>' + cell.html + '</td>';
      }).join('') + '</tr>';
    }).join('');

    var foot = footRow ? '<tfoot><tr>' + footRow.map(function (cell) {
      return '<td' + (cell.num ? ' class="num"' : '') + (cell.colspan ? ' colspan="' + cell.colspan + '"' : '') +
        '>' + cell.html + '</td>';
    }).join('') + '</tr></tfoot>' : '';

    return '<div class="table-wrap"><table class="ledger">' +
      '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody>' + foot + '</table></div>';
  }

  /** Show validation messages next to the fields that failed. */
  function applyErrors(root, errors) {
    Array.prototype.forEach.call(root.querySelectorAll('.field-error'), function (node) {
      node.parentNode.removeChild(node);
    });
    Array.prototype.forEach.call(root.querySelectorAll('.is-invalid'), function (node) {
      node.classList.remove('is-invalid');
    });

    Object.keys(errors).forEach(function (field) {
      var input = root.querySelector('form [name="' + field + '"]');
      if (!input) {
        return;
      }
      input.classList.add('is-invalid');
      var message = document.createElement('span');
      message.className = 'field-error';
      message.textContent = errors[field];
      input.parentNode.appendChild(message);
    });
  }

  /* --------------------------------------------------------------- exports */

  /** Save a text file from the browser (works from a local file). */
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /** Build CSV text with a BOM so Excel shows Arabic correctly. */
  function toCsv(headers, dataRows) {
    var lines = [headers].concat(dataRows).map(function (row) {
      return row.map(csvCell).join(',');
    });
    return '\ufeff' + lines.join('\r\n');
  }

  function csvCell(value) {
    var text = value === null || value === undefined ? '' : String(value);
    if (/[",\r\n]/.test(text)) {
      return '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
  }

  function downloadCsv(filename, headers, dataRows) {
    download(filename, toCsv(headers, dataRows), 'text/csv;charset=utf-8');
  }

  ui.dom = {
    escape: escape,
    money: money,
    moneyValue: moneyValue,
    moneyText: moneyText,
    number: number,
    date: date,
    percent: percent,
    unit: unit,
    icon: icon,
    chip: chip,
    maintenanceChip: maintenanceChip,
    replacementChip: replacementChip,
    dueChip: dueChip,
    kpi: kpi,
    kpis: kpis,
    panel: panel,
    row: row,
    rows: rows,
    fact: fact,
    facts: facts,
    bar: bar,
    entry: entry,
    timeline: timeline,
    notice: notice,
    empty: empty,
    textButton: textButton,
    ledger: ledger,
    applyErrors: applyErrors,
    download: download,
    toCsv: toCsv,
    downloadCsv: downloadCsv
  };
}(window.AssetEra.ui));
