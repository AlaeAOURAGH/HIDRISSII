// Storefront copy, French and Arabic. Every commercial claim here is one the
// business already makes (free delivery in Morocco, cash on delivery, 12-month
// warranty, in-house workshop, showroom in Aïn Aouda). Do not add claims that
// cannot be verified.
export const STRINGS = {
  fr: {
    dir: 'ltr', switchLang: 'العربية', currency: 'dh',
    nav: { shop: 'Boutique', models: 'Modèles', why: 'Pourquoi HIDRISSI', showroom: 'Showroom', search: 'Rechercher', cart: 'Panier', menu: 'Menu', close: 'Fermer', home: 'Accueil' },
    hero: {
      kicker: 'Mobilité électrique · Maroc',
      title: ['Le trajet', 'devient', 'l’instant.'],
      lead: 'Trottinettes électriques sélectionnées, préparées dans notre atelier et livrées gratuitement partout au Maroc. Vous payez à la réception.',
      shop: 'Voir les trottinettes', explore: 'Explorer les modèles',
      inStock: n => n + (n > 1 ? ' modèles disponibles' : ' modèle disponible'), from: p => 'À partir de ' + p
    },
    trust: [
      ['Livraison offerte', 'Partout au Maroc, à votre porte.'],
      ['Paiement à la livraison', 'En espèces, après vérification.'],
      ['Garantie 12 mois', 'Sur chaque trottinette vendue.'],
      ['Atelier & SAV', 'Préparation et entretien en interne.']
    ],
    featured: { kicker: 'Sélection', title: 'Les modèles du moment', all: 'Tout le catalogue', discover: 'Découvrir' },
    collections: {
      kicker: 'Par usage', title: 'Choisissez votre terrain',
      performance: ['Performance', 'Double moteur, accélérations franches.'],
      urban: ['Urbain', 'Le quotidien en ville, sans effort.'],
      longRange: ['Longue autonomie', '55 km et plus par charge.'],
      lightweight: ['Compact', 'Léger, pliable, facile à porter.'],
      value: ['Moins de 3 500 dh', 'Entrer dans l’électrique.'],
      count: n => n + (n > 1 ? ' modèles' : ' modèle')
    },
    why: {
      kicker: 'Pourquoi HIDRISSI', title: 'Un vendeur que vous pouvez visiter.',
      items: [
        ['Un showroom réel', 'Venez voir, toucher et essayer les modèles à Aïn Aouda, près de Rabat.'],
        ['Préparée avant départ', 'Chaque trottinette passe par notre atelier avant d’être expédiée.'],
        ['Vous payez à la réception', 'Aucun paiement en ligne. Vous vérifiez la trottinette, puis vous réglez.'],
        ['Un SAV qui répond', 'Garantie 12 mois et atelier interne pour l’entretien et les réparations.']
      ]
    },
    closing: { title: 'Votre prochaine trottinette vous attend.', lead: 'Livrée gratuitement. Payée à la réception.', cta: 'Voir les trottinettes', wa: 'Parler à un conseiller' },
    catalog: {
      title: 'Boutique', lead: 'Trottinettes électriques · livraison offerte partout au Maroc',
      results: n => n + (n > 1 ? ' modèles' : ' modèle'), filters: 'Filtres', sort: 'Trier', reset: 'Tout effacer', apply: n => 'Voir ' + n + (n > 1 ? ' modèles' : ' modèle'),
      sorts: { recommended: 'Recommandés', priceAsc: 'Prix croissant', priceDesc: 'Prix décroissant', newest: 'Nouveautés' },
      category: 'Usage', brand: 'Marque', price: 'Prix (dh)', availability: 'Disponibilité', inStockOnly: 'En stock uniquement', condition: 'État', conditions: { new: 'Neuf', used: 'Occasion', refurbished: 'Reconditionné' },
      specs: 'Caractéristiques', min: 'Min', max: 'Max', loadMore: 'Afficher plus de modèles', shown: (a, b) => a + ' sur ' + b,
      empty: 'Aucun modèle ne correspond à ces critères.', emptyHint: 'Élargissez un filtre ou effacez la recherche.', all: 'Tous', collection: 'Sélection'
    },
    cats: { all: 'Toutes', perf: 'Performance', city: 'Urbain', compact: 'Compact' },
    spec: { power: 'Puissance', speed: 'Vitesse max.', range: 'Autonomie', battery: 'Batterie', weight: 'Poids', chargeTime: 'Temps de charge', brand: 'Marque', category: 'Usage', price: 'Prix' },
    units: { power: 'W', speed: 'km/h', range: 'km', battery: 'Wh', weight: 'kg', chargeTime: 'h' },
    product: {
      back: 'Boutique', inStock: 'En stock · expédition rapide', outOfStock: 'Rupture de stock', outHint: 'Ce modèle n’est plus disponible pour le moment. Demandez-nous une alternative.',
      add: 'Ajouter au panier', buy: 'Commander maintenant', ask: 'Une question ? WhatsApp', color: 'Coloris',
      highlights: 'Points forts', specs: 'Fiche technique', about: 'À propos', delivery: 'Livraison & paiement',
      deliveryItems: [['Livraison offerte', 'Partout au Maroc.'], ['Paiement à la livraison', 'En espèces, après vérification.'], ['Garantie 12 mois', 'Atelier et SAV internes.']],
      related: 'Modèles similaires', compare: 'Comparer', compareTitle: 'Face aux modèles proches', photo: (a, b) => a + ' / ' + b,
      zoom: 'Agrandir la photo', prev: 'Photo précédente', next: 'Photo suivante', save: d => 'Économisez ' + d, notFound: 'Ce modèle est introuvable.', imageError: 'Photo indisponible'
    },
    cart: {
      title: 'Panier', empty: 'Votre panier est vide.', emptyCta: 'Découvrir les trottinettes', subtotal: 'Sous-total', delivery: 'Livraison', free: 'Offerte', total: 'Total',
      checkout: 'Passer la commande', continue: 'Continuer mes achats', remove: 'Retirer', qty: 'Quantité', added: 'Ajouté au panier', view: 'Voir le panier',
      max: 'Maximum 3 par modèle', maxLines: 'Maximum 5 modèles par commande', unavailable: 'Plus disponible — retiré de la commande', cod: 'Paiement à la livraison, en espèces.'
    },
    checkout: {
      title: 'Finaliser la commande', step1: 'Vos coordonnées', step2: 'Livraison', step3: 'Paiement',
      name: 'Nom complet', phone: 'Téléphone', city: 'Ville', address: 'Adresse de livraison', note: 'Note (facultatif)',
      phName: 'Prénom et nom', phPhone: '06 00 00 00 00', phAddress: 'Quartier, rue, numéro, repère', phNote: 'Coloris, créneau de livraison…',
      payTitle: 'Paiement à la livraison', payText: 'Vous réglez en espèces à la réception, après avoir vérifié votre trottinette. Aucun paiement en ligne n’est demandé.',
      submit: 'Confirmer la commande', sending: 'Enregistrement…', summary: 'Récapitulatif', edit: 'Modifier',
      errName: 'Indiquez votre nom.', errPhone: 'Numéro de téléphone invalide.', errCity: 'Choisissez votre ville.', errAddress: 'Indiquez votre adresse.',
      errSend: 'La commande n’a pas pu être enregistrée. Vos informations sont conservées — réessayez.', errStock: 'Un modèle de votre panier n’est plus disponible. Vérifiez le panier.',
      legal: 'En confirmant, vous acceptez d’être contacté par téléphone pour valider la livraison.'
    },
    done: {
      title: 'Commande enregistrée.', lead: 'Un conseiller HIDRISSI vous appelle pour confirmer la livraison. Vous payez à la réception.',
      ref: 'Référence', wa: 'Envoyer la confirmation sur WhatsApp', waHint: 'Facultatif — accélère la confirmation.', back: 'Retour à la boutique',
      next: [['Appel de confirmation', 'Nous validons le modèle, l’adresse et le créneau.'], ['Préparation à l’atelier', 'Contrôle et préparation avant expédition.'], ['Livraison & paiement', 'Vous vérifiez, puis vous payez en espèces.']]
    },
    footer: { tagline: 'Showroom, atelier et livraison nationale.', place: 'Aïn Aouda · Rabat', maps: 'Itinéraire Google Maps', wa: 'WhatsApp', shop: 'Boutique', service: 'Service', rights: '© 2026 HIDRISSI' },
    cities: ['Casablanca', 'Rabat', 'Salé', 'Témara', 'Kénitra', 'Marrakech', 'Tanger', 'Fès', 'Meknès', 'Agadir', 'Oujda', 'Tétouan', 'El Jadida', 'Autre ville'],
    loading: 'Chargement du catalogue…', loadError: 'Le catalogue n’a pas pu être chargé.', retry: 'Réessayer',
    search: { placeholder: 'Modèle, marque…', title: 'Rechercher', hint: 'Entrée pour voir tous les résultats', none: 'Aucun résultat', brand: 'Marque' },
    waIntro: 'Bonjour HIDRISSI, je souhaite des informations.'
  },
  ar: {
    dir: 'rtl', switchLang: 'Français', currency: 'درهم',
    nav: { shop: 'المتجر', models: 'الموديلات', why: 'لماذا هدريسي', showroom: 'المعرض', search: 'بحث', cart: 'السلة', menu: 'القائمة', close: 'إغلاق', home: 'الرئيسية' },
    hero: {
      kicker: 'التنقّل الكهربائي · المغرب',
      title: ['الطريق', 'يصبح', 'متعة.'],
      lead: 'سكوترات كهربائية مختارة، تُجهَّز في ورشتنا وتُوصَل مجاناً لكل أنحاء المغرب. تدفع عند الاستلام.',
      shop: 'تصفّح السكوترات', explore: 'اكتشف الموديلات',
      inStock: n => n + ' موديل متوفر', from: p => 'ابتداءً من ' + p
    },
    trust: [
      ['توصيل مجاني', 'لكل أنحاء المغرب، حتى باب منزلك.'],
      ['الدفع عند الاستلام', 'نقداً، بعد التحقق.'],
      ['ضمان 12 شهراً', 'على كل سكوتر مبيع.'],
      ['ورشة وخدمة ما بعد البيع', 'تجهيز وصيانة داخلية.']
    ],
    featured: { kicker: 'مختارات', title: 'موديلات اللحظة', all: 'كل المنتجات', discover: 'اكتشف' },
    collections: {
      kicker: 'حسب الاستعمال', title: 'اختر طريقك',
      performance: ['أداء عالٍ', 'محرّك مزدوج وتسارع قوي.'],
      urban: ['حضري', 'التنقل اليومي في المدينة بسهولة.'],
      longRange: ['مدى طويل', '55 كلم أو أكثر بشحنة واحدة.'],
      lightweight: ['مدمج', 'خفيف وقابل للطي.'],
      value: ['أقل من 3 500 درهم', 'بداية التنقل الكهربائي.'],
      count: n => n + ' موديل'
    },
    why: {
      kicker: 'لماذا هدريسي', title: 'بائع يمكنك زيارته.',
      items: [
        ['معرض حقيقي', 'تعال وشاهد وجرّب الموديلات في عين عودة قرب الرباط.'],
        ['مجهّز قبل الإرسال', 'كل سكوتر يمر بورشتنا قبل الشحن.'],
        ['تدفع عند الاستلام', 'لا دفع عبر الإنترنت. تتحقق من السكوتر ثم تدفع.'],
        ['خدمة ما بعد البيع', 'ضمان 12 شهراً وورشة داخلية للصيانة والإصلاح.']
      ]
    },
    closing: { title: 'سكوترك القادم في انتظارك.', lead: 'توصيل مجاني. الدفع عند الاستلام.', cta: 'تصفّح السكوترات', wa: 'تحدث مع مستشار' },
    catalog: {
      title: 'المتجر', lead: 'سكوترات كهربائية · توصيل مجاني لكل المغرب',
      results: n => n + ' موديل', filters: 'الفلاتر', sort: 'الترتيب', reset: 'مسح الكل', apply: n => 'عرض ' + n + ' موديل',
      sorts: { recommended: 'المقترحة', priceAsc: 'السعر تصاعدياً', priceDesc: 'السعر تنازلياً', newest: 'الأحدث' },
      category: 'الاستعمال', brand: 'الماركة', price: 'السعر (درهم)', availability: 'التوفر', inStockOnly: 'المتوفر فقط', condition: 'الحالة', conditions: { new: 'جديد', used: 'مستعمل', refurbished: 'مجدَّد' },
      specs: 'المواصفات', min: 'الأدنى', max: 'الأقصى', loadMore: 'عرض المزيد', shown: (a, b) => a + ' من ' + b,
      empty: 'لا يوجد موديل يطابق هذه المعايير.', emptyHint: 'وسّع أحد الفلاتر أو امسح البحث.', all: 'الكل', collection: 'مختارات'
    },
    cats: { all: 'الكل', perf: 'أداء عالٍ', city: 'حضري', compact: 'مدمج' },
    spec: { power: 'القوة', speed: 'السرعة القصوى', range: 'المدى', battery: 'البطارية', weight: 'الوزن', chargeTime: 'مدة الشحن', brand: 'الماركة', category: 'الاستعمال', price: 'السعر' },
    units: { power: 'واط', speed: 'كلم/س', range: 'كلم', battery: 'واط·س', weight: 'كلغ', chargeTime: 'س' },
    product: {
      back: 'المتجر', inStock: 'متوفر · شحن سريع', outOfStock: 'نفدت الكمية', outHint: 'هذا الموديل غير متوفر حالياً. اسألنا عن بديل.',
      add: 'أضف إلى السلة', buy: 'اطلب الآن', ask: 'سؤال؟ واتساب', color: 'اللون',
      highlights: 'المميزات', specs: 'المواصفات التقنية', about: 'نبذة', delivery: 'التوصيل والدفع',
      deliveryItems: [['توصيل مجاني', 'لكل أنحاء المغرب.'], ['الدفع عند الاستلام', 'نقداً، بعد التحقق.'], ['ضمان 12 شهراً', 'ورشة وخدمة داخلية.']],
      related: 'موديلات مشابهة', compare: 'قارن', compareTitle: 'مقارنة مع موديلات قريبة', photo: (a, b) => a + ' / ' + b,
      zoom: 'تكبير الصورة', prev: 'الصورة السابقة', next: 'الصورة التالية', save: d => 'وفّر ' + d, notFound: 'هذا الموديل غير موجود.', imageError: 'الصورة غير متوفرة'
    },
    cart: {
      title: 'السلة', empty: 'سلتك فارغة.', emptyCta: 'اكتشف السكوترات', subtotal: 'المجموع الفرعي', delivery: 'التوصيل', free: 'مجاني', total: 'المجموع',
      checkout: 'إتمام الطلب', continue: 'متابعة التسوق', remove: 'حذف', qty: 'الكمية', added: 'أضيف إلى السلة', view: 'عرض السلة',
      max: '3 كحد أقصى لكل موديل', maxLines: '5 موديلات كحد أقصى لكل طلب', unavailable: 'لم يعد متوفراً — حُذف من الطلب', cod: 'الدفع عند الاستلام، نقداً.'
    },
    checkout: {
      title: 'إتمام الطلب', step1: 'معلوماتك', step2: 'التوصيل', step3: 'الدفع',
      name: 'الاسم الكامل', phone: 'الهاتف', city: 'المدينة', address: 'عنوان التوصيل', note: 'ملاحظة (اختياري)',
      phName: 'الاسم والنسب', phPhone: '06 00 00 00 00', phAddress: 'الحي، الشارع، الرقم، نقطة دلالة', phNote: 'اللون، وقت التوصيل…',
      payTitle: 'الدفع عند الاستلام', payText: 'تدفع نقداً عند الاستلام بعد التحقق من السكوتر. لا يُطلب أي دفع عبر الإنترنت.',
      submit: 'تأكيد الطلب', sending: 'جارٍ التسجيل…', summary: 'ملخص الطلب', edit: 'تعديل',
      errName: 'أدخل اسمك.', errPhone: 'رقم الهاتف غير صالح.', errCity: 'اختر مدينتك.', errAddress: 'أدخل عنوانك.',
      errSend: 'لم نتمكن من تسجيل الطلب. معلوماتك محفوظة — أعد المحاولة.', errStock: 'أحد الموديلات في سلتك لم يعد متوفراً. تحقق من السلة.',
      legal: 'بتأكيد الطلب، توافق على أن نتصل بك هاتفياً لتأكيد التوصيل.'
    },
    done: {
      title: 'تم تسجيل طلبك.', lead: 'سيتصل بك مستشار هدريسي لتأكيد التوصيل. تدفع عند الاستلام.',
      ref: 'المرجع', wa: 'أرسل التأكيد عبر واتساب', waHint: 'اختياري — يسرّع التأكيد.', back: 'العودة إلى المتجر',
      next: [['مكالمة التأكيد', 'نؤكد الموديل والعنوان والموعد.'], ['التجهيز في الورشة', 'فحص وتجهيز قبل الشحن.'], ['التوصيل والدفع', 'تتحقق، ثم تدفع نقداً.']]
    },
    footer: { tagline: 'معرض، ورشة وتوصيل وطني.', place: 'عين عودة · الرباط', maps: 'الموقع على خرائط Google', wa: 'واتساب', shop: 'المتجر', service: 'الخدمة', rights: '© 2026 هدريسي' },
    cities: ['الدار البيضاء', 'الرباط', 'سلا', 'تمارة', 'القنيطرة', 'مراكش', 'طنجة', 'فاس', 'مكناس', 'أكادير', 'وجدة', 'تطوان', 'الجديدة', 'مدينة أخرى'],
    loading: 'جارٍ تحميل المنتجات…', loadError: 'تعذّر تحميل المنتجات.', retry: 'أعد المحاولة',
    search: { placeholder: 'الموديل، الماركة…', title: 'بحث', hint: 'اضغط Enter لعرض كل النتائج', none: 'لا نتائج', brand: 'ماركة' },
    waIntro: 'مرحباً هدريسي، أريد بعض المعلومات.'
  }
};

// Marketplace layout copy (header, home shelves, cards, product buy box).
STRINGS.fr.m = {
  utility: ['Livraison offerte partout au Maroc', 'Paiement à la livraison', 'Garantie 12 mois', 'Showroom à Aïn Aouda'],
  searchPh: 'Rechercher une trottinette, une marque…', allProducts: 'Tous les produits',
  deals: 'Moins de 3 500 dh', inStock: 'En stock', newest: 'Nouveautés', longRange: 'Longue autonomie',
  heroKicker: 'Trottinettes électriques · Maroc',
  heroTitle: 'Votre trottinette électrique, livrée chez vous.', heroLead: 'Livraison offerte partout au Maroc. Vous payez à la réception, après vérification.',
  heroCta: 'Voir les trottinettes', from: p => 'Dès ' + p,
  tileValue: ['Petits prix', 'Moins de 3 500 dh'], tilePerf: ['Performance', 'Double moteur, grande vitesse'], tileCta: 'Voir la sélection',
  shopBy: 'Achetez par usage', inStockNow: 'Disponibles maintenant', bestPrices: 'Les meilleurs prix', brands: 'Nos marques', allModels: 'Tous nos modèles',
  seeAll: 'Voir tout', seeAllN: n => 'Voir les ' + n + ' modèles',
  showroomKicker: 'Showroom & atelier', showroomTitle: 'Venez essayer avant d’acheter', showroomText: 'Notre showroom d’Aïn Aouda, près de Rabat : voyez, touchez et essayez les modèles. Chaque trottinette est préparée dans notre atelier avant livraison.',
  directions: 'Itinéraire', freeDelivery: 'Livraison offerte', cod: 'Paiement à la livraison', codLong: 'Payez en espèces à la réception',
  shipLong: 'Livraison offerte partout au Maroc', warranty: 'Garantie 12 mois · atelier & SAV', soldBy: 'Vendu et expédié par', seller: 'HIDRISSI',
  quickSpecs: 'En bref', seeSpecs: 'Voir la fiche technique', description: 'Description', unavailable: 'Indisponible', viewModel: 'Voir le modèle',
  results: n => n + (n > 1 ? ' résultats' : ' résultat'), sortBy: 'Trier par', catTitle: 'Trottinettes électriques', categories: 'Catégories',
  steps: ['Panier', 'Livraison', 'Confirmation'], noOnlinePay: 'Aucun paiement en ligne', off: n => '−' + n + ' %', models: n => n + (n > 1 ? ' modèles' : ' modèle'),
  qtyLabel: 'Qté', secure: 'Commande sécurisée · confirmée par téléphone'
};
STRINGS.ar.m = {
  utility: ['توصيل مجاني لكل أنحاء المغرب', 'الدفع عند الاستلام', 'ضمان 12 شهراً', 'معرض في عين عودة'],
  searchPh: 'ابحث عن سكوتر أو ماركة…', allProducts: 'كل المنتجات',
  deals: 'أقل من 3500 درهم', inStock: 'متوفر', newest: 'الجديد', longRange: 'مدى طويل',
  heroKicker: 'سكوترات كهربائية · المغرب',
  heroTitle: 'سكوترك الكهربائي، يصلك حتى باب منزلك.', heroLead: 'توصيل مجاني لكل أنحاء المغرب. تدفع عند الاستلام بعد التحقق.',
  heroCta: 'تصفّح السكوترات', from: p => 'ابتداءً من ' + p,
  tileValue: ['أسعار صغيرة', 'أقل من 3500 درهم'], tilePerf: ['أداء عالٍ', 'محرك مزدوج وسرعة كبيرة'], tileCta: 'شاهد التشكيلة',
  shopBy: 'تسوّق حسب الاستعمال', inStockNow: 'متوفر الآن', bestPrices: 'أفضل الأسعار', brands: 'ماركاتنا', allModels: 'كل الموديلات',
  seeAll: 'عرض الكل', seeAllN: n => 'عرض ' + n + ' موديل',
  showroomKicker: 'المعرض والورشة', showroomTitle: 'جرّب قبل أن تشتري', showroomText: 'معرضنا في عين عودة قرب الرباط: شاهد الموديلات وجرّبها. كل سكوتر يُجهَّز في ورشتنا قبل التوصيل.',
  directions: 'الاتجاهات', freeDelivery: 'توصيل مجاني', cod: 'الدفع عند الاستلام', codLong: 'ادفع نقداً عند الاستلام',
  shipLong: 'توصيل مجاني لكل أنحاء المغرب', warranty: 'ضمان 12 شهراً · ورشة وخدمة ما بعد البيع', soldBy: 'يُباع ويُشحن من طرف', seller: 'هدريسي',
  quickSpecs: 'باختصار', seeSpecs: 'عرض المواصفات الكاملة', description: 'الوصف', unavailable: 'غير متوفر', viewModel: 'عرض الموديل',
  results: n => n + ' نتيجة', sortBy: 'ترتيب حسب', catTitle: 'سكوترات كهربائية', categories: 'الفئات',
  steps: ['السلة', 'التوصيل', 'التأكيد'], noOnlinePay: 'لا دفع عبر الإنترنت', off: n => '−' + n + '٪', models: n => n + ' موديل',
  qtyLabel: 'الكمية', secure: 'طلب آمن · يُؤكَّد عبر الهاتف'
};

// Accessories department. Categories match the CMS select in admin/config.yml.
export const ACC_CATS = ['acc-helmet', 'acc-safety', 'acc-mirrors', 'acc-parts', 'acc-cable', 'acc-tires', 'acc-charge', 'acc-audio', 'acc-lock', 'acc-bags', 'acc-other'];
Object.assign(STRINGS.fr.cats, {
  'acc-helmet': 'Casques', 'acc-safety': 'Sécurité & éclairage', 'acc-parts': 'Pièces détachées', 'acc-tires': 'Pneus & chambres à air',
  'acc-charge': 'Chargeurs & batteries', 'acc-lock': 'Antivols', 'acc-bags': 'Sacs & supports', 'acc-other': 'Autres accessoires',
  'acc-mirrors': 'Rétroviseurs', 'acc-cable': 'Protection de câbles', 'acc-audio': 'Audio & électronique'
});
Object.assign(STRINGS.ar.cats, {
  'acc-helmet': 'خوذات', 'acc-safety': 'السلامة والإضاءة', 'acc-parts': 'قطع الغيار', 'acc-tires': 'العجلات والإطارات الداخلية',
  'acc-charge': 'الشواحن والبطاريات', 'acc-lock': 'أقفال مضادة للسرقة', 'acc-bags': 'الحقائب والحوامل', 'acc-other': 'إكسسوارات أخرى',
  'acc-mirrors': 'المرايا', 'acc-cable': 'حماية الأسلاك', 'acc-audio': 'الصوت والإلكترونيات'
});
Object.assign(STRINGS.fr.m, {
  accessories: 'Accessoires', scooters: 'Trottinettes', accTitle: 'Accessoires & équipement', accShop: 'Voir les accessoires',
  accLead: 'Casques, pièces, chargeurs et équipements pour votre trottinette.', compatible: 'Compatible',
  accEmpty: 'Les accessoires arrivent bientôt.', accEmptyHint: 'Besoin d’une pièce ou d’un accessoire ? Demandez-nous sur WhatsApp, nous vous répondons rapidement.',
  onRequest: 'Prix sur demande', askPrice: 'Demander le prix', onRequestHint: 'Contactez-nous pour le prix et la disponibilité.', addShort: 'Ajouter',
  accAsk: 'Demander un accessoire', allResults: 'Tous les produits', accFit: 'Accessoires compatibles', noPhoto: 'Photo bientôt disponible', items: n => n + (n > 1 ? ' articles' : ' article')
});
Object.assign(STRINGS.ar.m, {
  accessories: 'الإكسسوارات', scooters: 'السكوترات', accTitle: 'الإكسسوارات والتجهيزات', accShop: 'تصفّح الإكسسوارات',
  accLead: 'خوذات، قطع غيار، شواحن وتجهيزات لسكوترك.', compatible: 'متوافق مع',
  accEmpty: 'الإكسسوارات قادمة قريباً.', accEmptyHint: 'تحتاج قطعة أو إكسسواراً؟ راسلنا على واتساب وسنجيبك بسرعة.',
  onRequest: 'السعر عند الطلب', askPrice: 'اطلب السعر', onRequestHint: 'تواصل معنا لمعرفة السعر والتوفر.', addShort: 'أضف',
  accAsk: 'اطلب إكسسواراً', allResults: 'كل المنتجات', accFit: 'إكسسوارات متوافقة', noPhoto: 'الصورة قريباً', items: n => n + ' منتج'
});
