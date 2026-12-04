/**
 * Maintenance form rules: defaults, the suggested next date, and validation.
 *
 * The form is the only place where the user types data, so all of its rules
 * live here and not in the view: the view only renders what these functions
 * return.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.domain = window.AssetEra.domain || {};

(function (domain) {
  'use strict';

  var dates = domain.dates;

  var TYPES = {
    preventive: 'وقائية',
    corrective: 'تصحيحية',
    inspection: 'فحص'
  };

  var STATUSES = {
    completed: 'تمت',
    scheduled: 'مجدولة'
  };

  var ASSET_STATUSES = {
    active: 'قيد الاستخدام',
    retired: 'مستبعد'
  };

  /** Months until the next visit, by type of work. */
  var NEXT_DUE_MONTHS = {
    preventive: 6,
    corrective: 3,
    inspection: 12
  };

  var MIN_DESCRIPTION_LENGTH = 3;

  /** A blank form, optionally pre-filled with one asset. */
  function blankForm(assetId) {
    return {
      assetId: assetId || '',
      type: 'preventive',
      status: 'completed',
      performedOn: dates.toIso(dates.today()),
      nextDueOn: '',
      technician: '',
      vendor: '',
      description: '',
      cost: '',
      downtimeHours: ''
    };
  }

  /** Turn a stored record back into the shape the form edits. */
  function recordToForm(record) {
    return {
      assetId: record.assetId,
      type: record.type,
      status: record.status,
      performedOn: record.performedOn,
      nextDueOn: record.nextDueOn || '',
      technician: record.technician,
      vendor: record.vendor,
      description: record.description,
      cost: String(record.cost),
      downtimeHours: String(record.downtimeHours)
    };
  }

  /** Suggest the next visit date from the date and the type of work. */
  function suggestNextDue(performedOn, type) {
    var start = dates.parseIso(performedOn);
    if (!start) {
      return '';
    }
    var months = NEXT_DUE_MONTHS[type] || 6;
    return dates.toIso(dates.addMonths(start, months));
  }

  /**
   * Read and validate a submitted form.
   *
   * @param {object}   form        raw values as strings
   * @param {function} assetExists predicate used to check the chosen asset
   * @returns {{values: object, errors: object}}
   */
  function buildValues(form, assetExists) {
    var errors = {};
    var assetId = trim(form.assetId);
    var type = trim(form.type);
    var status = trim(form.status);
    var performedOn = trim(form.performedOn);
    var nextDueOn = trim(form.nextDueOn);
    var description = trim(form.description);

    if (!assetId || !assetExists(assetId)) {
      errors.assetId = 'اختر أصلًا صحيحًا.';
    }
    if (!Object.prototype.hasOwnProperty.call(TYPES, type)) {
      errors.type = 'نوع الصيانة غير صحيح.';
    }
    if (!Object.prototype.hasOwnProperty.call(STATUSES, status)) {
      errors.status = 'حالة الصيانة غير صحيحة.';
    }
    if (!performedOn) {
      errors.performedOn = 'تاريخ الصيانة مطلوب.';
    } else if (!dates.parseIso(performedOn)) {
      errors.performedOn = 'تاريخ الصيانة غير صحيح.';
    }
    if (nextDueOn) {
      if (!dates.parseIso(nextDueOn)) {
        errors.nextDueOn = 'تاريخ الصيانة القادمة غير صحيح.';
      } else if (performedOn && nextDueOn < performedOn) {
        errors.nextDueOn = 'تاريخ الصيانة القادمة يجب ألا يسبق تاريخ الصيانة.';
      }
    }
    if (description.length < MIN_DESCRIPTION_LENGTH) {
      errors.description = 'وصف العمل مطلوب (3 أحرف على الأقل).';
    }

    return {
      values: {
        assetId: assetId,
        type: type,
        status: status,
        performedOn: performedOn,
        nextDueOn: nextDueOn || '',
        technician: trim(form.technician),
        vendor: trim(form.vendor),
        description: description,
        cost: parseAmount(form.cost, 'التكلفة', errors, 'cost'),
        downtimeHours: parseAmount(form.downtimeHours, 'مدة التوقف', errors, 'downtimeHours')
      },
      errors: errors
    };
  }

  /**
   * Validate the "complete a scheduled visit" form: only the real date, cost,
   * downtime and technician are asked for; the rest is kept from the record.
   */
  function buildCompletion(record, form) {
    var errors = {};
    var performedOn = trim(form.performedOn) || record.performedOn;
    var nextDueOn = trim(form.nextDueOn);

    if (!dates.parseIso(performedOn)) {
      errors.performedOn = 'تاريخ التنفيذ غير صحيح.';
    }
    if (nextDueOn && !dates.parseIso(nextDueOn)) {
      errors.nextDueOn = 'تاريخ الصيانة القادمة غير صحيح.';
    }

    var values = {
      assetId: record.assetId,
      type: record.type,
      status: 'completed',
      performedOn: performedOn,
      nextDueOn: nextDueOn || '',
      technician: trim(form.technician) || record.technician,
      vendor: record.vendor,
      description: record.description,
      cost: parseAmount(form.cost, 'التكلفة', errors, 'cost'),
      downtimeHours: parseAmount(form.downtimeHours, 'مدة التوقف', errors, 'downtimeHours')
    };

    return { values: values, errors: errors };
  }

  /** Parse a money or hours field; empty means zero. */
  function parseAmount(value, label, errors, field) {
    var text = trim(value).replace(/,/g, '');
    if (text === '') {
      return 0;
    }
    var number = Number(text);
    if (isNaN(number)) {
      errors[field] = label + ' يجب أن تكون رقمًا.';
      return 0;
    }
    if (number < 0) {
      errors[field] = label + ' لا يمكن أن تكون سالبة.';
      return 0;
    }
    return number;
  }

  function trim(value) {
    return (value === null || value === undefined ? '' : String(value)).trim();
  }

  domain.maintenanceForm = {
    TYPES: TYPES,
    STATUSES: STATUSES,
    ASSET_STATUSES: ASSET_STATUSES,
    NEXT_DUE_MONTHS: NEXT_DUE_MONTHS,
    blankForm: blankForm,
    recordToForm: recordToForm,
    suggestNextDue: suggestNextDue,
    buildValues: buildValues,
    buildCompletion: buildCompletion
  };
}(window.AssetEra.domain));
