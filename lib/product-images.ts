// Real product photos for the other stock lines: chargers, audio, tablets, watches,
// power banks, storage, car accessories, cases, glass and more.
// The shop can still override any product's photos by uploading its own images in the admin panel.
const PRODUCT_IMAGES: [RegExp, string[]][] = [
  // Cases & covers
  [/^AIRPOD COVER|^EARPOD COVER/, ["/images/products/case-airpods.webp"]],
  [/^BC .*HONOR CHOICE T10|^BC .*\bTAB\b|^BC .*\bPAD\b|^FLIP TAB|^FLIP IPAD|^FLIP REDMI PAD|^FLIP MI PAD/, ["/images/products/case-tablet-folio.webp", "/images/products/case-clear.webp"]],
  [/^BC .*DIOMOND|^BC .*DIAMOND|^BC .*GLITTER/, ["/images/products/case-glitter.webp"]],
  [/^BC .*RING/, ["/images/products/case-ring.webp", "/images/products/case-glitter.webp"]],
  [/^BC .*STAND|^BC .*KICK/, ["/images/products/case-stand.webp", "/images/products/case-magsafe.webp"]],
  [/^BC .*LEATHER/, ["/images/products/case-leather-flip.webp", "/images/products/case-magsafe.webp"]],
  [/^BC .*MAG ?SAFE|^BC .*MAGSEF|^BC .*MACSAFE|^BC .*MAG SAFE|\bMAG\b/, ["/images/products/case-magsafe.webp", "/images/products/case-clear.webp"]],
  [/^BC .*SILICON/, ["/images/products/case-silicone.webp", "/images/products/case-clear.webp"]],
  [/^BC .*TOY/, ["/images/products/case-toy.webp"]],
  [/^BC .*PIC\b|^BC .*PICTURE|^BC .*PRINT/, ["/images/products/case-marble.webp", "/images/products/case-glitter.webp"]],
  [/^BC .*MATTE/, ["/images/products/case-matte.webp", "/images/products/case-magsafe.webp"]],
  [/^BC .*SLIM|^BC .*HARD/, ["/images/products/case-matte.webp"]],
  [/^BC .*CLEAR BELT|^BC .*CLEAR/, ["/images/products/case-clear.webp", "/images/products/case-magsafe.webp"]],
  [/^FLIP /, ["/images/products/case-leather-flip.webp"]],
  [/^BC /, ["/images/products/case-silicone.webp", "/images/products/case-clear.webp"]],

  // Tablet stands come before glass so "TAB STAND" is not read as tablet glass.
  [/^TAB STAND/, ["/images/products/phone-stand.webp"]],

  // Screen & camera protection
  [/SCREEN PROTECTOR APPLE WATCH|^GLASS WATCH/, ["/images/products/glass-watch.webp"]],
  [/^CAMERA PROT/, ["/images/products/glass-camera.webp", "/images/products/glass-fullglue.webp"]],
  [/^SPECK|^GLASS TAB|^GLASS.*\bPAD\b|^GLASS.*\bIPAD\b|^SCREEN.*\bTAB\b/, ["/images/products/glass-tablet.webp"]],
  [/PRIVACY/, ["/images/products/glass-privacy.webp", "/images/products/glass-fullglue.webp"]],
  [/MATTE/, ["/images/products/glass-matte.webp", "/images/products/glass-fullglue.webp"]],
  [/\bUV\b/, ["/images/products/glass-uv.webp", "/images/products/glass-fullglue.webp"]],
  [/^GLASS|SCREEN GURD|SCREEN GUARD|SCREEN PROTECTOR/, ["/images/products/glass-fullglue.webp"]],

  // Chargers, adaptors & cables
  [/^ADAPTOR PD 30W ANKER ZOLO/, ["/images/products/anker-zolo-30w.webp"]],
  [/^ADAPTOR PD 20W ANKER/, ["/images/products/charger-gan.webp", "/images/products/anker-zolo-30w.webp"]],
  [/^ADAPTOR PD 25W (C )?SAM/, ["/images/products/samsung-25w.webp", "/images/products/samsung-45w.webp"]],
  [/^ADAPTOR PD 45W (C )?SAM/, ["/images/products/samsung-45w.webp", "/images/products/samsung-25w.webp"]],
  [/^ADAPTOR APPLE 20W/, ["/images/products/apple-20w.webp"]],
  [/^ADAPTOR WIRELESS/, ["/images/products/wireless-pad.webp"]],
  [/^ADAPTOR/, ["/images/products/charger-gan.webp", "/images/products/anker-zolo-30w.webp"]],
  [/^CAR CHARGER.*ORAIMO|^CAR CHARGER ORAIMO/, ["/images/products/oraimo-highway15.webp", "/images/products/car-charger-dual.webp"]],
  [/^CAR CHARGER TYPE-C ANKER|^CAR CHARGER ANKER/, ["/images/products/anker-car-charger.webp"]],
  [/^CAR CHARGER/, ["/images/products/car-charger-dual.webp"]],
  [/^CABLE AUX/, ["/images/products/cable-aux.webp"]],
  [/^CABLE MULTI/, ["/images/products/cable-multi.webp"]],
  [/^CABLE MICRO/, ["/images/products/cable-micro.webp"]],
  [/^CABLE IP ORAIMO|^CABLE C TO L ORAIMO|^CABLE.*OCD-114L/, ["/images/products/oraimo-ocd-114l.webp", "/images/products/cable-c-lightning.webp"]],
  [/^CABLE APPLE C TO C|^CABLE C TO C|^0CABLE C TO C/, ["/images/products/cable-braided-cc.webp", "/images/products/apple-c-to-c.webp"]],
  [/^CABLE APPLE C TO L|^CABLE IP|^CABLE C TO L/, ["/images/products/apple-c-to-l.webp", "/images/products/cable-c-lightning.webp"]],
  [/^CABLE P\/B/, ["/images/products/cable-braided-cc.webp", "/images/products/cable-c-lightning.webp"]],
  [/^CABLE /, ["/images/products/cable-braided-cc.webp"]],
  [/^OTG /, ["/images/products/otg-adapter.webp"]],
  [/^USB-C HUB/, ["/images/products/usbc-hub.webp", "/images/products/usbc-hub-2.webp"]],

  // Power banks
  [/^P\/B ANKER A11/, ["/images/products/anker-20k.webp", "/images/products/anker-a110e.webp"]],
  [/^P\/B EARLDOM|^P\/B LYCKA|^P\/B STARFIRE 10000|^P\/B X\.CELL 10000|^P\/B 10,?000/, ["/images/products/pb-slim-10k.webp", "/images/products/anker-20k.webp"]],
  [/^P\/B HONOR 10000/, ["/images/products/honor-pb-10000.webp"]],
  [/^P\/B ORAIMO 10000 MAH WIRELESS|^P\/B ORAIMO 10000MAH OPB-7102W/, ["/images/products/oraimo-7102w.webp"]],
  [/^P\/B ORAIMO 10000MAH OPB-1103/, ["/images/products/oraimo-1103.webp", "/images/products/pb-slim-10k.webp"]],
  [/^P\/B ORAIMO 20000MAH OPB-7200Q/, ["/images/products/oraimo-7200q.webp"]],
  [/^P\/B ORAIMO 27000MAH/, ["/images/products/oraimo-7200q.webp", "/images/products/xcell-20000.webp"]],
  [/^P\/B STARFIRE W\/L/, ["/images/products/pb-magsafe.webp"]],
  [/^P\/B X\.CELL 20000|^P\/B X\.CELL 30000|^P\/B BYZ|^P\/B 20,?000|^P\/B 30000|^P\/B 50,?000/, ["/images/products/xcell-20000.webp", "/images/products/pb-slim-10k.webp"]],
  [/^P\/B /, ["/images/products/pb-slim-10k.webp", "/images/products/xcell-20000.webp"]],

  // Storage
  [/^MEMORY /, ["/images/products/sandisk-microsd.webp"]],
  [/USB OTG TYPE-C SANDISK|^USB OTG/, ["/images/products/sandisk-otg.webp"]],
  [/^HDD ENCLOSER/, ["/images/products/hdd-enclosure.webp"]],
  [/^USB HUB MULTI/, ["/images/products/usbc-hub-2.webp", "/images/products/usbc-hub.webp"]],
  [/^USB /, ["/images/products/sandisk-usb.webp", "/images/products/sandisk-otg.webp"]],

  // Car & bike accessories
  [/^BIKE HOLDER/, ["/images/products/bike-holder.webp"]],
  [/^CAR FM|^CAR BLUETOOTH/, ["/images/products/car-fm.webp", "/images/products/car-magnet.webp"]],
  [/^CAR MAGNET EARLDOM/, ["/images/products/earldom-eh183.webp", "/images/products/car-magnet.webp"]],
  [/^CAR MAGNET/, ["/images/products/car-magnet.webp", "/images/products/earldom-eh183.webp"]],
  [/^CAR HOLDER EARLDOM EH184/, ["/images/products/earldom-eh184.webp", "/images/products/car-vent-holder.webp"]],
  [/^CAR HOLDER|^CAR STAND|^CAR TABLET HOLDER/, ["/images/products/car-vent-holder.webp", "/images/products/car-magnet.webp"]],

  // Phone, tablet & microphone stands
  [/^MIC STAND/, ["/images/products/mic-stand.webp"]],
  [/^MIC /, ["/images/products/wireless-mic.webp", "/images/products/mic-stand.webp"]],
  [/^MOBILE STAND/, ["/images/products/phone-stand.webp"]],
  [/^RING HOLDER/, ["/images/products/ring-holder.webp"]],
  // Electronics & gadgets
  [/KEY ?BORD|KEYBOARD/, ["/images/products/keyboard-generic.webp"]],
  [/^MOUSE/, ["/images/products/mouse-generic.webp"]],
  [/HDMI/, ["/images/products/usbc-hub.webp", "/images/products/usbc-hub-2.webp"]],
  [/SMART PEN/, ["/images/products/stylus.webp"]],
  [/WIFI CAMERA/, ["/images/products/wifi-bulb-cam.webp"]],
  [/^EXTRA$/, ["/images/products/phone-stand.webp"]],
  [/^REGISTRATION$/, ["/images/products/sim-card2.webp"]],

  // Gaming accessories
  [/FINGER/, ["/images/products/finger-sleeves.webp"]],
  [/TRIGER|TRIGGER/, ["/images/products/pubg-trigger.webp", "/images/products/finger-sleeves.webp"]],

  // SIM cards
  [/^SIM |^ESIM|RECHARGE/, ["/images/products/sim-card.webp", "/images/products/sim-card2.webp"]],

  // Network
  [/ROUTER|TPLINK|ARCHER/, ["/images/products/tplink-archer-c24.webp"]],

  // Audio & headphones
  [/JBL TUNE 110/, ["/images/products/jbl-tune-110.webp"]],
  [/SOUNDCORE R50I NC/, ["/images/products/soundcore-r50i-nc.webp", "/images/products/soundcore-r50i-nc-2.webp"]],
  [/SOUNDCORE R50I/, ["/images/products/soundcore-r50i.webp", "/images/products/soundcore-r50i-nc.webp"]],
  [/SOUNDCORE R60I NC/, ["/images/products/soundcore-r60i-nc.webp", "/images/products/soundcore-r60i-nc-2.webp"]],
  [/SOUNDCORE K20I/, ["/images/products/soundcore-k20i.webp", "/images/products/tws-generic.webp"]],
  [/HONOR EARBUDS E6I|HONOR CHOICE.*E6I/, ["/images/products/honor-e6i.webp", "/images/products/honor-e6i-b.webp"]],
  [/HONOR EARBUDS S7/, ["/images/products/honor-s7.webp", "/images/products/honor-s7-2.webp"]],
  [/HONOR X10 LITE/, ["/images/products/honor-x10-lite.webp"]],
  [/OEP-650/, ["/images/products/oraimo-oep-650.webp", "/images/products/oraimo-oep-320.webp"]],
  [/OEP-320|OEP-E21P|OEP-E40/, ["/images/products/oraimo-oep-320.webp", "/images/products/oraimo-oep-320-2.webp"]],
  [/OEB-611|OEB-311/, ["/images/products/oraimo-oeb-311.webp"]],
  [/OEB-E104D/, ["/images/products/oraimo-oep-320.webp"]],
  [/OTW ?324/, ["/images/products/oraimo-otw-324.webp", "/images/products/tws-generic.webp"]],
  [/VIVO BUDS AIR3/, ["/images/products/vivo-buds-air3.webp"]],
  [/^HS APPLE|APPLE TYPE C/, ["/images/products/apple-earpods-usbc.webp"]],
  [/U&I.*GAMER|U&I 7614|^HEADPHONE U&I GAMER/, ["/images/products/ui-gamer-hs.webp"]],
  [/^HEADPHONE U&I ZIP/, ["/images/products/gaming-headset.webp", "/images/products/ui-gamer-hs.webp"]],
  [/^BT SPEAKER|^AUDIO RECEVER/, ["/images/products/bt-speaker.webp"]],
  [/EAR CLIP|CLIP M14|SWISS METAL CLIP/, ["/images/products/clip-earbuds.webp", "/images/products/tws-generic.webp"]],
  [/^HS BT |EARBUDS|TWS/, ["/images/products/tws-generic.webp"]],
  [/^HS |HEADPHONE|HEADSET/, ["/images/products/wired-earphones.webp"]],

  // Smart watches, straps & chargers
  [/HONOR WATCH X5I|SMART WATCH HONOR X5I/, ["/images/products/honor-watch-x5i.webp", "/images/products/honor-watch-x5i-2.webp"]],
  [/WATCH HONOR X5 PLAY/, ["/images/products/honor-watch-x5-play.webp", "/images/products/honor-watch-x5-play-2.webp"]],
  [/OSW-800/, ["/images/products/oraimo-watch.webp", "/images/products/oraimo-watch-2.webp"]],
  [/MODIO ULTRA MINI/, ["/images/products/modio-ultra-mini.webp", "/images/products/watch-round.webp"]],
  [/INKAX SW-20/, ["/images/products/inkax-sw20.webp", "/images/products/watch-round.webp"]],
  [/^STRAP /, ["/images/products/watch-strap.webp"]],
  [/WATCH CHARGER/, ["/images/products/watch-charger.webp"]],
  [/SMART WATCH|^WATCH /, ["/images/products/watch-round.webp", "/images/products/inkax-sw20.webp"]],

  // Tablets
  [/HONOR CHOICE T10/, ["/images/products/honor-choice-t10.webp", "/images/products/honor-choice-t10-2.webp"]],
  [/HONOR PAD X8B/, ["/images/products/honor-pad-x8b.webp", "/images/products/honor-pad-x8b-2.webp"]],
  [/HONOR PAD X9B MAX/, ["/images/products/honor-pad-x9b-max.webp", "/images/products/honor-pad-x9b-max-2.webp"]],
  [/HONOR PAD 10/, ["/images/products/honor-pad-10.webp"]],
  [/HONOR PAD X7B/, ["/images/products/honor-pad-x7b.webp"]],
  [/HONOR PAD X7\b/, ["/images/products/honor-pad-x7.webp", "/images/products/honor-pad-x7-2.webp"]],
  [/TAB OTEETO|OTEETO TAB/, ["/images/products/oteeto-tab10.webp", "/images/products/tablet-generic.webp"]],
  [/TAB TELZEAL/, ["/images/products/tablet-generic.webp", "/images/products/tablet-kids.webp"]],
  [/TAB AIRTAB|TAB C IDEA|TAB ATOUCH|TAB HONOR PAD|HONOR PAD/, ["/images/products/tablet-generic.webp", "/images/products/tablet-kids.webp"]],

  // Repair parts & service items
  [/^BATTERY NOKIA BL-5C/, ["/images/products/nokia-bl5c.webp", "/images/products/phone-battery.webp"]],
  [/^BATTERY NOKIA/, ["/images/products/phone-battery.webp", "/images/products/nokia-bl5c.webp"]],
  [/^BATTERY SAM/, ["/images/products/phone-battery.webp"]],
  [/LAPTO/, ["/images/products/laptop-battery.webp"]],
  [/^BATTERY /, ["/images/products/phone-battery.webp", "/images/products/repair-kit.webp"]],
  [/^SERVICE$|REPAIR|DISPLAY|LCD|TOUCH|FLEX|CHARGING PORT/, ["/images/products/repair-kit.webp", "/images/products/phone-battery.webp"]],
];

export function productImagesFor(name: string): string[] {
  const key = (name || "").toUpperCase().replace(/\s+/g, " ").trim();
  for (const [pattern, srcs] of PRODUCT_IMAGES) {
    if (pattern.test(key)) return srcs;
  }
  return [];
}

export function productImageFor(name: string): string {
  return productImagesFor(name)[0] || "";
}
