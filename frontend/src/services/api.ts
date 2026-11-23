import { aboutApi } from './aboutApi';
import { listPublic, publicGet } from './publicApi';
import type { ContentData } from '../types';

const get = <T>(path: string, signal?: AbortSignal) => publicGet<T>(path, signal);

export { aboutApi };

export const executiveApi = {
  getMandate: (signal?: AbortSignal) => get<ContentData>('executive/mandate', signal),
  getVisionMission: (signal?: AbortSignal) => get<ContentData>('executive/vision-mission', signal),
  getChart: (signal?: AbortSignal) => get<ContentData>('executive/chart', signal),
  getDirectory: (signal?: AbortSignal) => get<ContentData>('executive/directory', signal),
  getGadIms: (signal?: AbortSignal) => get<ContentData>('executive/gad-ims', signal),
};

export const legislativeApi = {
  getMandate: (signal?: AbortSignal) => get<ContentData>('legislative/mandate', signal),
  getStructure: (signal?: AbortSignal) => get<ContentData>('legislative/structure', signal),
  getOrdinances: (signal?: AbortSignal) => get<unknown>('legislative/ordinances', signal),
  getResolutions: (signal?: AbortSignal) => get<unknown>('legislative/resolutions', signal),
};

export const transparencyApi = {
  getCitizenCharter: (signal?: AbortSignal) => get<ContentData>('transparency/citizen-charter', signal),
  getFullDisclosure: (signal?: AbortSignal) => get<ContentData>('transparency/full-disclosure', signal),
  getInfrastructure: (signal?: AbortSignal) => get<ContentData>('transparency/infrastructure', signal),
  getFinanceReports: (signal?: AbortSignal) => get<ContentData>('transparency/finance-reports', signal),
  getExecutiveOrders: (signal?: AbortSignal) => get<ContentData>('transparency/executive-orders', signal),
  getBudget: (signal?: AbortSignal) => get<ContentData>('transparency/budget', signal),
  getBiddings: (signal?: AbortSignal) => get<ContentData>('transparency/biddings', signal),
};

export const tourismApi = {
  getSpots: (signal?: AbortSignal) => get<ContentData[]>('tourism/spots', signal),
  getFestivities: (signal?: AbortSignal) => get<ContentData[]>('tourism/festivities', signal),
  getDelicacies: (signal?: AbortSignal) => get<ContentData[]>('tourism/delicacies', signal),
};

export interface DownloadableForm {
  id: string | number;
  title: string;
  url?: string | null;
  file_url?: string | null;
  category?: string | null;
  file_size?: string | null;
}

export const formsApi = {
  getBusinessPermits: (signal?: AbortSignal) => get<DownloadableForm[]>('forms/business-permits', signal),
  getBuildingPermits: (signal?: AbortSignal) => get<DownloadableForm[]>('forms/building-permits', signal),
  getZoningClearance: (signal?: AbortSignal) => get<DownloadableForm[]>('forms/zoning-clearance', signal),
  getDownloadable: async (signal?: AbortSignal): Promise<DownloadableForm[]> => (await formsApi.getDownloadablePage(1,signal)).data,
  getDownloadablePage: async (page: number, signal?: AbortSignal): Promise<{data: DownloadableForm[]; hasMore: boolean}> => {
    const [records,result]=await Promise.all([
      listPublic<DownloadableForm>('public-content/downloadables',{page,limit:50},signal),
      get<{ data: { id: string; title: string; category: string; bytes: number; download_url: string }[]; hasMore: boolean }>(`media?kind=document&page=${page}`, signal),
    ]);
    const urls=new Set(records.data.map(item=>item.file_url));
    return { data: [...records.data,...result.data.filter(item=>!urls.has(item.download_url)).map(item => ({ id: item.id, title: item.title, category: item.category, file_size: `${item.bytes} bytes`, file_url: item.download_url }))], hasMore: result.hasMore || page<records.pagination.totalPages };
  },
};
