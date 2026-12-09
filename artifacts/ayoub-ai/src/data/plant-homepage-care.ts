export type PlantHomepageCareSource = {
  title: string;
  url: string;
};

export type PlantHomepageCare = {
  plantingSeasonAr: string;
  plantingSeasonEn: string;
  preferredClimateAr: string;
  preferredClimateEn: string;
  soilTypeAr: string;
  soilTypeEn: string;
  sources: PlantHomepageCareSource[];
};

export const plantHomepageCareByProfileId: Record<string, PlantHomepageCare> =
{
  "orn-conifers": {
    "plantingSeasonAr": "أفضل الغرس في الخريف المعتدل أو أواخر الشتاء/بداية الربيع بعد زوال الصقيع وقبل الحر الشديد. تجنب النقل أثناء موجات الحر أو مع رياح جافة، وثبّت كرة الجذور واسقِها بعد الغرس.",
    "plantingSeasonEn": "Best planted in mild autumn or late winter/early spring, after frost has passed and before intense heat. Avoid transplanting during heat waves or dry winds; secure the root ball and water after planting.",
    "preferredClimateAr": "شمس مباشرة غالبًا؛ قد يناسب بعض الأنواع ظل خفيف.",
    "preferredClimateEn": "Usually full sun; some species may suit light shade.",
    "soilTypeAr": "تربة عميقة جيدة الصرف؛ تجنب تجمع الماء والملوحة الشديدة.",
    "soilTypeEn": "Deep, well-drained soil; avoid standing water and severe salinity.",
    "sources": [
      {
        "title": "How to grow conifers — RHS",
        "url": "https://www.rhs.org.uk/plants/types/conifers/growing-guide"
      },
      {
        "title": "Cypress aphid — RHS Advice",
        "url": "https://www.rhs.org.uk/biodiversity/cypress-aphid"
      },
      {
        "title": "Watering Trees and Shrubs — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/watering-trees-and-shrubs"
      }
    ]
  },
  "orn-ornamental-trees": {
    "plantingSeasonAr": "اغرس في الخريف المعتدل أو أواخر الشتاء/بداية الربيع، عندما تكون التربة قابلة للعمل والحرارة معتدلة. في المناطق الباردة انتظر زوال الصقيع للأنواع الحساسة، وفي المناطق الحارة تجنب الصيف؛ لا تنقل الشجرة أثناء الإجهاد.",
    "plantingSeasonEn": "Plant in mild autumn or late winter/early spring, when the soil is workable and temperatures are moderate. In cold regions, wait until frost has passed for sensitive species; in hot regions, avoid summer. Do not transplant a tree while it is stressed.",
    "preferredClimateAr": "تفضل أغلب الأشجار المزهرة شمسًا مباشرة؛ بعض الأنواع المعتدلة تتحمل ظلًا خفيفًا.",
    "preferredClimateEn": "Most flowering trees prefer full sun; some temperate species tolerate light shade.",
    "soilTypeAr": "اختر تربة جيدة الصرف ومساحة للجذور والتاج؛ الجكرندا والبونسيانا مثلًا لا تلائمهما التربة المغمورة. الطين الثقيل يحتاج تحسين صرف على مساحة واسعة، لا في حفرة منفردة فقط.",
    "soilTypeEn": "Choose well-drained soil and allow space for the roots and canopy; jacaranda and flamboyant trees, for example, do not suit waterlogged soil. Heavy clay needs drainage improvement over a wide area, not just in an individual planting hole.",
    "sources": [
      {
        "title": "Jacaranda — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/trees-and-shrubs/trees/jacaranda/"
      },
      {
        "title": "Delonix regia: Royal Poinciana — UF/IFAS Ask IFAS",
        "url": "https://ask.ifas.ufl.edu/publication/ST228"
      },
      {
        "title": "Watering Trees and Shrubs — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/watering-trees-and-shrubs"
      }
    ]
  },
  "plant-bauhinia-variegata": {
    "plantingSeasonAr": "ازرع بوهينيا في الربيع أو الخريف المعتدل عندما تكون التربة دافئة وقابلة للعمل، واترك وقتًا لتكوين الجذور قبل الحر الشديد. أجرِ التقليم البنيوي الخفيف في السنوات الأولى لتكوين جذع وتاج متوازنين.",
    "plantingSeasonEn": "Plant Bauhinia in warm spring or mild autumn, when the soil is workable, allowing time to establish before extreme heat. Use light structural pruning in the early years to develop a balanced trunk and canopy.",
    "preferredClimateAr": "تنجح في المناخات الدافئة وتفضل الشمس الكاملة، مع تحمل ظل جزئي. تزهر أفضل مع ضوء قوي، وتتحمل فترات الجفاف بعد اكتمال تأسيسها.",
    "preferredClimateEn": "It suits warm climates and prefers full sun, while tolerating partial shade. Strong light supports flowering, and established trees tolerate dry periods.",
    "soilTypeAr": "تربة جيدة التصريف من الرمل أو الطمي أو الطين المحسن، مع تجنب الغمر المستمر. يمكن أن تنجح في تربة حمضية إلى قلوية قليلًا ما دام الصرف جيدًا.",
    "soilTypeEn": "Use well-drained sandy, loamy, or improved clay soil and avoid persistent waterlogging. It can tolerate acidic to slightly alkaline soil when drainage is good.",
    "sources": [
      {
        "title": "Bauhinia variegata: Orchid Tree — UF/IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/ST092"
      },
      {
        "title": "Bauhinia variegata — University of Arizona Campus Arboretum",
        "url": "https://apps.cals.arizona.edu/arboretum/taxon.aspx?id=35"
      }
    ]
  },
  "orn-hedge-shrubs": {
    "plantingSeasonAr": "الأفضل الخريف المعتدل إلى بداية الربيع حين لا تكون التربة متجمدة أو مشبعة، مع ري تأسيسي. في المناخات الحارة ازرع في الموسم الألطف وتجنب النقل قبيل الصيف؛ الأنواع الحساسة للصقيع تزرع بعد زوال خطره.",
    "plantingSeasonEn": "Mild autumn through early spring is best, when the soil is neither frozen nor waterlogged; provide establishment watering. In hot climates, plant in the milder season and avoid transplanting shortly before summer. Plant frost-sensitive species after the risk of frost has passed.",
    "preferredClimateAr": "معظمها ينجح في الشمس إلى الظل الجزئي، لكن الاختيار النوعي مهم؛ وفر ظلًا بعد الظهر للبقس في المواقع الحارة، وشمسًا أو نصف ظل للفوتينيا.",
    "preferredClimateEn": "Most grow well in sun to partial shade, but choosing the right species is important; provide afternoon shade for boxwood in hot locations, and sun or partial shade for photinia.",
    "soilTypeAr": "تربة خصبة جيدة الصرف؛ أنواع فوتينيا معينة تتضرر في التربة الكلسية. لا تزرع في بقع تتجمع فيها المياه.",
    "soilTypeEn": "Fertile, well-drained soil; certain photinia species are harmed by calcareous soil. Do not plant in areas where water collects.",
    "sources": [
      {
        "title": "Boxwood: Identify and Manage Common Problems — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/boxwood-identify-and-manage-common-problems"
      },
      {
        "title": "How to grow photinia — RHS",
        "url": "https://www.rhs.org.uk/plants/photinia/growing-guide"
      },
      {
        "title": "Watering Trees and Shrubs — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/watering-trees-and-shrubs"
      }
    ]
  },
  "orn-ficus": {
    "plantingSeasonAr": "ازرع في الربيع الدافئ أو أوائل الخريف المعتدل بعد زوال البرد، مع وقت كافٍ للتأسيس قبل الحر الشديد. في المناطق الباردة أو للصنف الحساس، ازرع في وعاء يمكن نقله إلى مكان محمي.",
    "plantingSeasonEn": "Plant in warm spring or early mild autumn, after cold weather has passed, allowing enough time to establish before intense heat. In cold regions, or for a sensitive cultivar, plant in a container that can be moved to a sheltered place.",
    "preferredClimateAr": "ضوء ساطع أو شمس إلى ظل جزئي بحسب النوع؛ بنجامينا يتكيف مع الضوء الساطع غير المباشر لكنه قد يسقط أوراقًا عند نقله",
    "preferredClimateEn": "Bright light or sun to partial shade, depending on the species; weeping fig adapts to bright indirect light but may drop leaves when moved.",
    "soilTypeAr": "تربة غنية جيدة الصرف، ولا تترك الجذور في ماء راكد. تأكد من المسافة عن الأنابيب والرصف",
    "soilTypeEn": "Rich, well-drained soil; do not leave the roots in standing water. Check the distance from pipes and paving.",
    "sources": [
      {
        "title": "Ficus benjamina — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/ficus-benjamina/"
      },
      {
        "title": "Weeping Ficus — Clemson Extension HGIC",
        "url": "https://hgic.clemson.edu/factsheet/weeping-ficus/"
      },
      {
        "title": "Watering Trees and Shrubs — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/watering-trees-and-shrubs"
      }
    ]
  },
  "orn-flowering-shrubs": {
    "plantingSeasonAr": "اغرس في فترة دافئة معتدلة بعد زوال الصقيع، غالبًا الربيع أو أوائل الخريف بمناطق الشتاء اللطيف. تجنب النقل في الحر الشديد؛ الأنواع الاستوائية لا تُغرس قبيل برد متوقع.",
    "plantingSeasonEn": "Plant during a moderately warm period after frost has passed, usually in spring or early autumn in areas with mild winters. Avoid transplanting in extreme heat; do not plant tropical species just before a cold spell is expected.",
    "preferredClimateAr": "غالبًا شمس مباشرة لإزهار جيد، مع ظل بعد الظهر في القيظ للأنواع الحساسة",
    "preferredClimateEn": "Usually direct sun for good flowering, with afternoon shade during peak summer heat for sensitive species.",
    "soilTypeAr": "تربة خصبة جيدة الصرف؛ الجاردينيا تتطلب وسطًا حمضيًا نسبيًا ورطوبة منتظمة، بينما الدفلة والتيكوما تتحملان نطاقًا أوسع. لا تزرع في ماء راكد",
    "soilTypeEn": "Fertile, well-drained soil. Gardenia requires a relatively acidic medium and consistent moisture, while oleander and tecoma tolerate a wider range. Do not plant in standing water.",
    "sources": [
      {
        "title": "Tecoma stans — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/tecoma-stans/"
      },
      {
        "title": "Hibiscus — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/ornamentals/hibiscus/"
      },
      {
        "title": "Key Plant, Key Pests: Oleander — UF/IFAS Ask IFAS",
        "url": "https://ask.ifas.ufl.edu/publication/EP574"
      }
    ]
  },
  "orn-drought-flowering": {
    "plantingSeasonAr": "ازرع في الربيع أو الخريف المعتدل بعد انتهاء الصقيع؛ تجنب حر الظهيرة الشديد عند النقل والبرد القارس للأنواع الحساسة. جهز الدعامة للجهنمية قبل أن تتشابك الأفرع.",
    "plantingSeasonEn": "Plant in mild spring or autumn after frost has passed. Avoid extreme midday heat when transplanting and severe cold for sensitive species. Set up support for bougainvillea before its branches become tangled.",
    "preferredClimateAr": "شمس مباشرة لمعظم أفراد المجموعة؛ تزهر الجهنمية أفضل مع إضاءة قوية. في القيظ الشديد قد يفيد ظل خفيف بعد الظهر لبعض الأصناف.",
    "preferredClimateEn": "Direct sun suits most members of this group; bougainvillea flowers best in strong light. In extreme summer heat, light afternoon shade may benefit some cultivars.",
    "soilTypeAr": "تربة جيدة الصرف لا تبقى مبتلة؛ تجنب المواقع منخفضة الصرف.",
    "soilTypeEn": "Well-drained soil that does not stay wet; avoid poorly drained low-lying sites.",
    "sources": [
      {
        "title": "Bougainvillea — Clemson Cooperative Extension HGIC",
        "url": "https://hgic.clemson.edu/factsheet/bougainvillea-2/"
      },
      {
        "title": "Bougainvillea — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/ornamentals/bougainvillea/"
      },
      {
        "title": "Aphids in home yards and gardens — University of Minnesota Extension",
        "url": "https://extension.umn.edu/yard-and-garden-insects/aphids"
      }
    ]
  },
  "orn-foliage-perennials": {
    "plantingSeasonAr": "ازرع الكتل المعمرة في الجو المعتدل، غالبًا الربيع أو الخريف بحسب خطر الصقيع؛ الأنواع الحساسة مثل عصفور الجنة تزرع بعد البرد وفي موقع محمي. قص أعشاب الزينة في أواخر الشتاء/بداية الربيع قبل ظهور نموها الجديد، مع مراعاة مناخ منطقتك.",
    "plantingSeasonEn": "Plant perennial clumps in mild weather, usually in spring or autumn depending on frost risk. Plant sensitive species such as bird of paradise after cold weather has passed, in a sheltered site. Cut back ornamental grasses in late winter or early spring before new growth appears, taking your local climate into account.",
    "preferredClimateAr": "الشمس مناسبة لمعظم أعشاب الزينة والأغابانثوس، وقد يتحمل بعضها ظلًا جزئيًا. عصفور الجنة يحب الدفء والضوء الساطع.",
    "preferredClimateEn": "Sun suits most ornamental grasses and agapanthus, though some can tolerate partial shade. Bird of paradise prefers warmth and bright light.",
    "soilTypeAr": "تربة مفككة جيدة الصرف؛ تجنب الغمر، وتحقق من متطلبات الأنواع غير المحددة من بطاقة المشتل.",
    "soilTypeEn": "Loose, well-drained soil; avoid waterlogging, and check the nursery label for the requirements of unspecified species.",
    "sources": [
      {
        "title": "Ornamental Grasses for the Home Landscape — Iowa State University Extension",
        "url": "https://yardandgarden.extension.iastate.edu/how-to/ornamental-grasses-home-landscape"
      },
      {
        "title": "Agapanthus — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/ornamentals/agapanthus/"
      },
      {
        "title": "How to grow strelitzia — RHS",
        "url": "https://www.rhs.org.uk/plants/strelitzia/how-to-grow-strelitzia"
      }
    ]
  },
  "orn-climbers": {
    "plantingSeasonAr": "ازرع في الخريف المعتدل أو الربيع بعد زوال الصقيع وفي فترة غير حارة، وثبت دعامة قوية عند الزراعة. للنباتات الاستوائية غير المعروفة انتظر دفء التربة؛ لا تزرع عند توقع موجة حر أو برد.",
    "plantingSeasonEn": "Plant in mild autumn or in spring after frost has passed, during a period that is not hot, and install a strong support at planting. For unidentified tropical plants, wait until the soil is warm; do not plant when a heatwave or cold spell is expected.",
    "preferredClimateAr": "الياسمين النجمي يزهر أفضل في الشمس أو نصف الظل؛ اللبلاب يتحمل الظل لكنه ينتشر، واللبلاب الياباني يفضل دعامة. تأكد من ملاءمة الضوء لكل نوع.",
    "preferredClimateEn": "Star jasmine flowers best in sun or partial shade. Ivy tolerates shade but spreads, while Japanese ivy prefers support. Check that the light conditions suit each species.",
    "soilTypeAr": "تربة متوسطة جيدة الصرف؛ تجنب الماء الراكد.",
    "soilTypeEn": "Moderately fertile, well-drained soil; avoid standing water.",
    "sources": [
      {
        "title": "Star Jasmine — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/ornamentals/star-jasmine/"
      },
      {
        "title": "Star Jasmine — UC IPM Home and Landscape",
        "url": "https://ipm.ucanr.edu/home-and-landscape/star-jasmine/"
      },
      {
        "title": "English Ivy in the Landscape — Penn State Extension",
        "url": "https://extension.psu.edu/english-ivy-in-the-landscape"
      }
    ]
  },
  "indoor-hydrangea": {
    "plantingSeasonAr": "أفضل وقت للنقل أو تبديل الأصيص الربيع عند بدء النمو، ويمكن في أوائل الخريف إذا كان الجو معتدلًا. تجنب النقل في موجة حر أو وقت الإزهار الكامل. تختلف حاجة السكون والبرودة بحسب الصنف؛ لا يُفترض أن يزهر صنف غير ملائم لشتاء المدينة.",
    "plantingSeasonEn": "The best time to repot or change the pot is spring, when growth begins; early autumn is also suitable if the weather is mild. Avoid repotting during a heat wave or at peak flowering. Dormancy and cold requirements vary by cultivar; do not assume a cultivar will flower if it is unsuited to the city’s winter.",
    "preferredClimateAr": "ضوء قوي مرشح أو شمس صباح خفيفة مع حماية من شمس الظهيرة والنافذة شديدة السخونة",
    "preferredClimateEn": "Bright filtered light or gentle morning sun, protected from midday sun and excessively hot windows.",
    "soilTypeAr": "تربة أصص غنية بمادة عضوية، تحتفظ برطوبة معتدلة لكنها جيدة الصرف، ووعاء ذو ثقوب. لا تضف محمّضات أو ألمنيوم لتغيير اللون دون اختبار تربة ومعرفة الصنف",
    "soilTypeEn": "Rich potting soil with organic matter that retains moderate moisture while draining well, in a pot with drainage holes. Do not add acidifiers or aluminum to change the color without testing the soil and knowing the cultivar.",
    "sources": [
      {
        "title": "Oregon State University Extension Service — General care for hydrangeas",
        "url": "https://extension.oregonstate.edu/gardening/flowers-shrubs-trees/general-care-hydrangeas"
      },
      {
        "title": "University of Massachusetts Amherst Extension — Growing Hydrangeas",
        "url": "https://www.umass.edu/agriculture-food-environment/landscape/fact-sheets/growing-hydrangeas"
      },
      {
        "title": "University of Georgia Extension — Growing Indoor Plants with Success",
        "url": "https://fieldreport.caes.uga.edu/publications/B1318/growing-indoor-plants-with-success/"
      }
    ]
  },
  "low-water-foliage": {
    "plantingSeasonAr": "انقلها أو قسّم الخلفات في الربيع إلى أوائل الصيف عند بدء النمو والدفء. تجنب إعادة الزراعة المتكررة؛ استخدم وعاءً مثقوبًا، وحافظ على مستوى دفن الساق/الجذمور كما كان.",
    "plantingSeasonEn": "Repot or divide offsets in spring to early summer, when growth begins and temperatures are warm. Avoid frequent repotting; use a pot with drainage holes and keep the stem/rhizome buried at the same level as before.",
    "preferredClimateAr": "ضوء ساطع مرشح إلى ضوء نافذة، مع تعويد تدريجي على الشمس؛ السنسفيرا والزاميا تتحملان ضوءًا أقل، بينما اليوكا والسيكاس يحتاجان مكانًا أكثر إضاءة",
    "preferredClimateEn": "Bright filtered light to window light, with gradual acclimation to sun. Sansevieria and ZZ plants tolerate lower light, while yucca and cycas need a brighter location.",
    "soilTypeAr": "وسط أصص خشن سريع التصريف (مزيج أصص مع بيرلايت/رمل خشن)، ولا تستخدم تربة ثقيلة تحتفظ بالماء",
    "soilTypeEn": "A coarse, fast-draining potting medium (potting mix with perlite/coarse sand); do not use heavy, water-retentive soil.",
    "sources": [
      {
        "title": "NC State Extension — Yucca gigantea",
        "url": "https://plants.ces.ncsu.edu/plants/yucca-gigantea/"
      },
      {
        "title": "Clemson Cooperative Extension — ZZ Plant: Indoor Care, Growing Tips & Plant Guide",
        "url": "https://hgic.clemson.edu/factsheet/zz-plant-zamioculcas-zamiifolia-indoor-care-growing-tips-plant-guide/"
      },
      {
        "title": "Iowa State University Extension — Easy Low-Maintenance Houseplants",
        "url": "https://yardandgarden.extension.iastate.edu/how-to/easy-low-maintenance-houseplants"
      },
      {
        "title": "UF/IFAS Extension — Cycas revoluta, Sago Palm",
        "url": "https://ask.ifas.ufl.edu/publication/FR316"
      }
    ]
  },
  "aucuba-shade": {
    "plantingSeasonAr": "للزراعة أو النقل في أصيص الأفضل الربيع، ويمكن أوائل الخريف في منطقة معتدلة. تجنب التربة المتجمدة أو المغمورة والحر والجفاف الشديد. ارفع حجم الوعاء تدريجيًا عند امتلائه بالجذور.",
    "plantingSeasonEn": "Spring is best for planting or repotting; early autumn is also suitable in a mild region. Avoid frozen or waterlogged soil, extreme heat, and severe drought. Increase the pot size gradually when it becomes root-bound.",
    "preferredClimateAr": "ظل جزئي إلى ظل ساطع؛ احمِ الأوراق المبرقشة من شمس الظهيرة الحارة والرياح الجافة",
    "preferredClimateEn": "Partial shade to bright shade; protect variegated leaves from hot midday sun and dry winds.",
    "soilTypeAr": "تربة أصص خصبة أو متعددة الاستخدامات مع مادة عضوية وصرف جيد؛ لا تترك الجذور في تربة مشبعة",
    "soilTypeEn": "Fertile potting or all-purpose soil with organic matter and good drainage; do not leave the roots in saturated soil.",
    "sources": [
      {
        "title": "NC State Extension — Aucuba japonica",
        "url": "https://plants.ces.ncsu.edu/plants/aucuba-japonica/"
      },
      {
        "title": "Royal Horticultural Society — How to grow Aucuba",
        "url": "https://www.rhs.org.uk/plants/aucuba/growing-guide"
      },
      {
        "title": "Clemson Extension — Aucuba",
        "url": "https://hgic.clemson.edu/factsheet/aucuba/"
      }
    ]
  },
  "tropical-foliage": {
    "plantingSeasonAr": "إعادة الزراعة في الربيع أو بداية الصيف عند بدء النمو، لا في موجة الحر. يمكن الإكثار بالعقل في الجو الدافئ؛ في حالة Dracaena sanderiana يمكن نموه في الماء أو التربة، لكنه ليس خيزرانًا حقيقيًا.",
    "plantingSeasonEn": "Repot in spring or early summer when growth begins, not during a heat wave. Cuttings can be propagated in warm weather. Dracaena sanderiana can grow in water or soil, but it is not a true bamboo.",
    "preferredClimateAr": "ضوء ساطع مرشح لمعظم الأنواع؛ البوثوس والدراسينا قد يتحملان ضوءًا متوسطًا، والكروتون يحتاج عادة ضوءًا أقوى مع تجنب شمس الظهيرة المباشرة، والبوكي/المونستيرا يحتاجان ضوءًا منتشرًا.",
    "preferredClimateEn": "Bright filtered light for most species. Pothos and Dracaena may tolerate medium light; croton usually needs brighter light, while avoiding direct midday sun; Buki/Monstera need diffuse light.",
    "soilTypeAr": "خلطة أصص خفيفة جيدة الصرف ووعاء مثقوب.",
    "soilTypeEn": "A light, well-draining potting mix in a pot with drainage holes.",
    "sources": [
      {
        "title": "University of Georgia Extension — Growing Indoor Plants with Success",
        "url": "https://fieldreport.caes.uga.edu/publications/B1318/growing-indoor-plants-with-success/"
      },
      {
        "title": "Iowa State University Extension — Easy Low-Maintenance Houseplants",
        "url": "https://yardandgarden.extension.iastate.edu/how-to/easy-low-maintenance-houseplants"
      },
      {
        "title": "University of Wisconsin Extension — Croton, Codiaeum variegatum",
        "url": "https://hort.extension.wisc.edu/articles/croton-codiaeum-variegatum/"
      },
      {
        "title": "Clemson Cooperative Extension — How To Grow and Care for Lucky Bamboo (Dracaena sanderiana)",
        "url": "https://hgic.clemson.edu/how-to-grow-and-care-for-lucky-bamboo-dracaena-sanderiana/"
      }
    ]
  },
  "indoor-palms": {
    "plantingSeasonAr": "أفضل موعد لتغيير الأصيص الربيع أو أوائل الصيف وعند امتلاء الجذور فقط؛ النخيل يتأذى من العبث بالجذور المتكرر. لا تزرع أو تعرضه للخارج إلا بعد زوال البرد والتعويد التدريجي.",
    "plantingSeasonEn": "The best time to repot is spring or early summer, and only when the roots have filled the pot; palms are harmed by frequent root disturbance. Do not plant outdoors or expose the plant outdoors until the cold has passed, and acclimate it gradually.",
    "preferredClimateAr": "ضوء ساطع مرشح قرب نافذة شرقية أو جنوبية محمية من الشمس الحارقة؛ الشاميدوريا تتحمل ضوءًا أقل من الأريكا",
    "preferredClimateEn": "Bright, filtered light near an east- or south-facing window protected from scorching sun; Chamaedorea tolerates less light than Areca.",
    "soilTypeAr": "وسط أصص نخيل أو نباتات داخلية مسامي غني نسبيًا بالمادة العضوية وجيد الصرف، في أصيص بفتحات",
    "soilTypeEn": "A porous, relatively organic-rich, well-draining palm or houseplant potting mix, in a pot with drainage holes.",
    "sources": [
      {
        "title": "Clemson Cooperative Extension — Indoor Palms",
        "url": "https://hgic.clemson.edu/factsheet/indoor-palms/"
      },
      {
        "title": "Penn State Extension — Palms as Houseplants",
        "url": "https://extension.psu.edu/palms-as-houseplants/"
      },
      {
        "title": "University of Georgia Extension — Growing Indoor Plants with Success",
        "url": "https://fieldreport.caes.uga.edu/publications/B1318/growing-indoor-plants-with-success/"
      }
    ]
  },
  "tropical-flowering": {
    "plantingSeasonAr": "أفضل موعد للتقسيم أو تبديل الأصيص الربيع وبداية الصيف عند بدء النمو. في المناخات المدروسة تُعامل كنباتات منزلية، ولا تُخرج إلى الهواء البارد أو الشمس المباشرة دون تعويد تدريجي.",
    "plantingSeasonEn": "The best time to divide or repot is spring or early summer, when growth begins. In the climates considered, treat these as houseplants; do not move them into cold air or direct sun without gradual acclimation.",
    "preferredClimateAr": "ضوء متوسط إلى ساطع غير مباشر؛ تجنب الشمس الحارقة.",
    "preferredClimateEn": "Medium to bright indirect light; avoid scorching sun.",
    "soilTypeAr": "وسط أصص هوائي جيد الصرف وغني بمادة عضوية؛ للأنثوريوم لا تستخدم تربة ثقيلة، ويمكن إثراء الخلطة بقشرة لحاء/بيرلايت. أزل الماء من الصحن.",
    "soilTypeEn": "An airy, well-draining potting mix rich in organic matter. For Anthurium, do not use heavy soil; the mix can be amended with bark chips or perlite. Empty any water from the saucer.",
    "sources": [
      {
        "title": "University of Georgia Extension — Growing Indoor Plants with Success",
        "url": "https://fieldreport.caes.uga.edu/publications/B1318/growing-indoor-plants-with-success/"
      },
      {
        "title": "Virginia Tech Extension — Chapter 12: Indoor Plants",
        "url": "https://pressbooks.lib.vt.edu/emgtraining/chapter/12/"
      },
      {
        "title": "University of Minnesota Extension — Managing insects on indoor plants",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/insects-on-indoor-plants"
      }
    ]
  },
  "calla-pot": {
    "plantingSeasonAr": "ازرع الجذمور أو انقله في الربيع بعد زوال البرد وبدء الدفء. إذا دخل في سكون بعد الإزهار، خفف الري حتى ظهور نمو جديد؛ لا تُعامل الجذمور الساكن كالنبات النامي.",
    "plantingSeasonEn": "Plant or move the rhizome in spring, after the cold has passed and the weather begins to warm. If it goes dormant after flowering, reduce watering until new growth appears; do not treat a dormant rhizome like a growing plant.",
    "preferredClimateAr": "شمس صباح أو ضوء ساطع مرشح، وظل جزئي في الحر",
    "preferredClimateEn": "Morning sun or bright, filtered light, with partial shade in hot weather.",
    "soilTypeAr": "التربة غنية عضويًا ورطبة لكن لا تختنق، ووعاء مثقوب. لا تترك الماء في الصحن حتى لو كان النوع يحب الرطوبة",
    "soilTypeEn": "Rich, moist soil that does not become waterlogged, in a pot with drainage holes. Do not leave water in the saucer, even if the species likes moisture.",
    "sources": [
      {
        "title": "NC State Extension — Zantedeschia aethiopica",
        "url": "https://plants.ces.ncsu.edu/plants/zantedeschia-aethiopica/"
      },
      {
        "title": "University of Minnesota Extension — Calla and canna lilies",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/calla-and-canna-lilies"
      },
      {
        "title": "University of Georgia Extension — Growing Indoor Plants with Success",
        "url": "https://fieldreport.caes.uga.edu/publications/B1318/growing-indoor-plants-with-success/"
      }
    ]
  },
  "bonsai-unspecified": {
    "plantingSeasonAr": "التقليم الجذري وإعادة الزراعة عادة في موسم السكون أو بداية النمو المناسب للنوع، لا وفق موعد موحد. لا تنقل الشجرة من وعاء ضحل أو تقلم جذورها دون معرفة النوع وحالته؛ تجنب الحر الشديد والصقيع أثناء العمل.",
    "plantingSeasonEn": "Root pruning and repotting are usually done during dormancy or at the start of the appropriate growth period for the species; there is no single schedule. Do not move a tree from a shallow pot or prune its roots without knowing its species and condition. Avoid extreme heat and frost while working.",
    "preferredClimateAr": "النوع هو الذي يحدد ضوءًا خارجيًا أو داخليًا؛ كثير من أشجار البونساي المعتدلة تحتاج موسمًا في الخارج ولا تصلح غرفة دافئة طوال السنة",
    "preferredClimateEn": "The species determines whether it needs indoor or outdoor light; many temperate bonsai trees need a season outdoors and are not suited to a warm room year-round.",
    "soilTypeAr": "استخدم وسط بونساي خشنًا نافذًا يناسب النوع ووعاءً بفتحات تصريف، لا تربة حديقة ثقيلة",
    "soilTypeEn": "Use a coarse, free-draining bonsai medium suited to the species and a pot with drainage holes, not heavy garden soil.",
    "sources": [
      {
        "title": "Virginia Tech Extension — The Art of Bonsai",
        "url": "https://pubs.ext.vt.edu/426/426-601/426-601.html"
      },
      {
        "title": "Arkansas Cooperative Extension — Bonsai",
        "url": "https://www.uaex.uada.edu/yard-garden/resource-library/plant-week/bonsai.aspx"
      },
      {
        "title": "Virginia Tech Extension — Chapter 12: Indoor Plants",
        "url": "https://pressbooks.lib.vt.edu/emgtraining/chapter/12/"
      }
    ]
  },
  "citrus": {
    "plantingSeasonAr": "الأفضل الغرس في الربيع بعد انحسار البرد، أو في الخريف المعتدل حيث لا يواجه النبات صقيعًا قريبًا؛ تجنب نقل الشتلة وقت الحر الشديد أو الرياح الجافة. ازرع المطعوم بحيث تبقى منطقة التطعيم فوق سطح التربة، ولا تدفن الجذع.",
    "plantingSeasonEn": "Plant preferably in spring after the cold has passed, or in mild autumn weather when the plant will not face frost soon. Avoid transplanting the seedling during intense heat or dry winds. Plant grafted trees with the graft union above the soil surface; do not bury the trunk.",
    "preferredClimateAr": "شمس مباشرة 6 ساعات على الأقل ويفضل أكثر، وموقع دافئ محمي من الصقيع والرياح",
    "preferredClimateEn": "At least 6 hours of direct sun, preferably more, in a warm location protected from frost and wind.",
    "soilTypeAr": "تربة جيدة الصرف؛ تجنب تجمع الماء. الأصيص يحتاج فتحات صرف ووسط زراعة خفيفًا جيد التهوية. اختبر الملوحة ودرجة الحموضة إذا ظهرت اصفرارات أو تراجع نمو، خصوصًا مع ماء ري مالح",
    "soilTypeEn": "Well-drained soil; avoid waterlogging. Pots need drainage holes and a light, well-aerated growing medium. Test salinity and pH if yellowing or reduced growth occurs, especially when using salty irrigation water.",
    "sources": [
      {
        "title": "Growing Dwarf Citrus — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/growing-dwarf-citrus"
      },
      {
        "title": "Irrigating Citrus Trees — University of Arizona Cooperative Extension",
        "url": "https://extension.arizona.edu/publication/irrigating-citrus-trees"
      }
    ]
  },
  "deciduous-orchard": {
    "plantingSeasonAr": "تُغرس الشتلات عارية الجذور وهي ساكنة في الشتاء المعتدل إلى أواخره قبل تفتح البراعم؛ الشتلات المزروعة في أصيص تُغرس في أجواء معتدلة، ويفضل الخريف أو نهاية الشتاء/بداية الربيع حسب خطر الصقيع والحر المحلي. تجنب الغرس وقت الحر أو عندما تكون التربة مشبعة. تحقق من احتياج الصنف للبرودة ومن وجود صنف ملقح متوافق؛ كثير من التفاح وبعض الخوخيات والكرز تتحسن عقدتها بالتلقيح المناسب.",
    "plantingSeasonEn": "Plant bare-root seedlings while dormant, from mild winter through late winter before buds open. Plant container-grown seedlings in mild weather, preferably in autumn or at the end of winter/beginning of spring, depending on local frost and heat risks. Avoid planting during hot weather or when the soil is saturated. Check the cultivar’s chilling requirement and whether a compatible pollinizer is needed; fruit set improves with suitable pollination in many apples and some stone fruits and cherries.",
    "preferredClimateAr": "اختر شمسًا مباشرة معظم اليوم",
    "preferredClimateEn": "Choose a site with direct sun for most of the day.",
    "soilTypeAr": "تربة عميقة جيدة الصرف؛ لا تزرع حيث يبقى الماء بعد المطر. التربة الطينية الثقيلة تحتاج تحسين صرف الموقع لا إغراق حفرة الغرس بالسماد. اترك فراغًا يناسب حجم الشجرة الناضجة. حماية الأزهار من الصقيع الربيعي مهمة، وتختلف أصناف المناطق الدافئة البسيطة البرودة عن أصناف المرتفعات الباردة",
    "soilTypeEn": "Deep, well-drained soil; do not plant where water remains after rain. Heavy clay soil requires improving drainage across the site, not filling the planting hole with excess fertilizer. Allow space appropriate for the mature tree’s size. Protecting flowers from spring frost is important. Low-chill cultivars for warm regions differ from cultivars suited to cold uplands.",
    "sources": [
      {
        "title": "Growing stone fruits in the home garden — University of Minnesota Extension",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-stone-fruits-in-the-home-garden"
      },
      {
        "title": "Growing apples in the home garden — University of Minnesota Extension",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-apples"
      },
      {
        "title": "Utah Home Orchard Pest Management Guide — Utah State University Extension",
        "url": "https://extension.usu.edu/planthealth/ipm/files/ezplug/uploads/publications/home-orchard-guide/home-orchard-guide.pdf"
      }
    ]
  },
  "grape": {
    "plantingSeasonAr": "ازرع الكرمة عارية الجذور وهي ساكنة في أواخر الشتاء أو أوائل الربيع قبل الحر، أو شتلات الأصص في فترة معتدلة. جهز التعريشة قبل الغرس. تجنب جيوب الصقيع والحر الشديد، وأبقِ موضع التطعيم فوق الأرض.",
    "plantingSeasonEn": "Plant bare-root vines while dormant in late winter or early spring before hot weather, or plant container-grown vines during a mild period. Prepare the trellis before planting. Avoid frost pockets and intense heat, and keep the graft union above ground.",
    "preferredClimateAr": "شمس مباشرة معظم اليوم وموقع دافئ جيد التهوية؛ ظل كثيف ورطوبة محبوسة يزيدان ضعف النضج والأمراض.",
    "preferredClimateEn": "Direct sun for most of the day in a warm, well-ventilated location; dense shade and trapped humidity increase the risk of poor ripening and disease.",
    "soilTypeAr": "تنمو في أنواع تربة متعددة بشرط صرف ممتاز وعدم التغدق؛ التربة جيدة الصرف قرب جدار دافئ أو دعامة مناسبة.",
    "soilTypeEn": "Grapes grow in various soil types provided drainage is excellent and the soil does not become waterlogged; well-drained soil near a warm wall or suitable support.",
    "sources": [
      {
        "title": "How to Grow Grapes — Royal Horticultural Society",
        "url": "https://www.rhs.org.uk/fruit/grapes/grow-your-own"
      },
      {
        "title": "Berries, table grapes and kiwifruit — Oregon State University Extension Service",
        "url": "https://extension.oregonstate.edu/crop-production/berries"
      },
      {
        "title": "Utah Home Orchard Pest Management Guide — Utah State University Extension",
        "url": "https://extension.usu.edu/planthealth/ipm/files/ezplug/uploads/publications/home-orchard-guide/home-orchard-guide.pdf"
      }
    ]
  },
  "berries": {
    "plantingSeasonAr": "الأفضل الغرس في أواخر الشتاء أو بداية الربيع في الجو المعتدل قبل الحر، مع إبقاء الجذور رطبة أثناء النقل. جهز سريرًا جيد الصرف؛ افحص pH للتربة قبل شراء البلوبيري لأن حاجته عادة قرابة 4.5–5.5، ولا تحاول تعديلها عشوائيًا.",
    "plantingSeasonEn": "Plant preferably in late winter or early spring in mild weather before hot conditions, keeping the roots moist during transport. Prepare a well-drained bed. Test the soil pH before buying blueberries, as they usually need a pH of about 4.5–5.5; do not try to adjust it arbitrarily.",
    "preferredClimateAr": "شمس صباحية مباشرة وتهوية جيدة؛ في الأماكن شديدة الحر يفيد ظل خفيف بعد الظهر.",
    "preferredClimateEn": "Direct morning sun and good ventilation; in very hot locations, light afternoon shade is beneficial.",
    "soilTypeAr": "البلوبيري يحتاج وسطًا حمضيًا جيد الصرف وغنيًا بالمادة العضوية، وقد يحتاج سريرًا مرتفعًا أو أصيصًا بوسط مخصص بعد اختبار التربة. الرازبيري والبلاك بيري يفضلان تربة خصبة رطبة باعتدال، لا راكدة.",
    "soilTypeEn": "Blueberries need an acidic, well-drained growing medium rich in organic matter, and may require a raised bed or a pot with a specialized medium after soil testing. Raspberries and blackberries prefer fertile soil that is moderately moist, not waterlogged.",
    "sources": [
      {
        "title": "Growing blueberries in the home garden — University of Minnesota Extension",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-blueberries-in-the-home-garden"
      },
      {
        "title": "Growing blackberries in your home garden — Oregon State University Extension Service",
        "url": "https://extension.oregonstate.edu/catalog/ec-1303-growing-blackberries-your-home-garden"
      },
      {
        "title": "Berries, table grapes and kiwifruit — Oregon State University Extension Service",
        "url": "https://extension.oregonstate.edu/crop-production/berries"
      }
    ]
  },
  "fig-mulberry": {
    "plantingSeasonAr": "اغرس الشتلات في الربيع المعتدل، أو في الخريف إذا بقي وقت لتكوين الجذور قبل البرد؛ تجنب أيام الحر والجفاف. اختر موقعًا مشمسًا دافئًا، واترك مساحة واسعة للتاج والجذور. يمكن تقييد جذر التين عند الرغبة في ضبط حجمه، لكن ذلك يجعل مراقبة رطوبته أكثر أهمية.",
    "plantingSeasonEn": "Plant saplings in mild spring, or in autumn if there is enough time for roots to establish before cold weather; avoid hot, dry spells. Choose a warm, sunny site and allow ample room for the canopy and roots. Fig roots can be restricted to control its size, but this makes monitoring soil moisture more important.",
    "preferredClimateAr": "شمس مباشرة وموقع دافئ محمي من الريح",
    "preferredClimateEn": "Full sun in a warm site sheltered from wind",
    "soilTypeAr": "تربة جيدة الصرف. يتقبل التين أنواعًا متعددة من التربة إذا لم تتشبع بالماء. التوت الشجري يحتاج مساحة وتربة عميقة، وقد تؤثر الظلال القوية في المحصول؛ أبعد الأشجار عن الأبنية والخدمات",
    "soilTypeEn": "Well-drained soil. Fig tolerates a range of soil types as long as the soil does not become waterlogged. Mulberry trees need space and deep soil, and heavy shade may affect the crop; keep trees away from buildings and utility lines.",
    "sources": [
      {
        "title": "How to grow figs — Royal Horticultural Society",
        "url": "https://www.rhs.org.uk/fruit/figs/grow-your-own"
      },
      {
        "title": "Utah Home Orchard Pest Management Guide — Utah State University Extension",
        "url": "https://extension.usu.edu/planthealth/ipm/files/ezplug/uploads/publications/home-orchard-guide/home-orchard-guide.pdf"
      },
      {
        "title": "Growing edible fruits and nuts — University of Minnesota Extension",
        "url": "https://extension.umn.edu/agriculture/farm-operations-and-systems/agroforestry/growing-edible-fruits-and-nuts"
      }
    ]
  },
  "warm-subtropical": {
    "plantingSeasonAr": "الغرس الأفضل في الربيع المعتدل بعد خطر الصقيع، أو بداية الخريف في المواقع الدافئة مع وقت لتأسيس الجذور. تجنب نقلها في موجات الحر أو البرد. للكاكا والفيجوا اشترِ صنفًا موثوق الهوية وملقحًا عند الحاجة؛ لا تفترض أن نباتًا واحدًا من الفيجوا يعقد جيدًا لكل الأصناف.",
    "plantingSeasonEn": "Plant preferably in mild spring after the risk of frost has passed, or in early autumn in warm locations when there is time for roots to establish. Avoid transplanting during heat waves or cold spells. For persimmon and feijoa, buy a reliably identified cultivar and a pollinizer when needed; do not assume that a single feijoa plant will set fruit well with every cultivar.",
    "preferredClimateAr": "شمس مباشرة لا تقل عن نحو 6 ساعات مع تهوية؛ حماية من الرياح الجافة والصقيع",
    "preferredClimateEn": "Full sun for at least about 6 hours, with good ventilation; protection from dry winds and frost",
    "soilTypeAr": "تربة جيدة الصرف، والجوافة والفيجوا تتقبلان أنواعًا متعددة لكنهما لا تحبان الغمر. الأسكدنيا قد تتحمل أنواع تربة عدة ما دام الصرف جيدًا، والكاكا تحتاج تصريفًا ومساحة. الموز يحتاج موقعًا دافئًا محميًا وتربة خصبة رطبة لا مشبعة",
    "soilTypeEn": "Well-drained soil. Guava and feijoa tolerate a range of soil types but do not like waterlogging. Loquat may tolerate several soil types as long as drainage is good, and persimmon needs drainage and space. Banana needs a warm, sheltered site and fertile, moist but not waterlogged soil.",
    "sources": [
      {
        "title": "Guava Growing in the Florida Home Landscape — UF/IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/MG045"
      },
      {
        "title": "Loquat Growing in the Florida Home Landscape — UF/IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/mg050"
      },
      {
        "title": "Acca sellowiana (Pineapple Guava) — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/acca-sellowiana/"
      },
      {
        "title": "Persimmon — UC Marin Master Gardeners, University of California ANR",
        "url": "https://ucanr.edu/site/uc-marin-master-gardeners/document/persimmon"
      }
    ]
  },
  "dryland-fruit": {
    "plantingSeasonAr": "ازرع في الربيع المعتدل بعد انحسار الصقيع أو بداية الخريف في المناطق الدافئة، وتجنب الحر والرياح الجافة. اختر مساحة واسعة للجميز والخروب والسدر؛ لا تزرع قرب أساس أو خطوط خدمات. شتلات العناب والرمان تُغرس حين تكون الجذور سليمة والتربة غير مشبعة.",
    "plantingSeasonEn": "Plant in mild spring after frost has passed, or in early autumn in warm regions; avoid heat and dry winds. Allow ample space for sycamore fig, carob, and jujube; do not plant near foundations or utility lines. Plant jujube and pomegranate saplings when their roots are intact and the soil is not waterlogged.",
    "preferredClimateAr": "شمس مباشرة",
    "preferredClimateEn": "Full sun",
    "soilTypeAr": "تربة عميقة جيدة الصرف؛ كثير من الأنواع تتحمل التربة الكلسية أو الجافة نسبيًا بعد التأسيس، لكن لا تتحمل جذورها ركود الماء الطويل. الرمان يثمر أفضل في الشمس والتربة المصروفة؛ الجميز كبير الحجم، والسماق قد ينتشر بالمصاصات، فخطط للمسافة قبل الزراعة",
    "soilTypeEn": "Deep, well-drained soil. Many species tolerate calcareous or relatively dry soil once established, but their roots do not tolerate prolonged standing water. Pomegranate fruits best in sun and well-drained soil; sycamore fig grows large, and sumac may spread by suckers, so plan spacing before planting.",
    "sources": [
      {
        "title": "Pomegranate, Fruit of the Desert — Utah State University Extension",
        "url": "https://extension.usu.edu/yardandgarden/research/pomegranate-fruit-of-the-desert"
      },
      {
        "title": "Jujubes – Easiest Tree Fruit for Home Gardeners — Texas A&M AgriLife Extension",
        "url": "https://mytexas.ag.tamu.edu/publications/jujubes-easiest-tree-fruit-for-home-gardeners/"
      },
      {
        "title": "Pomegranate Production — University of Georgia Cooperative Extension",
        "url": "https://fieldreport.caes.uga.edu/publications/C997/pomegranate-production/"
      }
    ]
  },
  "nuts-evergreen": {
    "plantingSeasonAr": "اغرس الأشجار عارية الجذور وهي ساكنة أو شتلات الأصيص في الخريف/الربيع المعتدل، وتجنب الحر الشديد والصقيع القريب. اختر مساحة نهائية كافية؛ بعض الأنواع لا تتحمل النقل جيدًا بعد كبرها. لا تتوقع محصول فستق من شجرة وحيدة إن لم تكن ذاتية الإخصاب؛ تحقق من وجود الملقح المناسب.",
    "plantingSeasonEn": "Plant bare-root trees while dormant, or container-grown saplings in mild autumn or spring; avoid severe heat and imminent frost. Allow enough room for their mature size; some species do not tolerate transplanting well once large. Do not expect a pistachio crop from a single tree unless it is self-fertile; check that a suitable pollinizer is present.",
    "preferredClimateAr": "الأغلب يحتاج موقعًا مكشوفًا مشمسًا",
    "preferredClimateEn": "Most need an open, sunny site",
    "soilTypeAr": "تربة جيدة الصرف، لكن النوع غير المحدد من الصنوبر أو البلوط قد يختلف في تحمله للظل والقلوية والملوحة. للجوز تربة خصبة عميقة مصروفة؛ لا تزرع في منخفض غدق. اختبر التربة وحدد النوع النباتي ومعدل النمو والحجم قبل الزراعة قرب المنازل",
    "soilTypeEn": "Well-drained soil, but the shade, alkalinity, and salinity tolerance of an unspecified pine or oak species may vary. Walnut needs fertile, deep, well-drained soil; do not plant it in a low-lying, waterlogged area. Test the soil and identify the plant species, growth rate, and mature size before planting near homes.",
    "sources": [
      {
        "title": "Oaks in the Landscape — Utah State University Extension",
        "url": "https://extension.usu.edu/yardandgarden/research/oaks-in-the-landscape"
      },
      {
        "title": "How Much Water Do Landscape Trees Require in Utah? — Utah State University Extension",
        "url": "https://extension.usu.edu/yardandgarden/research/how-much-water-do-landscape-trees-require"
      },
      {
        "title": "Black walnut forests — University of Minnesota Extension",
        "url": "https://extension.umn.edu/natural-resources/forestry-and-wildlife/forestry/managing-woodlands/managing-black-walnut-forests"
      },
      {
        "title": "Selecting and Planting Landscape Trees — Utah State University Extension",
        "url": "https://extension.usu.edu/forestry/files/trees-cities-towns/tree-selection/selecting-and-planting-landscape-trees.pdf"
      }
    ]
  },
  "tropical-dragon-fruit": {
    "plantingSeasonAr": "ازرع العقل أو الشتلات بعد زوال خطر الصقيع، في بداية فترة دافئة معتدلة تساعد الجذور على الاستقرار؛ تجنب نقلها وقت موجات الحر الشديد أو إلى أرض تبقى مشبعة بماء المطر.",
    "plantingSeasonEn": "Plant cuttings or seedlings after the risk of frost has passed, at the start of a moderately warm period that helps roots establish. Avoid transplanting during severe heatwaves or into ground that remains saturated with rainwater.",
    "preferredClimateAr": "شمس كاملة إلى ظل خفيف؛ في المواقع شديدة الحرارة أو ذات الإشعاع الحارق ظل مؤقت خفيف للشتلة المتأقلمة",
    "preferredClimateEn": "Full sun to light shade; in very hot locations or where sunlight is intense and scorching, provide temporary light shade for an acclimatized seedling.",
    "soilTypeAr": "تربة أو وسط أصص سريع التصريف، غني نسبيًا بالمادة العضوية، مع دعامة متينة تتحمل نمو النبات",
    "soilTypeEn": "Fast-draining soil or potting medium, relatively rich in organic matter, with a sturdy support that can withstand the plant's growth.",
    "sources": [
      {
        "title": "Pitaya (Dragonfruit) Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/HS303"
      },
      {
        "title": "Dragon Fruit – University of Guam Cooperative Extension & Outreach",
        "url": "https://www.uog.edu/_resources/files/extension/publications/Dragon_Fruit.pdf"
      }
    ]
  },
  "tropical-papaya": {
    "plantingSeasonAr": "ازرع البذور أو الشتلات بعد انتهاء البرد، في موسم دافئ معتدل يسمح بتأسيس الجذور قبل الحر الأشد. تجنب الزراعة قبيل موجة صقيع أو أمطار غزيرة متوقعة في موقع ضعيف الصرف.",
    "plantingSeasonEn": "Plant seeds or seedlings after the cold has passed, during a moderately warm season that allows roots to establish before the most intense heat. Avoid planting just before an expected frost or heavy rain at a poorly drained site.",
    "preferredClimateAr": "شمس جيدة وموقع دافئ محمي من الرياح القوية",
    "preferredClimateEn": "Good sun and a warm location protected from strong winds.",
    "soilTypeAr": "تربة مفككة جيدة التهوية والتصريف؛ تجنب الطين الثقيل والمواقع التي تحتفظ بالماء، ويمكن رفع موضع الزراعة عند الحاجة. أضف غطاءً عضويًا دون ملامسة الساق",
    "soilTypeEn": "Loose, well-aerated, well-drained soil; avoid heavy clay and water-retentive sites, and raise the planting area if needed. Add organic mulch without letting it touch the stem.",
    "sources": [
      {
        "title": "Papaya (Commodity Fact Sheet PA-3A) – University of Hawaiʻi at Mānoa, CTAHR Cooperative Extension",
        "url": "https://www.ctahr.hawaii.edu/oc/freepubs/pdf/CFS-PA-3A.pdf"
      },
      {
        "title": "Why Papaya Trees Fail to Fruit – University of Hawaiʻi at Mānoa, CTAHR",
        "url": "https://www.ctahr.hawaii.edu/oc/freepubs/pdf/AEC-339.pdf"
      }
    ]
  },
  "tropical-passion-fruit": {
    "plantingSeasonAr": "ازرع بعد زوال خطر الصقيع، في بداية طقس دافئ معتدل؛ تجنب نقل الشتلات خلال الحر الجاف الشديد أو الأمطار الطويلة، خصوصًا في الأراضي الثقيلة.",
    "plantingSeasonEn": "Plant after the risk of frost has passed, at the start of moderately warm weather. Avoid transplanting seedlings during severe dry heat or prolonged rain, especially in heavy soil.",
    "preferredClimateAr": "شمس جيدة في المواقع الساحلية المعتدلة، وظل بعد الظهر أو حماية من شمس الظهيرة في المواقع الداخلية شديدة الحر",
    "preferredClimateEn": "Good sun in mild coastal locations; afternoon shade or protection from midday sun in very hot inland locations.",
    "soilTypeAr": "تربة رملية طميية أو وسط زراعة سريع الصرف؛ ارفع أحواض الزراعة إذا كان الصرف بطيئًا، وركّب تعريشة قوية",
    "soilTypeEn": "Sandy loam soil or a fast-draining growing medium; raise planting beds if drainage is slow, and install a strong trellis.",
    "sources": [
      {
        "title": "Passion Fruit – Cooperative Extension Ventura County, University of California Agriculture and Natural Resources",
        "url": "https://ucanr.edu/county/cooperative-extension-ventura-county/passion-fruit"
      },
      {
        "title": "Passionfruit Wilt – University of California Agriculture and Natural Resources, Topics in Subtropics",
        "url": "https://ucanr.edu/blog/topics-subtropics/article/passionfruit-wilt"
      }
    ]
  },
  "tropical-mango": {
    "plantingSeasonAr": "ازرع شجرة مطعمة بعد زوال خطر البرد، في فترة دافئة معتدلة لا تتزامن مع أشد الحر؛ اترك وقتًا لتكوين جذور قبل موسم الجفاف أو الرياح القوية.",
    "plantingSeasonEn": "Plant a grafted tree after the risk of cold has passed, during a moderately warm period that does not coincide with the most intense heat; allow time for roots to develop before the dry season or strong winds.",
    "preferredClimateAr": "شمس كاملة وموقع دافئ بعيد عن الظل",
    "preferredClimateEn": "Full sun and a warm location away from shade.",
    "soilTypeAr": "تربة واسعة الجذور جيدة الصرف؛ لا تزرع في منخفض يغمره الماء، واستخدم تلًا ترابيًا من التربة المحلية إذا كان الموقع معرضًا للفيضان. اترك مساحة مناسبة لحجم الصنف والمنزل والخدمات",
    "soilTypeEn": "Well-drained soil with ample room for roots; do not plant in a depression that floods, and use a mound made from local soil if the site is prone to flooding. Allow suitable space for the size of the cultivar, the house, and utilities.",
    "sources": [
      {
        "title": "Mango Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/mg216"
      },
      {
        "title": "Mango Pests and Beneficial Insects – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/IG073"
      }
    ]
  },
  "tropical-annona": {
    "plantingSeasonAr": "ازرع بعد زوال خطر الصقيع في فترة دافئة معتدلة، لا أثناء الحر الأشد. لأن المجموعة تضم أنواعًا مختلفة، تحقق من النوع والصنف وملاءمته لمناخ منطقتك وموسم الإزهار قبل الشراء.",
    "plantingSeasonEn": "Plant after the risk of frost has passed, during a warm, moderate period—not during the most intense heat. Because this group includes different species, check the species and cultivar, their suitability for your local climate, and the flowering season before buying.",
    "preferredClimateAr": "وفّر شمسًا جيدة وموقعًا دافئًا محميًا من الرياح",
    "preferredClimateEn": "Provide good sun and a warm location sheltered from wind.",
    "soilTypeAr": "تربة جيدة الصرف وغير مالحة. تجنب مواقع الفيضان والتربة المستمرة البلل. الشيريمويا تفضل ظروفًا ألطف من القشطة السكرية الاستوائية، لذا يلزم تحديد النوع قبل اختيار الموقع الدقيق",
    "soilTypeEn": "Well-drained, non-saline soil. Avoid flood-prone locations and persistently wet soil. Cherimoya prefers milder conditions than tropical sugar apple, so identify the species before choosing the precise planting site.",
    "sources": [
      {
        "title": "Sugar Apple Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/mg330"
      },
      {
        "title": "Atemoya Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/mg332"
      },
      {
        "title": "Cherimoya – Cooperative Extension Ventura County, University of California Agriculture and Natural Resources",
        "url": "https://ucanr.edu/county/cooperative-extension-ventura-county/cherimoya"
      }
    ]
  },
  "tropical-avocado": {
    "plantingSeasonAr": "ازرع في فترة دافئة معتدلة بعد زوال خطر الصقيع، مع تجنب حر الصيف الشديد. اختر شتلة مطعمة سليمة وصنفًا يناسب برودة موقعك وملوحة مياهه.",
    "plantingSeasonEn": "Plant during a warm, moderate period after the risk of frost has passed, avoiding intense summer heat. Choose a healthy grafted seedling and a cultivar suited to the cold conditions at your site and the salinity of your water.",
    "preferredClimateAr": "شمس كاملة وموقع دافئ غير معرض للفيضان، بعيد عن الأشجار والمباني التي تحجب الضوء",
    "preferredClimateEn": "Full sun in a warm, non-flood-prone location, away from trees and buildings that block light.",
    "soilTypeAr": "تربة جيدة التصريف ضرورية؛ يمكن رفع موضع الزراعة على تل ترابي إذا كان الموقع يبتل، ولا تدفن طوق الجذع",
    "soilTypeEn": "Well-drained soil is essential. If the site becomes wet, you can raise the planting area on a mound; do not bury the trunk collar.",
    "sources": [
      {
        "title": "Avocado Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://ask.ifas.ufl.edu/publication/mg213"
      },
      {
        "title": "Phytophthora Root Rot: Avocado Pest Management Guidelines – University of California Statewide IPM Program",
        "url": "https://ipm.ucanr.edu/agriculture/avocado/phytophthora-root-rot/"
      }
    ]
  },
  "tropical-pineapple": {
    "plantingSeasonAr": "ابدأ التاج أو الخلفة في موسم دافئ خالٍ من الصقيع، ويفضل وقتًا معتدلًا لتكوين الجذور قبل الحر الشديد. يمكن إكثاره في وعاء ونقله لمكان محمي عند البرد.",
    "plantingSeasonEn": "Start the crown or sucker during a warm, frost-free season, preferably in a moderate period so roots can form before intense heat. It can be propagated in a container and moved to a sheltered location when it gets cold.",
    "preferredClimateAr": "شمس كاملة للإثمار الأفضل، مع حماية الشتلات من حرارة الظهيرة القاسية في المناخات الصحراوية",
    "preferredClimateEn": "Full sun for best fruiting, with protection for seedlings from harsh midday heat in desert climates.",
    "soilTypeAr": "وسط رملي طميي أو أصص جيد التصريف، معتدل الخصوبة؛ تجنب الماء الراكد. يصلح للوعاء الكبير مع فتحات تصريف",
    "soilTypeEn": "Use a well-drained sandy loam medium or potting mix of moderate fertility; avoid standing water. A large container with drainage holes is suitable.",
    "sources": [
      {
        "title": "Pineapple Growing in the Florida Home Landscape – University of Florida IFAS Extension",
        "url": "https://edis.ifas.ufl.edu/publication/MG055"
      },
      {
        "title": "Heart and Root Rots of Pineapple – University of Hawaiʻi at Mānoa, CTAHR",
        "url": "https://www.ctahr.hawaii.edu/oc/freepubs/pdf/PD-106.pdf"
      },
      {
        "title": "Pineapple – UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/edibles/fruits/pineapple/"
      }
    ]
  },
  "cacti-barrel-columnar": {
    "plantingSeasonAr": "الأفضل النقل أو الغرس في الربيع المعتدل أو أوائل الخريف بعد انقضاء موجة الحر، مع تجنب أيام الصقيع والحر الشديد. بعد النقل اترك الجروح والجذور المقطوعة تجف وتلتئم، ثم ابدأ ريًا حذرًا وفق إرشاد المشتل؛ لا تروِ تربةً مشبعة.",
    "plantingSeasonEn": "Transplant or plant preferably in mild spring or early autumn, after a heat wave has passed, avoiding frost and intense heat. After transplanting, let wounds and cut roots dry and heal, then begin cautious watering according to the nursery’s instructions; do not water saturated soil.",
    "preferredClimateAr": "مكان شديد الإضاءة وشمس مباشرة تدريجية بعد التأقلم؛ ظل خفيف وقت شمس الظهيرة القاسية للنبات غير المتأقلم أو المزروع حديثًا",
    "preferredClimateEn": "A very bright location, with direct sun introduced gradually after acclimation; provide light shade during harsh midday sun for plants that are not acclimated or have been recently planted.",
    "soilTypeAr": "خليط صبارات خشن سريع التصريف، وأصيص بثقوب؛ لا تترك ماءً في الصحن. تجنب التربة الطينية والموقع الذي تتجمع فيه المياه",
    "soilTypeEn": "Use a coarse, fast-draining cactus mix and a pot with drainage holes; do not leave water in the saucer. Avoid clay soil and locations where water collects.",
    "sources": [
      {
        "title": "Cactus, Agave, Yucca and Ocotillo — University of Arizona Cooperative Extension (PDF)",
        "url": "https://extension.arizona.edu/sites/default/files/2024-08/az1225.pdf"
      },
      {
        "title": "Cactus — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/houseplants/cactus/"
      },
      {
        "title": "Cacti and Succulents — Texas A&M Plant Disease Handbook",
        "url": "https://plantdiseasehandbook.tamu.edu/landscaping/flowers/cacti-and-succulents/"
      }
    ]
  },
  "cactus-fruiting-unspecified": {
    "plantingSeasonAr": "ازرعه أو انقله في فترة معتدلة من الربيع أو الخريف، لا خلال موجة حر أو صقيع. إذا كان نباتًا متسلقًا مثمرًا فقد تختلف حاجته إلى دعامة وموسم التأسيس؛ اتبع بطاقة المشتل بعد تحديده.",
    "plantingSeasonEn": "Plant or transplant during a mild period in spring or autumn, not during a heatwave or frost. If it is a fruiting climbing plant, its need for support and establishment season may differ; follow the nursery label once it has been identified.",
    "preferredClimateAr": "ابدأ بضوء قوي، ثم عرّضه تدريجيًا للشمس لتفادي الحرق؛ ظل الظهيرة مناسب في الحر الشديد",
    "preferredClimateEn": "Start with bright light, then gradually expose it to sun to prevent scorching; afternoon shade is suitable in extreme heat.",
    "soilTypeAr": "اختر تربة صبارات خشنة جيدة التصريف وأصيصًا مثقوبًا. إن تبين أنه صبار متسلق استوائي، فقد تختلف حاجته عن الصبار الصحراوي، لذا لا تطبق التعرض الكامل للشمس أو الري الصحراوي تلقائيًا",
    "soilTypeEn": "Choose coarse, well-draining cactus soil and a pot with drainage holes. If it turns out to be a tropical climbing cactus, its needs may differ from those of a desert cactus, so do not automatically give it full sun exposure or desert-style watering.",
    "sources": [
      {
        "title": "Cactus — UF/IFAS Gardening Solutions (يشير إلى Opuntia وPitaya/dragon fruit كأشكال مختلفة)",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/houseplants/cactus/"
      },
      {
        "title": "Cactus, Agave, Yucca and Ocotillo — University of Arizona Cooperative Extension (PDF)",
        "url": "https://extension.arizona.edu/sites/default/files/2024-08/az1225.pdf"
      },
      {
        "title": "Problems and Pests of Agave, Aloe, Cactus and Yucca — University of Arizona Cooperative Extension",
        "url": "https://extension.arizona.edu/publication/problems-and-pests-agave-aloe-cactus-and-yucca"
      }
    ]
  },
  "agave-americana-care": {
    "plantingSeasonAr": "الأفضل زراعته أو نقله في الربيع المعتدل بعد زوال الصقيع أو في أوائل الخريف قبل البرد. تجنب الحر القاسي، ولا تسقِ مباشرةً في وسط مشبع. استخدم قفازات ونظارات عند النقل بسبب الأشواك الطرفية والحواف الحادة.",
    "plantingSeasonEn": "It is best planted or transplanted in mild spring after frost has passed, or in early autumn before cold weather. Avoid severe heat, and do not water immediately in a saturated medium. Wear gloves and goggles when transplanting because of the terminal spines and sharp leaf edges.",
    "preferredClimateAr": "شمس ساطعة أو شمس صباحية مع ظل خفيف بعد الظهر في الحر القاسي؛ عرّض النبات تدريجيًا إذا كان من مشتل مظلل",
    "preferredClimateEn": "Bright sun, or morning sun with light afternoon shade in extreme heat; gradually acclimate the plant if it came from a shaded nursery.",
    "soilTypeAr": "تربة رملية/حصوية أو خليط صبارات نافذ، بعيدًا عن تجمع الماء. اختر موضعًا واسعًا ولا تدفن قاعدة الأوراق أعمق من مستواها",
    "soilTypeEn": "Sandy or gravelly soil, or a free-draining cactus mix, away from standing water. Choose a spacious location and do not bury the leaf base deeper than its existing level.",
    "sources": [
      {
        "title": "Cactus, Agave, Yucca and Ocotillo — University of Arizona Cooperative Extension (PDF)",
        "url": "https://extension.arizona.edu/sites/default/files/2024-08/az1225.pdf"
      },
      {
        "title": "Problems and Pests of Agave, Aloe, Cactus and Yucca — University of Arizona Cooperative Extension",
        "url": "https://extension.arizona.edu/publication/problems-and-pests-agave-aloe-cactus-and-yucca"
      },
      {
        "title": "النشرة الأصلية AZ 1399 عن الآفات والأمراض (PDF) — University of Arizona Cooperative Extension",
        "url": "https://www.extension.arizona.edu/sites/default/files/2024-08/az1399.pdf"
      }
    ]
  },
  "aloe-vera-care": {
    "plantingSeasonAr": "ازرعه أو انقله في الربيع المعتدل أو أوائل الخريف، ويفضل الأصيص كي يمكن حمايته من البرد. اترك الجذور المتضررة تجف قبل الري بعد النقل، ولا تنقله في موجة حر أو صقيع.",
    "plantingSeasonEn": "Plant or transplant in mild spring or early autumn, preferably in a pot so it can be protected from cold. Let damaged roots dry before watering after transplanting, and do not transplant during a heatwave or frost.",
    "preferredClimateAr": "ضوء ساطع غير مباشر أو شمس صباحية؛ عرّضه للشمس المباشرة تدريجيًا لأن الأوراق قد تحترق",
    "preferredClimateEn": "Bright indirect light or morning sun; gradually acclimate it to direct sun because the leaves may scorch.",
    "soilTypeAr": "خليط صبارات رملي أو خشن نافذ، وأصيص مثقوب. لا يحتاج عادة إلى رطوبة جوية إضافية أو تسميد كثيف",
    "soilTypeEn": "Use a sandy or coarse, free-draining cactus mix and a pot with drainage holes. It usually does not need extra atmospheric humidity or heavy fertilizing.",
    "sources": [
      {
        "title": "Aloe Vera: Houseplant How-To — SDSU Extension",
        "url": "https://extension.sdstate.edu/aloe-vera-houseplant-how"
      },
      {
        "title": "Aloe vera — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/aloe-vera/"
      },
      {
        "title": "Problems and Pests of Agave, Aloe, Cactus and Yucca — University of Arizona Cooperative Extension",
        "url": "https://extension.arizona.edu/publication/problems-and-pests-agave-aloe-cactus-and-yucca"
      }
    ]
  },
  "peperomia-care": {
    "plantingSeasonAr": "أفضل وقت للنقل أو إعادة الزراعة الربيع وبداية النمو، مع أصيص أكبر قليلًا فقط. يمكن تربيتها طوال العام داخل المنزل بعيدًا عن تيارات الهواء البارد والحرارة المباشرة؛ لا تنقلها إلى الخارج قبل استقرار الدفء وتأقلمها في الظل.",
    "plantingSeasonEn": "The best time to transplant or repot is spring, at the start of growth, using only a slightly larger pot. It can be grown indoors year-round, away from cold drafts and direct heat; do not move it outdoors until warm weather is settled, and acclimate it in shade.",
    "preferredClimateAr": "ضوء ساطع غير مباشر، مثل قرب نافذة مع ستارة؛ الشمس المباشرة قد تحرق الأوراق",
    "preferredClimateEn": "Bright indirect light, such as near a window with a curtain; direct sun may scorch the leaves.",
    "soilTypeAr": "استخدم خليط أصص منزلي جيد التصريف، أو خليط صبارات مخفف بوسط مناسب، مع فتحات أسفل الوعاء. لا تجعل الجذور في صحن ماء",
    "soilTypeEn": "Use a well-draining houseplant potting mix, or a cactus mix amended with a suitable medium, in a container with drainage holes. Do not leave the roots sitting in a saucer of water.",
    "sources": [
      {
        "title": "Peperomia (Peperomia spp.) Indoor Plant Care and Growing Guide — Clemson Cooperative Extension",
        "url": "https://hgic.clemson.edu/factsheet/peperomia-peperomia-spp-indoor-plant-care-and-growing-guide/"
      },
      {
        "title": "HO-39: Indoor Plant Care — Purdue Agriculture Extension",
        "url": "https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-39-w.html"
      }
    ]
  },
  "mixed-cacti": {
    "plantingSeasonAr": "التقسيم أو إعادة الزراعة في موسم معتدل، غالبًا الربيع، مع تجنب الصقيع وموجة الحر. لا تجمع الأنواع في وعاء واحد إلا إذا اتفقت حاجاتها للتصريف والضوء والري؛ افحص بطاقة كل نبات.",
    "plantingSeasonEn": "Divide or repot in a mild season, usually spring, avoiding frost and heatwaves. Do not group species in one pot unless their drainage, light, and watering needs match; check each plant’s label.",
    "preferredClimateAr": "ضوء قوي؛ عرّض النبات للشمس مباشرة تدريجيًا، وامنحه ظلًا وقت الظهيرة الشديدة أو إن ظهرت علامات احتراق",
    "preferredClimateEn": "Provide bright light. Gradually acclimate the plant to direct sun, and give it shade during intense midday sun or if signs of scorching appear.",
    "soilTypeAr": "خليط صبارات رملي/حصوي سريع التصريف وأصيص مثقوب. لا تستخدم طبقًا بلا تصريف كوعاء زراعة",
    "soilTypeEn": "Use a fast-draining, sandy or gritty cactus mix and a pot with drainage holes. Do not use a saucer without drainage as a planting container.",
    "sources": [
      {
        "title": "Cacti and succulents — University of Minnesota Extension",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-minnesota/cacti-and-succulents"
      },
      {
        "title": "Cactus, Agave, Yucca and Ocotillo — University of Arizona Cooperative Extension (PDF)",
        "url": "https://extension.arizona.edu/sites/default/files/2024-08/az1225.pdf"
      },
      {
        "title": "Cacti and Succulents — Texas A&M Plant Disease Handbook",
        "url": "https://plantdiseasehandbook.tamu.edu/landscaping/flowers/cacti-and-succulents/"
      }
    ]
  },
  "mixed-succulents": {
    "plantingSeasonAr": "يفضل نقلها في الربيع المعتدل أو عند بدء النمو، لا في موجة حر أو صقيع. إذا كان الخليط يحوي أنواعًا مختلفة، افصلها في أصص مستقلة عند اختلاف الضوء أو سرعة جفاف الوسط بدل إجبارها على رعاية واحدة.",
    "plantingSeasonEn": "Repot in mild spring weather or when growth begins, not during a heatwave or frost. If the mix contains different species, pot them separately when their light needs or the rate at which their growing medium dries differ, rather than forcing them into one care routine.",
    "preferredClimateAr": "ابدأ بضوء ساطع، لكن لا تعرض نوعًا مجهولًا للشمس الحارقة فجأة؛ راقب الاحتراق والاستطالة",
    "preferredClimateEn": "Start with bright light, but do not suddenly expose an unidentified species to scorching sun; watch for scorching and stretching.",
    "soilTypeAr": "استخدم وسطًا نافذًا يناسب كل نوع وأصيصًا بفتحات. العصاريات ذات الأوراق الرقيقة أو الأنواع شبه الاستوائية قد تحتاج ضوءًا مرشحًا وريًا أكثر انتظامًا من صبار الصحراء",
    "soilTypeEn": "Use a free-draining medium suited to each species and a pot with drainage holes. Thin-leaved succulents or subtropical species may need filtered light and more regular watering than desert cacti.",
    "sources": [
      {
        "title": "Cacti and succulents — University of Minnesota Extension",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-minnesota/cacti-and-succulents"
      },
      {
        "title": "Problems and Pests of Agave, Aloe, Cactus and Yucca — University of Arizona Cooperative Extension",
        "url": "https://extension.arizona.edu/publication/problems-and-pests-agave-aloe-cactus-and-yucca"
      },
      {
        "title": "HO-39: Indoor Plant Care — Purdue Agriculture Extension",
        "url": "https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-39-w.html"
      }
    ]
  },
  "roses-climbing-hybrid-damask": {
    "plantingSeasonAr": "تُزرع الشتلات ذات الجذور المكشوفة في الخريف أو أواخر الشتاء/بداية الربيع عندما يكون الجو معتدلًا والتربة غير مشبعة أو متجمدة؛ شتلات الأصص تُزرع في الفترات المعتدلة بعد تجنب موجات الحر والصقيع. في المناطق الحارة فضّل الخريف أو نهاية الشتاء.",
    "plantingSeasonEn": "Plant bare-root plants in autumn or late winter to early spring, when the weather is mild and the soil is neither waterlogged nor frozen. Plant container-grown plants during mild periods, avoiding heatwaves and frost. In hot regions, prefer autumn or late winter.",
    "preferredClimateAr": "شمس مباشرة نحو 4–6 ساعات أو أكثر مع هواء متحرك؛ ظل خفيف بعد الظهر يفيد في الحر الشديد",
    "preferredClimateEn": "Provide about 4–6 or more hours of direct sun and moving air. Light afternoon shade is beneficial in extreme heat.",
    "soilTypeAr": "تربة عميقة خصبة، جيدة الصرف وتحتفظ برطوبة معتدلة؛ لا تدعها تجف طويلًا ولا تُبق الجذور في ماء راكد",
    "soilTypeEn": "Use deep, fertile, well-drained soil that retains moderate moisture. Do not let it dry out for long or leave the roots in standing water.",
    "sources": [
      {
        "title": "RHS: How to grow roses",
        "url": "https://www.rhs.org.uk/plants/roses/growing-guide"
      },
      {
        "title": "RHS: Rose black spot",
        "url": "https://www.rhs.org.uk/disease/rose-black-spot"
      },
      {
        "title": "University of Minnesota Extension: Roses—spots on leaves",
        "url": "https://apps.extension.umn.edu/garden/diagnose/plant/annualperennial/roses/leavesspots.html"
      }
    ]
  },
  "gazania-dry-sun": {
    "plantingSeasonAr": "ازرع البادرات في الموسم المعتدل بعد زوال خطر الصقيع؛ في المناخ الحار ابدأ الخريف أو أواخر الشتاء لتجنب الحر الشديد وقت التأسيس. يمكن الإنبات من البذور وفق تعليمات العبوة.",
    "plantingSeasonEn": "Plant seedlings in a mild season after the risk of frost has passed. In hot climates, start in autumn or late winter to avoid extreme heat during establishment. Seeds can be germinated according to the packet instructions.",
    "preferredClimateAr": "شمس مباشرة؛ في الصيف شديد الحرارة يمكن منحها حماية خفيفة من شمس الظهيرة مع الإبقاء على ضوء وفير.",
    "preferredClimateEn": "Provide direct sun. In very hot summers, light protection from midday sun can be provided while maintaining ample light.",
    "soilTypeAr": "تربة مفككة جيدة الصرف؛ تجنب المواضع المنخفضة التي تحتفظ بالماء والتربة الثقيلة المشبعة.",
    "soilTypeEn": "Use loose, well-drained soil. Avoid low-lying spots that hold water and heavy, waterlogged soil.",
    "sources": [
      {
        "title": "Iowa State University Extension: Drought-Tolerant Annuals",
        "url": "https://yardandgarden.extension.iastate.edu/how-to/drought-tolerant-annuals"
      },
      {
        "title": "University of Illinois Extension: Caring for Annuals",
        "url": "https://extension.illinois.edu/flowers/caring-annuals"
      },
      {
        "title": "University of Illinois Extension: Gray Mold in Annuals and Herbaceous Perennials",
        "url": "https://web.extension.illinois.edu/hortanswers/detailproblem.cfm?PathogenID=145"
      }
    ]
  },
  "warm-annuals-tagetes-celosia-vinca": {
    "plantingSeasonAr": "تُزرع بعد انقضاء خطر الصقيع واعتدال التربة؛ في البلدان الحارة يكون الخريف أو أواخر الشتاء/الربيع المبكر غالبًا ألطف من قلب الصيف. راعِ بطاقة الصنف، خصوصًا الفينكا التي تتضرر من البرودة.",
    "plantingSeasonEn": "Plant after the risk of frost has passed and the soil has warmed. In hot countries, autumn or late winter/early spring is often milder than midsummer. Follow the cultivar label, especially for vinca, which is damaged by cold.",
    "preferredClimateAr": "شمس مباشرة معظم اليوم. بعد التجذّر، يمكن للسلوزيا والقطيفة والفينكا تحمل فترات جفاف، لكن لا ينبغي أن تبقى التربة جافة طويلًا أثناء التأسيس والإزهار.",
    "preferredClimateEn": "Full sun for most of the day. Once established, celosia, marigolds, and vinca can tolerate periods of drought, but the soil should not remain dry for long during establishment and flowering.",
    "soilTypeAr": "تربة خصبة أو متوسطة جيدة الصرف؛ تجنب تجمع الماء.",
    "soilTypeEn": "Fertile or moderately fertile, well-drained soil; avoid waterlogging.",
    "sources": [
      {
        "title": "Iowa State University Extension: Drought-Tolerant Annuals",
        "url": "https://yardandgarden.extension.iastate.edu/how-to/drought-tolerant-annuals"
      },
      {
        "title": "University of Illinois Extension: Celosia",
        "url": "https://web.extension.illinois.edu/hortanswers/plantdetail.cfm?PlantID=9&PlantTypeID=1"
      },
      {
        "title": "University of Minnesota Extension: Marigolds",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/marigolds"
      },
      {
        "title": "University of Illinois Extension: Caring for Annuals",
        "url": "https://extension.illinois.edu/flowers/caring-annuals"
      }
    ]
  },
  "pelargonium-geranium": {
    "plantingSeasonAr": "انقله أو ازرعه في جو معتدل بعد زوال خطر الصقيع؛ في البلدان الحارة يُفضّل موسم الخريف أو الربيع المعتدل، مع إبعاده عن موجة حر شديدة عند التأسيس.",
    "plantingSeasonEn": "Transplant or plant in mild weather after the risk of frost has passed. In hot countries, autumn or mild spring is preferable; keep it away from severe heat waves while it is establishing.",
    "preferredClimateAr": "شمس مباشرة جيدة، وقد يحتاج حماية من شمس الظهيرة القاسية",
    "preferredClimateEn": "Good direct sunlight; it may need protection from harsh midday sun.",
    "soilTypeAr": "تربة خصبة رطبة باعتدال جيدة الصرف. لا تترك الجذور في ماء راكد، ولا تزد الري لمجرد الحر إذا كانت التربة ما زالت رطبة",
    "soilTypeEn": "Moderately moist, fertile, well-drained soil. Do not leave the roots in standing water, and do not increase watering just because of hot weather if the soil is still moist.",
    "sources": [
      {
        "title": "University of Illinois Extension: Geranium (Pelargonium x hortorum)",
        "url": "https://extension.illinois.edu/flowers/geranium"
      },
      {
        "title": "University of Illinois Extension: Caring for Annuals",
        "url": "https://extension.illinois.edu/flowers/caring-annuals"
      },
      {
        "title": "University of Illinois Extension: Gray Mold in Annuals and Herbaceous Perennials",
        "url": "https://web.extension.illinois.edu/hortanswers/detailproblem.cfm?PathogenID=145"
      }
    ]
  },
  "salvia-genus-unspecified": {
    "plantingSeasonAr": "ازرع شتلات الأنواع الحساسة للصقيع بعد اعتدال الجو، وفي البلاد الحارة غالبًا في الخريف أو الربيع المعتدل. الأنواع المعمرة قد تحتاج حماية شتوية في المواقع الباردة؛ تحقّق من بطاقة النوع بدل اعتماد موعد واحد للجنس كله.",
    "plantingSeasonEn": "Plant frost-sensitive species after the weather has become mild; in hot countries, this is often in autumn or mild spring. Perennial species may need winter protection in cold locations; check the label for the specific species rather than using one planting time for the entire genus.",
    "preferredClimateAr": "شمس مباشرة؛ قد تتحمل بعض الأنواع ظلًا خفيفًا، مع إزهار أقل.",
    "preferredClimateEn": "Full sun; some species may tolerate light shade, with reduced flowering.",
    "soilTypeAr": "تربة جيدة الصرف؛ عدّل مقدار الري بحسب النوع، فمعظمها لا يناسبه تشبع التربة المستمر.",
    "soilTypeEn": "Well-drained soil; adjust watering according to the species, as most do not suit continuously saturated soil.",
    "sources": [
      {
        "title": "RHS: How to grow salvias",
        "url": "https://www.rhs.org.uk/plants/salvia/growing-guide"
      },
      {
        "title": "University of Illinois Extension: Salvia",
        "url": "https://extension.illinois.edu/flowers/salvia"
      },
      {
        "title": "University of Illinois Extension: Caring for Annuals",
        "url": "https://extension.illinois.edu/flowers/caring-annuals"
      }
    ]
  },
  "shukriya-unidentified-ornamental": {
    "plantingSeasonAr": "لا يمكن تحديد موسم خاص قبل معرفة النوع؛ انقل الشتلة في فترة معتدلة، وتجنب موجة الحر أو الصقيع وقت النقل. تحقق من بطاقة المشتل، فقد يكون نباتًا موسميًا أو معمّرًا.",
    "plantingSeasonEn": "A specific planting season cannot be determined before the species is identified. Transplant the seedling during a mild period, avoiding heat waves or frost at the time of transplanting. Check the nursery label, as it may be an annual or a perennial.",
    "preferredClimateAr": "استخدم موضعًا مضيئًا مع شمس صباحية مبدئيًا حتى تعرف تحمل النبات. لا تفترض احتياج الشمس الكاملة أو الظل الكامل دون تحديد علمي.",
    "preferredClimateEn": "Start in a bright location with morning sun until you know the plant’s tolerance. Do not assume it needs full sun or full shade without a scientific identification.",
    "soilTypeAr": "تربة أصص أو حديقة جيدة الصرف.",
    "soilTypeEn": "Well-drained potting or garden soil.",
    "sources": [
      {
        "title": "University of Illinois Extension: Caring for Annuals",
        "url": "https://extension.illinois.edu/flowers/caring-annuals"
      },
      {
        "title": "University of Illinois Extension: Gray Mold in Annuals and Herbaceous Perennials",
        "url": "https://web.extension.illinois.edu/hortanswers/detailproblem.cfm?PathogenID=145"
      },
      {
        "title": "University of Minnesota Extension: Aphids in home yards and gardens",
        "url": "https://extension.umn.edu/yard-and-garden-insects/aphids"
      }
    ]
  },
  "mediterranean-aromatic-herbs": {
    "plantingSeasonAr": "اغرس الشتلات أو العقل المتجذرة في الربيع بعد زوال الصقيع أو في الخريف المعتدل قبل الحر الشديد. في المواقع شديدة الحرارة فضّل الخريف أو أواخر الشتاء، وتجنب نقل الشتلات وقت القيظ. البذر حسب النوع وملصق البذور؛ تختلف سهولة إنبات اللافندر والزعتر والميرمية.",
    "plantingSeasonEn": "Plant seedlings or rooted cuttings in spring after frost has passed, or in mild autumn weather before intense heat. In very hot locations, prefer autumn or late winter, and avoid transplanting during peak heat. Sowing depends on the species and the seed packet instructions; lavender, thyme, and sage vary in how easily they germinate.",
    "preferredClimateAr": "شمس مباشرة 6 ساعات أو أكثر، مع ظل خفيف بعد الظهر في الحر الشديد لبعض الأنواع",
    "preferredClimateEn": "At least 6 hours of direct sun, with light afternoon shade in very hot weather for some species.",
    "soilTypeAr": "تربة خفيفة أو حصوية/رملية جيدة الصرف؛ ارفع الحوض أو ازرع على ربوة في الطين الثقيل. لا تكثر السماد العضوي أو الآزوت، فالنمو الطري قد يقلل تماسك النبات ويزيد مشكلات الرطوبة",
    "soilTypeEn": "Light, gravelly, or sandy soil with good drainage; raise the bed or plant on a mound in heavy clay. Do not overapply organic matter or nitrogen, as soft growth may reduce plant sturdiness and increase moisture-related problems.",
    "sources": [
      {
        "title": "UC Master Gardeners — Herb Gardening",
        "url": "https://ucanr.edu/site/uc-master-gardeners-san-luis-obispo-county/herb-gardening"
      },
      {
        "title": "RHS — Lavender growing guide",
        "url": "https://www.rhs.org.uk/plants/lavender/growing-guide"
      },
      {
        "title": "Penn State Extension — Herb Garden Plants: Rosemary",
        "url": "https://extension.psu.edu/herb-garden-plants-rosemary/"
      },
      {
        "title": "NC State Extension — Ruta graveolens",
        "url": "https://plants.ces.ncsu.edu/plants/ruta-graveolens/"
      },
      {
        "title": "Oregon State Extension — Herbs (Perennial)",
        "url": "https://extension.oregonstate.edu/imported-publication/herbs-perennial"
      }
    ]
  },
  "mint-family": {
    "plantingSeasonAr": "ازرع التقسيمات أو الشتلات في الربيع بعد انحسار البرد، أو في الخريف المعتدل مع وقت للتجذير. في المناطق الحارة جدًا اختر أواخر الشتاء أو الخريف، وابتعد عن النقل أثناء الحر الشديد.",
    "plantingSeasonEn": "Plant divisions or seedlings in spring after the cold has eased, or in mild autumn weather with enough time to establish roots. In very hot regions, choose late winter or autumn, and avoid transplanting during extreme heat.",
    "preferredClimateAr": "شمس صباحية أو شمس كاملة معتدلة، مع ظل جزئي وقت الظهيرة في المناطق الحارة",
    "preferredClimateEn": "Morning sun or moderate full sun, with partial shade at midday in hot regions.",
    "soilTypeAr": "تربة غنية نسبيًا بالمادة العضوية ورطبة باعتدال وجيدة الصرف. استخدم أصيصًا عميقًا أو حاجزًا للجذامير؛ لا تترك قاع الأصيص في ماء راكد",
    "soilTypeEn": "Relatively rich in organic matter, moderately moist, and well-drained soil. Use a deep pot or a rhizome barrier; do not leave the bottom of the pot standing in stagnant water.",
    "sources": [
      {
        "title": "UC IPM — Cultural Tips for Growing Mint",
        "url": "https://ipm.ucanr.edu/home-and-landscape/mint/cultural-tips/index.html"
      },
      {
        "title": "University of Maryland Extension — Growing Mint in a Home Garden",
        "url": "https://extension.umd.edu/resource/growing-mint-home-garden"
      },
      {
        "title": "Oregon State Extension — Herbs (Perennial)",
        "url": "https://extension.oregonstate.edu/imported-publication/herbs-perennial"
      }
    ]
  },
  "basil-warm-season": {
    "plantingSeasonAr": "ازرع البذور أو الشتلات في الربيع بعد زوال خطر الصقيع ودفء التربة والليالي؛ في المناطق الحارة جدًا يفضل الخريف المعتدل أو أواخر الشتاء. لا تنقله في ليلة باردة أو قبل موجة حر شديدة.",
    "plantingSeasonEn": "Sow seeds or plant seedlings in spring after the risk of frost has passed and the soil and nights have warmed; in very hot regions, mild autumn weather or late winter is preferable. Do not transplant on a cold night or before a severe heatwave.",
    "preferredClimateAr": "شمس 6 ساعات تقريبًا؛ في القيظ ظل خفيف بعد الظهر",
    "preferredClimateEn": "About 6 hours of sun; light afternoon shade during peak heat.",
    "soilTypeAr": "تربة غنية نسبيًا بالكمبوست، جيدة الصرف وقادرة على حفظ قدر من الرطوبة. اسقِ عند القاعدة وتجنب تبليل الأوراق باستمرار",
    "soilTypeEn": "Relatively rich in compost, well-drained soil that can retain some moisture. Water at the base and avoid continually wetting the leaves.",
    "sources": [
      {
        "title": "Clemson Cooperative Extension — Basil",
        "url": "https://hgic.clemson.edu/factsheet/basil/"
      },
      {
        "title": "UC IPM — Cultural Tips for Growing Basil",
        "url": "https://ipm.ucanr.edu/home-and-landscape/basil/cultural-tips/index.html"
      },
      {
        "title": "University of Maryland Extension — Herb Problems",
        "url": "https://extension.umd.edu/resource/herb-problems"
      }
    ]
  },
  "scented-pelargonium": {
    "plantingSeasonAr": "ازرع الشتلات في الربيع بعد زوال الصقيع ودفء التربة، أو في الخريف المعتدل في المناطق الحارة. يمكن أخذ عقل من نمو غير مزهر في أواخر الصيف، لكن الشتلات الصغيرة لا توضع خارجًا عند برد أو قيظ شديد.",
    "plantingSeasonEn": "Plant seedlings in spring after frost has passed and the soil has warmed, or in mild autumn weather in hot regions. Cuttings can be taken from non-flowering growth in late summer, but do not place young seedlings outdoors during extreme cold or heat.",
    "preferredClimateAr": "شمس إلى ظل جزئي؛ في المناطق الحارة امنحها ظلًا وقت الظهيرة",
    "preferredClimateEn": "Sun to partial shade; in hot regions, provide shade at midday.",
    "soilTypeAr": "تربة متوسطة الخصوبة جيدة الصرف، ولا تدع الجذور في تربة مغمورة أو صحن ماء",
    "soilTypeEn": "Moderately fertile, well-drained soil; do not let the roots sit in waterlogged soil or a saucer of water.",
    "sources": [
      {
        "title": "UC Marin Master Gardeners — Scented Geranium",
        "url": "https://ucanr.edu/site/uc-marin-master-gardeners/document/scented-geranium"
      },
      {
        "title": "Clemson Cooperative Extension — Annual Geranium (Pelargonium)",
        "url": "https://hgic.clemson.edu/factsheet/geranium/"
      },
      {
        "title": "University of Minnesota Extension — Twospotted spider mites in home gardens",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/spider-mites"
      }
    ]
  },
  "ornamental-carpet-unidentified": {
    "plantingSeasonAr": "لا تنقله إلى الأرض ولا تقسّمه قبل معرفة النوع. أبقه مؤقتًا في وعائه الحالي، وتجنب النقل وقت الحر الشديد أو الصقيع؛ بعد الحصول على الاسم العلمي اختر موسم الزراعة وفق إرشاد ذلك النوع.",
    "plantingSeasonEn": "Do not plant it in the ground or divide it before identifying the species. Keep it temporarily in its current pot, and avoid moving it during extreme heat or frost. Once you have the scientific name, choose a planting season according to guidance for that species.",
    "preferredClimateAr": "لا يمكن تحديد الضوء أو المناخ دون معرفة هوية النبات؛ لا تنقله فجأة من مكانه الحالي.",
    "preferredClimateEn": "Light and climate requirements cannot be determined without identifying the plant; do not move it suddenly from its current location.",
    "soilTypeAr": "لا يمكن تحديد نوع التربة دون هوية نباتية. كاحتياط مؤقت، استخدم أصيصًا مثقوبًا ووسطًا نظيفًا لا يحتفظ بالماء الراكد، واطلب اسم النوع من البائع.",
    "soilTypeEn": "Soil requirements cannot be determined without identifying the plant. As a temporary precaution, use a pot with drainage holes and a clean growing medium that does not retain standing water, and ask the seller for the species name.",
    "sources": [
      {
        "title": "UC Master Gardeners — Native Groundcovers (اختلاف الأنواع ومتطلبات مواقعها)",
        "url": "https://ucanr.edu/site/uc-master-gardener-program-sonoma-county/native-groundcovers"
      },
      {
        "title": "UC Master Gardeners — Herb Gardening (التجميع بحسب احتياجات الضوء والماء والتربة)",
        "url": "https://ucanr.edu/site/uc-master-gardeners-san-luis-obispo-county/herb-gardening"
      }
    ]
  },
  "bay-laurel": {
    "plantingSeasonAr": "ازرع الشتلات في الربيع المعتدل أو الخريف بعد انحسار الحر مع وقت لتثبيت الجذور. في المواقع الباردة تجنب الغرس قبيل الشتاء، وفي المواقع شديدة الحرارة لا تنقل شتلة صغيرة خلال القيظ.",
    "plantingSeasonEn": "Plant seedlings in mild spring or in autumn after the heat has subsided, allowing time for roots to establish. In cold locations, avoid planting just before winter; in very hot locations, do not move a young seedling during the height of summer.",
    "preferredClimateAr": "شمس كاملة معتدلة إلى ظل جزئي، مع حماية من الرياح الحارة أو الباردة",
    "preferredClimateEn": "Moderate full sun to partial shade, with protection from hot or cold winds.",
    "soilTypeAr": "تربة خصبة باعتدال جيدة الصرف؛ في الأصيص أضف مادة خشنة لتحسين التصريف، وارفع الأصيص عن الأرض كي يخرج الماء",
    "soilTypeEn": "Moderately fertile, well-drained soil. In a pot, add coarse material to improve drainage, and raise the pot off the ground so water can drain out.",
    "sources": [
      {
        "title": "RHS — Bay tree (Laurus nobilis) growing guide",
        "url": "https://www.rhs.org.uk/plants/bay-tree/growing-guide"
      },
      {
        "title": "University of Wisconsin Extension — Sweet Bay, Laurus nobilis",
        "url": "https://hort.extension.wisc.edu/articles/sweet-bay-laurus-nobilis/"
      },
      {
        "title": "RHS — Bay sucker",
        "url": "https://www.rhs.org.uk/biodiversity/bay-sucker"
      },
      {
        "title": "UC IPM — Scales",
        "url": "https://ipm.ucanr.edu/home-and-landscape/scales/"
      }
    ]
  },
  "moringa-oleifera": {
    "plantingSeasonAr": "ازرع البذور أو الشتلات في الربيع الدافئ بعد زوال الصقيع، أو عند بداية موسم المطر المحلي إذا كان الصرف جيدًا. لا تغرس قبل موجة برد ولا تنقل شتلة صغيرة في أشد الحر.",
    "plantingSeasonEn": "Plant seeds or seedlings in warm spring after the last frost, or at the start of the local rainy season if drainage is good. Do not plant before a cold spell or move a young seedling in the hottest weather.",
    "preferredClimateAr": "شمس مباشرة وموقع دافئ محمي من الصقيع والرياح العنيفة",
    "preferredClimateEn": "Direct sun and a warm location protected from frost and strong winds.",
    "soilTypeAr": "تربة عميقة خفيفة إلى رملية مزيجية جيدة الصرف؛ تتحمل نطاقًا واسعًا من التربة، لكن لا تدع الماء يتجمع عند الجذع. أضف كمبوستًا ناضجًا باعتدال ونشارة عضوية لتقليل التبخر",
    "soilTypeEn": "Deep, light to sandy-loam, well-drained soil. It tolerates a wide range of soils, but do not allow water to collect around the trunk. Add a moderate amount of mature compost and organic mulch to reduce evaporation.",
    "sources": [
      {
        "title": "Tamil Nadu Agricultural University — Annual Moringa",
        "url": "https://agritech.tnau.ac.in/horticulture/horti_vegetables_annualmoringa.html"
      },
      {
        "title": "CGIAR — Growing and processing moringa leaves",
        "url": "https://cgspace.cgiar.org/bitstreams/788f440a-0d95-4a3e-a82c-fcc39c8c55e6/download"
      },
      {
        "title": "UC ANR — Moringa Research and Extension",
        "url": "https://ucanr.edu/site/small-farms-and-specialty-crops-fresno-and-madera-counties/moringa-research-and-extension"
      }
    ]
  },
  "arak-salvadora-persica": {
    "plantingSeasonAr": "أفضل موعد محلي هو الربيع الدافئ بعد زوال البرد، أو بداية الأمطار حيث تكون موجودة ويكون الصرف جيدًا. البذر يتبع نضج البذور وموسمها المحلي؛ لا تزرع شتلة صغيرة في القيظ أو عند احتمال صقيع.",
    "plantingSeasonEn": "The best local time is warm spring after the cold has passed, or the beginning of the rainy season where applicable and drainage is good. Sowing follows seed maturity and the local season; do not plant a young seedling in the height of summer or when frost is possible.",
    "preferredClimateAr": "شمس كاملة ومناخ دافئ جاف.",
    "preferredClimateEn": "Full sun and a warm, dry climate.",
    "soilTypeAr": "يتحمل النبات تربة منخفضة الرطوبة وبعض الظروف الملحية وفق المراجع الزراعية، وينمو في تربة رملية أو مزيجية مصرفة؛ لا تفترض أن مياه الري المالحة آمنة دون تحليل محلي.",
    "soilTypeEn": "According to agricultural references, the plant tolerates low-moisture soils and some saline conditions, and grows in well-drained sandy or loamy soil. Do not assume saline irrigation water is safe without local testing.",
    "sources": [
      {
        "title": "Government of India Vikaspedia — Salvadora persica cultivation practices",
        "url": "https://en.vikaspedia.in/viewcontent/agriculture/crop-production/package-of-practices/medicinal-and-aromatic-plants/salvadora-persica?lgn=en"
      },
      {
        "title": "PROTA4U — Salvadora persica L.",
        "url": "https://prota.prota4u.org/protav8.asp?g=pe&p=Salvadora%20persica"
      },
      {
        "title": "UC IPM — Phytophthora Root and Crown Rot",
        "url": "https://ipm.ucanr.edu/home-and-landscape/phytophthora-root-and-crown-rot/"
      }
    ]
  },
  "olive-europaea-general": {
    "plantingSeasonAr": "تُغرس الشتلات في الربيع بعد زوال خطر الصقيع أو في الخريف قبل موسم الأمطار، في فترة معتدلة تسمح للجذور بالتأصل. في المناطق شديدة الحر يُفضّل تجنب الغرس في ذروة الصيف؛ وفي المواقع الباردة تجنب أواخر الخريف قبل الصقيع. انقل الشجرة المعمّرة أو ازرع الشتلة عندما يمكن توفير ري تأسيسي منتظم، وتجنب إزعاج كتلة الجذور قدر الإمكان.",
    "plantingSeasonEn": "Plant seedlings in spring after the risk of frost has passed, or in autumn before the rainy season, during a mild period that allows roots to establish. In very hot regions, avoid planting at the height of summer; in cold locations, avoid late autumn before frost. Transplant an established tree or plant a seedling when regular establishment watering can be provided, and disturb the root ball as little as possible.",
    "preferredClimateAr": "اختر موقعًا مكشوفًا للشمس المباشرة معظم اليوم.",
    "preferredClimateEn": "Choose a site exposed to direct sunlight for most of the day.",
    "soilTypeAr": "تنجح الشجرة في أنواع تربة متعددة بشرط الصرف الجيد؛ التربة الثقيلة المغمورة أو تجمع الماء حول الجذور يرفع خطر التعفن. ازرعها على ارتفاع طفيف عن سطح الأرض مع بقاء التاج أعلى خط التربة، ولا تضع سمادًا أو خليط تربة مختلفًا داخل حفرة الغرس.",
    "soilTypeEn": "The tree grows in a range of soil types provided drainage is good; heavy, waterlogged soil or water collecting around the roots increases the risk of rot. Plant it slightly above ground level, keeping the crown above the soil line, and do not add fertilizer or a different soil mix to the planting hole.",
    "sources": [
      {
        "title": "Olive — UC Marin Master Gardeners / University of California Agriculture and Natural Resources",
        "url": "https://ucanr.edu/site/uc-marin-master-gardeners/document/olive"
      },
      {
        "title": "Planting Olive Trees — University of California Cooperative Extension",
        "url": "https://ucanr.edu/media/304244"
      },
      {
        "title": "Sharing innovations in irrigation and pruning to help Jordan’s olive trees thrive — FAO",
        "url": "https://www.fao.org/investment-centre/latest/news/detail/Sharing-innovations-in-irrigation-and-pruning-to-help-Jordan-s-olive-trees-thrive-/en"
      },
      {
        "title": "Olive Fruit Fly — UC IPM",
        "url": "https://ipm.ucanr.edu/home-and-landscape/olive-fruit-fly/"
      },
      {
        "title": "Olive Knot — UC IPM",
        "url": "https://ipm.ucanr.edu/home-and-landscape/olive-knot/"
      }
    ]
  },
  "olive-europaea-dwarf": {
    "plantingSeasonAr": "انقل النبات إلى أصيص أكبر أو ازرعه في الأرض في الربيع بعد انتهاء خطر الصقيع أو في الخريف المعتدل، بعيدًا عن ذروة الحر. اختر أصيصًا ثابتًا ذا فتحات تصريف، أكبر قليلًا من كتلة الجذور، ولا تنقل النبات إلى وعاء ضخم فجأة. في المناطق ذات صيف قاسٍ تجنب إزعاج الجذور وقت الحر الشديد.",
    "plantingSeasonEn": "Move the plant to a larger pot or plant it in the ground in spring after the risk of frost has passed, or in mild autumn weather, away from peak heat. Choose a stable pot with drainage holes, only slightly larger than the root ball, and do not suddenly move the plant into a much larger container. In regions with harsh summers, avoid disturbing the roots during extreme heat.",
    "preferredClimateAr": "وفّر شمسًا مباشرة معظم اليوم؛ في الأصيص المكشوف بمناخ شديد الحر يمكن توفير ظل خفيف مؤقت وقت الظهيرة لحماية الجذور مع إبقاء الضوء كافيًا.",
    "preferredClimateEn": "Provide direct sunlight for most of the day. For a potted plant exposed to the elements in a very hot climate, temporary light shade at midday can protect the roots while keeping light levels sufficient.",
    "soilTypeAr": "استخدم وسط زراعة جيد الصرف ووعاءً مثقوبًا؛ لا تتركه في ماء متجمع. عند الزراعة في الأرض اختر تربة نافذة للماء، وازرع قاعدة الجذور أعلى قليلًا من مستوى التربة.",
    "soilTypeEn": "Use a well-draining growing medium and a pot with drainage holes; do not leave it standing in pooled water. When planting in the ground, choose free-draining soil and set the root base slightly above soil level.",
    "sources": [
      {
        "title": "Olea europaea (‘Little Ollie’) — UC Master Gardener Program of Sonoma County, University of California ANR",
        "url": "https://ucanr.edu/site/mg-sonoma/olea-europaea-little-ollie"
      },
      {
        "title": "Olive — UC IPM, University of California Agriculture and Natural Resources",
        "url": "https://ipm.ucanr.edu/PMG/GARDEN/PLANTS/olive.html"
      },
      {
        "title": "Olive — UC Marin Master Gardeners / University of California Agriculture and Natural Resources",
        "url": "https://ucanr.edu/site/uc-marin-master-gardeners/document/olive"
      },
      {
        "title": "Olive Fruit Fly — UC IPM",
        "url": "https://ipm.ucanr.edu/home-and-landscape/olive-fruit-fly/"
      },
      {
        "title": "Olive Knot — UC IPM",
        "url": "https://ipm.ucanr.edu/home-and-landscape/olive-knot/"
      }
    ]
  },
  "mild-season-bedding-annuals": {
    "plantingSeasonAr": "ازرع أو انقل الشتلات في الخريف المعتدل أو أواخر الشتاء وبداية الربيع وفق حرارة موقعك، بعيدًا عن موجات الحر القاسية والصقيع. تُفضّل البتونيا التربة الدافئة بعد زوال البرد، بينما تتحمل بعض حوليات الموسم البارد الجو الألطف؛ اتبع بطاقة الصنف وأقلم الشتلة تدريجيًا للخارج.",
    "plantingSeasonEn": "Plant or transplant seedlings in mild autumn weather or in late winter to early spring, depending on the temperatures at your location, away from severe heatwaves and frost. Petunias prefer warm soil after the cold has passed, while some cool-season annuals tolerate milder weather; follow the cultivar label and gradually acclimate seedlings to outdoor conditions.",
    "preferredClimateAr": "ضوء قوي وشمس صباحية إلى شمس مباشرة مناسبة للصنف؛ في المواقع الحارة قد يفيد ظل خفيف بعد الظهر",
    "preferredClimateEn": "Provide strong light and morning sun to direct sunlight, as appropriate for the cultivar. In hot locations, light afternoon shade may help.",
    "soilTypeAr": "استخدم تربة خصبة أو محسنة عضويًا وجيدة التصريف؛ تجنب بقاء الجذور في تربة مشبعة، والقرنفل الصيني يحتاج تصريفًا جيدًا على نحو خاص",
    "soilTypeEn": "Use fertile or organically enriched, well-draining soil; avoid leaving roots in saturated soil. Chinese carnation particularly needs good drainage.",
    "sources": [
      {
        "title": "University of Minnesota Extension: Growing Petunias",
        "url": "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-petunias"
      },
      {
        "title": "Penn State Extension: Chrysanthemum Care",
        "url": "https://extension.psu.edu/chrysanthemum-care/"
      },
      {
        "title": "SDSU Extension: Cool-Season Flowering Annuals for the Garden",
        "url": "https://extension.sdstate.edu/cool-season-flowering-annuals-garden"
      },
      {
        "title": "Illinois Extension: Garden Pink (Dianthus chinensis)",
        "url": "https://extension.illinois.edu/flowers/garden-pink"
      },
      {
        "title": "UC IPM: Marguerite Daisy Pest Management Guidelines",
        "url": "https://ipm.ucanr.edu/agriculture/floriculture-and-ornamental-nurseries/marguerite-daisy/"
      }
    ]
  },
  "orn-bougainvillea": {
    "plantingSeasonAr": "الربيع بعد استقرار الدفء وزوال خطر الصقيع؛ في المناطق الدافئة يمكن الغرس في الخريف المعتدل. تجنب نقل الشتلة في موجة حر أو برد.",
    "plantingSeasonEn": "Plant in spring once warm weather has settled and the risk of frost has passed; in warm regions, planting in mild autumn weather is also suitable. Avoid transplanting seedlings during heatwaves or cold spells.",
    "preferredClimateAr": "شمس مباشرة 6 ساعات أو أكثر يوميًا لإزهار أفضل؛ تتحمل الحرارة بعد التأسيس لكنها حساسة للصقيع، فاحمِ الشتلات الجديدة من قيظ الظهيرة والبرد.",
    "preferredClimateEn": "Provide at least 6 hours of direct sunlight daily for better flowering. It tolerates heat once established but is sensitive to frost, so protect new seedlings from intense midday heat and cold.",
    "soilTypeAr": "تربة رملية أو طميية حمضية جيدة التصريف؛ تجنب تشبعها بالماء.",
    "soilTypeEn": "Use well-drained, acidic sandy or loamy soil; avoid waterlogged conditions.",
    "sources": [
      {
        "title": "Bougainvillea — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/bougainvillea/"
      },
      {
        "title": "How to grow bougainvillea — RHS",
        "url": "https://www.rhs.org.uk/plants/bougainvillea/growing-guide"
      }
    ]
  },
  "vitex-agnus-castus": {
    "plantingSeasonAr": "اغرس في الربيع بعد انقضاء الصقيع أو في الخريف المعتدل، حين تسمح الحرارة المعتدلة بتأسيس الجذور قبل قيظ الصيف. في المواقع الباردة احمِ النبات من الصقيع؛ تختلف الاستجابة حسب الموقع والصنف.",
    "plantingSeasonEn": "Plant in spring after the risk of frost has passed or during mild autumn weather, allowing roots to establish before summer heat. Protect it in colder locations; response varies by site and cultivar.",
    "preferredClimateAr": "شمس مباشرة 6 ساعات أو أكثر يوميًا لإزهار أفضل؛ يتحمل الحر والجفاف بعد التأسيس، وقد يتأثر بالبرد والصقيع.",
    "preferredClimateEn": "At least 6 hours of direct sun daily for best flowering; heat and drought tolerant once established, but cold and frost may cause dieback.",
    "soilTypeAr": "يتقبل تربة رملية أو طميية أو طينية بشرط الصرف الجيد؛ لا تزرعه في تربة مشبعة بالماء.",
    "soilTypeEn": "Tolerates sandy, loamy, or clay soil if drainage is good; avoid persistently waterlogged soil.",
    "sources": [
      {
        "title": "Vitex agnus-castus — NC State Extension Plant Toolbox",
        "url": "https://plants.ces.ncsu.edu/plants/vitex-agnus-castus/"
      },
      {
        "title": "Chastetree — UF/IFAS Gardening Solutions",
        "url": "https://gardeningsolutions.ifas.ufl.edu/plants/trees-and-shrubs/trees/chastetree/"
      }
    ]
  },
  "turf-grass": {
    "plantingSeasonAr": "يعتمد الموعد على نوع العشب: عشب الموسم البارد يزرع غالبًا في أواخر الصيف إلى أوائل الخريف، والدافئ في أواخر الربيع/أوائل الصيف بعد دفء التربة. أكّد النوع والصنف وتعليمات المشتل؛ تختلف التواريخ باختلاف المناخ.",
    "plantingSeasonEn": "Timing depends on grass type: cool-season grasses are generally planted in late summer to early autumn, and warm-season grasses in late spring to early summer after the soil warms. Confirm the species, cultivar, and nursery guidance; dates vary by climate.",
    "preferredClimateAr": "شمس كاملة (نحو 6 ساعات مباشرة أو أكثر) أفضل؛ تتحمل بعض الأنواع ظلًا جزئيًا، ولا ينجح العشب جيدًا في الظل العميق.",
    "preferredClimateEn": "Full sun (about 6 or more hours of direct light) is best. Some types tolerate partial shade, but turfgrass does not thrive in deep shade.",
    "soilTypeAr": "تربة جيدة الصرف وغير متصلبة؛ تجنب المواقع التي يتجمع فيها الماء. افحص التربة وحسّن تسويتها وصرفها قبل فرش النجيل أو زراعته.",
    "soilTypeEn": "Use well-drained, uncompacted soil and avoid sites where water collects. Test the soil and correct grading or drainage before seeding or laying turf.",
    "sources": [
      {
        "title": "Starting a New Lawn — University of Maryland Extension",
        "url": "https://extension.umd.edu/resource/starting-new-lawn"
      },
      {
        "title": "Turfgrass Establishment for Texas — Texas A&M AgriLife Extension",
        "url": "https://mytexas.ag.tamu.edu/publications/turfgrass-establishment-for-texas-ecological-turf-tips/"
      }
    ]
  }
}
;

export const plantHomepageCareProfileIdByPlantId: Record<string, string> =
{
  "id-1779350171772-4t3d6": "orn-conifers",
  "id-1779350243601-wndbp": "orn-conifers",
  "id-1779350740951-gw4be": "orn-conifers",
  "id-1779350951073-u2wd1": "orn-conifers",
  "id-1780309599829-zus3s": "orn-bougainvillea",
  "id-1789811578917-p90hr": "orn-ficus",
  "id-1779351822550-1xmcl": "orn-ornamental-trees",
  "id-1779351368746-qtd4n": "orn-flowering-shrubs",
  "id-1779351447930-xv5wv": "orn-flowering-shrubs",
  "id-1779352155422-4ns4q": "orn-ornamental-trees",
  "id-1779353190426-7nv94": "orn-ficus",
  "id-1779610413079-nrf9p": "orn-hedge-shrubs",
  "id-1779610743903-ntrwn": "orn-hedge-shrubs",
  "id-1786866364623-4uic2": "orn-hedge-shrubs",
  "id-1779615964194-syxh5": "orn-hedge-shrubs",
  "id-1779616269300-emuxz": "orn-hedge-shrubs",
  "id-1779617650239-76klw": "orn-hedge-shrubs",
  "id-1779704160441-u6okp": "orn-climbers",
  "id-1779704510543-y0z40": "orn-ornamental-trees",
  "id-1779706400260-90c7u": "orn-conifers",
  "id-1779714953128-z10pi": "orn-ornamental-trees",
  "id-1780216525585-kwc1m": "orn-foliage-perennials",
  "id-1780217023538-mkk5c": "orn-foliage-perennials",
  "id-1780218286046-g8e4n": "orn-flowering-shrubs",
  "id-1780218698686-driwt": "orn-flowering-shrubs",
  "id-1780218874550-z3xok": "orn-foliage-perennials",
  "id-1780219169922-e4uc1": "orn-ornamental-trees",
  "id-1780219404094-6molj": "orn-flowering-shrubs",
  "id-1780219903940-61nxl": "orn-flowering-shrubs",
  "id-1780226337198-y1dpo": "orn-ornamental-trees",
  "id-1780228896320-79ejd": "orn-climbers",
  "id-1780229123534-2y4q8": "orn-climbers",
  "id-1780231934114-alvt0": "orn-ornamental-trees",
  "id-1780302582654-s78w7": "orn-hedge-shrubs",
  "id-1780303116596-h2zjo": "orn-hedge-shrubs",
  "id-1780312114625-7hqh6": "orn-flowering-shrubs",
  "id-1780312396851-bpgku": "orn-ornamental-trees",
  "id-1780314591670-t0x2w": "orn-flowering-shrubs",
  "id-1780314794108-2lm25": "plant-bauhinia-variegata",
  "id-1780315146673-rfd8k": "orn-foliage-perennials",
  "id-1780315200569-y5n89": "orn-foliage-perennials",
  "id-1780315384379-dpfm0": "orn-drought-flowering",
  "id-1780316595232-ocdtr": "orn-hedge-shrubs",
  "id-1780405480303-uwyrx": "orn-ornamental-trees",
  "id-1780405644648-aidup": "orn-ornamental-trees",
  "id-1780406880124-4s9ou": "orn-ornamental-trees",
  "id-1780484682053-e0vt1": "orn-ornamental-trees",
  "id-1780488933847-7y8uc": "orn-climbers",
  "id-1780489450679-0g416": "orn-climbers",
  "id-1780489247761-uihz7": "orn-foliage-perennials",
  "id-1780559550945-ijelk": "orn-bougainvillea",
  "id-1780559728281-zh8d4": "orn-foliage-perennials",
  "id-1780560015356-3kxsq": "orn-drought-flowering",
  "id-1780560179018-iti7l": "orn-foliage-perennials",
  "id-1780917111120-kw5t9": "orn-hedge-shrubs",
  "id-1780946132048-9r21e": "orn-flowering-shrubs",
  "id-1782740974795-n1afz": "orn-ornamental-trees",
  "id-1783770337712-up5m9": "orn-conifers",
  "id-1784975239089-u8fg4": "orn-ornamental-trees",
  "id-1785309153464-sfnbi": "orn-foliage-perennials",
  "id-1785309388638-w8shu": "orn-ficus",
  "id-1785309655978-m2sap": "orn-drought-flowering",
  "id-1785309988954-5psfb": "orn-foliage-perennials",
  "id-1785310114702-l69r8": "orn-foliage-perennials",
  "id-1785311240495-7o0tg": "orn-hedge-shrubs",
  "id-1785313077846-k3l3g": "orn-hedge-shrubs",
  "id-1785313701474-b7aos": "orn-drought-flowering",
  "id-1785314011731-6llz7": "orn-flowering-shrubs",
  "id-1785314090524-s6x3m": "orn-bougainvillea",
  "id-1787504917678-6njio": "orn-hedge-shrubs",
  "id-1787990192795-ijnf1": "orn-ornamental-trees",
  "id-1789554612454-v0tph": "orn-hedge-shrubs",
  "id-1790407277128-drk08": "orn-hedge-shrubs",
  "id-1790500013093-yh0cr": "orn-conifers",
  "id-1790500638516-3aljw": "orn-ornamental-trees",
  "id-1790501266406-amxkc": "orn-ornamental-trees",
  "id-1791195237199-w7l0a": "orn-foliage-perennials",
  "id-1791195489349-e5rbh": "orn-climbers",
  "id-1791195952684-udatc": "orn-climbers",
  "id-1791196088494-orfri": "orn-climbers",
  "id-1791271790603-pe9ck": "orn-hedge-shrubs",
  "id-1791624661216-b470h": "orn-ornamental-trees",
  "id-1792310388758-ln1mi": "orn-ornamental-trees",
  "id-1792398387123-hkphd": "vitex-agnus-castus",
  "id-1792398626896-gho4e": "orn-hedge-shrubs",
  "id-1792842556690-d3os0": "orn-hedge-shrubs",
  "id-1792929238113-gtqt2": "orn-ornamental-trees",
  "id-1779352915559-tklbc": "indoor-hydrangea",
  "id-1779353536586-11ggp": "tropical-foliage",
  "id-1779353611253-flnxh": "aucuba-shade",
  "id-1779354470409-phgb2": "bonsai-unspecified",
  "id-1779360191630-g8s9c": "low-water-foliage",
  "id-1779611539175-5m412": "tropical-foliage",
  "id-1779699188645-l0pd2": "tropical-foliage",
  "id-1779699595709-7s2np": "tropical-foliage",
  "id-1779700063630-2vvpo": "low-water-foliage",
  "id-1779701603541-t6977": "low-water-foliage",
  "id-1779704875247-autgu": "indoor-palms",
  "id-1779705250705-6ut03": "low-water-foliage",
  "id-1780303666115-qk53h": "tropical-foliage",
  "id-1780303761184-vko7d": "indoor-palms",
  "id-1781688186829-mos1i": "tropical-flowering",
  "id-1781688294232-v03o2": "tropical-flowering",
  "id-1781688377282-3dszm": "tropical-flowering",
  "id-1781688473974-lyq63": "indoor-palms",
  "id-1781688569247-ffb8v": "calla-pot",
  "id-1781688670615-0icnk": "low-water-foliage",
  "id-1785836661545-mele8": "tropical-foliage",
  "id-1787395566374-4og0x": "tropical-foliage",
  "id-1779354330667-4qgpk": "citrus",
  "id-1779522847752-x356z": "citrus",
  "id-1779523139786-8p6r6": "citrus",
  "id-1779526661532-5qq7t": "citrus",
  "id-1779527230585-anpb8": "citrus",
  "id-1779527478593-bsotm": "citrus",
  "id-1779527637901-yb7pc": "citrus",
  "id-1779527819513-1vaho": "citrus",
  "id-1779528177727-upg5f": "citrus",
  "id-1779528407651-xsmn3": "citrus",
  "id-1779614125704-m5bgr": "citrus",
  "id-1779693045063-0m7yw": "citrus",
  "id-1781349391640-r86cs": "citrus",
  "id-1782892803050-lbc3f": "citrus",
  "id-1782982405023-8u1zw": "citrus",
  "id-1779537976182-s8s9e": "deciduous-orchard",
  "id-1779539803004-hxlq4": "deciduous-orchard",
  "id-1779540012083-shhsd": "deciduous-orchard",
  "id-1779540216858-eex4h": "deciduous-orchard",
  "id-1779692288015-79kmb": "deciduous-orchard",
  "id-1779540380304-p535z": "deciduous-orchard",
  "id-1779540508244-mpoee": "deciduous-orchard",
  "id-1779540714098-wnm2h": "deciduous-orchard",
  "id-1779540878850-h9sub": "deciduous-orchard",
  "id-1779613258755-w7sbu": "deciduous-orchard",
  "id-1779613534388-icp2a": "deciduous-orchard",
  "id-1779613839606-m9o5m": "deciduous-orchard",
  "id-1781173749529-8zphc": "deciduous-orchard",
  "id-1780301519818-58gvq": "deciduous-orchard",
  "id-1790410849668-npzco": "deciduous-orchard",
  "id-1791020966149-n6o3v": "deciduous-orchard",
  "id-1779703850507-z3sts": "grape",
  "id-1781598498151-xhasr": "grape",
  "id-1781602847976-8i0f3": "grape",
  "id-1781602998023-pr6mm": "grape",
  "id-1784102114530-n2zx3": "grape",
  "id-1785837139911-y5cag": "grape",
  "id-1779713874397-ttbl0": "berries",
  "id-1779714024352-ppnhd": "berries",
  "id-1779714156773-74jef": "berries",
  "id-1780220814902-uo811": "fig-mulberry",
  "id-1780221246104-2mi1e": "fig-mulberry",
  "id-1780297439499-yrdr1": "fig-mulberry",
  "id-1780297717539-fri8e": "fig-mulberry",
  "id-1780297955870-0rd5w": "fig-mulberry",
  "id-1779618020619-ue1fb": "warm-subtropical",
  "id-1780231316401-65qdr": "warm-subtropical",
  "id-1781168580317-3z21j": "warm-subtropical",
  "id-1781173115403-r7gal": "warm-subtropical",
  "id-1781173260797-sbu6v": "warm-subtropical",
  "id-1789554384197-wktnc": "warm-subtropical",
  "id-1780312598332-2oogi": "dryland-fruit",
  "id-1782892973335-bgl94": "dryland-fruit",
  "id-1780315967793-m1pmc": "dryland-fruit",
  "id-1781173975584-m4lft": "dryland-fruit",
  "id-1787742919342-c6fey": "dryland-fruit",
  "id-1787989959415-aed2e": "dryland-fruit",
  "id-1780314083617-a3gzb": "nuts-evergreen",
  "id-1782740739112-c532k": "nuts-evergreen",
  "id-1786452692757-qzl8e": "nuts-evergreen",
  "id-1787990032382-rugw6": "nuts-evergreen",
  "id-1779354808164-omgu7": "tropical-dragon-fruit",
  "id-1779697997989-dtzzt": "tropical-papaya",
  "id-1779698287891-oda51": "tropical-passion-fruit",
  "id-1779714322531-79odg": "tropical-mango",
  "id-1779714430855-za4oe": "tropical-annona",
  "id-1779714548754-5k52h": "tropical-avocado",
  "id-1779714704099-x39vy": "tropical-pineapple",
  "id-1780297007709-tthoo": "cactus-fruiting-unspecified",
  "id-1790081508318-va81r": "turf-grass",
  "id-1779358172348-gt162": "agave-americana-care",
  "id-1779358749102-n0xjg": "cacti-barrel-columnar",
  "id-1780220336994-5b2pi": "cacti-barrel-columnar",
  "id-1780224371954-53g0x": "peperomia-care",
  "id-1779615668839-03khj": "mixed-cacti",
  "id-1780315741146-afctp": "aloe-vera-care",
  "id-1785838042777-05x1r": "mixed-succulents",
  "id-1779358470332-0au25": "gazania-dry-sun",
  "id-1779615146221-g3m0a": "roses-climbing-hybrid-damask",
  "id-1779615220440-tnfqm": "roses-climbing-hybrid-damask",
  "id-1779698475776-eurxz": "pelargonium-geranium",
  "id-1779698651265-8b0tz": "warm-annuals-tagetes-celosia-vinca",
  "id-1779699034765-x41hl": "shukriya-unidentified-ornamental",
  "id-1779699706320-azovx": "mild-season-bedding-annuals",
  "id-1780311847027-f96bd": "warm-annuals-tagetes-celosia-vinca",
  "id-1780747679808-g9x4r": "mild-season-bedding-annuals",
  "id-1785311068661-6ulof": "roses-climbing-hybrid-damask",
  "id-1785838585470-o1bwg": "warm-annuals-tagetes-celosia-vinca",
  "id-1791624831748-oyfcs": "mild-season-bedding-annuals",
  "id-1791624940471-w3mxl": "mild-season-bedding-annuals",
  "id-1792326677945-mtll9": "mild-season-bedding-annuals",
  "id-1792842707429-drugk": "salvia-genus-unspecified",
  "id-1779478017123-s6a9u": "mediterranean-aromatic-herbs",
  "id-1779609530759-9dwbf": "mediterranean-aromatic-herbs",
  "id-1792399054112-7rjge": "mediterranean-aromatic-herbs",
  "id-1779609738173-49mop": "mediterranean-aromatic-herbs",
  "id-1779694867103-31xvb": "mediterranean-aromatic-herbs",
  "id-1780300130431-r535y": "mediterranean-aromatic-herbs",
  "id-1780313743249-sywgr": "mediterranean-aromatic-herbs",
  "id-1783341640589-1n77t": "mediterranean-aromatic-herbs",
  "id-1783341917551-hfa2v": "mediterranean-aromatic-herbs",
  "id-1779614324082-apo8l": "mint-family",
  "id-1792398835655-li1m7": "mint-family",
  "id-1780313872429-1e0v5": "mint-family",
  "id-1780312761215-t8soo": "basil-warm-season",
  "id-1780313251762-thk4i": "scented-pelargonium",
  "id-1780312989819-ngwb7": "ornamental-carpet-unidentified",
  "id-1779652927965-pzrxa": "bay-laurel",
  "id-1780219589868-5ig1y": "moringa-oleifera",
  "id-1787989870407-151zb": "arak-salvadora-persica",
  "id-1779696414639-e0e1g": "olive-europaea-general",
  "id-1792233848409-ypzm6": "olive-europaea-general",
  "id-1792234241826-zoygr": "olive-europaea-general",
  "id-1792234283267-qf9zg": "olive-europaea-general",
  "id-1779697625763-5pszm": "olive-europaea-general",
  "id-1786523165949-gd7dj": "olive-europaea-general",
  "id-1779697735522-7ghlx": "olive-europaea-general",
  "id-1781173548975-5o3px": "olive-europaea-general",
  "id-1786522923669-xpmrm": "olive-europaea-general",
  "id-1787036358792-kud6b": "olive-europaea-general",
  "id-1787048989016-rvj0x": "olive-europaea-general",
  "id-1787049157156-zcibt": "olive-europaea-general",
  "id-1790499441469-xk4qx": "olive-europaea-general",
  "id-1780473148588-3w1im": "olive-europaea-dwarf"
}
;
