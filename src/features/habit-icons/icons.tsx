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
  mouth: IconMouth,
  "zipper-mouth": IconZipperMouth,
  nose: IconNose,
  "nose-side": IconNoseSide,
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
  "nail-biting": IconNailBiting,
  "back-of-hand": IconBackOfHand,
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
  duolingo: IconDuolingo,
  "duolingo-logo": IconDuolingoLogo,
  "opal-logo": IconOpalLogo,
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

function OutlineIcon({
  children,
  size = 24,
  stroke = 1.75,
  className,
  "aria-hidden": ariaHidden,
}: {
  children: React.ReactNode;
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
      {children}
    </svg>
  );
}

type OutlineProps = Omit<Parameters<typeof OutlineIcon>[0], "children">;

function IconToothbrush(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      {" "}
      <path d="M 6.56 20.98 A 1.6 1.6 0 0 1 6.56 18.72 L 10.37 14.90 A 1.6 1.6 0 0 1 12.64 17.16 L 8.82 20.98 A 1.6 1.6 0 0 1 6.56 20.98 Z" />
      <path d="M 12.57 14.97 L 13.77 12.35" />
      <path d="M 13.77 12.35 L 20.13 5.99" />
      <path d="M 11.65 7.69 L 14.90 10.94" strokeWidth={1.6} />
      <path d="M 13.84 5.49 L 17.09 8.75" strokeWidth={1.6} />
      <path d="M 16.03 3.30 L 19.28 6.56" strokeWidth={1.6} />
    </OutlineIcon>
  );
}

function IconMouth(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      <path d="M 2.5 12 C 4.8 9 7 6.8 9.2 6.8 C 10.6 6.8 11.4 7.7 12 8.4 C 12.6 7.7 13.4 6.8 14.8 6.8 C 17 6.8 19.2 9 21.5 12" />
      <path d="M 2.5 12 C 5.2 15.9 8.3 18 12 18 C 15.7 18 18.8 15.9 21.5 12" />
      <path
        d="M 5.8 12 C 8.1 10.7 10.2 10.8 12 11.3 C 13.8 10.8 15.9 10.7 18.2 12"
        strokeWidth="1.5"
      />
      <path
        d="M 6.5 12.2 C 8.4 13.9 10.1 14.5 12 14.5 C 13.9 14.5 15.6 13.9 17.5 12.2"
        strokeWidth="1.4"
      />
    </OutlineIcon>
  );
}

function IconZipperMouth(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M 9 9.5 h 0.01" strokeWidth="2.2" />
      <path d="M 15 9.5 h 0.01" strokeWidth="2.2" />
      <path d="M 7.5 14.3 H 15.8" />
      <path
        d="M 9.1 13.2 V 15.4 M 11.3 13.2 V 15.4 M 13.5 13.2 V 15.4"
        strokeWidth="1.3"
      />
      <path
        d="M 15.8 14.3 L 17.2 16.5 A 0.65 0.65 0 0 1 16.65 17.5 H 15.55 A 0.65 0.65 0 0 1 15 16.5 Z"
        strokeWidth="1.3"
      />
    </OutlineIcon>
  );
}

function IconNose(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      <path d="M 9.6 3.5 C 9.3 8 8.6 11.4 6.2 14.2 C 4.5 16.2 5.4 18.8 7.8 18.9 C 9.2 18.9 10.1 18.5 10.8 19.1 C 11.5 19.7 12.5 19.7 13.2 19.1 C 13.9 18.5 14.8 18.9 16.2 18.9 C 18.6 18.8 19.5 16.2 17.8 14.2 C 15.4 11.4 14.7 8 14.4 3.5" />
      <path d="M 8 16.5 Q 9.2 15.5 10.4 16.4" strokeWidth="1.5" />
      <path d="M 13.6 16.4 Q 14.8 15.5 16 16.5" strokeWidth="1.5" />
    </OutlineIcon>
  );
}

function IconNoseSide(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      <path d="M 8.2 3.5 C 8.6 5.2 9.2 6.9 10.5 9.1 C 12.4 12.2 15.4 13.8 17 15.5 C 18.2 16.8 17.5 18.8 15.6 19.2 C 13.6 19.6 11.3 19.1 9.5 18.4 C 8.3 17.9 7.8 16.5 8.5 15.2" />
      <path d="M 11.5 17.1 C 12.1 15.9 13.5 15.8 14.4 16.8" strokeWidth="1.5" />
    </OutlineIcon>
  );
}

function IconDuolingo(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      <path d="M 4.4 9.5 C 4.2 6.2 4.9 4.2 6.2 3.9 C 7.4 3.6 8.9 5 9.9 6.3 Q 12 5.4 14.1 6.3 C 15.1 5 16.6 3.6 17.8 3.9 C 19.1 4.2 19.8 6.2 19.6 9.5 C 20.4 11.4 20.6 13.4 20.4 15 C 20 18.4 16.8 20.5 12 20.5 C 7.2 20.5 4 18.4 3.6 15 C 3.4 13.4 3.6 11.4 4.4 9.5 Z" />
      <ellipse cx="8.1" cy="11.6" rx="2.3" ry="2.8" strokeWidth="1.45" />
      <ellipse cx="15.9" cy="11.6" rx="2.3" ry="2.8" strokeWidth="1.45" />
      <circle cx="8.3" cy="11.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.7" cy="11.8" r="1" fill="currentColor" stroke="none" />
      <path
        d="M 10.6 15.3 Q 12 14.3 13.4 15.3 Q 12 17.6 10.6 15.3 Z"
        strokeWidth="1.4"
      />
    </OutlineIcon>
  );
}

function IconDuolingoLogo({
  size = 24,
  className,
  "aria-hidden": ariaHidden,
}: OutlineProps) {
  return (
    // Bundled Duolingo app icon mark; no third-party request at runtime.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/icons/duolingo.png"
      width={size}
      height={size}
      alt=""
      aria-hidden={ariaHidden}
      className={className}
      style={{ objectFit: "contain" }}
    />
  );
}

function IconOpalLogo({
  size = 24,
  className,
  "aria-hidden": ariaHidden,
}: OutlineProps) {
  return (
    // Bundled Opal screen-time app icon mark; no third-party request at runtime.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/icons/opal.png"
      width={size}
      height={size}
      alt=""
      aria-hidden={ariaHidden}
      className={className}
      style={{ objectFit: "contain" }}
    />
  );
}

function IconNailBiting(props: OutlineProps) {
  return (
    <OutlineIcon {...props}>
      {" "}
      <g transform="translate(0.5 0.8) rotate(32 12 12)">
        <path d="M 6.5 21 L 7 11.2 C 7.2 8.2 8 6.4 8.6 5.6" />
        <path d="M 17.5 21 L 17 11.2 C 16.8 8.2 16 6.4 15.4 5.6" />
        <path d="M 8.3 11.2 L 8.6 5.6 C 8.8 3.6 10.1 2.7 12 2.7 C 13.9 2.7 15.2 3.6 15.4 5.6 L 15.7 11.2 C 15.7 13.2 14.2 14.3 12 14.3 C 9.8 14.3 8.3 13.2 8.3 11.2 Z" />
        <path d="M 8.7 6.8 Q 12 5.2 15.3 6.8" strokeWidth="1.4" />
        <path d="M 9.6 17.9 H 14.4" strokeWidth="1.5" />
      </g>
    </OutlineIcon>
  );
}

function IconBackOfHand(props: OutlineProps) {
  return (
    <OutlineIcon {...props} stroke={1.5}>
      {" "}
      <path d="M 7.1 13.5 L 3.8 10.9 A 1.65 1.65 0 0 0 1.8 13.5 L 6 18 C 7.7 19.9 9.7 21.4 12.7 21.4 H 14 C 17.9 21.4 20.5 18.5 21.1 14.6 L 22.1 8.5 A 1.55 1.55 0 0 0 19.1 8 L 18 12" />
      <path d="M 18 12 L 18.5 5.1 A 1.65 1.65 0 0 0 15.2 4.8 L 14.6 11" />
      <path d="M 14.6 11 L 14.2 3.5 A 1.7 1.7 0 0 0 10.8 3.6 L 11.1 11" />
      <path d="M 11.1 11 L 9.5 4.8 A 1.65 1.65 0 0 0 6.3 5.6 L 7.8 12.5" />
      <path d="M 7.05 6.35 Q 8.05 7.4 8.95 5.9" strokeWidth="1" />
      <path d="M 11.55 4.8 Q 12.5 5.95 13.45 4.7" strokeWidth="1" />
      <path d="M 15.9 6.0 Q 16.8 7.2 17.75 6.1" strokeWidth="1" />
      <path d="M 19.75 9.15 Q 20.45 10.2 21.3 9.35" strokeWidth="1" />
      <path d="M 2.9 13.0 Q 4.1 13.25 4.05 12.05" strokeWidth="1" />
      <path
        d="M 10.9 17.8 L 10.2 15.2 M 13.2 17.8 L 13.1 15 M 15.5 17.8 L 16.2 15.3"
        strokeWidth="1.05"
      />
    </OutlineIcon>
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
