'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import type { Exercise } from '@/data/exercises';
import { demoDecisionFor, videoFor, type VideoCredit } from '@/data/exerciseVideos';
import { PHOTO_CREDITS, photoPathFor } from '@/data/exercisePhotos';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';

// Three.js stays lazy and client-only; it is only ever mounted for the three
// allowlisted slugs, and only when they have no genuine video.
const Exercise3DViewer = dynamic(
  () => import('@/components/Exercise3DViewer').then((m) => m.Exercise3DViewer),
  {
    ssr: false,
    loading: () => <div className="skeleton h-72 rounded-2xl" role="status" aria-label="Loading stylised 3D movement diagram" />,
  },
);

/** One playing exercise video per page: starting one pauses the rest. */
const playingVideos = new Set<HTMLVideoElement>();

type ConnectionInfo = { saveData?: boolean; effectiveType?: string };

/**
 * Autoplay is a detail-page courtesy, never a default: no reduced motion, no
 * data saver, no slow connection, tab visible. The caller also checks the
 * player is at least half in the viewport.
 */
function autoplayAllowed(): boolean {
  if (typeof window === 'undefined' || document.visibilityState !== 'visible') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const connection = (navigator as Navigator & { connection?: ConnectionInfo }).connection;
  if (connection?.saveData) return false;
  if (connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g') return false;
  return true;
}

const controlCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#CBDAD2] bg-white px-3 text-sm font-bold text-[#133632]';

function playVideo(
  el: HTMLVideoElement | null,
  setLoading: (v: boolean) => void,
  setPlaying: (v: boolean) => void,
) {
  if (!el) return;
  el.muted = true;
  setLoading(true);
  void el.play().catch(() => {
    // A rejected play() (interrupted load, browser policy) is not a broken
    // file: keep the poster and leave Play available.
    setLoading(false);
    setPlaying(false);
  });
}

/**
 * A genuine, muted, looping exercise clip from the credits manifest.
 *
 * The MP4 is not attached at all until playback is allowed (detail autoplay
 * conditions met) or the person presses Play, so reduced-motion and
 * data-saver visits fetch no video bytes. The frame keeps the manifest
 * aspect ratio with object-contain on a dark letterbox — feet, bar path and
 * machine are never cropped away to fit a banner, and portrait clips are
 * height-capped in normal flow so nothing can widen the page.
 */
export function ExerciseVideo({
  slug,
  name,
  variant = 'inline',
}: {
  slug: string;
  name: string;
  /** detail may autoplay in viewport; inline (logger, gallery) never does. */
  variant?: 'detail' | 'inline';
}) {
  const video: VideoCredit | null = videoFor(slug);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wantPlayRef = useRef(false);
  const userPausedRef = useRef(false);
  const [attached, setAttached] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [canFullscreen, setCanFullscreen] = useState(false);

  const requestPlay = () => {
    wantPlayRef.current = true;
    setFailed(false);
    if (attached) playVideo(videoRef.current, setLoading, setPlaying);
    else setAttached(true);
  };

  // Attach first, then play once the source is in the DOM.
  useEffect(() => {
    if (attached && wantPlayRef.current) {
      wantPlayRef.current = false;
      playVideo(videoRef.current, setLoading, setPlaying);
    }
  }, [attached]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed, attached]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability is only knowable in the browser
    setCanFullscreen(
      typeof document !== 'undefined' &&
        (document.fullscreenEnabled || 'webkitEnterFullscreen' in HTMLVideoElement.prototype),
    );
  }, []);

  // Detail autoplay: in viewport + conditions above. Pause on the way out,
  // and never fight a pause the person chose.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || variant !== 'detail') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            if (!userPausedRef.current && autoplayAllowed()) {
              wantPlayRef.current = true;
              setFailed(false);
              if (attached) playVideo(videoRef.current, setLoading, setPlaying);
              else setAttached(true);
            }
          } else {
            videoRef.current?.pause();
          }
        }
      },
      { threshold: [0, 0.5] },
    );
    observer.observe(frame);
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') videoRef.current?.pause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [variant, attached]);

  useEffect(() => {
    const el = videoRef.current;
    return () => {
      if (el) playingVideos.delete(el);
    };
  }, []);

  if (!video) return null;

  const portrait = video.height > video.width;
  const seconds = Math.round(video.durationSeconds);

  const toggle = () => {
    if (playing) {
      userPausedRef.current = true;
      videoRef.current?.pause();
    } else {
      userPausedRef.current = false;
      requestPlay();
    }
  };

  const restart = () => {
    userPausedRef.current = false;
    if (videoRef.current && attached) videoRef.current.currentTime = 0;
    requestPlay();
  };

  const retry = () => {
    setFailed(false);
    userPausedRef.current = false;
    videoRef.current?.load();
    requestPlay();
  };

  const fullscreen = () => {
    const frame = frameRef.current;
    const el = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (frame?.requestFullscreen) {
      void frame.requestFullscreen().catch(() => el?.webkitEnterFullscreen?.());
    } else {
      el?.webkitEnterFullscreen?.();
    }
  };

  return (
    <figure className="min-w-0 max-w-full">
      <div
        ref={frameRef}
        className={`relative w-full overflow-hidden rounded-2xl border border-[#CBDAD2] bg-[#0e2a27] ${
          portrait
            ? variant === 'detail'
              ? 'mx-auto max-h-[34rem] max-w-[24rem]'
              : 'mx-auto max-h-[26rem] max-w-[20rem]'
            : 'max-w-full'
        }`}
        style={{ aspectRatio: `${video.width} / ${video.height}` }}
      >
        {/* Poster under the video, so an error never leaves a black box. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- same-origin poster, sized by the frame */}
        <img
          src={video.posterPath}
          alt=""
          aria-hidden="true"
          width={video.width}
          height={video.height}
          className="absolute inset-0 h-full w-full max-w-full object-contain"
          loading={variant === 'detail' ? 'eager' : 'lazy'}
        />
        <video
          ref={videoRef}
          src={attached ? video.localPath : undefined}
          poster={video.posterPath}
          width={video.width}
          height={video.height}
          muted
          loop
          playsInline
          preload="none"
          tabIndex={-1}
          aria-label={`Video of ${name}. Muted loop, ${seconds} seconds, no audio.`}
          className="absolute inset-0 block h-full w-full max-w-full object-contain"
          style={{ height: '100%' }}
          onPlay={(e) => {
            for (const other of playingVideos) {
              if (other !== e.currentTarget) other.pause();
            }
            playingVideos.add(e.currentTarget);
            setPlaying(true);
            setLoading(false);
            setFailed(false);
          }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setLoading(true)}
          onPlaying={() => setLoading(false)}
          onError={() => {
            if (!attached) return;
            setLoading(false);
            setPlaying(false);
            setFailed(true);
          }}
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
          Video
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={toggle} aria-label={playing ? `Pause ${name} video` : `Play ${name} video`} className={controlCls}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" onClick={restart} aria-label={`Restart ${name} video`} className={controlCls}>
          ↺ Restart
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
          aria-pressed={speed === 0.5}
          aria-label={`Playback speed ${speed} times. Tap for ${speed === 1 ? 'half' : 'normal'} speed.`}
          className={controlCls}
        >
          {speed}×
        </button>
        {canFullscreen && (
          <button type="button" onClick={fullscreen} aria-label={`Show ${name} video full screen`} className={controlCls}>
            Full screen
          </button>
        )}
      </div>

      {loading && !failed && (
        <p role="status" className="mt-1.5 text-[13px] text-[#172B29]/70">
          Loading video…
        </p>
      )}
      {failed && (
        <div role="status" className="mt-1.5 flex flex-wrap items-center gap-2">
          <p className="text-sm text-[#172B29]/80">
            The video couldn&apos;t load — the still above, positions and steps still apply.
          </p>
          <button type="button" onClick={retry} className={controlCls}>
            Retry
          </button>
        </div>
      )}

      <figcaption className="mt-1.5 text-[13px] leading-5 text-[#172B29]/70">
        Video: {name}. Muted loop, {seconds} seconds, no audio. Video by {video.creator} via {video.source} ·{' '}
        <Link href={`/credits#video-${video.slug}`} className="font-semibold text-[#133632] underline">
          Credits
        </Link>
      </figcaption>
    </figure>
  );
}

/** Start and finish positions, prominent and adjacent to whatever media is shown. */
export function StartFinishCues({ exercise }: { exercise: Exercise }) {
  return (
    <dl className="mt-3 grid gap-2 sm:grid-cols-2">
      <div className="min-w-0 rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
        <dt className="text-sm font-bold text-[#133632]">Start</dt>
        <dd className="mt-0.5 text-sm text-[#172B29]/85">{exercise.startDescription}</dd>
      </div>
      <div className="min-w-0 rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
        <dt className="text-sm font-bold text-[#133632]">Finish</dt>
        <dd className="mt-0.5 text-sm text-[#172B29]/85">{exercise.endDescription}</dd>
      </div>
    </dl>
  );
}

function ExercisePhotograph({ exercise, priority = false }: { exercise: Exercise; priority?: boolean }) {
  const path = photoPathFor(exercise.slug);
  if (!path) return null;
  const credit = PHOTO_CREDITS.find((p) => p.kind === 'exercise' && p.slugOrSection === exercise.slug);
  return (
    <figure className="min-w-0 max-w-full">
      <div className="relative aspect-[4/3] w-full max-w-full overflow-hidden rounded-2xl sm:aspect-[16/10]">
        <Image
          src={path}
          alt={credit?.alt ?? `${exercise.name} photograph`}
          fill
          sizes="(max-width: 768px) 100vw, 672px"
          className="object-cover"
          priority={priority}
          loading={priority ? undefined : 'lazy'}
        />
        <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
          Photograph
        </span>
      </div>
      <figcaption className="mt-1.5 text-[13px] text-[#172B29]/70">
        Photograph{credit ? ` by ${credit.photographer} via ${credit.source}` : ''} ·{' '}
        <Link href={`/credits#photo-${exercise.slug}`} className="font-semibold text-[#133632] underline">
          Credits
        </Link>
      </figcaption>
    </figure>
  );
}

/**
 * The one primary technique visual for an exercise, by demoDecisionFor:
 * genuine video, else the allowlisted stylised 3D diagram, else no moving
 * demo at all (photograph if there is one, muscle diagram if asked, and a
 * calm note). A photograph beside a video or model sits behind a disclosure
 * so the page never stacks two large visuals of the same movement.
 */
export function ExerciseTechniqueMedia({
  exercise,
  variant = 'inline',
  diagramInFallback = true,
}: {
  exercise: Exercise;
  variant?: 'detail' | 'inline';
  /** Detail pages have a Muscles section below, so they can skip a second diagram here. */
  diagramInFallback?: boolean;
}) {
  const decision = demoDecisionFor(exercise.slug);
  const hasPhoto = photoPathFor(exercise.slug) !== null;

  const photoDisclosure = hasPhoto ? (
    <details className="mt-3">
      <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-[#133632]">
        Photograph of {exercise.name}
      </summary>
      <div className="mt-2">
        <ExercisePhotograph exercise={exercise} />
      </div>
    </details>
  ) : null;

  if (decision.kind === 'video') {
    return (
      <div className="min-w-0">
        <ExerciseVideo slug={exercise.slug} name={exercise.name} variant={variant} />
        {photoDisclosure}
      </div>
    );
  }

  if (decision.kind === 'stylised-3d') {
    return (
      <div className="min-w-0">
        <p className="mb-2 text-sm text-[#172B29]/80">
          No video for this exercise yet. This is a stylised 3D movement diagram — a computer model, not
          footage and not a complete form reference. Follow the written setup and positions.
        </p>
        <Exercise3DViewer
          slug={exercise.slug}
          pattern={exercise.pattern}
          name={exercise.name}
          startDescription={exercise.startDescription}
          endDescription={exercise.endDescription}
          primaryMuscles={exercise.primaryMuscles}
          compact={variant === 'inline'}
        />
        {photoDisclosure}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {hasPhoto && <ExercisePhotograph exercise={exercise} priority={variant === 'detail'} />}
      {!hasPhoto && diagramInFallback && (
        <figure className="min-w-0">
          <MuscleBodyMap primaryMuscles={exercise.primaryMuscles} secondaryMuscles={exercise.secondaryMuscles} />
          <figcaption className="mt-1.5 text-[13px] text-[#172B29]/70">
            Muscle diagram — approximate regions, not a form reference.
          </figcaption>
        </figure>
      )}
      <p className={`${hasPhoto || diagramInFallback ? 'mt-2 ' : ''}text-sm text-[#172B29]/80`}>
        No video for this exercise yet, so there is no moving demo here — a model of the wrong movement
        would be worse than none. Use {hasPhoto ? 'the photograph, ' : ''}the start and finish positions
        and the written steps as the reference.
      </p>
    </div>
  );
}
