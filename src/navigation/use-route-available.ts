import { useSitemap, type SitemapType } from 'expo-router';
import type { ScreenPath } from './routes';

function includesRoute(node: SitemapType, path: ScreenPath): boolean {
  return (!node.isInternal && !node.isGenerated && node.href === path) ||
    node.children.some(child => includesRoute(child, path));
}

export function useRouteAvailable(path: ScreenPath): boolean {
  const sitemap = useSitemap();
  return sitemap !== null && includesRoute(sitemap, path);
}
