/**
 * The character's wardrobe: hats and dyes (character pass, part 2).
 *
 * A hat is a shape; a dye is a colour that can go on any of the four parts
 * (hat, scarf, cloak, sweater). The free ones are owned from the start; the
 * rest are bought at the store's Clothes tab and then worn from the wardrobe
 * in the cabin. To add one: an entry here and its name in both dictionaries
 * (wardrobe.hats / wardrobe.dyes).
 */

export const HAT_DATA = {
  /** The pointed woodland cap the character starts with. */
  pointed: { price: 0 },
  /** Knitted beanie with a pompom (the pompom takes the scarf colour). */
  beanie: { price: 90 },
  /** Wide sun hat with a ribbon (the ribbon takes the scarf colour). */
  sunhat: { price: 140, requires: 'cabin' },
  /** Ring of leaves and little flowers (the flowers take the hat colour). */
  flowercrown: { price: 180, requires: 'bloom' },
  // v0.6.0
  /** Soft beret with a little stalk on top (the stalk takes the scarf colour). */
  beret: { price: 110 },
  /** Floppy bucket hat with a band and a sprig (the band takes the scarf colour). */
  bucket: { price: 120, requires: 'cabin' },
  /** A big spotted mushroom cap. */
  mushroom: { price: 160, requires: 'cabin' },
} as const satisfies Record<string, { price: number; requires?: 'cabin' | 'bloom' }>;

export type HatId = keyof typeof HAT_DATA;
export const HAT_IDS = Object.keys(HAT_DATA) as HatId[];

export const DYE_DATA = {
  bark: { hex: '#744734', price: 0 },
  rust: { hex: '#c96444', price: 0 },
  moss: { hex: '#5c7a62', price: 0 },
  oat: { hex: '#c99a5b', price: 0 },
  cream: { hex: '#eadcc0', price: 40 },
  mustard: { hex: '#d9a531', price: 40 },
  rose: { hex: '#d98a96', price: 50 },
  sky: { hex: '#6f9ec2', price: 50 },
  lavender: { hex: '#9a86c4', price: 60 },
  plum: { hex: '#6e3f5c', price: 60 },
  pine: { hex: '#2f5a48', price: 60 },
  midnight: { hex: '#34405c', price: 70 },
  // v0.6.0
  mint: { hex: '#8cc5a6', price: 50 },
  coral: { hex: '#e07a5f', price: 50 },
  snow: { hex: '#f4f1ea', price: 60 },
  charcoal: { hex: '#3e3a38', price: 60 },
} as const satisfies Record<string, { hex: string; price: number }>;

export type DyeId = keyof typeof DYE_DATA;

/**
 * Groups of the store's Clothes tab, in chip order (labels in
 * categories.clothes). Each is its own table above (HAT_DATA, DYE_DATA); a new
 * kind of clothing gets its own table and an id here.
 */
export const CLOTHING_CATEGORIES = ['hats', 'dyes'] as const;
export type ClothingCategory = (typeof CLOTHING_CATEGORIES)[number];
export const DYE_IDS = Object.keys(DYE_DATA) as DyeId[];

export const OUTFIT_PARTS = ['hat', 'scarf', 'cloak', 'sweater'] as const;
export type OutfitPart = (typeof OUTFIT_PARTS)[number];

export interface Outfit {
  hat: HatId;
  colors: Record<OutfitPart, DyeId>;
}

export const DEFAULT_OUTFIT: Outfit = {
  hat: 'pointed',
  colors: { hat: 'bark', scarf: 'rust', cloak: 'moss', sweater: 'oat' },
};

/** Hats and dyes owned from the start. */
export const FREE_HATS: HatId[] = HAT_IDS.filter((id) => HAT_DATA[id].price === 0);
export const FREE_DYES: DyeId[] = DYE_IDS.filter((id) => DYE_DATA[id].price === 0);
