// Product photos for the phone models in stock. The shop can still override any
// phone's photo by uploading its own image in the admin panel.
const PHONE_IMAGES: [RegExp, string][] = [
  [/^BENCO\s+G6\b/, "/images/phones/benco-g6.webp"],
  [/^HMD\s+ASHA\s+305\b/, "/images/phones/hmd-asha-305.webp"],
  [/^HONOR\s+600\s+LITE\b/, "/images/phones/honor-600-lite.webp"],
  [/^HONOR\s+PLAY\s+20A\b/, "/images/phones/honor-play-20a.webp"],
  [/^HONOR\s+X7E\s+PLUS\b/, "/images/phones/honor-x7e-plus-5g.webp"],
  [/^HONOR\s+X7D\b/, "/images/phones/honor-x7d.webp"],
  [/^HONOR\s+X7E\b/, "/images/phones/honor-x7e.webp"],
  [/^HONOR\s+X9E\s+PRO\b/, "/images/phones/honor-x9e-pro.webp"],
  [/^HONOR\s+X9D\b/, "/images/phones/honor-x9d.webp"],
  [/^MOTO\s+G87\b/, "/images/phones/moto-g87-5g.webp"],
  [/^MOTO\s+G77\b/, "/images/phones/moto-g77.webp"],
  [/^MOTO\s+G37\b/, "/images/phones/moto-g37-5g.webp"],
  [/^MOTO\s+G17\b/, "/images/phones/moto-g17.webp"],
  [/^MOTO\s+G06\b/, "/images/phones/moto-g06.webp"],
  [/^MOTO\s+EDGE\s+70\s+FUSION\b/, "/images/phones/moto-edge-70-fusion.webp"],
  [/^NOKIA\s+105\b/, "/images/phones/nokia-105-4g.webp"],
  [/^NOKIA\s+106\b/, "/images/phones/nokia-106.webp"],
  [/^NOKIA\s+108\b/, "/images/phones/nokia-108-4g.webp"],
  [/^NOKIA\s+200\b/, "/images/phones/nokia-200-4g.webp"],
  [/^NOKIA\s+210\b/, "/images/phones/nokia-210-4g.webp"],
  [/^NOKIA\s+215\b/, "/images/phones/nokia-215-4g.webp"],
  [/^NOKIA\s+235\b/, "/images/phones/nokia-235-4g.webp"],
  [/^NOKIA\s+2660\b/, "/images/phones/nokia-2660-4g.webp"],
  [/^OPPO\s+A7\s+PRO\b/, "/images/phones/oppo-a7-pro-5g.webp"],
  [/^OPPO\s+A6C\b/, "/images/phones/oppo-a6c.webp"],
  [/^OPPO\s+A6X\s+5G\b/, "/images/phones/oppo-a6x-5g.webp"],
  [/^OPPO\s+A6X\b/, "/images/phones/oppo-a6x.webp"],
  [/^I\s*CONIC\s+17\s+PRO\s+MAX\b/, "/images/phones/i-conic-17-pro-max.webp"],
  [/^WAVE\s+7C\b/, "/images/phones/wave-7c.webp"],
  [/^POCO\s+C81\b/, "/images/phones/poco-c81.webp"],
  [/^REALME\s+C100I\b/, "/images/phones/realme-c100i.webp"],
  [/^REALME\s+C100\b/, "/images/phones/realme-c100-5g.webp"],
  [/^REDMI\s+17\s+5G\b/, "/images/phones/redmi-17-5g.webp"],
  [/^REDMI\s+17\b/, "/images/phones/redmi-17.webp"],
  [/^REDMI\s+13C\b/, "/images/phones/redmi-13c-5g.webp"],
  [/^REDMI\s+9A\b/, "/images/phones/redmi-9a.webp"],
  [/^REDMI\s+A7\s+PRO\b/, "/images/phones/redmi-a7-pro.webp"],
  [/^REDMI\s+A7\b/, "/images/phones/redmi-a7.webp"],
  [/^SAMSUNG\s+A07S\b/, "/images/phones/samsung-a07s.webp"],
  [/^SAMSUNG\s+A07\s+5G\b/, "/images/phones/samsung-a07-5g.webp"],
  [/^SAMSUNG\s+A07\b/, "/images/phones/samsung-a07.webp"],
  [/^SAMSUNG\s+A16\b/, "/images/phones/samsung-a16.webp"],
  [/^SAMSUNG\s+A17\b/, "/images/phones/samsung-a17.webp"],
  [/^SAMSUNG\s+M17\b/, "/images/phones/samsung-m17-5g.webp"],
  [/^VIVO\s+V80\s+LITE\b/, "/images/phones/vivo-v80-lite-5g.webp"],
  [/^VIVO\s+Y31S\b/, "/images/phones/vivo-y31s-5g.webp"],
  [/^VIVO\s+Y21\b/, "/images/phones/vivo-y21-5g.webp"],
  [/^VIVO\s+Y11\b/, "/images/phones/vivo-y11-5g.webp"],
  [/^VIVO\s+Y05\b/, "/images/phones/vivo-y05.webp"],
];

export function phoneImageFor(name: string): string {
  const key = (name || "").toUpperCase().replace(/\s+/g, " ").trim();
  for (const [pattern, src] of PHONE_IMAGES) {
    if (pattern.test(key)) return src;
  }
  return "";
}
