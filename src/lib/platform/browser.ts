import type { PlatformHints } from './detect';

// The browser side of platform detection (spec 0003, Detection). An edge
// helper: it reads navigator, so only islands call it, after hydration. The
// rules themselves stay pure in detect.ts.

// navigator.userAgentData is Chromium only.
type UaData = {
  readonly platform?: string;
  readonly getHighEntropyValues?: (hints: readonly string[]) => Promise<{ readonly architecture?: string }>;
};

const uaData = (): UaData | undefined => (navigator as Navigator & { userAgentData?: UaData }).userAgentData;

/** The hints detectPlatform reads, from this browser. */
export const readHints = (): PlatformHints => ({
  userAgent: navigator.userAgent,
  uaPlatform: uaData()?.platform,
  maxTouchPoints: navigator.maxTouchPoints,
});

/** Chromium's architecture hint. Missing, rejected or never answered all mean unknown. */
export const readArchitecture = async (): Promise<string | undefined> => {
  try {
    return (await uaData()?.getHighEntropyValues?.(['architecture']))?.architecture;
  } catch {
    return undefined;
  }
};
