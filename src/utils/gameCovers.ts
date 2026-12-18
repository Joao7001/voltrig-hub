import type { InstalledApp } from '../types';

const BOXART_BY_NAME: Array<[string, string]> = [
  ['league of legends', 'https://static-cdn.jtvnw.net/ttv-boxart/21779-600x800.jpg'],
  ['valorant', 'https://static-cdn.jtvnw.net/ttv-boxart/516575-600x800.jpg'],
  ['teamfight tactics', 'https://static-cdn.jtvnw.net/ttv-boxart/513143-600x800.jpg'],
  ['genshin impact', 'https://static-cdn.jtvnw.net/ttv-boxart/513181-600x800.jpg'],
  ['fortnite', 'https://static-cdn.jtvnw.net/ttv-boxart/33214-600x800.jpg'],
  ['minecraft', 'https://static-cdn.jtvnw.net/ttv-boxart/27471-600x800.jpg'],
  ['roblox', 'https://static-cdn.jtvnw.net/ttv-boxart/23020-600x800.jpg'],
  ['counter-strike 2', 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/library_600x900.jpg'],
  ['warframe', 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/230410/library_600x900.jpg'],
  ['brawlhalla', 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/291550/library_600x900.jpg'],
  ['apex legends', 'https://static-cdn.jtvnw.net/ttv-boxart/511224-600x800.jpg'],
  ['overwatch', 'https://static-cdn.jtvnw.net/ttv-boxart/515025-600x800.jpg'],
  ['rocket league', 'https://static-cdn.jtvnw.net/ttv-boxart/30921-600x800.jpg'],
  ['grand theft auto', 'https://static-cdn.jtvnw.net/ttv-boxart/32982-600x800.jpg'],
];

export function getGameCoverUrl(game: InstalledApp): string | null {
  if (game.id.startsWith('steam-')) {
    const appid = game.id.replace('steam-', '');
    if (/^\d+$/.test(appid)) {
      return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`;
    }
  }

  const lower = game.name.toLowerCase();
  for (const [key, url] of BOXART_BY_NAME) {
    if (lower.includes(key)) {
      return url;
    }
  }
  return null;
}

export function getGameBannerUrl(game: InstalledApp): string | null {
  if (game.id.startsWith('steam-')) {
    const appid = game.id.replace('steam-', '');
    if (/^\d+$/.test(appid)) {
      return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_hero.jpg`;
    }
  }
  return getGameCoverUrl(game);
}
