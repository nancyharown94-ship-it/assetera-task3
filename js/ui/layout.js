/**
 * The frame around every screen: a quiet sidebar, a short page head, and the
 * content area.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};

(function (ui) {
  'use strict';

  var dom = ui.dom;

  var NAV = [
    { key: 'dashboard', href: '#/dashboard', label: 'لوحة التحكم', icon: 'dashboard' },
    { key: 'assets', href: '#/assets', label: 'الأصول', icon: 'assets' },
    { key: 'maintenance', href: '#/maintenance', label: 'الصيانة', icon: 'maintenance' },
    { key: 'accounting', href: '#/accounting', label: 'الإهلاك', icon: 'accounting' },
    { key: 'reports', href: '#/reports', label: 'التقارير', icon: 'reports' }
  ];

  function navLink(item, page) {
    var active = item.key === page ? ' is-active' : '';
    return '<a class="nav-link' + active + '" href="' + item.href + '">' +
      dom.icon(item.icon) + '<span>' + dom.escape(item.label) + '</span></a>';
  }

  function sidebar(page) {
    return '<aside class="sidebar" aria-label="التنقل">' +
      '<a class="brand" href="#/dashboard">' +
        '<span class="brand-mark" aria-hidden="true">AE</span>' +
        '<span class="brand-text"><strong>AssetEra</strong><small>Task 3</small></span>' +
      '</a>' +
      '<nav class="nav">' + NAV.map(function (item) {
        return navLink(item, page);
      }).join('') + '</nav>' +
      '<div class="sidebar-foot">' +
        '<span class="tag">الصيانة والإهلاك</span>' +
        '<button type="button" class="link-button" data-action="reset-data">إعادة تعيين البيانات</button>' +
      '</div>' +
    '</aside>';
  }

  function header(options) {
    return '<header class="page-head">' +
      '<div>' +
        '<h1>' + dom.escape(options.title) + '</h1>' +
        (options.meta ? '<p class="page-meta">' + options.meta + '</p>' : '') +
      '</div>' +
      (options.actions ? '<div class="page-actions">' + options.actions + '</div>' : '') +
    '</header>';
  }

  /**
   * Build the frame with the screen inside it.
   *
   * @param {object} options page, title, meta, actions, content
   */
  function shell(options) {
    return '<div class="shell">' + sidebar(options.page) +
      '<main class="main">' + header(options) +
        '<div class="view" id="view">' + options.content + '</div>' +
      '</main></div>';
  }

  /** Shown when the browser refuses to keep data between visits. */
  function storageWarning() {
    return dom.notice('هذا المتصفح لا يسمح بحفظ البيانات، لذلك ستبقى التعديلات في هذه ' +
      'الجلسة فقط. افتح الملف في Chrome أو Edge ليتم الحفظ.', 'storage-warning');
  }

  ui.layout = {
    NAV: NAV,
    shell: shell,
    storageWarning: storageWarning
  };
}(window.AssetEra.ui));
