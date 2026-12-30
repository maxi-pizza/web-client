import React, {useCallback, useEffect, useMemo, useRef} from 'react';

import MenuLayout from 'src/components/MenuLayout/MenuLayout.tsx';
import Search from 'src/components/Search/Search.tsx';

import {css} from '@emotion/react';
import ProductCard from 'src/components/ProductCard/ProductCard.tsx';
import Cart from 'src/components/Cart/Cart.tsx';
import {useQuery} from '@tanstack/react-query';
import {productsQuery} from 'src/queries/products.query.ts';
import {observer} from 'mobx-react-lite';
import {useParams, useSearchParams} from 'react-router-dom';
import {fuzzySearch} from 'src/utils/fuzzySearch.ts';
import {debounce} from 'src/utils/debounce.ts';
import {
  useWindowVirtualizer,
  VirtualItem,
  Virtualizer,
} from '@tanstack/react-virtual';
import {useIsLaptop, useIsMobile, useIsTablet} from 'src/hooks/useMedia.ts';
import LoadingSpinner from 'src/components/LoadingSpinner/LoadingSpinner.tsx';
import {router} from 'src/router.tsx';
import {categoryRoute, rootRoute} from 'src/routes.ts';
import {Category, Product} from 'src/types.ts';
import {ProductsByCategory} from 'src/pages/Home/ProductsByCategory.tsx';
import Banner from 'src/components/Banner/Banner.tsx';
import {replacePathParams} from 'src/utils/replacePathParams.ts';
import {bannersQuery} from 'src/queries/banners.query.ts';

const PC_COLUMNS = 3;
const TABLET_COLUMNS = 2;
const LAPTOP_COLUMNS = 2;
const MOBILE_COLUMNS = 1;

const PC_PRODUCT_CARD_HEIGHT = 501;
const LAPTOP_PRODUCT_CARD_HEIGHT = 501;

const TABLET_PRODUCT_CARD_HEIGHT = 401;
const MOBILE_PRODUCT_CARD_HEIGHT = 401;

const MOBILE_CATEGORY_HEADING_HEIGHT = 69;
const TABLET_CATEGORY_HEADING_HEIGHT = 69;

const PC_CATEGORY_HEADING_HEIGHT = 119;
const LAPTOP_CATEGORY_HEADING_HEIGHT = 119;

const PC_GRID_GAP = 16;
const LAPTOP_GRID_GAP = 16;
const TABLET_GRID_GAP = 16;
const MOBILE_GRID_GAP = 16;

const STICKY_MENU_CONTAINER_HEIGHT = 65;

const SEARCH_QUERY_PARAM = 'q';

const PC_CATALOG_TOP_PADDING = 80;
const TABLET_CATALOG_TOP_PADDING = 40;
const MOBILE_CATALOG_TOP_PADDING = 40;

const SEARCH_BAR_HEIGHT = 53;

const Home = observer(() => {
  const {
    data: productsData,
    isLoading: isProductsLoading,
    isFetched: isProductsFetched,
  } = useQuery(productsQuery);
  const {data: bannerData} = useQuery(bannersQuery);
  const {slug: categorySlug} = useParams() as {slug: string};
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get(SEARCH_QUERY_PARAM) || '';
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isLaptop = useIsLaptop();
  const stickyMenuContainer = useRef<HTMLDivElement>(null);

  const categoriesThatHaveProducts: Category[] = useMemo(
    () => (productsData || []).filter(category => !!category.products.length),
    [productsData],
  );

  const bannerContainerRef = useRef<HTMLDivElement | null>(null);

  const estSizeForResolutions = useCallback(
    (length: number) => {
      if (isMobile) {
        return (
          MOBILE_CATEGORY_HEADING_HEIGHT +
          getRowsAmount(length, MOBILE_COLUMNS) * MOBILE_PRODUCT_CARD_HEIGHT +
          (getRowsAmount(length, MOBILE_COLUMNS) - 1) * MOBILE_GRID_GAP
        );
      }
      if (isTablet) {
        return (
          TABLET_CATEGORY_HEADING_HEIGHT +
          getRowsAmount(length, LAPTOP_COLUMNS) * TABLET_PRODUCT_CARD_HEIGHT +
          (getRowsAmount(length, LAPTOP_COLUMNS) - 1) * TABLET_GRID_GAP
        );
      }
      if (isLaptop) {
        return (
          LAPTOP_CATEGORY_HEADING_HEIGHT +
          getRowsAmount(length, TABLET_COLUMNS) * LAPTOP_PRODUCT_CARD_HEIGHT +
          (getRowsAmount(length, TABLET_COLUMNS) - 1) * LAPTOP_GRID_GAP
        );
      }
      return (
        PC_CATEGORY_HEADING_HEIGHT +
        getRowsAmount(length, PC_COLUMNS) * PC_PRODUCT_CARD_HEIGHT +
        (getRowsAmount(length, PC_COLUMNS) - 1) * PC_GRID_GAP
      );
    },
    [isLaptop, isTablet, isMobile],
  );

  const estSize = categoriesThatHaveProducts.map(item =>
    estSizeForResolutions(item.products.length),
  );

  let scrollMargin = 0;

  const hasBanners = bannerData && bannerData.length > 0;

  const calcScrollMargin = ({bannerHeight}: {bannerHeight: number}) => {
    if (isMobile) {
      return (
        bannerHeight +
        (hasBanners ? 0 : MOBILE_CATALOG_TOP_PADDING) -
        STICKY_MENU_CONTAINER_HEIGHT
      );
    }

    if (isTablet) {
      return (
        bannerHeight +
        (hasBanners ? 0 : TABLET_CATALOG_TOP_PADDING) -
        STICKY_MENU_CONTAINER_HEIGHT
      );
    }

    return (
      bannerHeight +
      (hasBanners ? 0 : PC_CATALOG_TOP_PADDING) +
      SEARCH_BAR_HEIGHT
    );
  };

  if (bannerContainerRef?.current?.offsetHeight != null) {
    scrollMargin = calcScrollMargin({
      bannerHeight: bannerContainerRef.current.offsetHeight,
    });
  }

  const categoryVirtualizer = useWindowVirtualizer({
    count: categoriesThatHaveProducts.length,
    estimateSize: i => estSize[i],
    scrollMargin: scrollMargin,
  });

  const initiallyScrolled = useRef(false);

  useEffect(() => {
    if (initiallyScrolled.current) {
      return;
    }
    if (!isProductsFetched) {
      return;
    }
    const index = categoriesThatHaveProducts.findIndex(
      category => category.slug === categorySlug,
    );

    if (index === -1) {
      initiallyScrolled.current = true;
      return;
    }

    categoryVirtualizer.scrollToIndex(index, {
      align: 'start',
    });
    initiallyScrolled.current = true;
  }, [
    categorySlug,
    isProductsFetched,
    categoriesThatHaveProducts,
    categoryVirtualizer,
  ]);

  const handleCategoryInView = useCallback(
    (nextCategorySlug: string) => {
      if (nextCategorySlug === categorySlug) {
        return;
      }

      router.navigate(
        replacePathParams(categoryRoute, {
          slug: nextCategorySlug,
        }),
      );
    },
    [categorySlug],
  );

  const handleChangeCategory = useCallback(
    (nextCategorySlug: string) => {
      if (nextCategorySlug === categorySlug) {
        return;
      }

      const nextCategoryIndex = categoriesThatHaveProducts.findIndex(
        category => category.slug === nextCategorySlug,
      );

      if (nextCategoryIndex === -1) {
        return;
      }

      if (search) {
        setTimeout(() => {
          categoryVirtualizer.scrollToIndex(nextCategoryIndex, {
            align: 'start',
          });
        }, 100);
      } else {
        categoryVirtualizer.scrollToIndex(nextCategoryIndex, {
          align: 'start',
        });
      }
    },
    [categorySlug, categoryVirtualizer, categoriesThatHaveProducts, search],
  );

  const handleSearch = (s: string) => {
    searchParams.set(SEARCH_QUERY_PARAM, s);
    setSearchParams(searchParams);
  };

  let searchedItems: Product[] = [];

  if (search.length > 2) {
    const allProducts = categoriesThatHaveProducts.flatMap(c => c.products);

    searchedItems = fuzzySearch<Product>(
      allProducts,
      search,
      product => product.name,
      {
        maxAllowedModifications: 1,
      },
    );
  }

  useEffect(() => {
    const handleScroll = debounce(() => {
      if (window.pageYOffset === 0) {
        router.navigate(rootRoute);
      }
    }, 150);

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      handleScroll.cancel();
    };
  }, []);

  return (
    <LoadingSpinner isLoading={isProductsLoading}>
      <div>
        <div ref={bannerContainerRef} css={bannerWrapper}>
          {bannerData && <Banner banners={bannerData} />}
        </div>
        <div css={container}>
          <div css={menuWrapper}>
            <div ref={stickyMenuContainer} css={stickyCategories}>
              <MenuLayout onChangeCategory={handleChangeCategory} />
            </div>

            <div css={searchAndProductsWrapper}>
              <div css={searchWrapper}>
                <Search onSearch={handleSearch} value={search} />
              </div>

              {search.length > 2 ? (
                <div css={searchProductsGrid}>
                  {searchedItems.map(product => (
                    <div css={searchedProductContainer} key={product.id}>
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  css={categories({
                    virtualizer: categoryVirtualizer,
                  })}>
                  {categoryVirtualizer.getVirtualItems().map(item => (
                    <div
                      css={categoryItem({
                        item,
                        virtualizer: categoryVirtualizer,
                      })}
                      key={item.key}>
                      <ProductsByCategory
                        onCategoryInView={handleCategoryInView}
                        item={categoriesThatHaveProducts[item.index]}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div css={cartWrapper}>
              <Cart />
            </div>
          </div>
        </div>
      </div>
    </LoadingSpinner>
  );
});

const getRowsAmount = (length: number, columns: number) => {
  return Math.ceil(length / columns);
};

const categories = ({
  virtualizer,
}: {
  virtualizer: Virtualizer<Window, Element>;
}) => css`
  height: ${virtualizer.getTotalSize()}px;
  position: relative;
`;

const categoryItem = ({
  item,
  virtualizer,
}: {
  item: VirtualItem;
  virtualizer: Virtualizer<Window, Element>;
}) => css`
  position: absolute;
  height: ${item.size}px;
  top: 0;
  left: 0;
  width: 100%;
  transform: translateY(${item.start - virtualizer.options.scrollMargin}px);
`;

const searchedProductContainer = css`
  width: 100%;
`;

const bannerWrapper = theme => css`
  &:empty {
    height: 80px;
    @media (min-width: ${theme.media.laptop}) {
      height: 92px;
    }
  }

  &:not(:empty) + div {
    margin-top: -40px;

    @media (min-width: ${theme.media.laptop}) {
      margin-top: -80px;
    }
  }
`;

const container = theme => css`
  background-color: ${theme.colors.background};

  margin-bottom: -80px;
  position: relative;
  z-index: 2;
  padding-bottom: 182px;
  border-top-left-radius: 40px;
  border-top-right-radius: 40px;
  @media (min-width: ${theme.media.laptop}) {
    border-top-left-radius: 80px;
    border-top-right-radius: 80px;
  }
`;

const menuWrapper = theme => css`
  padding-top: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-left: 0;

  @media (min-width: ${theme.media.laptop}) {
    flex-direction: row;
    align-items: normal;
    padding-top: 80px;
    justify-content: center;
  }
`;

const searchAndProductsWrapper = theme => css`
  margin-left: 0;
  width: 343px;
  display: flex;
  flex-direction: column;

  @media (min-width: ${theme.media.tablet}) {
    width: 702px;
  }
  @media (min-width: ${theme.media.laptop}) {
    width: 653px;
  }
  @media (min-width: ${theme.media.pc}) {
    width: 986px;
    display: flex;
    justify-content: flex-start;
  }
`;

const searchProductsGrid = theme => css`
  display: grid;
  gap: 16px;
  grid-template-columns: 1fr;

  @media (min-width: ${theme.media.tablet}) {
    grid-template-columns: 1fr 1fr;
  }
  @media (min-width: ${theme.media.pc}) {
    grid-template-columns: 1fr 1fr 1fr;
  }
  padding-top: 15px;
  margin-bottom: 15px;

  @media (min-width: ${theme.media.laptop}) {
    padding-top: 48px;
    margin-bottom: 32px;
  }
`;

const cartWrapper = theme => css`
  display: none;
  max-height: calc(100vh - 40px);

  @media (min-width: ${theme.media.laptop}) {
    display: block;
    margin-left: 24px;
    position: sticky;
    top: 10px;
  }
`;

const searchWrapper = theme => css`
  display: none;

  @media (min-width: ${theme.media.laptop}) {
    display: flex;
    width: 100%;
  }
`;

const stickyCategories = theme => css`
  position: sticky;
  top: 78px;
  z-index: 1;

  background-color: ${theme.colors.background};
  display: flex;
  align-items: center;
  justify-content: center;
  height: 65px;
  @media (min-width: ${theme.media.laptop}) {
    display: block;
    margin-right: 24px;
    overflow-y: auto;
    height: 95vh;
    top: 10px;
    width: unset;
    align-items: unset;
    justify-content: unset;
  }
`;

export const Component = Home;
