import {
  IconMoodSmile,
  IconMoodHappy,
  IconMoodHeart,
  IconMoodSad,
  IconUser,
  IconUsers,
  IconBabyCarriage,
  IconPray,
  IconOm,
  IconPeace,
  IconHeartbeat,
  IconHeart,
  IconBrain,
  IconPill,
  IconVaccine,
  IconDental,
  IconEye,
  IconEar,
  IconLungs,
  IconBed,
  IconZzz,
  IconBath,
  IconDroplet,
  IconStretching,
  IconYoga,
  IconSmokingNo,
  IconGlassFull,
  IconCup,
  IconCoffee,
  IconBrandMcdonalds,
  IconApple,
  IconCarrot,
  IconSalad,
  IconMeat,
  IconFish,
  IconEgg,
  IconBread,
  IconCookie,
  IconCandy,
  IconCandyOff,
  IconCake,
  IconIceCream,
  IconPizza,
  IconBottle,
  IconBeer,
  IconGlassOff,
  IconMilkshake,
  IconSalt,
  IconRun,
  IconWalk,
  IconSwimming,
  IconBike,
  IconBarbell,
  IconBallBasketball,
  IconBallFootball,
  IconBallTennis,
  IconTrophy,
  IconMedal,
  IconTarget,
  IconMusic,
  IconGuitarPick,
  IconMicrophone,
  IconHeadphones,
  IconPalette,
  IconBrush,
  IconCamera,
  IconPhoto,
  IconMovie,
  IconDeviceGamepad2,
  IconTent,
  IconCampfire,
  IconLeaf,
  IconPlant,
  IconPlant2,
  IconSeedling,
  IconTree,
  IconTrees,
  IconFlower,
  IconSun,
  IconMoon,
  IconCloud,
  IconCloudRain,
  IconSnowflake,
  IconFlame,
  IconMountain,
  IconWaveSine,
  IconPaw,
  IconDog,
  IconCat,
  IconFeather,
  IconPlanet,
  IconBook,
  IconBook2,
  IconNotebook,
  IconPencil,
  IconWriting,
  IconSchool,
  IconCertificate,
  IconLanguage,
  IconBulb,
  IconCode,
  IconTerminal2,
  IconDeviceLaptop,
  IconDeviceMobile,
  IconDeviceMobileOff,
  IconBriefcase,
  IconMail,
  IconMessages,
  IconPhone,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandTiktok,
  IconHome,
  IconSofa,
  IconWash,
  IconTools,
  IconHammer,
  IconTrash,
  IconRecycle,
  IconBuilding,
  IconBuildingStore,
  IconBuildingChurch,
  IconBuildingMosque,
  IconCandle,
  IconCar,
  IconBus,
  IconPlane,
  IconWorld,
  IconCompass,
  IconMapPin,
  IconCoin,
  IconCash,
  IconPigMoney,
  IconWallet,
  IconShoppingCart,
  IconGift,
  IconClock,
  IconAlarm,
  IconCalendar,
  IconCalendarCheck,
  IconHourglass,
  IconRepeat,
  IconInfinity,
  IconCheck,
  IconCircleCheck,
  IconChecklist,
  IconFlag,
  IconStar,
  IconSparkles,
  IconBolt,
  IconRocket,
  IconShield,
  IconTrendingUp,
  IconChartLine,
  IconAnchor,
  IconBan,
  IconDeviceTv,
  IconChefHat,
  IconToolsKitchen2,
  type Icon,
} from "@tabler/icons-react";
import { ICON_PREFIX, isImageIcon } from "./values";
import { brandIcons } from "./brands";

/** Curated vectors; bundled brand PNGs complete the allowlist in values.ts. */
export const tablerIcons: Readonly<Record<string, Icon>> = {
  "mood-smile": IconMoodSmile,
  "mood-happy": IconMoodHappy,
  "mood-heart": IconMoodHeart,
  "mood-sad": IconMoodSad,
  user: IconUser,
  users: IconUsers,
  "baby-carriage": IconBabyCarriage,
  pray: IconPray,
  om: IconOm,
  peace: IconPeace,
  heartbeat: IconHeartbeat,
  heart: IconHeart,
  brain: IconBrain,
  pill: IconPill,
  vaccine: IconVaccine,
  dental: IconDental,
  toothbrush: IconToothbrush,
  eye: IconEye,
  ear: IconEar,
  lungs: IconLungs,
  bed: IconBed,
  zzz: IconZzz,
  bath: IconBath,
  droplet: IconDroplet,
  stretching: IconStretching,
  yoga: IconYoga,
  "smoking-no": IconSmokingNo,
  "glass-full": IconGlassFull,
  cup: IconCup,
  coffee: IconCoffee,
  apple: IconApple,
  carrot: IconCarrot,
  salad: IconSalad,
  meat: IconMeat,
  fish: IconFish,
  egg: IconEgg,
  bread: IconBread,
  cookie: IconCookie,
  candy: IconCandy,
  "candy-off": IconCandyOff,
  cake: IconCake,
  "ice-cream": IconIceCream,
  pizza: IconPizza,
  "chef-hat": IconChefHat,
  "tools-kitchen-2": IconToolsKitchen2,
  "brand-mcdonalds": IconBrandMcdonalds,
  "brand-taco-bell": IconBrandTacoBell,
  bottle: IconBottle,
  beer: IconBeer,
  "glass-off": IconGlassOff,
  milkshake: IconMilkshake,
  salt: IconSalt,
  run: IconRun,
  walk: IconWalk,
  swimming: IconSwimming,
  bike: IconBike,
  barbell: IconBarbell,
  "ball-basketball": IconBallBasketball,
  "ball-football": IconBallFootball,
  "ball-tennis": IconBallTennis,
  trophy: IconTrophy,
  medal: IconMedal,
  target: IconTarget,
  music: IconMusic,
  "guitar-pick": IconGuitarPick,
  microphone: IconMicrophone,
  headphones: IconHeadphones,
  palette: IconPalette,
  brush: IconBrush,
  camera: IconCamera,
  photo: IconPhoto,
  movie: IconMovie,
  "device-gamepad-2": IconDeviceGamepad2,
  "device-tv": IconDeviceTv,
  tent: IconTent,
  campfire: IconCampfire,
  leaf: IconLeaf,
  plant: IconPlant,
  "plant-2": IconPlant2,
  seedling: IconSeedling,
  tree: IconTree,
  trees: IconTrees,
  flower: IconFlower,
  sun: IconSun,
  moon: IconMoon,
  cloud: IconCloud,
  "cloud-rain": IconCloudRain,
  snowflake: IconSnowflake,
  flame: IconFlame,
  mountain: IconMountain,
  "wave-sine": IconWaveSine,
  paw: IconPaw,
  dog: IconDog,
  cat: IconCat,
  feather: IconFeather,
  planet: IconPlanet,
  book: IconBook,
  "book-2": IconBook2,
  notebook: IconNotebook,
  pencil: IconPencil,
  writing: IconWriting,
  school: IconSchool,
  certificate: IconCertificate,
  language: IconLanguage,
  bulb: IconBulb,
  code: IconCode,
  "terminal-2": IconTerminal2,
  "device-laptop": IconDeviceLaptop,
  "device-mobile": IconDeviceMobile,
  "device-mobile-off": IconDeviceMobileOff,
  briefcase: IconBriefcase,
  mail: IconMail,
  messages: IconMessages,
  phone: IconPhone,
  "brand-instagram": IconBrandInstagram,
  "brand-linkedin": IconBrandLinkedin,
  "brand-tiktok": IconBrandTiktok,
  home: IconHome,
  sofa: IconSofa,
  wash: IconWash,
  tools: IconTools,
  hammer: IconHammer,
  trash: IconTrash,
  recycle: IconRecycle,
  building: IconBuilding,
  "building-store": IconBuildingStore,
  "building-church": IconBuildingChurch,
  "building-mosque": IconBuildingMosque,
  candle: IconCandle,
  car: IconCar,
  bus: IconBus,
  plane: IconPlane,
  world: IconWorld,
  compass: IconCompass,
  "map-pin": IconMapPin,
  coin: IconCoin,
  cash: IconCash,
  "pig-money": IconPigMoney,
  wallet: IconWallet,
  "shopping-cart": IconShoppingCart,
  gift: IconGift,
  clock: IconClock,
  alarm: IconAlarm,
  calendar: IconCalendar,
  "calendar-check": IconCalendarCheck,
  hourglass: IconHourglass,
  repeat: IconRepeat,
  infinity: IconInfinity,
  check: IconCheck,
  "circle-check": IconCircleCheck,
  checklist: IconChecklist,
  flag: IconFlag,
  star: IconStar,
  sparkles: IconSparkles,
  bolt: IconBolt,
  rocket: IconRocket,
  shield: IconShield,
  "trending-up": IconTrendingUp,
  "chart-line": IconChartLine,
  anchor: IconAnchor,
  ban: IconBan,
};

function IconToothbrush({
  size = 24,
  stroke = 1.75,
  className,
  "aria-hidden": ariaHidden,
}: {
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={ariaHidden}
    >
      <path d="M 6.56 20.98 A 1.6 1.6 0 0 1 6.56 18.72 L 10.37 14.90 A 1.6 1.6 0 0 1 12.64 17.16 L 8.82 20.98 A 1.6 1.6 0 0 1 6.56 20.98 Z" />
      <path d="M 12.57 14.97 L 13.77 12.35" />
      <path d="M 13.77 12.35 L 20.13 5.99" />
      <path d="M 11.65 7.69 L 14.90 10.94" strokeWidth={1.6} />
      <path d="M 13.84 5.49 L 17.09 8.75" strokeWidth={1.6} />
      <path d="M 16.03 3.30 L 19.28 6.56" strokeWidth={1.6} />
    </svg>
  );
}

function IconBrandTacoBell({
  size = 24,
  stroke = 1.75,
  className,
  "aria-hidden": ariaHidden,
}: {
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={ariaHidden}
    >
      {/* Bell silhouette with curved clapper */}
      <path d="M12 4a1.5 1.5 0 0 1 1.5 1.5c2.8.8 4.5 3.4 4.5 6.8c0 2.5.9 4.1 2 5.2H4c1.1-1.1 2-2.7 2-5.2c0-3.4 1.7-6 4.5-6.8A1.5 1.5 0 0 1 12 4z" />
      <path d="M9.5 17.5a2.5 2.5 0 0 0 5 0" />
    </svg>
  );
}

/** Draws a shared habit/quit icon. Decorative; the item's name labels it. */
export function HabitIcon({
  value,
  size = 20,
  className,
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  if (value.startsWith(ICON_PREFIX)) {
    const name = value.slice(ICON_PREFIX.length);
    const Component = tablerIcons[name];
    const brand = Object.hasOwn(brandIcons, name)
      ? brandIcons[name]
      : undefined;
    if (!Component && brand)
      return (
        // A bundled, allowlisted brand mark; no third-party request or image proxy.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={className}
          src={brand.src}
          width={size}
          height={size}
          alt=""
          aria-hidden="true"
          style={{
            objectFit: "contain",
            backgroundColor: "var(--brand-surface)",
            borderRadius: Math.round(size / 8),
          }}
        />
      );
    return Component ? (
      <Component
        className={className}
        size={size}
        stroke={1.75}
        aria-hidden="true"
      />
    ) : null;
  }
  if (isImageIcon(value))
    return (
      // A small validated data URL, not a remote image, so next/image adds nothing.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={className}
        src={value}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        style={{ borderRadius: Math.round(size / 5), objectFit: "cover" }}
      />
    );
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ fontSize: size, lineHeight: 1 }}
    >
      {value}
    </span>
  );
}
