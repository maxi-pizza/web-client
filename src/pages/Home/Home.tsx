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
import {
  useWindowVirtualizer,
  VirtualItem,
  Virtualizer,
} from '@tanstack/react-virtual';
import {useResponsiveLayout} from 'src/hooks/useMedia.ts';
import LoadingSpinner from 'src/components/LoadingSpinner/LoadingSpinner.tsx';
import {Category, Product} from 'src/types.ts';
import {ProductsByCategory} from 'src/pages/Home/ProductsByCategory.tsx';
import Banner from 'src/components/Banner/Banner.tsx';
import {useCategoryScrollSync} from './useCategoryScrollSync';
import {bannersQuery} from 'src/queries/banners.query.ts';

// Fallbacks for categories that haven't been measured in this layout yet.
const categoryLayouts = {
  mobile: {columns: 1, cardHeight: 401, headingHeight: 69},
  tablet: {columns: 2, cardHeight: 401, headingHeight: 69},
  laptop: {columns: 2, cardHeight: 501, headingHeight: 119},
  desktop: {columns: 3, cardHeight: 501, headingHeight: 119},
};
const GRID_GAP = 16;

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
  const layout = useResponsiveLayout();
  const stickyMenuContainer = useRef<HTMLDivElement>(null);

  const categoriesThatHaveProducts: Category[] = useMemo(
    () => (productsData || []).filter(category => !!category.products.length),
    [productsData],
  );

  const bannerContainerRef = useRef<HTMLDivElement | null>(null);

  const {columns, cardHeight, headingHeight} = categoryLayouts[layout];

  const getCategoryKey = useCallback(
    (index: number) => {
      const category = categoriesThatHaveProducts[index];
      return `${layout}-${category.id}-${category.products.length}`;
    },
    [categoriesThatHaveProducts, layout],
  );

  let scrollMargin = 0;

  const hasBanners = bannerData && bannerData.length > 0;

  const calcScrollMargin = ({bannerHeight}: {bannerHeight: number}) => {
    if (layout === 'mobile') {
      return (
        bannerHeight +
        (hasBanners ? 0 : MOBILE_CATALOG_TOP_PADDING) -
        STICKY_MENU_CONTAINER_HEIGHT
      );
    }

    if (layout === 'tablet') {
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
    getItemKey: getCategoryKey,
    estimateSize: index => {
      const rows = Math.ceil(
        categoriesThatHaveProducts[index].products.length / columns,
      );
      return headingHeight + rows * cardHeight + (rows - 1) * GRID_GAP;
    },
    scrollMargin,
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

  useCategoryScrollSync({
    categories: categoriesThatHaveProducts,
    categorySlug,
    virtualizer: categoryVirtualizer,
    enabled: !search,
  });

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
                      key={item.key}
                      data-index={item.index}
                      ref={categoryVirtualizer.measureElement}>
                      <ProductsByCategory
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
