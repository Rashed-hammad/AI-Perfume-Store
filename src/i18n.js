import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/** Shop name shown in the dashboard. Set VITE_SHOP_NAME per client deployment. */
export const SHOP_NAME = import.meta.env.VITE_SHOP_NAME || 'Maison Oud';

const en = {
  'app.name': SHOP_NAME,
  'app.subtitle': 'Dashboard',
  'lang.toggle': 'ع',
  'lang.toggleLabel': 'Switch to Arabic',
  'auth.signOut': 'Sign out',

  'login.title': 'Sign in',
  'login.subtitle': 'Owner dashboard',
  'login.email': 'Email',
  'login.password': 'Password',
  'login.submit': 'Sign in',
  'login.wrong': 'Wrong email or password',
  'login.missing': 'Enter your email and password',

  'notAdmin.title': 'No access',
  'notAdmin.body': 'This account has no access to the dashboard',

  'config.missing': 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',

  'products.search': 'Search name or brand',
  'products.filter.all': 'All',
  'products.lowOnly': 'Low stock only',
  'products.showHidden': 'Show hidden',
  'products.add': '+ Add perfume',
  'products.refresh': 'Refresh',
  'products.summary.total': '{n} perfumes',
  'products.summary.out': '{n} out of stock',
  'products.summary.low': '{n} low stock',
  'products.empty': 'No perfumes match your filters',
  'products.emptyAll': 'No perfumes yet',
  'products.loadError': 'Could not load perfumes',
  'products.retry': 'Try again',

  'col.name': 'Name',
  'col.gender': 'Gender',
  'col.size': 'Size',
  'col.price': 'Price',
  'col.stock': 'Stock',
  'col.status': 'Status',
  'col.actions': 'Actions',

  'gender.men': 'Men',
  'gender.women': 'Women',
  'gender.unisex': 'Unisex',

  'status.out': 'Out of stock',
  'status.low': 'Low stock',
  'status.in': 'In stock',
  'status.hidden': 'Hidden',

  'stock.label': 'Stock',
  'stock.more': 'Stock…',
  'stock.edit': 'Edit',
  'stock.minus': 'Remove 1',
  'stock.plus': 'Add 1',

  'stockModal.title': 'Change stock',
  'stockModal.current': 'Current stock',
  'stockModal.add': 'Add',
  'stockModal.remove': 'Remove',
  'stockModal.qty': 'Quantity',
  'stockModal.preview': 'Current {from} → New {to}',
  'stockModal.tooMany': 'Cannot remove more than the current stock',
  'stockModal.invalidQty': 'Enter a whole number greater than 0',
  'stockModal.confirm': 'Confirm',
  'stockModal.updated': 'Stock updated',

  'form.addTitle': 'Add perfume',
  'form.editTitle': 'Edit perfume',
  'form.name': 'Name',
  'form.brand': 'Brand',
  'form.gender': 'Gender',
  'form.choose': 'Choose…',
  'form.scentFamily': 'Scent family',
  'form.scentOther': 'Other…',
  'form.scentOtherPlaceholder': 'Type scent family',
  'form.notes': 'Notes',
  'form.notesPlaceholder': 'Top: bergamot; Heart: lavender; Base: ambroxan',
  'form.season': 'Season',
  'form.seasonPlaceholder': 'e.g. summer, all year',
  'form.size': 'Size (ml)',
  'form.price': 'Price ($)',
  'form.threshold': 'Low-stock threshold',
  'form.promo': 'Promo',
  'form.promoPlaceholder': 'Optional offer the bot mentions',
  'form.active': 'Active',
  'form.activeHelp': 'Hidden perfumes are not offered by the bot',
  'form.initialStock': 'Initial stock',
  'form.stockReadonly': 'Use the stock buttons to change stock',
  'form.save': 'Save',
  'form.cancel': 'Cancel',
  'form.added': 'Perfume added',
  'form.saved': 'Changes saved',
  'form.fixErrors': 'Please fix the highlighted fields',

  'valid.required': 'Required',
  'valid.sizePositive': 'Must be greater than 0',
  'valid.nonNegative': 'Must be 0 or more',
  'valid.integer': 'Must be a whole number',

  'scent.fresh': 'Fresh',
  'scent.woody': 'Woody',
  'scent.oriental': 'Oriental',
  'scent.floral': 'Floral',
  'scent.gourmand': 'Gourmand',
  'scent.oud': 'Oud',
  'scent.amber': 'Amber',
  'scent.aquatic': 'Aquatic',
  'scent.fruity': 'Fruity',
  'scent.chypre': 'Chypre',
  'scent.leather': 'Leather',

  'nav.label': 'Sections',
  'nav.products': 'Products',
  'nav.orders': 'Orders',
  'nav.stats': 'Stats',
  'nav.settings': 'Settings',

  'settings.delivery_fee': 'Delivery fee',
  'settings.feeHelp': 'Added to every delivery order. Orders already placed keep their fee.',
  'settings.feeChange': 'New orders: {from} → {to}',
  'settings.invalidFee': 'Delivery fee must be between 0 and 1000',
  'settings.storeInfo': 'Store info',
  'settings.storeInfoHelp': 'The bot uses these answers when customers ask about the shop.',
  'settings.store_name': 'Store name',
  'settings.address': 'Address',
  'settings.maps_url': 'Google Maps link',
  'settings.opening_hours': 'Opening hours',
  'settings.contact_phone': 'Contact phone',
  'settings.instagram': 'Instagram',
  'settings.payment_methods': 'Payment methods',
  'settings.delivery_time': 'Delivery time',
  'settings.return_policy': 'Return policy',
  'settings.extra_info': 'Extra info for the bot',
  'settings.saveN': 'Save {n} change(s)',
  'settings.noChanges': 'No changes',
  'settings.reset': 'Undo',
  'settings.saved': 'Settings saved',
  'settings.loadError': 'Could not load settings',
  'settings.setupMissing': 'Settings are not set up yet. Run supabase/settings_dashboard.sql in Supabase.',

  'stats.period.today': 'Today',
  'stats.period.7d': 'Last 7 days',
  'stats.period.30d': 'Last 30 days',
  'stats.period.all': 'All time',
  'stats.revenue': 'Revenue',
  'stats.revenueHint': 'incl. {fees} delivery fees',
  'stats.revenueSplit': '{shop} in shop · {fees} delivery fees',
  'stats.ordersSplit': '{shop} in shop · {n} cancelled (not counted)',

  'sale.open': 'Sell in shop',
  'sale.title': 'Sale in the shop',
  'sale.add': 'Add perfume',
  'sale.noMatch': 'No perfume in stock matches',
  'sale.inStock': '{n} in stock',
  'sale.unitPrice': 'Price each ($)',
  'sale.remove': 'Remove',
  'sale.maxStock': 'All {n} in stock',
  'sale.notes': 'Note (optional)',
  'sale.notesPlaceholder': 'e.g. 10% discount, paid by Whish',
  'sale.pickFirst': 'Pick a perfume',
  'sale.confirm': 'Record sale · {n} item(s) · {total}',
  'sale.done': 'Sale #{n} recorded · {total}',
  'sale.err.stock': 'Only {n} of {name} left in stock',
  'sale.err.price': 'Check the prices',
  'sale.setupMissing': 'Shop sales are not set up yet. Run supabase/shop_sales.sql in Supabase.',
  'order.shopSale': 'Shop sale',
  'order.soldInShop': 'Sold in the shop',
  'order.cancelSale': 'Cancel sale (mistake)',
  'orders.cancelSaleTitle': 'Cancel shop sale #{n}?',
  'orders.cancelSaleNoUndo': 'Use this only to fix a mistake. This can’t be undone.',
  'stats.orders': 'Orders',
  'stats.ordersHint': '{n} cancelled (not counted)',
  'stats.avgOrder': 'Average order',
  'stats.itemsSold': 'Perfumes sold',
  'stats.byStatus': 'Orders by status',
  'stats.bestSellers': 'Best sellers',
  'stats.sold': '{n} sold',
  'stats.noSales': 'No sales in this period',
  'stats.pendingAlert': '{n} orders waiting to be shipped',
  'stats.note': 'Cancelled orders are not included in revenue or best sellers.',
  'stats.loadError': 'Could not load stats',
  'stats.setupMissing': 'Stats are not set up yet. Run supabase/stats_dashboard.sql in Supabase.',

  'orders.search': 'Search order #, phone, name or area',
  'orders.summary.total': '{n} orders',
  'orders.summary.pending': '{n} pending',
  'orders.summary.shipped': '{n} shipped',
  'orders.empty': 'No orders match your filters',
  'orders.emptyAll': 'No orders yet',
  'orders.loadError': 'Could not load orders',
  'orders.updated': 'Order #{n} → {status}',
  'orders.setupMissing': 'Orders are not set up yet. Run supabase/orders_dashboard.sql in Supabase.',
  'orders.err.cancelled': 'This order was cancelled by the customer',
  'orders.err.notFound': 'Order not found',

  'order.number': 'Order #{n}',
  'order.noCustomer': 'Unknown customer',
  'order.subtotal': 'Subtotal',
  'order.delivery': 'Delivery',
  'order.total': 'Total',
  'order.pickup': 'Shop pickup',
  'order.deliverTo': 'Deliver to:',
  'order.changeStatus': 'Status',
  'order.cancelledFinal': 'This order is cancelled. Its stock was returned.',
  'orders.cancelled': 'Order #{n} cancelled · stock returned',
  'orders.cancelTitle': 'Cancel order #{n}?',
  'orders.cancelBody': 'These items go back into stock:',
  'orders.cancelNoUndo': 'This can’t be undone. The customer will see the order as cancelled.',
  'orders.keepOrder': 'Keep order',
  'orders.confirmCancel': 'Cancel order',
  'orders.err.delivered': 'Delivered orders can’t be cancelled',
  'orders.err.outdatedSql': 'The database is out of date. Run the latest supabase/orders_dashboard.sql in Supabase.',
  'order.status.pending': 'Pending',
  'order.status.shipped': 'Shipped',
  'order.status.delivered': 'Delivered',
  'order.status.sold': 'Sold in shop',
  'order.status.cancelled': 'Cancelled',
  'order.status.confirmed': 'Confirmed',

  'errors.permission': "You don't have permission",
  'errors.network': 'Connection problem, try again',
  'common.close': 'Close',
  'common.loading': 'Loading…',
};

const ar = {
  'app.name': SHOP_NAME,
  'app.subtitle': 'لوحة التحكم',
  'lang.toggle': 'EN',
  'lang.toggleLabel': 'Switch to English',
  'auth.signOut': 'تسجيل الخروج',

  'login.title': 'تسجيل الدخول',
  'login.subtitle': 'لوحة تحكم المالك',
  'login.email': 'البريد الإلكتروني',
  'login.password': 'كلمة المرور',
  'login.submit': 'دخول',
  'login.wrong': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  'login.missing': 'أدخل البريد الإلكتروني وكلمة المرور',

  'notAdmin.title': 'لا توجد صلاحية',
  'notAdmin.body': 'هذا الحساب لا يملك صلاحية الدخول إلى لوحة التحكم',

  'config.missing': 'لم يتم إعداد Supabase. أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY إلى ملف ‎.env.local',

  'products.search': 'ابحث بالاسم أو الماركة',
  'products.filter.all': 'الكل',
  'products.lowOnly': 'المخزون القليل فقط',
  'products.showHidden': 'إظهار المخفية',
  'products.add': '+ إضافة عطر',
  'products.refresh': 'تحديث',
  'products.summary.total': '{n} عطر',
  'products.summary.out': '{n} نفد من المخزون',
  'products.summary.low': '{n} مخزون قليل',
  'products.empty': 'لا توجد عطور مطابقة',
  'products.emptyAll': 'لا توجد عطور بعد',
  'products.loadError': 'تعذر تحميل العطور',
  'products.retry': 'إعادة المحاولة',

  'col.name': 'الاسم',
  'col.gender': 'الفئة',
  'col.size': 'الحجم',
  'col.price': 'السعر',
  'col.stock': 'المخزون',
  'col.status': 'الحالة',
  'col.actions': 'إجراءات',

  'gender.men': 'رجالي',
  'gender.women': 'نسائي',
  'gender.unisex': 'للجنسين',

  'status.out': 'نفد من المخزون',
  'status.low': 'مخزون قليل',
  'status.in': 'متوفر',
  'status.hidden': 'مخفي',

  'stock.label': 'المخزون',
  'stock.more': 'المخزون…',
  'stock.edit': 'تعديل',
  'stock.minus': 'إنقاص 1',
  'stock.plus': 'زيادة 1',

  'stockModal.title': 'تعديل المخزون',
  'stockModal.current': 'المخزون الحالي',
  'stockModal.add': 'إضافة',
  'stockModal.remove': 'إنقاص',
  'stockModal.qty': 'الكمية',
  'stockModal.preview': 'الحالي {from} ← الجديد {to}',
  'stockModal.tooMany': 'لا يمكن إنقاص أكثر من المخزون الحالي',
  'stockModal.invalidQty': 'أدخل رقماً صحيحاً أكبر من 0',
  'stockModal.confirm': 'تأكيد',
  'stockModal.updated': 'تم تحديث المخزون',

  'form.addTitle': 'إضافة عطر',
  'form.editTitle': 'تعديل العطر',
  'form.name': 'الاسم',
  'form.brand': 'الماركة',
  'form.gender': 'الفئة',
  'form.choose': 'اختر…',
  'form.scentFamily': 'عائلة العطر',
  'form.scentOther': 'أخرى…',
  'form.scentOtherPlaceholder': 'اكتب عائلة العطر',
  'form.notes': 'المكونات',
  'form.notesPlaceholder': 'Top: bergamot; Heart: lavender; Base: ambroxan',
  'form.season': 'الموسم',
  'form.seasonPlaceholder': 'مثال: summer, all year',
  'form.size': 'الحجم (مل)',
  'form.price': 'السعر ($)',
  'form.threshold': 'حد المخزون القليل',
  'form.promo': 'العرض',
  'form.promoPlaceholder': 'عرض اختياري يذكره البوت',
  'form.active': 'مفعّل',
  'form.activeHelp': 'العطور المخفية لا يعرضها البوت',
  'form.initialStock': 'المخزون الأولي',
  'form.stockReadonly': 'استخدم أزرار المخزون لتغيير الكمية',
  'form.save': 'حفظ',
  'form.cancel': 'إلغاء',
  'form.added': 'تمت إضافة العطر',
  'form.saved': 'تم حفظ التغييرات',
  'form.fixErrors': 'يرجى تصحيح الحقول المحددة',

  'valid.required': 'مطلوب',
  'valid.sizePositive': 'يجب أن يكون أكبر من 0',
  'valid.nonNegative': 'يجب أن يكون 0 أو أكثر',
  'valid.integer': 'يجب أن يكون رقماً صحيحاً',

  'scent.fresh': 'منعش',
  'scent.woody': 'خشبي',
  'scent.oriental': 'شرقي',
  'scent.floral': 'زهري',
  'scent.gourmand': 'حلو (غورماند)',
  'scent.oud': 'عود',
  'scent.amber': 'عنبر',
  'scent.aquatic': 'مائي',
  'scent.fruity': 'فواكه',
  'scent.chypre': 'شيبر',
  'scent.leather': 'جلدي',

  'nav.label': 'الأقسام',
  'nav.products': 'العطور',
  'nav.orders': 'الطلبات',
  'nav.stats': 'الإحصائيات',
  'nav.settings': 'الإعدادات',

  'settings.delivery_fee': 'رسوم التوصيل',
  'settings.feeHelp': 'تُضاف إلى كل طلب توصيل. الطلبات السابقة تحتفظ برسومها.',
  'settings.feeChange': 'الطلبات الجديدة: {from} ← {to}',
  'settings.invalidFee': 'يجب أن تكون رسوم التوصيل بين 0 و 1000',
  'settings.storeInfo': 'معلومات المحل',
  'settings.storeInfoHelp': 'يستخدم البوت هذه المعلومات عندما يسأل الزبائن عن المحل.',
  'settings.store_name': 'اسم المحل',
  'settings.address': 'العنوان',
  'settings.maps_url': 'رابط خرائط Google',
  'settings.opening_hours': 'ساعات العمل',
  'settings.contact_phone': 'رقم التواصل',
  'settings.instagram': 'إنستغرام',
  'settings.payment_methods': 'طرق الدفع',
  'settings.delivery_time': 'مدة التوصيل',
  'settings.return_policy': 'سياسة الإرجاع',
  'settings.extra_info': 'معلومات إضافية للبوت',
  'settings.saveN': 'حفظ ({n}) تغيير',
  'settings.noChanges': 'لا توجد تغييرات',
  'settings.reset': 'تراجع',
  'settings.saved': 'تم حفظ الإعدادات',
  'settings.loadError': 'تعذر تحميل الإعدادات',
  'settings.setupMissing': 'الإعدادات غير مُعدّة بعد. شغّل الملف supabase/settings_dashboard.sql في Supabase.',

  'stats.period.today': 'اليوم',
  'stats.period.7d': 'آخر 7 أيام',
  'stats.period.30d': 'آخر 30 يوماً',
  'stats.period.all': 'كل الفترات',
  'stats.revenue': 'الإيرادات',
  'stats.revenueHint': 'تشمل {fees} رسوم توصيل',
  'stats.revenueSplit': '{shop} من المحل · {fees} رسوم توصيل',
  'stats.ordersSplit': '{shop} من المحل · {n} ملغى (غير محتسب)',

  'sale.open': 'بيع في المحل',
  'sale.title': 'بيع في المحل',
  'sale.add': 'أضف عطراً',
  'sale.noMatch': 'لا يوجد عطر متوفر مطابق',
  'sale.inStock': '{n} متوفر',
  'sale.unitPrice': 'سعر القطعة ($)',
  'sale.remove': 'إزالة',
  'sale.maxStock': 'كل الكمية المتوفرة ({n})',
  'sale.notes': 'ملاحظة (اختياري)',
  'sale.notesPlaceholder': 'مثال: خصم 10٪، دفع عبر Whish',
  'sale.pickFirst': 'اختر عطراً',
  'sale.confirm': 'تسجيل البيع · {n} قطعة · {total}',
  'sale.done': 'تم تسجيل البيع #{n} · {total}',
  'sale.err.stock': 'بقي {n} فقط من {name} في المخزون',
  'sale.err.price': 'تحقق من الأسعار',
  'sale.setupMissing': 'البيع في المحل غير مُعدّ بعد. شغّل الملف supabase/shop_sales.sql في Supabase.',
  'order.shopSale': 'بيع في المحل',
  'order.soldInShop': 'بيع في المحل',
  'order.cancelSale': 'إلغاء البيع (خطأ)',
  'orders.cancelSaleTitle': 'إلغاء بيع المحل #{n}؟',
  'orders.cancelSaleNoUndo': 'استخدم هذا فقط لتصحيح خطأ. لا يمكن التراجع عنه.',
  'stats.orders': 'الطلبات',
  'stats.ordersHint': '{n} ملغى (غير محتسب)',
  'stats.avgOrder': 'متوسط الطلب',
  'stats.itemsSold': 'العطور المباعة',
  'stats.byStatus': 'الطلبات حسب الحالة',
  'stats.bestSellers': 'الأكثر مبيعاً',
  'stats.sold': '{n} مباع',
  'stats.noSales': 'لا توجد مبيعات في هذه الفترة',
  'stats.pendingAlert': '{n} طلبات بانتظار الشحن',
  'stats.note': 'الطلبات الملغاة غير محتسبة في الإيرادات أو الأكثر مبيعاً.',
  'stats.loadError': 'تعذر تحميل الإحصائيات',
  'stats.setupMissing': 'الإحصائيات غير مُعدّة بعد. شغّل الملف supabase/stats_dashboard.sql في Supabase.',

  'orders.search': 'ابحث برقم الطلب أو الهاتف أو الاسم أو المنطقة',
  'orders.summary.total': '{n} طلب',
  'orders.summary.pending': '{n} قيد الانتظار',
  'orders.summary.shipped': '{n} تم الشحن',
  'orders.empty': 'لا توجد طلبات مطابقة',
  'orders.emptyAll': 'لا توجد طلبات بعد',
  'orders.loadError': 'تعذر تحميل الطلبات',
  'orders.updated': 'الطلب #{n} ← {status}',
  'orders.setupMissing': 'الطلبات غير مُعدّة بعد. شغّل الملف supabase/orders_dashboard.sql في Supabase.',
  'orders.err.cancelled': 'ألغى الزبون هذا الطلب',
  'orders.err.notFound': 'الطلب غير موجود',

  'order.number': 'طلب #{n}',
  'order.noCustomer': 'زبون غير معروف',
  'order.subtotal': 'المجموع الفرعي',
  'order.delivery': 'التوصيل',
  'order.total': 'المجموع',
  'order.pickup': 'استلام من المحل',
  'order.deliverTo': 'التوصيل إلى:',
  'order.changeStatus': 'الحالة',
  'order.cancelledFinal': 'هذا الطلب ملغى. أُعيد مخزونه.',
  'orders.cancelled': 'تم إلغاء الطلب #{n} · أُعيد المخزون',
  'orders.cancelTitle': 'إلغاء الطلب #{n}؟',
  'orders.cancelBody': 'ستعود هذه المنتجات إلى المخزون:',
  'orders.cancelNoUndo': 'لا يمكن التراجع عن هذا. سيرى الزبون أن الطلب ملغى.',
  'orders.keepOrder': 'إبقاء الطلب',
  'orders.confirmCancel': 'إلغاء الطلب',
  'orders.err.delivered': 'لا يمكن إلغاء طلب تم تسليمه',
  'orders.err.outdatedSql': 'قاعدة البيانات غير محدّثة. شغّل آخر نسخة من supabase/orders_dashboard.sql في Supabase.',
  'order.status.pending': 'قيد الانتظار',
  'order.status.shipped': 'تم الشحن',
  'order.status.delivered': 'تم التسليم',
  'order.status.sold': 'بيع في المحل',
  'order.status.cancelled': 'ملغى',
  'order.status.confirmed': 'مؤكد',

  'errors.permission': 'ليس لديك صلاحية',
  'errors.network': 'مشكلة في الاتصال، حاول مرة أخرى',
  'common.close': 'إغلاق',
  'common.loading': 'جارٍ التحميل…',
};

export const dictionaries = { en, ar };
export const SCENT_FAMILIES = [
  'fresh', 'woody', 'oriental', 'floral', 'gourmand', 'oud',
  'amber', 'aquatic', 'fruity', 'chypre', 'leather',
];
export const GENDERS = ['men', 'women', 'unisex'];

const STORAGE_KEY = 'shop_lang';

function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    /* localStorage unavailable */
  }
  return 'ar';
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `${SHOP_NAME} – ${dictionaries[lang]['app.subtitle']}`;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      let str = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
      }
      return str;
    },
    [lang]
  );

  const toggle = useCallback(() => setLang((l) => (l === 'ar' ? 'en' : 'ar')), []);

  const value = useMemo(() => ({ lang, setLang, toggle, t }), [lang, toggle, t]);
  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}

export function useT() {
  return useLanguage().t;
}

/** Western digits in both languages, e.g. $125.00 */
export function formatPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
