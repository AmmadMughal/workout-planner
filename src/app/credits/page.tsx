import { PHOTO_CREDITS } from '@/data/exercisePhotos';
import { Card, PageTitle } from '@/components/ui';

export default function CreditsPage() {
  return (
    <div>
      <PageTitle title="Photo credits" sub="Genuine photographs used in Workout Planner, with their sources and licences." />
      <Card>
        <p className="mb-4 text-sm leading-6">
          Exercise and section photographs are real camera photographs, not AI-generated images.
          Pexels does not require attribution, but photographers are credited here as good practice.
          The CDC image is credited to its photographer and source. Animated exercise GIFs and 3D
          demos are generated from this app&apos;s own 3D viewer.
        </p>
        <ul className="divide-y divide-[#CBDAD2]">
          {PHOTO_CREDITS.map((photo) => (
            <li key={photo.localPath} className="py-3 text-sm leading-6">
              <p className="font-bold">{photo.slugOrSection.replaceAll('-', ' ')}</p>
              <p>
                {photo.photographer} via{' '}
                <a className="underline" href={photo.sourcePage} target="_blank" rel="noopener noreferrer">
                  {photo.source}
                </a>{' '}
                ·{' '}
                <a className="underline" href={photo.licenceUrl} target="_blank" rel="noopener noreferrer">
                  {photo.licence}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
