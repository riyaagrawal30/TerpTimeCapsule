import type { RecapEntry } from '@/lib/types';

export function adventureEntries(entries: RecapEntry[]) {
  return entries.filter((entry) => !entry.isBadDay).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// Pick a moment from each part of the semester, favoring visual memories in each slice.
export function adventureHighlights(entries: RecapEntry[], limit = 8) {
  if (entries.length <= limit) return entries;
  return Array.from({ length: limit }, (_, index) => {
    const slice = entries.slice(Math.floor(index * entries.length / limit), Math.floor((index + 1) * entries.length / limit));
    return slice.find((entry) => (entry.type === 'photo' || entry.type === 'video') && entry.mediaUrl)
      ?? slice.find((entry) => entry.type === 'photo' || entry.type === 'video')
      ?? slice[0];
  });
}

export function memoryDate(date: string) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? 'Semester memory'
    : new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }).format(parsed);
}

export function adventurePlaces(entries: RecapEntry[]) {
  const places = new Map<string, { name: string; count: number }>();
  for (const entry of entries) {
    if (!entry.placeName) continue;
    const key = entry.placeId ?? entry.placeName;
    const place = places.get(key);
    if (place) place.count += 1;
    else places.set(key, { name: entry.placeName, count: 1 });
  }
  return [...places.values()];
}
