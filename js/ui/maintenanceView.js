/**
 * The maintenance record as it appears in a list: date, what was done, on
 * which asset, what it cost, and the actions that change it.
 *
 * Two screens show records (the maintenance log and the asset file), so the
 * markup is built here once instead of twice.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};

(function (ui) {
  'use strict';

  var dom = ui.dom;
  var domain = window.AssetEra.domain;
  var currency = domain.formatting.currency;

  /** Arabic label of the type of work. */
  function typeLabel(record) {
    return domain.maintenanceForm.TYPES[record.type] || record.type;
  }

  /** Completed or scheduled, as a chip. */
  function statusChip(record) {
    return record.status === 'completed' ? dom.chip('تمت', 'ok') : dom.chip('مجدولة', 'info');
  }

  /** Complete / edit / delete, as quiet text buttons. */
  function actions(record) {
    var html = '';
    if (record.status === 'scheduled') {
      html += '<a class="btn-text" href="#/maintenance/' + record.id + '/complete">إتمام</a>';
    }
    html += '<a class="btn-text is-quiet" href="#/maintenance/' + record.id + '/edit">تعديل</a>';
    html += '<button class="btn-text is-quiet" type="button" data-action="delete-record" data-id="' +
      record.id + '">حذف</button>';
    return html;
  }

  /**
   * One record of the timeline.
   *
   * @param {object} record maintenance record
   * @param {object} asset  the asset it belongs to (optional)
   */
  function entry(record, asset) {
    var meta = [];
    if (asset) {
      meta.push(dom.escape(asset.name));
    }
    meta.push(dom.escape(typeLabel(record)));
    if (record.technician) {
      meta.push(dom.escape(record.technician));
    }
    if (record.status === 'scheduled') {
      meta.push('مستحقة ' + dom.date(record.performedOn));
    }

    return dom.entry({
      date: dom.date(record.performedOn),
      title: record.description,
      meta: meta.join(' · '),
      side: '<span class="row-value">' + dom.moneyValue(record.cost) +
        '<span class="unit">' + dom.escape(currency) + '</span></span>' + statusChip(record),
      actions: actions(record)
    });
  }

  ui.maintenanceView = {
    typeLabel: typeLabel,
    statusChip: statusChip,
    actions: actions,
    entry: entry
  };
}(window.AssetEra.ui));
