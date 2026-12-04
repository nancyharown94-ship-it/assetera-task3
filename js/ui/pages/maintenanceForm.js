/**
 * The two maintenance forms:
 *
 * - create / edit a visit (all fields)
 * - complete a scheduled visit (only what really happened)
 *
 * Validation lives in the domain layer; these screens only render its result.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.ui = window.AssetEra.ui || {};
window.AssetEra.ui.pages = window.AssetEra.ui.pages || {};

(function (pages, ui) {
  'use strict';

  var dom = ui.dom;
  var domain = window.AssetEra.domain;
  var formRules = domain.maintenanceForm;

  /* ------------------------------------------------------------ create/edit */

  function renderForm(ctx) {
    var isEdit = ctx.route.action === 'edit';
    var record = isEdit ? ctx.repo.record(ctx.route.id) : null;

    if (isEdit && !record) {
      return notFound();
    }

    var values = record ? formRules.recordToForm(record) : formRules.blankForm(ctx.params.get('asset') || '');
    var suggested = formRules.suggestNextDue(values.performedOn, values.type);
    if (!record && !values.nextDueOn) {
      values.nextDueOn = suggested;
    }

    var fields = assetField(ctx, values) +
      selectField('type', 'نوع الصيانة', formRules.TYPES, values.type) +
      selectField('status', 'الحالة', formRules.STATUSES, values.status) +
      inputField('performedOn', 'تاريخ الصيانة', 'date', values.performedOn, true) +
      inputField('nextDueOn', 'الصيانة القادمة', 'date', values.nextDueOn, false,
        '<span class="hint" data-hint="next-due">المقترح حسب النوع: ' + dom.date(suggested) + '</span>') +
      inputField('technician', 'الفني المسؤول', 'text', values.technician, false, '', 'اسم الفني أو الفريق') +
      inputField('vendor', 'المورد / الجهة', 'text', values.vendor, false, '', 'شركة الصيانة') +
      textareaField('description', 'وصف العمل', values.description, 'ما تم تنفيذه أو المقرر تنفيذه') +
      inputField('cost', 'التكلفة', 'number', values.cost, false, '', '0') +
      inputField('downtimeHours', 'مدة التوقف (ساعة)', 'number', values.downtimeHours, false, '', '0');

    var form = '<form class="form" data-form="maintenance" novalidate>' +
      '<div class="form-body">' + fields + '</div>' +
      '<div class="form-actions">' +
        '<button class="btn" type="submit">' + (isEdit ? 'حفظ التعديلات' : 'حفظ العملية') + '</button>' +
        '<a class="btn-text is-quiet" href="#/maintenance">إلغاء</a>' +
      '</div>' +
    '</form>';

    return backLink('#/maintenance', 'رجوع إلى سجل الصيانة') + dom.panel({
      title: 'بيانات العملية',
      meta: isEdit ? 'المرجع ' + ctx.repo.recordCode(record) : 'املأ الحقول ثم احفظ',
      body: form
    });
  }

  function assetField(ctx, values) {
    var options = ['<option value="">— اختر الأصل —</option>'].concat(
      ctx.repo.assets().map(function (asset) {
        return '<option value="' + dom.escape(asset.id) + '"' +
          (asset.id === values.assetId ? ' selected' : '') + '>' +
          dom.escape(asset.code + ' — ' + asset.name) + '</option>';
      })
    ).join('');

    return '<div class="field is-wide"><label for="assetId">الأصل <span class="required">*</span></label>' +
      '<select class="select" id="assetId" name="assetId">' + options + '</select></div>';
  }

  function selectField(name, label, options, value) {
    var html = Object.keys(options).map(function (key) {
      return '<option value="' + dom.escape(key) + '"' + (key === value ? ' selected' : '') + '>' +
        dom.escape(options[key]) + '</option>';
    }).join('');

    return '<div class="field"><label for="' + name + '">' + dom.escape(label) + '</label>' +
      '<select class="select" id="' + name + '" name="' + name + '">' + html + '</select></div>';
  }

  function inputField(name, label, type, value, required, extra, placeholder) {
    var step = type === 'number' ? ' min="0" step="1"' : '';
    return '<div class="field"><label for="' + name + '">' + dom.escape(label) +
      (required ? ' <span class="required">*</span>' : '') + '</label>' +
      '<input class="input" type="' + type + '" id="' + name + '" name="' + name + '"' + step +
      ' value="' + dom.escape(value) + '"' +
      (placeholder ? ' placeholder="' + dom.escape(placeholder) + '"' : '') + '>' +
      (extra || '') + '</div>';
  }

  function textareaField(name, label, value, placeholder) {
    return '<div class="field is-wide"><label for="' + name + '">' + dom.escape(label) +
      ' <span class="required">*</span></label>' +
      '<textarea class="textarea" id="' + name + '" name="' + name + '" placeholder="' +
      dom.escape(placeholder) + '">' + dom.escape(value) + '</textarea></div>';
  }

  function bindForm(root, ctx) {
    var form = root.querySelector('[data-form="maintenance"]');
    if (!form) {
      return;
    }

    var isEdit = ctx.route.action === 'edit';
    var nextDue = form.elements.nextDueOn;
    var hint = root.querySelector('[data-hint="next-due"]');
    var nextDueTouched = isEdit && Boolean(nextDue.value);

    function refreshHint() {
      var suggested = formRules.suggestNextDue(form.elements.performedOn.value, form.elements.type.value);
      if (hint) {
        hint.textContent = 'المقترح حسب النوع: ' +
          (suggested ? domain.formatting.formatDate(suggested) : '—');
      }
      if (!nextDueTouched) {
        nextDue.value = suggested;
      }
    }

    nextDue.addEventListener('input', function () {
      nextDueTouched = true;
    });
    form.elements.type.addEventListener('change', refreshHint);
    form.elements.performedOn.addEventListener('change', refreshHint);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var result = formRules.buildValues(readValues(form), function (assetId) {
        return Boolean(ctx.repo.asset(assetId));
      });

      if (Object.keys(result.errors).length > 0) {
        dom.applyErrors(root, result.errors);
        return;
      }

      if (isEdit) {
        ctx.repo.updateRecord(ctx.route.id, result.values);
        ctx.toast('تم تحديث سجل الصيانة.', 'success');
      } else {
        ctx.repo.createRecord(result.values);
        ctx.toast('تم تسجيل عملية الصيانة بنجاح.', 'success');
      }
      ctx.navigate('#/maintenance');
    });
  }

  function readValues(form) {
    return {
      assetId: form.elements.assetId.value,
      type: form.elements.type.value,
      status: form.elements.status.value,
      performedOn: form.elements.performedOn.value,
      nextDueOn: form.elements.nextDueOn.value,
      technician: form.elements.technician.value,
      vendor: form.elements.vendor.value,
      description: form.elements.description.value,
      cost: form.elements.cost.value,
      downtimeHours: form.elements.downtimeHours.value
    };
  }

  /* --------------------------------------------------------------- complete */

  function renderComplete(ctx) {
    var record = ctx.repo.record(ctx.route.id);
    if (!record) {
      return notFound();
    }
    var asset = ctx.repo.asset(record.assetId);

    var summary = dom.panel({
      title: record.description,
      meta: (asset ? dom.escape(asset.code + ' — ' + asset.name) : '') +
        ' · ' + dom.date(record.performedOn) + ' · ' +
        dom.escape(record.technician || 'بدون فني محدد'),
      body: '<div class="panel-body">' + dom.facts([
        dom.fact({ label: 'النوع', value: dom.escape(formRules.TYPES[record.type] || record.type) }),
        dom.fact({ label: 'الحالة', value: dom.escape('مجدولة') }),
        dom.fact({
          label: 'التكلفة المقدرة',
          value: dom.moneyValue(record.cost),
          unit: domain.formatting.currency
        })
      ]) + '</div>'
    });

    var fields = inputField('performedOn', 'تاريخ التنفيذ', 'date', record.performedOn, true) +
      inputField('nextDueOn', 'الصيانة القادمة', 'date',
        formRules.suggestNextDue(record.performedOn, record.type), false) +
      inputField('cost', 'التكلفة الفعلية', 'number', String(record.cost || 0), false, '', '0') +
      inputField('downtimeHours', 'مدة التوقف (ساعة)', 'number',
        String(record.downtimeHours || 0), false, '', '0') +
      inputField('technician', 'الفني المنفذ', 'text', record.technician, false);

    var form = '<form class="form" data-form="complete" novalidate>' +
      '<div class="form-body">' + fields + '</div>' +
      '<div class="form-actions">' +
        '<button class="btn" type="submit">تأكيد الإتمام</button>' +
        '<a class="btn-text is-quiet" href="#/maintenance">إلغاء</a>' +
      '</div>' +
    '</form>';

    return backLink('#/maintenance', 'رجوع إلى سجل الصيانة') + summary +
      dom.panel({ title: 'ما تم فعليًا', body: form });
  }

  function bindComplete(root, ctx) {
    var form = root.querySelector('[data-form="complete"]');
    if (!form) {
      return;
    }
    var record = ctx.repo.record(ctx.route.id);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!record) {
        return;
      }
      var result = formRules.buildCompletion(record, {
        performedOn: form.elements.performedOn.value,
        nextDueOn: form.elements.nextDueOn.value,
        cost: form.elements.cost.value,
        downtimeHours: form.elements.downtimeHours.value,
        technician: form.elements.technician.value
      });

      if (Object.keys(result.errors).length > 0) {
        dom.applyErrors(root, result.errors);
        return;
      }

      ctx.repo.updateRecord(record.id, result.values);
      ctx.toast('تم إتمام عملية الصيانة.', 'success');
      ctx.navigate('#/maintenance');
    });
  }

  function backLink(href, label) {
    return '<a class="back-link" href="' + href + '">' + dom.escape(label) + '</a>';
  }

  function notFound() {
    return backLink('#/maintenance', 'رجوع إلى سجل الصيانة') +
      dom.panel({ title: 'سجل الصيانة', body: dom.empty('سجل الصيانة غير موجود.') });
  }

  pages.maintenanceForm = {
    key: 'maintenance',
    title: 'تسجيل عملية صيانة',
    meta: 'أدخل بيانات العمل المنفذ أو المجدول',
    render: renderForm,
    bind: bindForm,
    titleFor: function (ctx) {
      return ctx.route.action === 'edit' ? 'تعديل سجل صيانة' : 'تسجيل عملية صيانة';
    },
    metaFor: function (ctx) {
      var record = ctx.route.action === 'edit' ? ctx.repo.record(ctx.route.id) : null;
      return record ? 'المرجع ' + ctx.repo.recordCode(record) : 'أدخل بيانات العمل المنفذ أو المجدول';
    }
  };

  pages.maintenanceComplete = {
    key: 'maintenance',
    title: 'إتمام عملية صيانة',
    meta: 'سجّل ما تم فعليًا في الزيارة',
    render: renderComplete,
    bind: bindComplete
  };
}(window.AssetEra.ui.pages = window.AssetEra.ui.pages || {}, window.AssetEra.ui));
