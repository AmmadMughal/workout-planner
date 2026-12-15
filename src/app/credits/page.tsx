import Link from 'next/link';
import Image from 'next/image';
import { EXERCISES, getExercise } from '@/data/exercises';
import { PHOTO_CREDITS, type PhotoCredit } from '@/data/exercisePhotos';
import { DEFENSIBLE_3D_SLUGS, VIDEO_CREDITS } from '@/data/exerciseVideos';
import { Card, PageTitle } from '@/components/ui';

const SECTION_NAMES: Record<string, string> = {
  hero: 'Home page hero',
  'gym-dumbbells': 'Gym dumbbells',
  'gym-stretch': 'Gym stretching',
  'home-band': 'Home resistance band',
  'home-workout': 'Home workout',
  'meal-healthy': 'Meal photograph',
};

/** The manifest records the full licence wording; the link only needs its name. */
function licenceLabel(licence: string): string {
  return licence.startsWith('Pexels License') ? 'Pexels License' : licence;
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="font-semibold text-[#133632] underline" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function PhotoRow({ photo }: { photo: PhotoCredit }) {
  const exercise = photo.kind === 'exercise' ? getExercise(photo.slugOrSection) : undefined;
  const title = exercise?.name ?? SECTION_NAMES[photo.slugOrSection] ?? photo.slugOrSection;
  return (
    <li id={`photo-${photo.slugOrSection}`} className="flex min-w-0 scroll-mt-4 gap-3 py-3 text-sm leading-6">
      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#e6efe9]">
        <Image src={photo.localPath} alt="" fill sizes="64px" className="object-cover" loading="lazy" />
      </span>
      <span className="min-w-0">
        <span className="block font-bold">
          {exercise ? (
            <Link href={`/exercises/${exercise.slug}`} className="underline-offset-2 hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </span>
        <span className="block text-[#172B29]/80">
          Photograph by {photo.photographer} via <ExternalLink href={photo.sourcePage}>{photo.source}</ExternalLink>
          {' · '}
          <ExternalLink href={photo.licenceUrl}>{licenceLabel(photo.licence)}</ExternalLink>
        </span>
      </span>
    </li>
  );
}

export default function CreditsPage() {
  const exercisePhotos = PHOTO_CREDITS.filter((p) => p.kind === 'exercise').sort((a, b) =>
    (getExercise(a.slugOrSection)?.name ?? a.slugOrSection).localeCompare(
      getExercise(b.slugOrSection)?.name ?? b.slugOrSection,
    ),
  );
  const sectionPhotos = PHOTO_CREDITS.filter((p) => p.kind === 'section');
  const modelNames = DEFENSIBLE_3D_SLUGS.map((slug) => getExercise(slug)?.name ?? slug).join(', ');

  return (
    <div>
      <PageTitle
        title="Video and photo credits"
        sub={`Camera video and photographs used in Workout Planner, with their sources and licences. ${VIDEO_CREDITS.length} of ${EXERCISES.length} exercises have video and ${exercisePhotos.length} have a photograph.`}
      />

      <Card className="mb-4">
        <h2 className="mb-2 text-lg font-bold">What is footage, and what is not</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#172B29]/85">
          <li>
            <strong>Video</strong> and <strong>Photograph</strong> are real camera footage, credited below.
            Clips are trimmed, muted (the audio track is removed) and served from this site, so playing one
            makes no request to the source. A clip is used only when it shows that exact exercise and
            equipment.
          </li>
          <li>
            <strong>3D animation (computer model)</strong> is drawn by this app and shown only for {modelNames},
            and only where there is no video — all three currently have video, so no 3D model is shown
            right now. It is a stylised movement diagram, not footage and not a complete form reference.
          </li>
          <li>
            <strong>Muscle diagrams</strong> and decorative illustrations are also drawn by this app. Muscle
            regions are approximate. Exercises with no accurate video or photograph get written positions
            and a diagram rather than a model of a different movement.
          </li>
          <li>
            Pexels does not require attribution, but creators are credited here as good practice. The CDC
            PHIL photograph is credited to its photographer and source. Videos via wger are by Goulart
            under CC BY-SA 4.0; they have been trimmed, muted, resized and had metadata removed, and
            those adapted clips are offered under CC BY-SA 4.0 too (the licence covers the clips, not
            the whole app).
          </li>
        </ul>
      </Card>

      <Card className="mb-4">
        <h2 className="mb-1 text-lg font-bold">Exercise videos ({VIDEO_CREDITS.length})</h2>
        <ul className="divide-y divide-[#CBDAD2]">
          {VIDEO_CREDITS.map((video) => {
            const exercise = getExercise(video.slug);
            return (
              <li key={video.slug} id={`video-${video.slug}`} className="flex min-w-0 scroll-mt-4 gap-3 py-3 text-sm leading-6">
                <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#0e2a27]">
                  <Image src={video.posterPath} alt="" fill sizes="64px" className="object-cover" loading="lazy" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">
                    <Link href={`/exercises/${video.slug}`} className="underline-offset-2 hover:underline">
                      {exercise?.name ?? video.slug}
                    </Link>
                    <span className="font-semibold text-[#172B29]/70"> · {Math.round(video.durationSeconds)}s, no audio</span>
                  </span>
                  <span className="block text-[#172B29]/80">
                    Video by {video.creator} via <ExternalLink href={video.sourcePage}>{video.source}</ExternalLink>
                    {' · '}
                    <ExternalLink href={video.licenseUrl}>{licenceLabel(video.license)}</ExternalLink>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="mb-4">
        <h2 className="mb-1 text-lg font-bold">Exercise photographs ({exercisePhotos.length})</h2>
        <ul className="divide-y divide-[#CBDAD2]">
          {exercisePhotos.map((photo) => (
            <PhotoRow key={photo.localPath} photo={photo} />
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Other photographs ({sectionPhotos.length})</h2>
        <ul className="divide-y divide-[#CBDAD2]">
          {sectionPhotos.map((photo) => (
            <PhotoRow key={photo.localPath} photo={photo} />
          ))}
        </ul>
      </Card>
    </div>
  );
}
