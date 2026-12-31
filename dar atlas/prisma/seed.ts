import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@dardune.com';
const configuredAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
const configuredDemoPassword = process.env.SEED_DEMO_PASSWORD?.trim();
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && process.env.SEED_RESET !== 'true') {
  console.error(
    'Seed annule : il supprime toutes les donnees. Relancez avec SEED_RESET=true pour confirmer.'
  );
  process.exit(1);
}

if (isProduction) {
  const invalid = (value: string | undefined) =>
    !value || value.startsWith('CHANGER_') || value.length < 12;

  if (invalid(configuredAdminPassword) || invalid(configuredDemoPassword)) {
    console.error(
      'Renseignez SEED_ADMIN_PASSWORD et SEED_DEMO_PASSWORD (12 caracteres minimum) dans .env.'
    );
    process.exit(1);
  }
}

const adminPassword = configuredAdminPassword || 'Admin123!';
const customerPassword = configuredDemoPassword || 'Client123!';
const artisanPassword = configuredDemoPassword || 'Artisan123!';

const categories = [
  { slug: 'tapis', nameFr: 'Tapis & tissage', nameEn: 'Rugs & weaving', nameAr: 'الزرابي والنسيج', position: 0 },
  { slug: 'poterie', nameFr: 'Poterie & céramique', nameEn: 'Pottery & ceramics', nameAr: 'الفخار والخزف', position: 1 },
  { slug: 'cuir', nameFr: 'Cuir & maroquinerie', nameEn: 'Leather goods', nameAr: 'الجلد والجلديات', position: 2 },
  { slug: 'bijoux', nameFr: 'Bijoux & argent', nameEn: 'Jewellery & silver', nameAr: 'المجوهرات والفضة', position: 3 },
  { slug: 'lanternes', nameFr: 'Lanternes & lumière', nameEn: 'Lanterns & lighting', nameAr: 'الفوانيس والإضاءة', position: 4 },
  { slug: 'paniers', nameFr: 'Paniers & vannerie', nameEn: 'Baskets & basketry', nameAr: 'السلال وحياكة الخوص', position: 5 },
  { slug: 'the', nameFr: 'Thé & table', nameEn: 'Tea & tableware', nameAr: 'الشاي وأدوات المائدة', position: 6 },
  { slug: 'foulards', nameFr: 'Foulards & textiles', nameEn: 'Scarves & textiles', nameAr: 'الأوشحة والمنسوجات', position: 7 },
  { slug: 'miroirs', nameFr: 'Miroirs & décoration', nameEn: 'Mirrors & decor', nameAr: 'المرايا والديكور', position: 8 }
];

const zones = [
  { code: 'MA', nameFr: 'Maroc', nameEn: 'Morocco', nameAr: 'المغرب', countries: 'MA', feeCents: 390, etaMin: 2, etaMax: 4, position: 0 },
  {
    code: 'EUROPE',
    nameFr: 'Europe',
    nameEn: 'Europe',
    nameAr: 'أوروبا',
    countries: 'FR,BE,CH,NL,LU,DE,AT,ES,PT,IT,IE,GB,SE,NO,DK,FI,PL,GR',
    feeCents: 1490,
    etaMin: 5,
    etaMax: 9,
    position: 1
  },
  {
    code: 'AMERIQUE',
    nameFr: 'Amérique du Nord',
    nameEn: 'North America',
    nameAr: 'أمريكا الشمالية',
    countries: 'US,CA,MX',
    feeCents: 2490,
    etaMin: 7,
    etaMax: 12,
    position: 2
  },
  {
    code: 'MOYEN_ORIENT',
    nameFr: 'Moyen-Orient',
    nameEn: 'Middle East',
    nameAr: 'الشرق الأوسط',
    countries: 'AE,SA,QA,KW,BH,OM,JO,LB,EG,TR',
    feeCents: 1990,
    etaMin: 5,
    etaMax: 10,
    position: 3
  },
  {
    code: 'ASIE',
    nameFr: 'Asie & Pacifique',
    nameEn: 'Asia & Pacific',
    nameAr: 'آسيا والمحيط الهادئ',
    countries: 'SG,JP,KR,CN,IN,AU,NZ',
    feeCents: 2490,
    etaMin: 8,
    etaMax: 14,
    position: 4
  },
  {
    code: 'WORLD',
    nameFr: 'Reste du monde',
    nameEn: 'Rest of the world',
    nameAr: 'بقية العالم',
    countries: '*',
    feeCents: 2990,
    etaMin: 10,
    etaMax: 18,
    position: 5
  }
];

const users = [
  {
    email: adminEmail,
    password: adminPassword,
    name: 'Dar & Dune Admin',
    role: 'ADMIN',
    city: 'Marrakech',
    phone: '+212 6 00 00 00 00'
  },
  {
    email: 'client@dardune.com',
    password: customerPassword,
    name: 'Camille Moreau',
    role: 'CUSTOMER',
    city: 'Paris',
    phone: '+33 6 12 34 56 78'
  },
  {
    email: 'fatima@dardune.com',
    password: artisanPassword,
    name: 'Fatima El Amrani',
    role: 'ARTISAN',
    city: 'Marrakech',
    phone: '+212 6 11 22 33 44',
    storeName: 'Atelier Zellige',
    storeSlug: 'atelier-zellige',
    storeDescription:
      "Tapis, bijoux et luminaires façonnés à la main dans la médina de Marrakech. Trois générations de savoir-faire, un même amour du détail."
  },
  {
    email: 'youssef@dardune.com',
    password: artisanPassword,
    name: 'Youssef Benali',
    role: 'ARTISAN',
    city: 'Fès',
    phone: '+212 6 55 66 77 88',
    storeName: 'Cuir de Fès',
    storeSlug: 'cuir-de-fes',
    storeDescription:
      "Maroquinerie traditionnelle de Fès : cuir tanné à la main, coutures solides et couleurs profondes, dans le respect des techniques anciennes."
  },
  {
    email: 'khadija@dardune.com',
    password: artisanPassword,
    name: 'Khadija Mansouri',
    role: 'ARTISAN',
    city: 'Rabat',
    phone: '+212 6 21 32 43 54',
    storeName: 'Dar Poterie',
    storeSlug: 'dar-poterie',
    storeDescription:
      "Céramiques émaillées et poteries utilitaires de Rabat. Chaque pièce est tournée, peinte et cuite dans notre atelier familial."
  },
  {
    email: 'ahmed@dardune.com',
    password: artisanPassword,
    name: 'Ahmed Ait Brahim',
    role: 'ARTISAN',
    city: 'Essaouira',
    phone: '+212 6 78 89 90 12',
    storeName: 'Maison Berbère',
    storeSlug: 'maison-berbere',
    storeDescription:
      "Vannerie en palmier et cuir naturel travaillés à Essaouira, entre influences berbères et douceur atlantique."
  },
  {
    email: 'salma@dardune.com',
    password: artisanPassword,
    name: 'Salma Cherkaoui',
    role: 'ARTISAN',
    city: 'Marrakech',
    phone: '+212 6 34 45 56 67',
    storeName: 'Lumière de Marrakech',
    storeSlug: 'lumiere-de-marrakech',
    storeDescription:
      "Lanternes en laiton et miroirs sculptés pour habiller la maison d'une lumière chaude, celle des riads de Marrakech."
  },
  {
    email: 'omar@dardune.com',
    password: artisanPassword,
    name: 'Omar Tazi',
    role: 'ARTISAN',
    city: 'Tanger',
    phone: '+212 6 90 12 23 34',
    storeName: 'Thé & Tradition',
    storeSlug: 'the-et-tradition',
    storeDescription:
      "Art de la table et du thé : théières ciselées, plateaux et textiles choisis à Tanger, au carrefour des deux mers."
  }
];

type SeedProduct = {
  slug: string;
  image: string;
  category: string;
  artisan: string;
  title: string;
  titleEn: string;
  titleAr: string;
  description: string;
  descriptionEn: string;
  descriptionAr: string;
  priceCents: number;
  stock: number;
  city: string;
};

const products: SeedProduct[] = [
  {
    slug: 'tapis-berbere',
    image: 'tapis-berbere',
    category: 'tapis',
    artisan: 'atelier-zellige',
    title: 'Tapis berbère en laine tissé main',
    titleEn: 'Handwoven Berber wool rug',
    titleAr: 'زربية أمازيغية منسوجة يدويًا من الصوف',
    description:
      "Tapis en laine pure tissé sur métier traditionnel dans l'Atlas. Motifs géométriques transmis de mère en fille, teintures naturelles et franges nouées à la main. Pièce unique de 160 × 100 cm environ.",
    descriptionEn:
      'Pure wool rug woven on a traditional Atlas loom. Geometric motifs passed down from mother to daughter, natural dyes and hand-knotted fringes. A unique piece, approximately 160 × 100 cm.',
    descriptionAr:
      'زربية من الصوف الخالص منسوجة على نول تقليدي في الأطلس. زخارف هندسية توارثتها الأمهات، أصباغ طبيعية وحواشٍ معقودة يدويًا. قطعة فريدة بحوالي 160 × 100 سم.',
    priceCents: 24000,
    stock: 3,
    city: 'Marrakech'
  },
  {
    slug: 'lampe-cuir',
    image: 'lampe-cuir',
    category: 'lanternes',
    artisan: 'lumiere-de-marrakech',
    title: 'Lampe en cuir ciselé',
    titleEn: 'Hand-tooled leather lamp',
    titleAr: 'مصباح من الجلد المنقوش يدويًا',
    description:
      "Lampe de table en cuir naturel ciselé à la main, doublure en papier de soie. Une lumière tamisée et chaude, typique des riads de la médina.",
    descriptionEn:
      'Table lamp in hand-tooled natural leather with a silk-paper lining. A warm, subdued glow typical of medina riads.',
    descriptionAr:
      'مصباح طاولة من الجلد الطبيعي المنقوش يدويًا، ببطانة من ورق الحرير. إضاءة دافئة وهادئة كما في رياضات المدينة العتيقة.',
    priceCents: 9500,
    stock: 6,
    city: 'Marrakech'
  },
  {
    slug: 'sac-cuir',
    image: 'sac-cuir',
    category: 'cuir',
    artisan: 'cuir-de-fes',
    title: 'Sac à main en cuir tanné',
    titleEn: 'Tanned leather handbag',
    titleAr: 'حقيبة يد من الجلد المدبوغ',
    description:
      "Sac en cuir de chèvre tanné aux tanneries de Fès, doublure en coton et fermoir en laiton. Coutures sellier, pièce robuste qui se patine avec le temps.",
    descriptionEn:
      'Goatskin bag tanned in the Fes tanneries, cotton lining and brass clasp. Saddle-stitched, a sturdy piece that develops a beautiful patina.',
    descriptionAr:
      'حقيبة من جلد الماعز المدبوغ في دباغات فاس، ببطانة قطنية وإغلاق نحاسي. خياطة متينة وقطعة تزداد جمالًا مع الوقت.',
    priceCents: 8500,
    stock: 5,
    city: 'Fès'
  },
  {
    slug: 'babouches-cuir',
    image: 'babouches-cuir',
    category: 'cuir',
    artisan: 'cuir-de-fes',
    title: 'Babouches brodées',
    titleEn: 'Embroidered babouches',
    titleAr: 'بلغة مطرزة',
    description:
      "Babouches en cuir souple cousues main, broderies dorées et semelle en cuir. Confort immédiat, tailles du 36 au 45 sur demande.",
    descriptionEn:
      'Soft handmade leather babouches with golden embroidery and a leather sole. Immediate comfort, sizes 36 to 45 on request.',
    descriptionAr:
      'بلغة من الجلد الناعم مخيطة يدويًا، بتطريز ذهبي ونعل جلدي. راحة فورية، المقاسات من 36 إلى 45 عند الطلب.',
    priceCents: 4500,
    stock: 8,
    city: 'Fès'
  },
  {
    slug: 'tagine-artisanal',
    image: 'tagine-artisanal',
    category: 'poterie',
    artisan: 'dar-poterie',
    title: 'Tagine en terre cuite',
    titleEn: 'Clay tagine pot',
    titleAr: 'طاجين من الفخار',
    description:
      "Tagine tourné et cuit au four traditionnel, idéal pour les cuissons lentes. Terre cuite naturelle sans plomb, diamètre 28 cm.",
    descriptionEn:
      'Hand-thrown tagine fired in a traditional kiln, ideal for slow cooking. Natural lead-free clay, 28 cm diameter.',
    descriptionAr:
      'طاجين مشكّل يدويًا ومطهو في فرن تقليدي، مثالي للطهي البطيء. فخار طبيعي خالٍ من الرصاص، بقطر 28 سم.',
    priceCents: 6000,
    stock: 10,
    city: 'Rabat'
  },
  {
    slug: 'vase-ceramique',
    image: 'vase-ceramique',
    category: 'poterie',
    artisan: 'dar-poterie',
    title: 'Vase zellige émaillé',
    titleEn: 'Glazed zellige vase',
    titleAr: 'مزهرية زليج مزججة',
    description:
      "Vase en céramique émaillée, motif zellige peint à la main. Un bleu profond inspiré des fontaines de Rabat, hauteur 34 cm.",
    descriptionEn:
      'Glazed ceramic vase with a hand-painted zellige motif. A deep blue inspired by the fountains of Rabat, 34 cm tall.',
    descriptionAr:
      'مزهرية خزفية مزججة بزخرفة زليج مرسومة يدويًا. أزرق عميق مستوحى من نوافير الرباط، بارتفاع 34 سم.',
    priceCents: 7500,
    stock: 4,
    city: 'Rabat'
  },
  {
    slug: 'assiettes-zellige',
    image: 'assiettes-zellige',
    category: 'the',
    artisan: 'dar-poterie',
    title: "Service d'assiettes zellige",
    titleEn: 'Zellige plate set',
    titleAr: 'طقم أطباق زليج',
    description:
      "Trois assiettes en céramique peintes à la main, chacune légèrement différente. Parfaites pour le thé et les pâtisseries, lavables au lave-vaisselle.",
    descriptionEn:
      'Three hand-painted ceramic plates, each slightly different. Perfect for tea and pastries, dishwasher safe.',
    descriptionAr:
      'ثلاثة أطباق خزفية مرسومة يدويًا، كل واحد منها مختلف قليلًا. مثالية للشاي والحلويات، وقابلة للغسل في غسالة الأطباق.',
    priceCents: 11000,
    stock: 3,
    city: 'Rabat'
  },
  {
    slug: 'lanterne-marrakech',
    image: 'lanterne-marrakech',
    category: 'lanternes',
    artisan: 'lumiere-de-marrakech',
    title: 'Lanterne marrakchie en laiton',
    titleEn: 'Marrakchi brass lantern',
    titleAr: 'فانوس مراكشي من النحاس',
    description:
      "Lanterne en laiton découpée à la main, étoiles ajourées qui dessinent des ombres sur les murs. Livrée avec chaîne et douille E14.",
    descriptionEn:
      'Hand-cut brass lantern with openwork stars that cast shadows on the walls. Supplied with chain and E14 socket.',
    descriptionAr:
      'فانوس من النحاس المقطوع يدويًا، بنجوم مفرغة ترسم الظلال على الجدران. يُسلَّم مع سلسلة ومقبس E14.',
    priceCents: 12000,
    stock: 5,
    city: 'Marrakech'
  },
  {
    slug: 'miroir-bois',
    image: 'miroir-bois',
    category: 'miroirs',
    artisan: 'lumiere-de-marrakech',
    title: 'Miroir sculpté à la main',
    titleEn: 'Hand-carved mirror',
    titleAr: 'مرآة منحوتة يدويًا',
    description:
      "Miroir octogonal en bois de cèdre sculpté et rehaussé de laiton. Diamètre 60 cm, fixation murale incluse.",
    descriptionEn:
      'Octagonal mirror in carved cedar wood with brass accents. 60 cm diameter, wall mounting included.',
    descriptionAr:
      'مرآة ثمانية الأضلاع من خشب الأرز المنحوت بلمسات نحاسية. بقطر 60 سم مع تجهيزات التثبيت على الحائط.',
    priceCents: 15000,
    stock: 2,
    city: 'Marrakech'
  },
  {
    slug: 'bijoux-amber',
    image: 'bijoux-amber',
    category: 'bijoux',
    artisan: 'atelier-zellige',
    title: 'Parure argent & ambre',
    titleEn: 'Silver & amber set',
    titleAr: 'طقم فضة وكهرمان',
    description:
      "Collier et boucles d'oreilles en argent 925 serti de perles d'ambre. Pièce inspirée des bijoux berbères du Souss, livrée en pochette.",
    descriptionEn:
      'Necklace and earrings in 925 silver set with amber beads. Inspired by Berber jewellery of the Souss, delivered in a pouch.',
    descriptionAr:
      'قلادة وأقراط من الفضة 925 مرصعة بحبات الكهرمان. مستوحاة من الحلي الأمازيغية بسوس، تُسلَّم في كيس أنيق.',
    priceCents: 13000,
    stock: 3,
    city: 'Marrakech'
  },
  {
    slug: 'panier-palme',
    image: 'panier-palme',
    category: 'paniers',
    artisan: 'maison-berbere',
    title: 'Panier en palmier tressé',
    titleEn: 'Woven palm basket',
    titleAr: 'سلة منسوجة من الخوص',
    description:
      "Panier en feuilles de palmier nain tressées, anses renforcées en cuir. Idéal pour le marché ou comme panier déco, 40 cm.",
    descriptionEn:
      'Basket woven from dwarf palm leaves with reinforced leather handles. Ideal for the market or as decor, 40 cm.',
    descriptionAr:
      'سلة منسوجة من أوراق النخيل القزم بمقابض جلدية مقواة. مثالية للسوق أو للديكور، بطول 40 سم.',
    priceCents: 3800,
    stock: 9,
    city: 'Essaouira'
  },
  {
    slug: 'pouf-cuir',
    image: 'pouf-cuir',
    category: 'cuir',
    artisan: 'maison-berbere',
    title: 'Pouf en cuir naturel',
    titleEn: 'Natural leather pouf',
    titleAr: 'بوف جلدي طبيعي',
    description:
      "Pouf rond en cuir de chèvre cousu main, broderie en fil de soie. Housse déhoussable, garnissage non fourni. Diamètre 55 cm.",
    descriptionEn:
      'Round goatskin pouf, hand-stitched with silk thread embroidery. Removable cover, filling not included. 55 cm diameter.',
    descriptionAr:
      'بوف دائري من جلد الماعز المخيط يدويًا بتطريز حريري. غطاء قابل للفك دون حشوة. بقطر 55 سم.',
    priceCents: 9000,
    stock: 4,
    city: 'Essaouira'
  },
  {
    slug: 'foulard-safran',
    image: 'foulard-safran',
    category: 'foulards',
    artisan: 'the-et-tradition',
    title: 'Foulard en soie safran',
    titleEn: 'Saffron silk scarf',
    titleAr: 'وشاح حريري بلون الزعفران',
    description:
      "Foulard en soie naturelle teinte à la main, nuance safran et terre cuite. Bords roulottés, 180 × 70 cm.",
    descriptionEn:
      'Natural silk scarf hand-dyed in saffron and terracotta shades. Rolled edges, 180 × 70 cm.',
    descriptionAr:
      'وشاح من الحرير الطبيعي مصبوغ يدويًا بدرجات الزعفران والطين. بحواف ملفوفة، 180 × 70 سم.',
    priceCents: 5500,
    stock: 7,
    city: 'Tanger'
  },
  {
    slug: 'theiere-argent',
    image: 'theiere-argent',
    category: 'the',
    artisan: 'the-et-tradition',
    title: 'Théière en argent ciselé',
    titleEn: 'Engraved silver teapot',
    titleAr: 'براد شاي من الفضة المنقوشة',
    description:
      "Théière en argent ciselée à la main, pieds travaillés et couvercle orné d'une étoile. Capacité 1,2 L, pour les grands moments de thé.",
    descriptionEn:
      'Hand-engraved silver teapot with worked feet and a star-adorned lid. 1.2 L capacity for generous tea moments.',
    descriptionAr:
      'براد شاي من الفضة المنقوشة يدويًا، بقوائم مزخرفة وغطاء تتوسطه نجمة. سعة 1.2 لتر لجلسات الشاي الكبيرة.',
    priceCents: 14000,
    stock: 2,
    city: 'Tanger'
  }
];

async function main() {
  console.log('Resetting database…');
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.shippingZone.deleteMany();
  await prisma.user.deleteMany();

  console.log('Creating shipping zones…');
  for (const zone of zones) {
    await prisma.shippingZone.create({ data: zone });
  }

  console.log('Creating categories…');
  const categoryRecords = new Map<string, string>();
  for (const category of categories) {
    const record = await prisma.category.create({
      data: {
        slug: category.slug,
        nameFr: category.nameFr,
        nameEn: category.nameEn,
        nameAr: category.nameAr,
        position: category.position
      }
    });
    categoryRecords.set(category.slug, record.id);
  }

  console.log('Creating users…');
  const passwordHashes = new Map<string, string>();
  for (const password of new Set(users.map((user) => user.password))) {
    passwordHashes.set(password, await bcrypt.hash(password, 10));
  }

  const userRecords = new Map<string, string>();
  for (const user of users) {
    const record = await prisma.user.create({
      data: {
        email: user.email,
        passwordHash: passwordHashes.get(user.password)!,
        name: user.name,
        role: user.role,
        city: user.city,
        phone: user.phone,
        storeName: user.storeName ?? null,
        storeSlug: user.storeSlug ?? null,
        storeDescription: user.storeDescription ?? null,
        emailVerified: true
      }
    });
    if (user.storeSlug) userRecords.set(user.storeSlug, record.id);
    if (user.role === 'ADMIN') userRecords.set('__admin', record.id);
    if (user.role === 'CUSTOMER') userRecords.set('__customer', record.id);
  }

  console.log('Creating products…');
  const productRecords = new Map<string, { id: string; priceCents: number }>();
  for (const product of products) {
    const record = await prisma.product.create({
      data: {
        slug: product.slug,
        title: product.title,
        titleEn: product.titleEn,
        titleAr: product.titleAr,
        description: product.description,
        descriptionEn: product.descriptionEn,
        descriptionAr: product.descriptionAr,
        priceCents: product.priceCents,
        stock: product.stock,
        city: product.city,
        artisanId: userRecords.get(product.artisan)!,
        categoryId: categoryRecords.get(product.category)!,
        images: {
          create: [{ url: `/images/products/${product.image}.svg`, position: 0 }]
        }
      }
    });
    productRecords.set(product.slug, { id: record.id, priceCents: record.priceCents });
  }

  console.log('Creating demo orders…');
  const tapis = productRecords.get('tapis-berbere')!;
  const tagine = productRecords.get('tagine-artisanal')!;
  const sac = productRecords.get('sac-cuir')!;
  const retail = (cents: number) => Math.round(cents * 1.5);

  const items = [tapis, tagine];
  const subtotalCents = items.reduce((sum, item) => sum + retail(item.priceCents), 0);

  await prisma.order.create({
    data: {
      email: 'client@dardune.com',
      fullName: 'Camille Moreau',
      phone: '+33 6 12 34 56 78',
      address: '18 rue des Artisans',
      city: 'Paris',
      postalCode: '75011',
      country: 'FR',
      locale: 'fr',
      subtotalCents,
      shippingCents: 1490,
      totalCents: subtotalCents + 1490,
      status: 'PAID',
      userId: userRecords.get('__customer'),
      items: {
        create: [
          {
            productId: tapis.id,
            artisanId: userRecords.get('atelier-zellige')!,
            title: 'Tapis berbère en laine tissé main',
            image: '/images/products/tapis-berbere.svg',
            unitPriceCents: retail(tapis.priceCents),
            artisanNetCents: tapis.priceCents,
            quantity: 1
          },
          {
            productId: tagine.id,
            artisanId: userRecords.get('dar-poterie')!,
            title: 'Tagine en terre cuite',
            image: '/images/products/tagine-artisanal.svg',
            unitPriceCents: retail(tagine.priceCents),
            artisanNetCents: tagine.priceCents,
            quantity: 1
          }
        ]
      }
    }
  });

  await prisma.order.create({
    data: {
      email: 'hello@example.com',
      fullName: 'Lucas Weber',
      phone: '+49 151 2345678',
      address: 'Torstraße 45',
      city: 'Berlin',
      postalCode: '10119',
      country: 'DE',
      locale: 'fr',
      subtotalCents: retail(sac.priceCents),
      shippingCents: 1490,
      totalCents: retail(sac.priceCents) + 1490,
      status: 'SHIPPED',
      items: {
        create: [
          {
            productId: sac.id,
            artisanId: userRecords.get('cuir-de-fes')!,
            title: 'Sac à main en cuir tanné',
            image: '/images/products/sac-cuir.svg',
            unitPriceCents: retail(sac.priceCents),
            artisanNetCents: sac.priceCents,
            quantity: 1
          }
        ]
      }
    }
  });

  console.log('Seed done.');
  console.log(
    `Admin:    ${adminEmail} / ${configuredAdminPassword ? 'mot de passe défini via SEED_ADMIN_PASSWORD' : 'Admin123!'}`
  );
  if (configuredDemoPassword) {
    console.log('Comptes client et artisans : mot de passe défini via SEED_DEMO_PASSWORD');
  } else {
    console.log('Customer: client@dardune.com / Client123!');
    console.log('Artisan:  fatima@dardune.com / Artisan123!');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
