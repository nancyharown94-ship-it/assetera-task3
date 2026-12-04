/**
 * Demo data - the same 12 assets and 16 maintenance records as the Python
 * version, so every screen has something real to work with.
 *
 * The asset registry belongs to Task 1 / Task 2; this module only carries a
 * copy so the maintenance and accounting features can run without a server.
 */
window.AssetEra = window.AssetEra || {};
window.AssetEra.data = window.AssetEra.data || {};

(function (data) {
  'use strict';

  var ASSETS = [
  {
    "id": "AST-0001",
    "code": "AE-LAP-014",
    "name": "لابتوب Dell Latitude 5440",
    "category": "حاسبات",
    "department": "تقنية المعلومات",
    "location": "المقر الرئيسي — الدور الثاني",
    "custodian": "أحمد مصطفى",
    "purchaseDate": "2022-03-15",
    "cost": 32000,
    "salvageValue": 4000,
    "usefulLifeYears": 4,
    "status": "active"
  },
  {
    "id": "AST-0002",
    "code": "AE-LAP-021",
    "name": "لابتوب HP ProBook 450 G9",
    "category": "حاسبات",
    "department": "تقنية المعلومات",
    "location": "المقر الرئيسي — الدور الثاني",
    "custodian": "منى عبد الرحمن",
    "purchaseDate": "2023-09-01",
    "cost": 27500,
    "salvageValue": 3500,
    "usefulLifeYears": 4,
    "status": "active"
  },
  {
    "id": "AST-0003",
    "code": "AE-PRN-003",
    "name": "طابعة Canon iR2625",
    "category": "طابعات",
    "department": "الشؤون الإدارية",
    "location": "المقر الرئيسي — الدور الأول",
    "custodian": "سامح فؤاد",
    "purchaseDate": "2019-06-10",
    "cost": 18000,
    "salvageValue": 2000,
    "usefulLifeYears": 6,
    "status": "active"
  },
  {
    "id": "AST-0004",
    "code": "AE-PRN-007",
    "name": "طابعة HP LaserJet M404",
    "category": "طابعات",
    "department": "الإدارة المالية",
    "location": "المقر الرئيسي — الدور الأول",
    "custodian": "هبة كمال",
    "purchaseDate": "2021-11-20",
    "cost": 9500,
    "salvageValue": 1000,
    "usefulLifeYears": 5,
    "status": "active"
  },
  {
    "id": "AST-0005",
    "code": "AE-FUR-032",
    "name": "مكتب تنفيذي خشبي",
    "category": "أثاث",
    "department": "الإدارة العليا",
    "location": "المقر الرئيسي — الدور الثالث",
    "custodian": "كريم عبد الله",
    "purchaseDate": "2018-01-05",
    "cost": 12000,
    "salvageValue": 1200,
    "usefulLifeYears": 10,
    "status": "active"
  },
  {
    "id": "AST-0006",
    "code": "AE-FUR-045",
    "name": "طقم كراسي اجتماعات (12 كرسي)",
    "category": "أثاث",
    "department": "قاعة الاجتماعات",
    "location": "المقر الرئيسي — الدور الثالث",
    "custodian": "إدارة المرافق",
    "purchaseDate": "2020-04-12",
    "cost": 24000,
    "salvageValue": 2400,
    "usefulLifeYears": 8,
    "status": "active"
  },
  {
    "id": "AST-0007",
    "code": "AE-AC-009",
    "name": "مكيف سبليت 2.25 حصان",
    "category": "تكييف",
    "department": "إدارة المرافق",
    "location": "المقر الرئيسي — الدور الثاني",
    "custodian": "إدارة المرافق",
    "purchaseDate": "2021-07-01",
    "cost": 21000,
    "salvageValue": 2000,
    "usefulLifeYears": 7,
    "status": "active"
  },
  {
    "id": "AST-0008",
    "code": "AE-SRV-001",
    "name": "سيرفر Dell PowerEdge R750",
    "category": "شبكات",
    "department": "تقنية المعلومات",
    "location": "غرفة السيرفرات",
    "custodian": "أحمد مصطفى",
    "purchaseDate": "2022-10-10",
    "cost": 210000,
    "salvageValue": 20000,
    "usefulLifeYears": 5,
    "status": "active"
  },
  {
    "id": "AST-0009",
    "code": "AE-PRJ-004",
    "name": "بروجكتر Epson EB-2250U",
    "category": "أجهزة عرض",
    "department": "قاعة الاجتماعات",
    "location": "المقر الرئيسي — الدور الثالث",
    "custodian": "إدارة المرافق",
    "purchaseDate": "2019-09-25",
    "cost": 26000,
    "salvageValue": 3000,
    "usefulLifeYears": 5,
    "status": "active"
  },
  {
    "id": "AST-0010",
    "code": "AE-NET-012",
    "name": "سويتش Cisco Catalyst 24 منفذ",
    "category": "شبكات",
    "department": "تقنية المعلومات",
    "location": "غرفة السيرفرات",
    "custodian": "أحمد مصطفى",
    "purchaseDate": "2020-02-18",
    "cost": 34000,
    "salvageValue": 4000,
    "usefulLifeYears": 6,
    "status": "active"
  },
  {
    "id": "AST-0011",
    "code": "AE-LAP-033",
    "name": "لابتوب Lenovo ThinkPad E15",
    "category": "حاسبات",
    "department": "المبيعات",
    "location": "فرع مدينة نصر",
    "custodian": "نادية سمير",
    "purchaseDate": "2024-05-20",
    "cost": 29000,
    "salvageValue": 3500,
    "usefulLifeYears": 4,
    "status": "active"
  },
  {
    "id": "AST-0012",
    "code": "AE-FUR-060",
    "name": "دواليب أرشيف معدنية (6 وحدات)",
    "category": "أثاث",
    "department": "الأرشيف",
    "location": "المقر الرئيسي — البدروم",
    "custodian": "إدارة المرافق",
    "purchaseDate": "2017-03-30",
    "cost": 15000,
    "salvageValue": 1500,
    "usefulLifeYears": 12,
    "status": "active"
  }
];

  var MAINTENANCE = [
  {
    "id": 1,
    "assetId": "AST-0001",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2025-09-14",
    "nextDueOn": "2026-03-14",
    "technician": "م. طارق السيد",
    "vendor": "شركة النيل للصيانة",
    "description": "تنظيف داخلي وتغيير المعجون الحراري للمعالج",
    "cost": 350,
    "downtimeHours": 3
  },
  {
    "id": 2,
    "assetId": "AST-0001",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2026-04-02",
    "nextDueOn": "2026-10-02",
    "technician": "م. طارق السيد",
    "vendor": "شركة النيل للصيانة",
    "description": "استبدال البطارية ولوحة المفاتيح",
    "cost": 1800,
    "downtimeHours": 6
  },
  {
    "id": 3,
    "assetId": "AST-0002",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2026-08-10",
    "nextDueOn": "2027-02-10",
    "technician": "م. طارق السيد",
    "vendor": "شركة النيل للصيانة",
    "description": "صيانة دورية: تنظيف وتحديث النظام وفحص القرص",
    "cost": 400,
    "downtimeHours": 2
  },
  {
    "id": 4,
    "assetId": "AST-0003",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2025-05-19",
    "nextDueOn": "2025-11-19",
    "technician": "فني كانون",
    "vendor": "كانون مصر",
    "description": "استبدال وحدة الدرام",
    "cost": 1900,
    "downtimeHours": 8
  },
  {
    "id": 5,
    "assetId": "AST-0003",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2026-01-12",
    "nextDueOn": "2026-07-12",
    "technician": "فني كانون",
    "vendor": "كانون مصر",
    "description": "إصلاح وحدة التسخين (Fuser)",
    "cost": 2400,
    "downtimeHours": 10
  },
  {
    "id": 6,
    "assetId": "AST-0003",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2026-06-03",
    "nextDueOn": "2026-12-03",
    "technician": "فني كانون",
    "vendor": "كانون مصر",
    "description": "استبدال بكرة السحب ومجموعة التغذية",
    "cost": 3100,
    "downtimeHours": 12
  },
  {
    "id": 7,
    "assetId": "AST-0003",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2026-09-21",
    "nextDueOn": "2026-12-15",
    "technician": "فني كانون",
    "vendor": "كانون مصر",
    "description": "إصلاح عطل متكرر في وحدة الطباعة المزدوجة",
    "cost": 4200,
    "downtimeHours": 16
  },
  {
    "id": 8,
    "assetId": "AST-0004",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2026-06-18",
    "nextDueOn": "2026-12-18",
    "technician": "م. هاني رمزي",
    "vendor": "شركة النيل للصيانة",
    "description": "تنظيف وحدات التغذية وفحص خرطوشة الحبر",
    "cost": 300,
    "downtimeHours": 2
  },
  {
    "id": 9,
    "assetId": "AST-0004",
    "type": "preventive",
    "status": "scheduled",
    "performedOn": "2026-12-18",
    "nextDueOn": "2027-06-18",
    "technician": "م. هاني رمزي",
    "vendor": "شركة النيل للصيانة",
    "description": "صيانة نصف سنوية مجدولة",
    "cost": 0,
    "downtimeHours": 0
  },
  {
    "id": 10,
    "assetId": "AST-0006",
    "type": "inspection",
    "status": "completed",
    "performedOn": "2026-02-10",
    "nextDueOn": "2027-02-10",
    "technician": "فريق المرافق",
    "vendor": "إدارة المرافق",
    "description": "فحص ثبات الكراسي وتغيير القواعد التالفة",
    "cost": 450,
    "downtimeHours": 0
  },
  {
    "id": 11,
    "assetId": "AST-0007",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2026-05-20",
    "nextDueOn": "2026-11-20",
    "technician": "م. شريف عادل",
    "vendor": "التبريد الحديث",
    "description": "تنظيف الفلاتر وفحص غاز التبريد",
    "cost": 600,
    "downtimeHours": 2
  },
  {
    "id": 12,
    "assetId": "AST-0008",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2026-09-05",
    "nextDueOn": "2027-03-05",
    "technician": "م. أحمد فتحي",
    "vendor": "Dell Egypt",
    "description": "فحص الأقراص والمراوح وتحديث البرامج الثابتة",
    "cost": 2500,
    "downtimeHours": 4
  },
  {
    "id": 13,
    "assetId": "AST-0008",
    "type": "preventive",
    "status": "scheduled",
    "performedOn": "2027-01-20",
    "nextDueOn": "2027-07-20",
    "technician": "م. أحمد فتحي",
    "vendor": "Dell Egypt",
    "description": "صيانة وقائية مجدولة وفحص نسخ الاحتياطي",
    "cost": 0,
    "downtimeHours": 0
  },
  {
    "id": 14,
    "assetId": "AST-0009",
    "type": "corrective",
    "status": "completed",
    "performedOn": "2026-07-11",
    "nextDueOn": "2026-10-11",
    "technician": "م. وليد حسن",
    "vendor": "إبسون مصر",
    "description": "استبدال لمبة البروجكتر وتنظيف العدسة",
    "cost": 3800,
    "downtimeHours": 5
  },
  {
    "id": 15,
    "assetId": "AST-0010",
    "type": "preventive",
    "status": "completed",
    "performedOn": "2026-04-14",
    "nextDueOn": "2027-04-14",
    "technician": "م. أحمد فتحي",
    "vendor": "Cisco Partner",
    "description": "تحديث النظام وفحص المنافذ والتهوية",
    "cost": 900,
    "downtimeHours": 1
  },
  {
    "id": 16,
    "assetId": "AST-0011",
    "type": "inspection",
    "status": "completed",
    "performedOn": "2026-11-02",
    "nextDueOn": "2027-05-02",
    "technician": "م. طارق السيد",
    "vendor": "شركة النيل للصيانة",
    "description": "فحص عام وتنظيف وتحديث النظام",
    "cost": 250,
    "downtimeHours": 1
  }
];

  data.seed = {
    assets: ASSETS,
    records: MAINTENANCE,
    nextRecordId: MAINTENANCE.length + 1
  };
}(window.AssetEra.data));
