import {useEffect} from 'react';
import type {Virtualizer} from '@tanstack/react-virtual';
import type {Category} from 'src/types.ts';
import {router} from 'src/router.tsx';
import {categoryRoute, rootRoute} from 'src/routes.ts';
import {replacePathParams} from 'src/utils/replacePathParams.ts';

type CategoryScrollOptions = {
  categories: Category[];
  categorySlug?: string;
  virtualizer: Virtualizer<Window, Element>;
  enabled: boolean;
};

export function useCategoryScrollSync({
  categories,
  categorySlug,
  virtualizer,
  enabled,
}: CategoryScrollOptions) {
  useEffect(() => {
    if (!enabled || !categories.length) return;

    const syncCategory = () => {
      const offset = window.scrollY;
      if (offset <= 0) {
        if (categorySlug) router.navigate(rootRoute, {replace: true});
        return;
      }

      // Match scrollToIndex's start position, allowing for pixel rounding.
      const current = virtualizer.getVirtualItemForOffset(offset + 1);
      if (!current || current.start > offset + 1) return;

      let index = current.index;
      if (
        offset + window.innerHeight >=
        document.documentElement.scrollHeight - 1
      ) {
        // At the scroll limit multiple menu targets can share one position.
        const selected = categories.findIndex(
          category => category.slug === categorySlug,
        );
        if (
          selected > index ||
          (selected === index && current.start >= offset - 1)
        ) {
          return;
        }

        index = categories.length - 1;
      }

      const slug = categories[index].slug;
      if (slug !== categorySlug) {
        router.navigate(replacePathParams(categoryRoute, {slug}), {
          replace: true,
          preventScrollReset: true,
        });
      }
    };

    let frame: number | undefined;
    const handleResize = () => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        syncCategory();
      });
    };

    window.addEventListener('scroll', syncCategory);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', syncCategory);
      window.removeEventListener('resize', handleResize);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [categories, categorySlug, virtualizer, enabled]);
}
