import {Category} from 'src/types.ts';
import Text from 'src/components/Text.tsx';
import {css} from '@emotion/react';
import ProductCard from 'src/components/ProductCard/ProductCard.tsx';
import React from 'react';

export const ProductsByCategory = ({item}: {item: Category}) => (
  <div>
    <div css={headingWrapper}>
      <Text type={'h2'}>{item.name}</Text>
    </div>
    <div css={productsGrid} id={item.slug}>
      {item.products.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  </div>
);

const productsGrid = theme => css`
  display: grid;
  gap: 16px;
  grid-template-columns: 1fr;

  @media (min-width: ${theme.media.tablet}) {
    grid-template-columns: 1fr 1fr;
  }
  @media (min-width: ${theme.media.pc}) {
    grid-template-columns: 1fr 1fr 1fr;
  }
`;
const headingWrapper = theme => css`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-top: 15px;
  margin-bottom: 15px;

  svg {
    height: 24px;
    width: 24px;
  }

  @media (min-width: ${theme.media.laptop}) {
    display: flex;
    padding-top: 48px;
    margin-bottom: 32px;
    align-items: center;
    width: 100%;
    svg {
      height: 36px;
      width: 36px;
    }
  }
`;
