import {useCallback, useEffect, useState} from 'react';
import {css} from '@emotion/react';
import ArrowSvg from 'src/assets/icons/arrow-left.svg?react';

import {motion, AnimatePresence} from 'framer-motion';
import {wrap} from 'motion';

import {InView} from 'react-intersection-observer';
import {rootRoute} from 'src/routes.ts';
import {useNavigate} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {bannersQuery} from 'src/queries/banners.query.ts';
import {useIsMobile} from 'src/hooks/useMedia.ts';
import type {Banner as BannerData} from 'src/types.ts';

const variants = {
  enter: (direction: number) => {
    return {
      x: direction > 0 ? '100%' : '-100%',
      opacity: 0,
    };
  },
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => {
    return {
      zIndex: 0,
      x: direction < 0 ? '100%' : '-100%',
      opacity: 0,
    };
  },
};

const swipeConfidenceThreshold = 1000;
const swipePower = (offset: number, velocity: number) => {
  return Math.abs(offset) * velocity;
};
const bannerUrl = ({urls}: BannerData, isMobile: boolean) =>
  isMobile && urls.mobile ? urls.mobile : urls.desktop;

const Banner = () => {
  const isMobile = useIsMobile();
  const {data} = useQuery(bannersQuery);
  const count = data?.length ?? 0;

  useEffect(() => {
    data?.forEach(banner => {
      new Image().src = bannerUrl(banner, isMobile);
    });
  }, [data, isMobile]);

  const [[page, direction], setPage] = useState([0, 0]);
  const navigate = useNavigate();

  const paginate = useCallback((step: number) => {
    setPage(([current]) => [current + step, step]);
  }, []);
  const handleBannerStartInView = (inView: boolean) => {
    if (inView) {
      navigate(rootRoute);
    }
  };

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setTimeout(() => paginate(1), 5000);
    return () => window.clearTimeout(timer);
  }, [count, page, paginate]);

  if (!data?.length) return null;
  const imageIndex = wrap(0, count, page);
  const banner = data[imageIndex];

  return (
    <div css={root}>
      <InView threshold={1} onChange={handleBannerStartInView}>
        <div />
      </InView>
      <div
        css={bannerContainer}
        data-portrait={isMobile && !!banner.urls.mobile}
      >
        <AnimatePresence initial={false} custom={direction}>
          <motion.img
            key={page}
            src={bannerUrl(banner, isMobile)}
            alt={banner.name}
            custom={direction}
            variants={variants}
            initial={'enter'}
            animate={'center'}
            exit={'exit'}
            transition={{
              opacity: {duration: 0.2},
            }}
            drag={count > 1 ? 'x' : false}
            dragConstraints={{left: 0, right: 0}}
            dragElastic={1}
            onDragEnd={(_, {offset, velocity}) => {
              const swipe = swipePower(offset.x, velocity.x);
              if (swipe < -swipeConfidenceThreshold) {
                paginate(1);
              } else if (swipe > swipeConfidenceThreshold) {
                paginate(-1);
              }
            }}
          />
        </AnimatePresence>

        {count > 1 && (
          <>
            <div css={pageControls}>
              {data.map(({id}, i) => (
                <button
                  type="button"
                  key={id}
                  aria-label={`Банер ${i + 1}`}
                  aria-current={i === imageIndex}
                  onClick={() => paginate(i - imageIndex)}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Попередній банер"
              css={arrow}
              onClick={() => paginate(-1)}>
              <ArrowSvg />
            </button>
            <button
              type="button"
              aria-label="Наступний банер"
              css={arrow}
              onClick={() => paginate(1)}>
              <ArrowSvg />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const root = theme => css`
  /* Layout offsets the page by 92px, but the mobile header is 80px tall. */
  padding-top: 12px;
  @media (min-width: ${theme.media.laptop}) {
    padding-top: 0;
  }
`;

const bannerContainer = css`
  position: relative;
  overflow: hidden;
  aspect-ratio: 12 / 5;

  &[data-portrait='true'] {
    aspect-ratio: 375 / 778;
  }

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
  }
`;

const pageControls = theme => css`
  position: absolute;
  z-index: 2;
  left: 50%;
  transform: translateX(-50%);
  bottom: 56px;
  display: flex;
  padding: 0 10px;
  border-radius: 100px;
  background: ${theme.colors.background};

  @media (min-width: ${theme.media.laptop}) {
    bottom: 96px;
  }

  button {
    display: grid;
    place-items: center;
    width: 20px;
    height: 24px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;

    &::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: ${theme.colors.pageIndicator};
    }

    &[aria-current='true']::before {
      background: ${theme.colors.accent};
      outline: 1px solid ${theme.colors.accent};
      outline-offset: 1px;
    }
  }
`;

const arrow = theme => css`
  display: none;
  @media (min-width: ${theme.media.laptop}) {
    position: absolute;
    z-index: 2;
    top: 50.6875%;
    transform: translateY(-50%);
    left: 6.875%;
    display: grid;
    place-items: center;
    width: 53px;
    height: 53px;
    border: 0;
    border-radius: 8px;
    background: ${theme.colors.container};
    color: ${theme.colors.textPrimary};
    cursor: pointer;

    &:last-child {
      left: auto;
      right: 7.03125%;
      svg {
        transform: rotate(180deg);
      }
    }

    &:hover,
    &:focus-visible {
      color: ${theme.colors.accent};
      box-shadow: 0 0 0 5px #ffffff80;
    }
  }
`;

export default Banner;
