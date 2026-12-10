// Demo content. Artists, venues and photos are real; dates, prices and sales are fictional.
import { SEATS_PER_ROW, seatPosition } from "../logic";
import type { Booking, EventItem, Review, Survey, Ticket, TicketTier, User } from "@/lib/types";

export const DEMO_USER = { email: "demo@eventora.ir", password: "Demo@1234" };
export const DEMO_ADMIN = { email: "admin@eventora.ir", password: "Admin@1234" };

const commons = (path: string) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}`;
const w1280 = (dir: string, file: string) => commons(`${dir}/${file}/1280px-${file}`);

export const PHOTOS = {
  coldplay: w1280("7/71", "ColdplayAMS18072023.jpg"),
  coldplayMexico: w1280("b/b7", "Coldplay_at_Mexico_City_2022_02.jpg"),
  dragons: w1280("8/80", "Imagine_Dragons%2C_Riga_2016_%2846058273181%29.jpg"),
  zimmer: w1280("8/89", "Sound007RAH041022_%2841_of_69%29_%2852406233479%29.jpg"),
  sheeran: w1280("8/8e", "Wiki_Ed_Sheeran_2022-tour_CPH_IMG20220803170514.jpg"),
  billie: w1280("4/4f", "ALTer_EGO_1_18_2020_%2850740080798%29.jpg"),
  bruno: w1280("c/ca", "Bruno_Mars_keyboard.jpg"),
  shajarian: w1280("a/ad", "ShajarianLondonConcert.JPG"),
  tomorrowland: w1280("5/5b", "Tomorrowland_Mainstage_Nacht.jpg"),
  roudaki: w1280("b/b8", "Roudaki_Hall.jpg"),
  azadi: "https://upload.wikimedia.org/wikipedia/commons/5/52/Azadi_Stadium_ACL_2018.jpg",
  jazz: w1280("b/b3", "P._Mauriat_Jazz_Band_Summer_Live_20190713d.jpg"),
  rock: w1280("2/2d", "Live_rock_band_performance_under_stage_lights_during_an_outdoor_festival_in_the_evening.jpg"),
  milad: w1280("d/dd", "Night_view_from_Milad_Tower%2C_Tehran%2C_Iran_-_20110928.jpg"),
  theatre: w1280(
    "2/2f",
    "Traditional_Goan_Konkani_play%2C_from_the_zomnivoilo_fell_%28stageless_play%29%2C_staged_in_Panjim%2C_Goa_in_Feb_2023_03.jpg",
  ),
  mahan: w1280("3/3d", "Kerman-Shahzadeh-Mahan-3.jpg"),
  ganjali: w1280("2/2c", "Ganjali_Khan_Complex%2C_Kerman.jpg"),
  kalut: w1280("4/41", "Kaluts_of_Shahdad.jpg"),
  ganjaliFountain: w1280("7/77", "Ganjali_Khan_Complex%2C_Kerman_-_fountain.jpg"),
  crowd: w1280("1/1a", "A_large_crowd_enjoys_a_music_concert_illuminated_by_colorful_lights_and_a_stunning_stage_display.jpg"),
};

export const PHOTO_CREDITS: Record<keyof typeof PHOTOS, string> = {
  coldplay: "Lokje & GustavoCza — CC BY-SA 4.0",
  coldplayMexico: "El Sombrerero — CC BY-SA 4.0",
  dragons: "Kārlis Dambrāns — CC BY 2.0",
  zimmer: "Raph_PH — CC BY 2.0",
  sheeran: "Per Meistrup — CC BY-SA 4.0",
  billie: "Justin Higuchi — CC BY 2.0",
  bruno: "Brothers Le — CC BY 2.0",
  shajarian: "Khashayar Karimi — Attribution",
  tomorrowland: "Adkoby — CC BY-SA 4.0",
  roudaki: "Tehran Pariroz — Public domain",
  azadi: "Mahdi Zare / Fars News — CC BY 4.0",
  jazz: "玄史生 — CC0",
  rock: "Shixart1985 — CC BY 2.0",
  milad: "Hansueli Krapf — CC BY-SA 3.0",
  theatre: "Fredericknoronha — CC BY-SA 4.0",
  mahan: "Saba Garshasbi — CC BY-SA 4.0",
  ganjali: "Bernard Gagnon — CC BY-SA 4.0",
  kalut: "Salehi1990mohsen — CC BY-SA 4.0",
  ganjaliFountain: "Bernard Gagnon — CC BY-SA 4.0",
  crowd: "Shixart1985 — CC BY 2.0",
};

type TierSpec = [name: string, perks: string, price: number, capacity: number, sold: number];

/** A repeatable "random" set of already sold seats; front rows fill up first. */
function soldSeats(capacity: number, sold: number, salt: number): number[] {
  const rows = Math.ceil(capacity / SEATS_PER_ROW);
  return Array.from({ length: capacity }, (_, i) => {
    const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return { n: i + 1, score: Math.floor(i / SEATS_PER_ROW) / rows + (x - Math.floor(x)) * 0.8 };
  })
    .sort((a, b) => a.score - b.score)
    .slice(0, sold)
    .map((s) => s.n)
    .sort((a, b) => a - b);
}

function event(
  id: string,
  photo: keyof typeof PHOTOS,
  fields: Omit<EventItem, "id" | "image" | "imageCredit" | "tiers" | "status">,
  tiers: TierSpec[],
): EventItem {
  return {
    ...fields,
    id,
    status: "published",
    image: PHOTOS[photo],
    imageCredit: PHOTO_CREDITS[photo],
    tiers: tiers.map(
      ([name, perks, price, capacity, sold], i): TicketTier => ({
        id: `${id}-t${i + 1}`,
        name,
        perks,
        price,
        capacity,
        sold,
        taken: soldSeats(capacity, sold, id.length * 7 + i),
      }),
    ),
  };
}

export const SEED_EVENTS: EventItem[] = [
  event(
    "coldplay-spheres",
    "coldplay",
    {
      title: "کلدپلی؛ موسیقی کُرات",
      artist: "Coldplay",
      category: "concert",
      city: "استانبول",
      venue: "ورزشگاه المپیک آتاتورک",
      address: "استانبول، باشاک‌شهیر، بلوار المپیک",
      startsAt: "2027-05-14T20:00:00+03:00",
      featured: true,
      description:
        "یک شب پر از نور، رنگ و هم‌خوانی هزاران نفر. دستبندهای نورانی ورزشگاه را به کهکشانی زنده تبدیل می‌کنند و گروه کلدپلی محبوب‌ترین قطعه‌هایش را اجرا می‌کند.",
    },
    [
      ["جایگاه عمومی", "ورود به سکوهای طبقه دوم", 4_800_000, 400, 312],
      ["زمین کنار صحنه", "ایستاده، نزدیک صحنه، دستبند نورانی", 8_900_000, 200, 171],
      ["VIP", "ورود زودهنگام، لانژ اختصاصی و پک هواداری", 18_500_000, 40, 33],
    ],
  ),
  event(
    "shajarian-night",
    "shajarian",
    {
      title: "شب آواز ایرانی با همایون شجریان",
      artist: "همایون شجریان",
      category: "classical",
      city: "تهران",
      venue: "تالار وزارت کشور",
      address: "تهران، میدان فاطمی",
      startsAt: "2027-02-04T20:30:00+03:30",
      featured: true,
      description:
        "اجرایی از تصنیف‌های ماندگار و ساخته‌های تازه با همراهی ارکستر سازهای ایرانی. شبی آرام و پرشور برای دوستداران موسیقی اصیل.",
    },
    [
      ["بالکن", "دید کامل به صحنه", 950_000, 300, 214],
      ["همکف", "ردیف‌های میانی سالن", 1_650_000, 250, 188],
      ["ردیف ویژه", "سه ردیف اول و بروشور امضاشده", 2_900_000, 60, 52],
    ],
  ),
  event(
    "zimmer-live",
    "zimmer",
    {
      title: "هانس زیمر؛ موسیقی فیلم زنده",
      artist: "Hans Zimmer Live",
      category: "classical",
      city: "دبی",
      venue: "کوکاکولا آرنا",
      address: "دبی، سیتی واک",
      startsAt: "2027-03-26T20:00:00+04:00",
      featured: true,
      description:
        "از «میان‌ستاره‌ای» تا «تلماسه»؛ ارکستر کامل، گروه کر و نورپردازی سینمایی، موسیقی فیلم‌های ماندگار را زنده اجرا می‌کنند.",
    },
    [
      ["استاندارد", "صندلی شماره‌دار", 6_200_000, 350, 190],
      ["پلاتین", "ردیف‌های جلو و نوشیدنی خوش‌آمد", 12_400_000, 120, 96],
    ],
  ),
  event(
    "imagine-dragons",
    "dragons",
    {
      title: "ایمجین دراگونز؛ تور جهانی",
      artist: "Imagine Dragons",
      category: "concert",
      city: "ایروان",
      venue: "ورزشگاه هرازدان",
      address: "ایروان، خیابان آتنس",
      startsAt: "2027-06-19T21:00:00+04:00",
      featured: true,
      description: "کوبه‌های سنگین، شعله‌های صحنه و انرژی‌ای که تا آخرین قطعه پایین نمی‌آید.",
    },
    [
      ["سکو", "صندلی در سکوهای ورزشگاه", 3_900_000, 500, 241],
      ["زمین", "ایستاده روبه‌روی صحنه", 5_700_000, 300, 288],
    ],
  ),
  event(
    "tomorrowland",
    "tomorrowland",
    {
      title: "فستیوال تومارولند",
      artist: "Tomorrowland",
      category: "festival",
      city: "بوم، بلژیک",
      venue: "پارک د شوره",
      address: "Schommelei 1, Boom, Belgium",
      startsAt: "2027-07-16T14:00:00+02:00",
      featured: true,
      description:
        "بزرگ‌ترین جشن موسیقی الکترونیک جهان با صحنه‌های افسانه‌ای، آتش‌بازی شبانه و ده‌ها هنرمند در سه روز پیاپی.",
    },
    [
      ["بلیت یک‌روزه", "ورود به همه صحنه‌ها برای یک روز", 9_800_000, 600, 540],
      ["پاس سه‌روزه", "سه روز کامل", 22_000_000, 300, 261],
    ],
  ),
  event(
    "sheeran-mathematics",
    "sheeran",
    {
      title: "اد شیرن؛ تور ریاضیات",
      artist: "Ed Sheeran",
      category: "concert",
      city: "دوحه",
      venue: "ورزشگاه لوسیل",
      address: "قطر، شهر لوسیل",
      startsAt: "2027-04-09T19:30:00+03:00",
      featured: false,
      description: "یک گیتار، یک لوپر و یک ورزشگاه کامل. صحنه‌ی گردان ۳۶۰ درجه که از هر صندلی دیده می‌شود.",
    },
    [
      ["عمومی", "صندلی طبقه بالا", 4_100_000, 400, 150],
      ["ممتاز", "صندلی طبقه پایین", 7_300_000, 200, 88],
    ],
  ),
  event(
    "billie-eilish",
    "billie",
    {
      title: "بیلی آیلیش؛ اجرای زنده",
      artist: "Billie Eilish",
      category: "concert",
      city: "استانبول",
      venue: "فولکس‌واگن آرنا",
      address: "استانبول، ماسلاک",
      startsAt: "2027-09-03T20:00:00+03:00",
      featured: false,
      description: "صدایی نزدیک و صمیمی در کنار طراحی نور جسورانه؛ یکی از پرتقاضاترین اجراهای سال.",
    },
    [
      ["استاندارد", "ایستاده در سالن", 5_200_000, 300, 292],
      ["VIP", "جایگاه اختصاصی کنار صحنه", 11_900_000, 30, 30],
    ],
  ),
  event(
    "bruno-mars",
    "bruno",
    {
      title: "برونو مارس؛ شب فانک و سول",
      artist: "Bruno Mars",
      category: "concert",
      city: "دبی",
      venue: "پارک مدیا سیتی",
      address: "دبی، مدیا سیتی",
      startsAt: "2027-11-12T20:00:00+04:00",
      featured: false,
      description: "گروه برنجی، رقص هماهنگ و قطعه‌هایی که همه از حفظ‌اند.",
    },
    [
      ["عمومی", "ایستاده در محوطه", 5_900_000, 800, 205],
      ["دایره طلایی", "نزدیک‌ترین محدوده به صحنه", 10_800_000, 150, 61],
    ],
  ),
  event(
    "tehran-symphony",
    "roudaki",
    {
      title: "ارکستر سمفونیک تهران",
      artist: "ارکستر سمفونیک تهران",
      category: "classical",
      city: "تهران",
      venue: "تالار وحدت",
      address: "تهران، خیابان حافظ، خیابان استاد شهریار",
      startsAt: "2027-01-21T19:00:00+03:30",
      featured: false,
      description: "برنامه‌ای از آثار بتهوون و آهنگسازان معاصر ایرانی در تالار تاریخی وحدت.",
    },
    [
      ["بالکن", "طبقه‌های بالا", 450_000, 200, 97],
      ["همکف", "نزدیک ارکستر", 850_000, 180, 121],
    ],
  ),
  event(
    "tehran-derby",
    "azadi",
    {
      title: "شهرآورد پایتخت",
      artist: "پرسپولیس – استقلال",
      category: "sport",
      city: "تهران",
      venue: "ورزشگاه آزادی",
      address: "تهران، بزرگراه شهید لشگری، مجموعه ورزشی آزادی",
      startsAt: "2027-03-05T17:00:00+03:30",
      featured: true,
      description: "پرهیجان‌ترین مسابقه‌ی فوتبال ایران؛ سکوهای سرخ و آبی و نود دقیقه‌ی نفس‌گیر.",
    },
    [
      ["طبقه دوم", "سکوی عمومی", 250_000, 2000, 1420],
      ["طبقه اول", "نزدیک زمین", 450_000, 1000, 876],
      ["جایگاه ویژه", "صندلی مسقف و پذیرایی", 1_500_000, 120, 94],
    ],
  ),
  event(
    "tehran-jazz",
    "jazz",
    {
      title: "شب‌های جاز تهران",
      artist: "کوارتت نیمه‌شب",
      category: "concert",
      city: "تهران",
      venue: "فرهنگسرای نیاوران",
      address: "تهران، خیابان پاسداران، روبه‌روی پارک نیاوران",
      startsAt: "2027-01-08T20:00:00+03:30",
      featured: false,
      description: "ساکسوفون، پیانو و کنترباس در فضایی صمیمی؛ بداهه‌نوازی تا آخر شب.",
    },
    [["ورودی", "میز مشترک و یک نوشیدنی گرم", 620_000, 120, 74]],
  ),
  event(
    "rock-fest",
    "rock",
    {
      title: "جشنواره راک تابستانه",
      artist: "هفت گروه، یک صحنه",
      category: "festival",
      city: "کیش",
      venue: "محوطه ساحلی مرجان",
      address: "جزیره کیش، ساحل مرجان",
      startsAt: "2027-08-20T18:00:00+03:30",
      featured: false,
      description: "هفت گروه راک از غروب تا نیمه‌شب کنار دریا، همراه با غرفه‌های خوراک و صنایع دستی.",
    },
    [
      ["یک‌شبه", "ورود برای یک شب", 780_000, 900, 310],
      ["دو‌شبه", "هر دو شب جشنواره", 1_350_000, 400, 122],
    ],
  ),
  event(
    "mahan-garden-night",
    "mahan",
    {
      title: "شب موسیقی در باغ شاهزاده",
      artist: "گروه موسیقی سنتی کرمان",
      category: "classical",
      city: "کرمان",
      venue: "باغ شاهزاده ماهان",
      address: "کرمان، ماهان، باغ شاهزاده",
      startsAt: "2027-05-07T20:30:00+03:30",
      featured: true,
      description:
        "تار، کمانچه و آواز در کنار فواره‌ها و درختان کهن باغ شاهزاده ماهان؛ شبی خنک و خاطره‌انگیز در دل کویر.",
    },
    [
      ["عمومی", "نشستن در ضلع جنوبی باغ", 480_000, 144, 61],
      ["کنار حوض", "ردیف‌های روبه‌روی صحنه و پذیرایی سنتی", 890_000, 60, 37],
    ],
  ),
  event(
    "kalut-desert-fest",
    "kalut",
    {
      title: "جشنواره کویر و ستاره‌ها",
      artist: "موسیقی زیر آسمان لوت",
      category: "festival",
      city: "کرمان",
      venue: "کلوت‌های شهداد",
      address: "استان کرمان، شهداد، کلوت‌ها",
      startsAt: "2027-03-12T17:30:00+03:30",
      featured: true,
      description:
        "از تماشای غروب روی کلوت‌ها تا موسیقی زنده کنار آتش و رصد ستاره‌ها در تاریک‌ترین آسمان ایران.",
    },
    [
      ["ورودی", "موسیقی زنده و رصد", 650_000, 180, 52],
      ["پکیج اقامت", "چادر، شام و صبحانه کویری", 2_200_000, 48, 29],
    ],
  ),
  event(
    "ganjali-heritage",
    "ganjali",
    {
      title: "کنسرت نواهای کرمان",
      artist: "ارکستر نواحی ایران",
      category: "concert",
      city: "کرمان",
      venue: "میدان گنجعلی‌خان",
      address: "کرمان، بازار بزرگ، مجموعه گنجعلی‌خان",
      startsAt: "2027-04-02T19:00:00+03:30",
      featured: false,
      description: "اجرای زنده‌ی موسیقی نواحی در میدان تاریخی گنجعلی‌خان با معماری صفوی در پس‌زمینه.",
    },
    [
      ["عمومی", "صندلی در میدان", 320_000, 240, 118],
      ["ویژه", "ردیف‌های اول", 590_000, 48, 31],
    ],
  ),
  event(
    "kerman-naghali",
    "ganjaliFountain",
    {
      title: "شب نقالی و شاهنامه‌خوانی",
      artist: "گروه نمایش گنجعلی‌خان",
      category: "theatre",
      city: "کرمان",
      venue: "حیاط مجموعه گنجعلی‌خان",
      address: "کرمان، بازار بزرگ، مجموعه گنجعلی‌خان",
      startsAt: "2027-02-11T18:00:00+03:30",
      featured: false,
      description: "داستان‌های شاهنامه با صدای نقالان، پرده‌خوانی و موسیقی زورخانه‌ای.",
    },
    [["عمومی", "یک صندلی و چای کرمانی", 210_000, 96, 40]],
  ),
  event(
    "tech-summit",
    "milad",
    {
      title: "همایش آینده‌ی فناوری",
      artist: "۲۵ سخنران برگزیده",
      category: "conference",
      city: "تهران",
      venue: "مرکز همایش‌های برج میلاد",
      address: "تهران، بزرگراه همت، برج میلاد",
      startsAt: "2027-02-18T09:00:00+03:30",
      featured: false,
      description: "یک روز کامل درباره‌ی هوش مصنوعی، استارتاپ‌ها و طراحی محصول، با کارگاه‌های عملی و فرصت شبکه‌سازی.",
    },
    [
      ["دانشجویی", "با ارائه کارت دانشجویی", 290_000, 200, 143],
      ["حرفه‌ای", "همه سالن‌ها، ناهار و گواهی حضور", 1_100_000, 300, 167],
    ],
  ),
  event(
    "street-theatre",
    "theatre",
    {
      title: "جشنواره نمایش‌های آیینی",
      artist: "گروه‌های تئاتر میدانی",
      category: "theatre",
      city: "شیراز",
      venue: "باغ جهان‌نما",
      address: "شیراز، بلوار حافظ",
      startsAt: "2027-04-22T18:30:00+03:30",
      featured: false,
      description: "نمایش‌های بی‌صحنه در دل باغ؛ تماشاگر و بازیگر در یک دایره.",
    },
    [["عمومی", "نشستن آزاد دور میدان اجرا", 180_000, 250, 64]],
  ),
];

export interface StoredUser extends User {
  password: string;
}

const created = "2026-10-02T09:00:00.000Z";

export const SEED_USERS: StoredUser[] = [
  { id: "u-admin", fullName: "مدیر ایونتورا", email: DEMO_ADMIN.email, password: DEMO_ADMIN.password, phone: "09120000001", city: "تهران", role: "admin", blocked: false, createdAt: created },
  { id: "u-demo", fullName: "سارا محمدی", email: DEMO_USER.email, password: DEMO_USER.password, phone: "09123456789", city: "تهران", role: "user", blocked: false, createdAt: created },
  { id: "u-ali", fullName: "علی کریمی", email: "ali@example.com", password: "Sample@1234", phone: "09351112233", city: "اصفهان", role: "user", blocked: false, createdAt: "2026-10-19T12:00:00.000Z" },
  { id: "u-mina", fullName: "مینا احمدی", email: "mina@example.com", password: "Sample@1234", phone: "09197778899", city: "شیراز", role: "user", blocked: false, createdAt: "2026-11-07T15:30:00.000Z" },
];

function paidBooking(
  n: number,
  user: StoredUser,
  eventId: string,
  tierIndex: number,
  quantity: number,
  createdAt: string,
): { booking: Booking; tickets: Ticket[] } {
  const e = SEED_EVENTS.find((x) => x.id === eventId)!;
  const tier = e.tiers[tierIndex];
  const seats = tier.taken.slice(10, 10 + quantity);
  const subtotal = tier.price * quantity;
  const fee = Math.round(subtotal * 0.05);
  const booking: Booking = {
    id: `b-seed-${n}`,
    code: `ORD-SEED-000${n}`,
    userId: user.id,
    eventId,
    eventTitle: e.title,
    buyerName: user.fullName,
    buyerEmail: user.email,
    buyerPhone: user.phone,
    lines: [{ tierId: tier.id, tierName: tier.name, unitPrice: tier.price, quantity, seats }],
    subtotal,
    fee,
    total: subtotal + fee,
    status: "paid",
    paymentRef: `SIM-73000${n}`,
    createdAt,
  };
  const tickets = seats.map((n_, i): Ticket => ({
    id: `t-seed-${n}-${i}`,
    code: `EVT-SEED-${n}${i}7K`,
    bookingId: booking.id,
    userId: user.id,
    eventId,
    eventTitle: e.title,
    artist: e.artist,
    holderName: user.fullName,
    venue: e.venue,
    city: e.city,
    startsAt: e.startsAt,
    image: e.image,
    tierName: tier.name,
    gate: 4 + n,
    ...seatPosition(n_),
    status: "valid",
  }));
  return { booking, tickets };
}

const sales = [
  paidBooking(1, SEED_USERS[1], "shajarian-night", 1, 2, "2026-11-12T10:15:00.000Z"),
  paidBooking(2, SEED_USERS[1], "coldplay-spheres", 1, 1, "2026-11-28T18:40:00.000Z"),
  paidBooking(3, SEED_USERS[2], "tehran-derby", 2, 3, "2026-12-01T08:05:00.000Z"),
  paidBooking(4, SEED_USERS[3], "zimmer-live", 0, 2, "2026-12-06T20:22:00.000Z"),
];

export const SEED_BOOKINGS = sales.map((s) => s.booking);
export const SEED_TICKETS = sales.flatMap((s) => s.tickets);

const review = (n: number, eventId: string, userId: string, userName: string, rating: number, comment: string): Review => ({
  id: `r-seed-${n}`,
  eventId,
  userId,
  userName,
  rating,
  comment,
  status: "visible",
  createdAt: `2026-11-${String(10 + n).padStart(2, "0")}T12:00:00.000Z`,
});

export const SEED_REVIEWS: Review[] = [
  review(1, "shajarian-night", "u-ali", "علی کریمی", 5, "صدای فوق‌العاده و نظم سالن عالی بود. خرید بلیت هم خیلی راحت انجام شد."),
  review(2, "shajarian-night", "u-mina", "مینا احمدی", 4, "اجرا بی‌نظیر بود، فقط ورودی کمی شلوغ شد."),
  review(3, "coldplay-spheres", "u-mina", "مینا احمدی", 5, "دستبندهای نورانی لحظه‌ای ساختند که هیچ‌وقت فراموش نمی‌کنم."),
  review(4, "coldplay-spheres", "u-ali", "علی کریمی", 5, "بلیت دیجیتال با QR بدون هیچ معطلی اسکن شد."),
  review(5, "zimmer-live", "u-ali", "علی کریمی", 5, "مو به تنم سیخ شد. ارزش هر ریال را داشت."),
  review(6, "tehran-derby", "u-ali", "علی کریمی", 4, "جو ورزشگاه عالی بود."),
  review(7, "imagine-dragons", "u-mina", "مینا احمدی", 4, "پرانرژی و حرفه‌ای."),
  review(8, "tomorrowland", "u-ali", "علی کریمی", 5, "تجربه‌ای که باید یک بار در زندگی داشت."),
];

export const SEED_SURVEYS: Survey[] = [
  { id: "s-1", userId: "u-demo", bookingId: "b-seed-1", satisfaction: 5, ease: 5, recommend: 10, comment: "خیلی روان بود.", createdAt: "2026-11-12T10:20:00.000Z" },
  { id: "s-2", userId: "u-ali", bookingId: "b-seed-3", satisfaction: 4, ease: 5, recommend: 9, comment: "", createdAt: "2026-12-01T08:09:00.000Z" },
  { id: "s-3", userId: "u-mina", bookingId: "b-seed-4", satisfaction: 4, ease: 3, recommend: 7, comment: "انتخاب صندلی روی نقشه اضافه شود.", createdAt: "2026-12-06T20:30:00.000Z" },
];
