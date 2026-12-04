/**
 * Persistence: one localStorage key holding the whole data set.
 *
 * localStorage is not always available (private mode, some browsers block it
 * for local files). When it is missing the app keeps working for the session
 * and says so, instead of failing on the first save.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.data = window.AssetEra.data || {};

(function (data) {
  'use strict';

  var KEY = 'assetera-task3:data:v1';
  var memory = null;
  var usable = detect();

  /** Check once, at load, whether localStorage really accepts writes. */
  function detect() {
    try {
      var probe = KEY + ':probe';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (error) {
      return false;
    }
  }

  /** True when data survives a page reload. */
  function isAvailable() {
    return usable;
  }

  /** Read the stored data set, or null when nothing is stored yet. */
  function read() {
    if (!usable) {
      return memory;
    }
    try {
      var raw = window.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return memory;
    }
  }

  /** Store the whole data set. Returns true when it was written to disk. */
  function write(state) {
    memory = state;
    if (!usable) {
      return false;
    }
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      usable = false;
      return false;
    }
  }

  /** Forget the stored data set. */
  function clear() {
    memory = null;
    if (!usable) {
      return;
    }
    try {
      window.localStorage.removeItem(KEY);
    } catch (error) {
      usable = false;
    }
  }

  data.storage = {
    key: KEY,
    isAvailable: isAvailable,
    read: read,
    write: write,
    clear: clear
  };
}(window.AssetEra.data));
