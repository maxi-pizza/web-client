import {useEffect, useState} from 'react';

function useMedia(query) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = e => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query, matches]);
  return matches;
}

export const useIsMobile = () =>
  useMedia('(min-width: 0px) and (max-width: 767px)');
export const useIsTablet = () =>
  useMedia('(min-width: 768px) and (max-width: 1365px)');
export const useIsLaptop = () =>
  useMedia('(min-width: 1366px) and (max-width: 1919px)');
export const useIsPc = () => useMedia('(min-width: 1920px)');

export function useResponsiveLayout() {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isLaptop = useIsLaptop();

  if (isMobile) return 'mobile';
  if (isTablet) return 'tablet';
  if (isLaptop) return 'laptop';
  return 'desktop';
}
