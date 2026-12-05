// Placeholder photography (hot-linked). Swap for your own files in /src/assets when ready.
const U = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMAGES = {
  menHero: U('photo-1542291026-7eec264c27ff', 1100),
  womenHero: U('photo-1543163521-1bf539c55dd2', 1100),
  menThumbs: [U('photo-1614252235316-8c857d38b5f4', 400), U('photo-1491553895911-0055eca6402d', 400), U('photo-1606107557195-0e29a4b5b4aa', 400)],
  womenThumbs: [U('photo-1515347619252-60a4bf4fff4f', 400), U('photo-1535043934128-cf0b28d52f95', 400), U('photo-1562273138-f46be4ebdf33', 400)],
  about: [U('photo-1549298916-b41d501d3772', 800), U('photo-1460353581641-37baddab0fa2', 800), U('photo-1595950653106-6c9ebd614d3a', 800)],
};

export const MEN_TYPES = ['Sneakers', 'Formal', 'Casual', 'Sports', 'Sandals'];
export const WOMEN_TYPES = ['Heels', 'Flats', 'Sneakers', 'Sandals', 'Casual', 'Sports'];
