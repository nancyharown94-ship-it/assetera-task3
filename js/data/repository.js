/**
 * The data store the screens talk to.
 *
 * It keeps the assets and the maintenance records in memory, writes every
 * change through to storage, and exposes small query and mutation methods.
 * Views never touch localStorage directly.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.data = window.AssetEra.data || {};

(function (data) {
  'use strict';

  var storage = data.storage;
  var seed = data.seed;

  var state = null;

  /** A brand new data set, copied from the demo data. */
  function freshState() {
    return {
      version: 1,
      nextRecordId: seed.nextRecordId,
      assets: copy(seed.assets),
      records: copy(seed.records)
    };
  }

  /** Deep copy, so a screen can never change the demo data by accident. */
  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /** Load the stored data set, seeding it on first use. */
  function ensure() {
    if (state) {
      return state;
    }
    var stored = storage.read();
    if (!stored || !Array.isArray(stored.assets) || !Array.isArray(stored.records)) {
      state = freshState();
      storage.write(state);
      return state;
    }
    if (!stored.nextRecordId) {
      stored.nextRecordId = nextId(stored.records);
    }
    state = stored;
    return state;
  }

  function nextId(records) {
    return records.reduce(function (highest, record) {
      return Math.max(highest, Number(record.id) || 0);
    }, 0) + 1;
  }

  function persist() {
    storage.write(state);
  }

  /** All assets, in registry order. */
  function assets() {
    return ensure().assets;
  }

  /** One asset by id, or null. */
  function asset(assetId) {
    return assets().filter(function (item) {
      return item.id === assetId;
    })[0] || null;
  }

  /** All maintenance records. */
  function records() {
    return ensure().records;
  }

  /** One maintenance record by id, or null. */
  function record(recordId) {
    var wanted = Number(recordId);
    return records().filter(function (item) {
      return Number(item.id) === wanted;
    })[0] || null;
  }

  /** Records of one asset, newest first. */
  function recordsForAsset(assetId) {
    return records().filter(function (item) {
      return item.assetId === assetId;
    }).sort(function (left, right) {
      return right.performedOn < left.performedOn ? -1 : right.performedOn > left.performedOn ? 1 : 0;
    });
  }

  /** Add a record and return it. */
  function createRecord(values) {
    var current = ensure();
    var created = assign({ id: current.nextRecordId }, values);
    current.nextRecordId += 1;
    current.records.push(created);
    persist();
    return created;
  }

  /** Change a record in place and return it, or null when it does not exist. */
  function updateRecord(recordId, values) {
    var existing = record(recordId);
    if (!existing) {
      return null;
    }
    assign(existing, values);
    persist();
    return existing;
  }

  /** Delete a record. Returns true when something was removed. */
  function deleteRecord(recordId) {
    var current = ensure();
    var wanted = Number(recordId);
    var remaining = current.records.filter(function (item) {
      return Number(item.id) !== wanted;
    });
    if (remaining.length === current.records.length) {
      return false;
    }
    current.records = remaining;
    persist();
    return true;
  }

  /** Put the demo data back. */
  function reset() {
    state = freshState();
    persist();
  }

  /** The whole data set as pretty JSON, for the backup download. */
  function backupJson() {
    var current = ensure();
    return JSON.stringify({
      assets: current.assets,
      maintenance: current.records.map(function (item) {
        return assign({ code: recordCode(item) }, item);
      })
    }, null, 2);
  }

  /** Human readable reference of a record, e.g. MNT-0007. */
  function recordCode(item) {
    var number = String(Number(item.id) || 0);
    while (number.length < 4) {
      number = '0' + number;
    }
    return 'MNT-' + number;
  }

  /** Copy the defined keys of source onto target. */
  function assign(target, source) {
    Object.keys(source).forEach(function (key) {
      if (source[key] !== undefined) {
        target[key] = source[key];
      }
    });
    return target;
  }

  data.repository = {
    assets: assets,
    asset: asset,
    records: records,
    record: record,
    recordsForAsset: recordsForAsset,
    createRecord: createRecord,
    updateRecord: updateRecord,
    deleteRecord: deleteRecord,
    reset: reset,
    backupJson: backupJson,
    recordCode: recordCode
  };
}(window.AssetEra.data));
