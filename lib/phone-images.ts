// Product photos for the phone models in stock: front, back, side and colour views.
// The shop can still override any phone's photos by uploading its own images in the admin panel.
const PHONE_IMAGES: [RegExp, string[]][] = [
  [/^BENCO\s+G6\b/, ["/images/phones/benco-g6.webp", "/images/phones/benco-g6-2.webp", "/images/phones/benco-g6-3.webp"]],
  [/^HMD\s+ASHA\s+305\b/, ["/images/phones/hmd-asha-305.webp", "/images/phones/hmd-asha-305-2.webp", "/images/phones/hmd-asha-305-3.webp", "/images/phones/hmd-asha-305-4.webp", "/images/phones/hmd-asha-305-5.webp"]],
  [/^HONOR\s+600\s+LITE\b/, ["/images/phones/honor-600-lite.webp", "/images/phones/honor-600-lite-2.webp", "/images/phones/honor-600-lite-3.webp", "/images/phones/honor-600-lite-4.webp", "/images/phones/honor-600-lite-5.webp"]],
  [/^HONOR\s+PLAY\s+20A\b/, ["/images/phones/honor-play-20a.webp", "/images/phones/honor-play-20a-2.webp", "/images/phones/honor-play-20a-3.webp", "/images/phones/honor-play-20a-4.webp", "/images/phones/honor-play-20a-5.webp", "/images/phones/honor-play-20a-6.webp"]],
  [/^HONOR\s+X7E\s+PLUS\b/, ["/images/phones/honor-x7e-plus-5g.webp", "/images/phones/honor-x7e-plus-5g-2.webp", "/images/phones/honor-x7e-plus-5g-3.webp", "/images/phones/honor-x7e-plus-5g-4.webp", "/images/phones/honor-x7e-plus-5g-5.webp"]],
  [/^HONOR\s+X7D\b/, ["/images/phones/honor-x7d.webp", "/images/phones/honor-x7d-2.webp", "/images/phones/honor-x7d-3.webp", "/images/phones/honor-x7d-4.webp", "/images/phones/honor-x7d-5.webp", "/images/phones/honor-x7d-6.webp"]],
  [/^HONOR\s+X7E\b/, ["/images/phones/honor-x7e.webp", "/images/phones/honor-x7e-2.webp", "/images/phones/honor-x7e-3.webp", "/images/phones/honor-x7e-4.webp", "/images/phones/honor-x7e-5.webp", "/images/phones/honor-x7e-6.webp"]],
  [/^HONOR\s+X9E\s+PRO\b/, ["/images/phones/honor-x9e-pro.webp", "/images/phones/honor-x9e-pro-2.webp", "/images/phones/honor-x9e-pro-3.webp", "/images/phones/honor-x9e-pro-4.webp", "/images/phones/honor-x9e-pro-5.webp", "/images/phones/honor-x9e-pro-6.webp"]],
  [/^HONOR\s+X9D\b/, ["/images/phones/honor-x9d.webp", "/images/phones/honor-x9d-2.webp", "/images/phones/honor-x9d-3.webp", "/images/phones/honor-x9d-4.webp", "/images/phones/honor-x9d-5.webp", "/images/phones/honor-x9d-6.webp"]],
  [/^MOTO\s+G87\b/, ["/images/phones/moto-g87-5g.webp", "/images/phones/moto-g87-5g-2.webp", "/images/phones/moto-g87-5g-3.webp", "/images/phones/moto-g87-5g-4.webp", "/images/phones/moto-g87-5g-5.webp"]],
  [/^MOTO\s+G77\b/, ["/images/phones/moto-g77.webp", "/images/phones/moto-g77-2.webp", "/images/phones/moto-g77-3.webp", "/images/phones/moto-g77-4.webp", "/images/phones/moto-g77-5.webp"]],
  [/^MOTO\s+G37\b/, ["/images/phones/moto-g37-5g.webp", "/images/phones/moto-g37-5g-2.webp", "/images/phones/moto-g37-5g-3.webp", "/images/phones/moto-g37-5g-4.webp", "/images/phones/moto-g37-5g-5.webp", "/images/phones/moto-g37-5g-6.webp"]],
  [/^MOTO\s+G17\b/, ["/images/phones/moto-g17.webp", "/images/phones/moto-g17-2.webp", "/images/phones/moto-g17-3.webp", "/images/phones/moto-g17-4.webp", "/images/phones/moto-g17-5.webp", "/images/phones/moto-g17-6.webp"]],
  [/^MOTO\s+G06\b/, ["/images/phones/moto-g06.webp", "/images/phones/moto-g06-2.webp", "/images/phones/moto-g06-3.webp", "/images/phones/moto-g06-4.webp", "/images/phones/moto-g06-5.webp", "/images/phones/moto-g06-6.webp"]],
  [/^MOTO\s+EDGE\s+70\s+FUSION\b/, ["/images/phones/moto-edge-70-fusion.webp", "/images/phones/moto-edge-70-fusion-2.webp", "/images/phones/moto-edge-70-fusion-3.webp", "/images/phones/moto-edge-70-fusion-4.webp", "/images/phones/moto-edge-70-fusion-5.webp", "/images/phones/moto-edge-70-fusion-6.webp"]],
  [/^NOKIA\s+105\b/, ["/images/phones/nokia-105-4g.webp", "/images/phones/nokia-105-4g-2.webp", "/images/phones/nokia-105-4g-3.webp", "/images/phones/nokia-105-4g-4.webp", "/images/phones/nokia-105-4g-5.webp", "/images/phones/nokia-105-4g-6.webp"]],
  [/^NOKIA\s+106\b/, ["/images/phones/nokia-106.webp", "/images/phones/nokia-106-2.webp", "/images/phones/nokia-106-3.webp", "/images/phones/nokia-106-4.webp", "/images/phones/nokia-106-5.webp"]],
  [/^NOKIA\s+108\b/, ["/images/phones/nokia-108-4g.webp", "/images/phones/nokia-108-4g-2.webp", "/images/phones/nokia-108-4g-3.webp", "/images/phones/nokia-108-4g-4.webp", "/images/phones/nokia-108-4g-5.webp", "/images/phones/nokia-108-4g-6.webp"]],
  [/^NOKIA\s+200\b/, ["/images/phones/nokia-200-4g.webp", "/images/phones/nokia-200-4g-2.webp", "/images/phones/nokia-200-4g-3.webp", "/images/phones/nokia-200-4g-4.webp", "/images/phones/nokia-200-4g-5.webp"]],
  [/^NOKIA\s+210\b/, ["/images/phones/nokia-210-4g.webp", "/images/phones/nokia-210-4g-2.webp", "/images/phones/nokia-210-4g-3.webp", "/images/phones/nokia-210-4g-4.webp", "/images/phones/nokia-210-4g-5.webp", "/images/phones/nokia-210-4g-6.webp"]],
  [/^NOKIA\s+215\b/, ["/images/phones/nokia-215-4g.webp", "/images/phones/nokia-215-4g-2.webp", "/images/phones/nokia-215-4g-3.webp", "/images/phones/nokia-215-4g-4.webp", "/images/phones/nokia-215-4g-5.webp", "/images/phones/nokia-215-4g-6.webp"]],
  [/^NOKIA\s+235\b/, ["/images/phones/nokia-235-4g.webp", "/images/phones/nokia-235-4g-2.webp", "/images/phones/nokia-235-4g-3.webp", "/images/phones/nokia-235-4g-4.webp", "/images/phones/nokia-235-4g-5.webp", "/images/phones/nokia-235-4g-6.webp"]],
  [/^NOKIA\s+2660\b/, ["/images/phones/nokia-2660-4g.webp", "/images/phones/nokia-2660-4g-2.webp", "/images/phones/nokia-2660-4g-3.webp", "/images/phones/nokia-2660-4g-4.webp", "/images/phones/nokia-2660-4g-5.webp", "/images/phones/nokia-2660-4g-6.webp", "/images/phones/nokia-2660-4g-7.webp"]],
  [/^OPPO\s+A7\s+PRO\b/, ["/images/phones/oppo-a7-pro-5g.webp", "/images/phones/oppo-a7-pro-5g-2.webp", "/images/phones/oppo-a7-pro-5g-3.webp", "/images/phones/oppo-a7-pro-5g-4.webp", "/images/phones/oppo-a7-pro-5g-5.webp"]],
  [/^OPPO\s+A6C\b/, ["/images/phones/oppo-a6c.webp", "/images/phones/oppo-a6c-2.webp", "/images/phones/oppo-a6c-3.webp", "/images/phones/oppo-a6c-4.webp"]],
  [/^OPPO\s+A6X\s+5G\b/, ["/images/phones/oppo-a6x-5g.webp", "/images/phones/oppo-a6x-5g-2.webp", "/images/phones/oppo-a6x-5g-3.webp", "/images/phones/oppo-a6x-5g-4.webp", "/images/phones/oppo-a6x-5g-5.webp"]],
  [/^OPPO\s+A6X\b/, ["/images/phones/oppo-a6x.webp", "/images/phones/oppo-a6x-2.webp", "/images/phones/oppo-a6x-3.webp", "/images/phones/oppo-a6x-4.webp"]],
  [/^I\s*CONIC\s+17\s+PRO\s+MAX\b/, ["/images/phones/i-conic-17-pro-max.webp", "/images/phones/i-conic-17-pro-max-2.webp", "/images/phones/i-conic-17-pro-max-3.webp", "/images/phones/i-conic-17-pro-max-4.webp", "/images/phones/i-conic-17-pro-max-5.webp"]],
  [/^WAVE\s+7C\b/, ["/images/phones/wave-7c.webp", "/images/phones/wave-7c-2.webp", "/images/phones/wave-7c-3.webp", "/images/phones/wave-7c-4.webp"]],
  [/^POCO\s+C81\b/, ["/images/phones/poco-c81.webp", "/images/phones/poco-c81-2.webp", "/images/phones/poco-c81-3.webp", "/images/phones/poco-c81-4.webp", "/images/phones/poco-c81-5.webp", "/images/phones/poco-c81-6.webp"]],
  [/^REALME\s+C100I\b/, ["/images/phones/realme-c100i.webp", "/images/phones/realme-c100i-2.webp", "/images/phones/realme-c100i-3.webp", "/images/phones/realme-c100i-4.webp", "/images/phones/realme-c100i-5.webp", "/images/phones/realme-c100i-6.webp"]],
  [/^REALME\s+C100\b/, ["/images/phones/realme-c100-5g.webp", "/images/phones/realme-c100-5g-2.webp", "/images/phones/realme-c100-5g-3.webp", "/images/phones/realme-c100-5g-4.webp", "/images/phones/realme-c100-5g-5.webp", "/images/phones/realme-c100-5g-6.webp"]],
  [/^REDMI\s+17\s+5G\b/, ["/images/phones/redmi-17-5g.webp", "/images/phones/redmi-17-5g-2.webp", "/images/phones/redmi-17-5g-3.webp", "/images/phones/redmi-17-5g-4.webp", "/images/phones/redmi-17-5g-5.webp", "/images/phones/redmi-17-5g-6.webp"]],
  [/^REDMI\s+17\b/, ["/images/phones/redmi-17.webp", "/images/phones/redmi-17-2.webp", "/images/phones/redmi-17-3.webp", "/images/phones/redmi-17-4.webp", "/images/phones/redmi-17-5.webp", "/images/phones/redmi-17-6.webp"]],
  [/^REDMI\s+13C\b/, ["/images/phones/redmi-13c-5g.webp", "/images/phones/redmi-13c-5g-2.webp", "/images/phones/redmi-13c-5g-3.webp", "/images/phones/redmi-13c-5g-4.webp"]],
  [/^REDMI\s+9A\b/, ["/images/phones/redmi-9a.webp", "/images/phones/redmi-9a-2.webp", "/images/phones/redmi-9a-3.webp", "/images/phones/redmi-9a-4.webp"]],
  [/^REDMI\s+A7\s+PRO\b/, ["/images/phones/redmi-a7-pro.webp", "/images/phones/redmi-a7-pro-2.webp", "/images/phones/redmi-a7-pro-3.webp", "/images/phones/redmi-a7-pro-4.webp", "/images/phones/redmi-a7-pro-5.webp", "/images/phones/redmi-a7-pro-6.webp"]],
  [/^REDMI\s+A7\b/, ["/images/phones/redmi-a7.webp", "/images/phones/redmi-a7-2.webp", "/images/phones/redmi-a7-3.webp", "/images/phones/redmi-a7-4.webp", "/images/phones/redmi-a7-5.webp"]],
  [/^SAMSUNG\s+A07S\b/, ["/images/phones/samsung-a07s.webp", "/images/phones/samsung-a07s-2.webp", "/images/phones/samsung-a07s-3.webp", "/images/phones/samsung-a07s-4.webp", "/images/phones/samsung-a07s-5.webp", "/images/phones/samsung-a07s-6.webp"]],
  [/^SAMSUNG\s+A07\s+5G\b/, ["/images/phones/samsung-a07-5g.webp", "/images/phones/samsung-a07-5g-2.webp", "/images/phones/samsung-a07-5g-3.webp", "/images/phones/samsung-a07-5g-4.webp", "/images/phones/samsung-a07-5g-5.webp", "/images/phones/samsung-a07-5g-6.webp"]],
  [/^SAMSUNG\s+A07\b/, ["/images/phones/samsung-a07.webp", "/images/phones/samsung-a07-2.webp", "/images/phones/samsung-a07-3.webp", "/images/phones/samsung-a07-4.webp", "/images/phones/samsung-a07-5.webp", "/images/phones/samsung-a07-6.webp"]],
  [/^SAMSUNG\s+A16\b/, ["/images/phones/samsung-a16.webp", "/images/phones/samsung-a16-2.webp", "/images/phones/samsung-a16-3.webp", "/images/phones/samsung-a16-4.webp", "/images/phones/samsung-a16-5.webp", "/images/phones/samsung-a16-6.webp"]],
  [/^SAMSUNG\s+A17\b/, ["/images/phones/samsung-a17.webp", "/images/phones/samsung-a17-2.webp", "/images/phones/samsung-a17-3.webp", "/images/phones/samsung-a17-4.webp", "/images/phones/samsung-a17-5.webp", "/images/phones/samsung-a17-6.webp"]],
  [/^SAMSUNG\s+M17\b/, ["/images/phones/samsung-m17-5g.webp", "/images/phones/samsung-m17-5g-2.webp", "/images/phones/samsung-m17-5g-3.webp", "/images/phones/samsung-m17-5g-4.webp", "/images/phones/samsung-m17-5g-5.webp"]],
  [/^VIVO\s+V80\s+LITE\b/, ["/images/phones/vivo-v80-lite-5g.webp", "/images/phones/vivo-v80-lite-5g-2.webp", "/images/phones/vivo-v80-lite-5g-3.webp", "/images/phones/vivo-v80-lite-5g-4.webp", "/images/phones/vivo-v80-lite-5g-5.webp"]],
  [/^VIVO\s+Y31S\b/, ["/images/phones/vivo-y31s-5g.webp", "/images/phones/vivo-y31s-5g-2.webp", "/images/phones/vivo-y31s-5g-3.webp", "/images/phones/vivo-y31s-5g-4.webp", "/images/phones/vivo-y31s-5g-5.webp"]],
  [/^VIVO\s+Y21\b/, ["/images/phones/vivo-y21-5g.webp", "/images/phones/vivo-y21-5g-2.webp", "/images/phones/vivo-y21-5g-3.webp", "/images/phones/vivo-y21-5g-4.webp", "/images/phones/vivo-y21-5g-5.webp", "/images/phones/vivo-y21-5g-6.webp"]],
  [/^VIVO\s+Y11\b/, ["/images/phones/vivo-y11-5g.webp", "/images/phones/vivo-y11-5g-2.webp", "/images/phones/vivo-y11-5g-3.webp", "/images/phones/vivo-y11-5g-4.webp", "/images/phones/vivo-y11-5g-5.webp", "/images/phones/vivo-y11-5g-6.webp"]],
  [/^VIVO\s+Y05\b/, ["/images/phones/vivo-y05.webp", "/images/phones/vivo-y05-2.webp", "/images/phones/vivo-y05-3.webp", "/images/phones/vivo-y05-4.webp", "/images/phones/vivo-y05-5.webp", "/images/phones/vivo-y05-6.webp"]],
];

export function phoneImagesFor(name: string): string[] {
  const key = (name || "").toUpperCase().replace(/\s+/g, " ").trim();
  for (const [pattern, srcs] of PHONE_IMAGES) {
    if (pattern.test(key)) return srcs;
  }
  return [];
}

export function phoneImageFor(name: string): string {
  return phoneImagesFor(name)[0] || "";
}
