import { BARANGAY_REFERENCE } from '../../../data/barangayDirectory';

export interface BarangaySource {
  id?: string | number; name?: string; barangay_name?: string; title?: string;
  location?: string; type?: string; captain?: string | null; captain_name?: string | null;
  office_hours?: string | null; contact_number?: string | null; contact?: string | null;
  office_address?: string | null; population?: number;
}
export interface BarangayProfile {
  id: string; name: string; location?: 'Mainland' | 'Island'; captain?: string; officeHours?: string;
  contact?: string; address?: string; population?: number;
}
const key = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
const text = (value: unknown) => typeof value === 'string' && value.trim() && !/^(?:not specified|n\/a)$/i.test(value.trim()) ? value.trim() : undefined;
export function profilesFrom(data: readonly BarangaySource[]): BarangayProfile[] {
  const reference = new Map(BARANGAY_REFERENCE.map(item => [key(item.name), item.location]));
  const unique = new Map<string, BarangayProfile>();
  data.forEach(item => {
    const name = text(item.barangay_name) || text(item.name) || text(item.title);
    if (!name) return;
    const given = text(item.location) || text(item.type);
    const location = given?.toLowerCase() === 'island' ? 'Island' : given?.toLowerCase() === 'mainland' ? 'Mainland' : reference.get(key(name));
    unique.set(key(name), { id: String(item.id ?? name), name, location,
      captain: text(item.captain_name) || text(item.captain), officeHours: text(item.office_hours),
      contact: text(item.contact_number) || text(item.contact), address: text(item.office_address),
      population: typeof item.population === 'number' && item.population > 0 ? item.population : undefined });
  });
  return [...unique.values()].sort((a,b) => a.name.localeCompare(b.name,'en'));
}
/** Reuse the verified names/types, enrich only with published CMS fields. No sample config. */
export function directoryWithPublished(published: readonly BarangaySource[], reference: readonly BarangaySource[] = BARANGAY_REFERENCE): BarangaySource[] {
  const merged = new Map(reference.map(item => [key(item.name ?? ''), item]));
  published.forEach(item => {
    const name = text(item.barangay_name) || text(item.name) || text(item.title);
    if (name) merged.set(key(name), { ...merged.get(key(name)), ...item, name });
  });
  return [...merged.values()];
}
