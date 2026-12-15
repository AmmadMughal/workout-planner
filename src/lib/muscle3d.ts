import type { Muscle } from '@/data/exercises';

/**
 * Original 3D "Muscles worked" renders.
 *
 * Every image is rendered from our own procedural signed-distance 3D
 * mannequin (scripts/muscle-3d-shader.glsl + scripts/render-muscle-3d.mjs):
 * a smooth-union body with muscle volumes at their anatomical 3D locations,
 * ray-marched with a perspective camera, studio lighting, ambient
 * occlusion and a soft shadow. No photograph, stock image, anatomy chart
 * or third-party model is used. Regions are approximate teaching regions,
 * not medical anatomy or a form reference.
 *
 * Mapping notes for muscles that are not simple surface patches:
 * - Core: the deep core (transversus, diaphragm, pelvic floor) is not a
 *   surface muscle, so the visible lateral trunk wall (obliques) represents
 *   it, distinct from the rectus abdominis used for Abs.
 * - Hip abductors: gluteus medius on the outer hip.
 * - Hip adductors: inner-thigh mass.
 * - Mid back: rhomboids / mid trapezius between the shoulder blades,
 *   distinct from the trapezius diamond (Upper back) and lats.
 * - Lower back: spinal erectors either side of the spine.
 */
export const MUSCLE_3D_COVERAGE: Record<Muscle, { views: ('front' | 'back')[]; volume: string }> = {
  Chest: { views: ['front'], volume: 'pectoral fan per side' },
  Lats: { views: ['back'], volume: 'wide latissimus tapering to the lower back' },
  'Upper back': { views: ['back', 'front'], volume: 'trapezius and shoulder traps' },
  'Mid back': { views: ['back'], volume: 'rhomboids / mid trapezius' },
  'Lower back': { views: ['back'], volume: 'spinal erectors' },
  'Front delts': { views: ['front'], volume: 'anterior deltoid head' },
  'Side delts': { views: ['front', 'back'], volume: 'lateral deltoid head' },
  'Rear delts': { views: ['back'], volume: 'posterior deltoid head' },
  Biceps: { views: ['front'], volume: 'front of the upper arm' },
  Triceps: { views: ['back'], volume: 'back of the upper arm' },
  Forearms: { views: ['front', 'back'], volume: 'forearm flexor/extensor mass' },
  Quads: { views: ['front'], volume: 'front thigh mass' },
  Hamstrings: { views: ['back'], volume: 'back thigh mass' },
  Glutes: { views: ['back'], volume: 'gluteus maximus' },
  Calves: { views: ['back'], volume: 'gastrocnemius over soleus' },
  Abs: { views: ['front'], volume: 'rectus abdominis' },
  Core: { views: ['front', 'back'], volume: 'obliques / lateral trunk wall (deep core is not surface-visible)' },
  'Hip abductors': { views: ['front', 'back'], volume: 'gluteus medius, outer hip' },
  'Hip adductors': { views: ['front', 'back'], volume: 'inner thigh' },
};

export function muscle3dPath(slug: string, view: 'front' | 'back'): string {
  return `/muscles-3d/${slug}-${view}.webp`;
}
