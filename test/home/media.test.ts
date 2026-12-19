import { describe, expect, it } from 'vitest';
import { HERO_MEDIA, heroMedia, heroMediaProblem } from '../../src/lib/home/media';

const all = new Set(Object.values(HERO_MEDIA));
const without = (...paths: string[]) => new Set([...all].filter((path) => !paths.includes(path)));

describe('heroMedia', () => {
  it('uses both themes when every file exists', () => {
    const media = heroMedia(all);
    expect(media.dark).toEqual({ video: '/media/staged-edit.mp4', poster: HERO_MEDIA.darkPoster });
    expect(media.light).toEqual({ video: '/media/staged-edit-light.mp4', poster: HERO_MEDIA.lightPoster });
    expect(media.missing).toEqual([]);
    expect(media.missingTwins).toEqual([]);
  });

  it('falls back to dark and lists the twin when the light video is missing', () => {
    const media = heroMedia(without(HERO_MEDIA.lightVideo));
    expect(media.dark).toBeDefined();
    expect(media.light).toBeUndefined();
    expect(media.missing).toEqual([]);
    expect(media.missingTwins).toEqual([HERO_MEDIA.lightVideo]);
  });

  it('treats a light video without its poster as no twin', () => {
    const media = heroMedia(without(HERO_MEDIA.lightPoster));
    expect(media.light).toBeUndefined();
    expect(media.missingTwins).toEqual([HERO_MEDIA.lightPoster]);
  });

  it('reports a missing dark video or poster and drops the dark media', () => {
    const media = heroMedia(without(HERO_MEDIA.darkVideo, HERO_MEDIA.darkPoster));
    expect(media.dark).toBeUndefined();
    expect(media.missing).toEqual([HERO_MEDIA.darkVideo, HERO_MEDIA.darkPoster]);
  });

  it('does not use a light twin on its own when dark is missing', () => {
    expect(heroMedia(without(HERO_MEDIA.darkVideo)).light).toBeUndefined();
  });
});

describe('heroMediaProblem', () => {
  it('stops a production build and names the missing file', () => {
    const problem = heroMediaProblem(heroMedia(without(HERO_MEDIA.darkVideo)), { production: true });
    expect(problem).toContain(HERO_MEDIA.darkVideo);
  });

  it('lets a preview build through with a missing file', () => {
    expect(heroMediaProblem(heroMedia(without(HERO_MEDIA.darkVideo)), { production: false })).toBeUndefined();
  });

  it('never fails on a missing light twin', () => {
    expect(heroMediaProblem(heroMedia(without(HERO_MEDIA.lightVideo, HERO_MEDIA.lightPoster)), { production: true })).toBeUndefined();
  });
});
