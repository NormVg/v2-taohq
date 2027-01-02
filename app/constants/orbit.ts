/**
 * Composition of the phone home orbit: where each product sits on the ring
 * and how its art is framed.
 *
 * latitude  height on the orbit, -1 top to 1 bottom
 * frame     frame aspect ratio (width / height)
 * soft      soften the art's edges with a radial mask
 */
export type OrbitView = 'orbit' | 'grid'

export interface OrbitSpec {
  latitude: number
  frame: number
  soft?: boolean
}

export const ORBIT_SPECS: Record<string, OrbitSpec> = {
  kraken: { latitude: 0.34, frame: 1.3 },
  hop: { latitude: -0.5, frame: 1 },
  opendraw: { latitude: 0.8, frame: 1 },
  fold: { latitude: -0.8, frame: 1, soft: true },
  'web-have-sounds': { latitude: 0.36, frame: 1 },
  farmland: { latitude: -0.3, frame: 1 },
  bottles: { latitude: -0.86, frame: 1, soft: true },
}

/** Fallback for a product added after the orbit was tuned. */
export const DEFAULT_ORBIT_SPEC: OrbitSpec = { latitude: 0, frame: 1 }
