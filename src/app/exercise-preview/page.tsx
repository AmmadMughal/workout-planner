import { redirect } from 'next/navigation';

/**
 * Retired: this orphan page showed a generic stick figure for an exercise
 * that has a photograph. The library and detail pages are the real preview,
 * with video where a clip exists.
 */
export default function ExercisePreviewPage() {
  redirect('/exercises');
}
