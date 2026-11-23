// Both the development mock and production backend use these HTTP contracts.
async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/${path}`, { signal, headers: { 'X-API-Version': '1' } });
  if (!response.ok) throw new Error(`Unable to load About content (${response.status}).`);
  return response.json() as Promise<T>;
}

interface TextContent { title: string; content: string }
export const aboutApi = {
  getProfile: (signal?: AbortSignal) => get<TextContent>('about/profile', signal),
  getHistory: (signal?: AbortSignal) => get<TextContent>('about/history', signal),
  getSeal: (signal?: AbortSignal) => get<{ title: string; description: string }>('about/seal', signal),
  getMayors: (signal?: AbortSignal) => get<unknown[]>('about/mayors', signal),
  getDepartments: (signal?: AbortSignal) => get<unknown[]>('about/departments', signal),
  getVicinityMap: (signal?: AbortSignal) => get<{ title: string; url: string; description: string }>('about/vicinity-map', signal),
  // The existing backend contract returns names; adapt only at the view boundary.
  getBarangays: async (signal?: AbortSignal) => (await get<string[]>('about/barangays', signal)).map(name => ({ id: name, name })),
  getIndustry: (signal?: AbortSignal) => get<TextContent>('about/industry', signal),
  getServices: async (signal?: AbortSignal) => (await get<{ data: unknown[] }>('services?limit=100', signal)).data,
  getHymn: (signal?: AbortSignal) => get<{ title: string; imageUrl: string }>('about/hymn', signal),
  getDemographics: (signal?: AbortSignal) => get<TextContent>('about/demographics', signal),
  getLocation: (signal?: AbortSignal) => get<{ title: string; lat: number; lng: number; description: string; logoUrl: string }>('about/location', signal),
};
