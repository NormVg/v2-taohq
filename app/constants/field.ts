/**
 * Composition of the home "cabinet" on wide screens: where each product
 * specimen floats. Phones list them in order and ignore the slots.
 * Slots are assigned in product order, so the lead product (KrakenCode) always
 * takes the largest, most central slot.
 *
 * x / y   centre of the specimen, in % of the field
 * size    rendered width (CSS length)
 * depth   0..1, how strongly it follows the cursor (parallax)
 * drift   idle float cycle in seconds; each slot differs so nothing moves in sync
 * tag     which side the specimen tag hangs on
 */

export interface FieldSlot {
  x: number
  y: number
  size: string
  depth: number
  drift: number
  tag: 'left' | 'right'
}

/**
 * Order of the product list, by slug: top to bottom on phones, and the tab
 * order everywhere. Where a piece floats on wide screens comes from its slot.
 */
export const LIST_ORDER = [
  'kraken',
  'hop',
  'opendraw',
  'fold',
  'web-have-sounds',
  'farmland',
  'bottles',
] as const

export const FIELD_SLOTS: FieldSlot[] = [
  { x: 34, y: 52, size: 'clamp(240px, 27vw, 440px)', depth: 1, drift: 9, tag: 'right' },
  { x: 76, y: 27, size: 'clamp(100px, 9vw, 150px)', depth: 0.55, drift: 7, tag: 'left' },
  { x: 83, y: 71, size: 'clamp(150px, 15vw, 240px)', depth: 0.75, drift: 11, tag: 'left' },
  { x: 60, y: 80, size: 'clamp(120px, 11vw, 180px)', depth: 0.4, drift: 8, tag: 'right' },
  { x: 11, y: 26, size: 'clamp(90px, 8vw, 140px)', depth: 0.35, drift: 10, tag: 'right' },
  { x: 57, y: 28, size: 'clamp(200px, 18vw, 300px)', depth: 0.65, drift: 12, tag: 'right' },
  { x: 14, y: 68, size: 'clamp(110px, 10vw, 170px)', depth: 0.45, drift: 13, tag: 'right' },
  { x: 93, y: 45, size: 'clamp(100px, 9vw, 150px)', depth: 0.6, drift: 14, tag: 'left' },
]
