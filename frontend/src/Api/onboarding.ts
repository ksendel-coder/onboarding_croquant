import { api } from "./api";
import type { App, AppThemePatch, CreateHintRequest, CreateTourRequest, Hint, HintPatchRequest, RestoreTourVersionResult, TourAnalytics, TourListItem, TourPreviewResponse, TourSettingsPatchRequest, TourVersionHistoryItem, TourVersionStatus, UpdateTourMetaRequest } from "../Types";

export const onboardingAPI = {
  getApps: () => api.get<App[]>("/apps").then((res) => res.data),
  updateAppOrigins: (appId: string, allowed_origins: string[]) =>
    api.patch<App>(`/apps/${appId}`, { allowed_origins }).then((res) => res.data),

  updateAppTheme: (appId: string, theme: AppThemePatch) =>
    api.patch<App>(`/apps/${appId}`, { theme }).then((res) => res.data),

  createApp: (
    data: {
      name: string;
      allowed_origins: string[];
    },
  ) => api.post<App>("/apps", data).then((res) => res.data),

  getTours: (appId: string) => api.get<TourListItem[]>("/tours", { params: { appId } }).then((res) => res.data),

  updateTourMeta: (tourId: string, data: UpdateTourMetaRequest) => api.patch(`/tours/${tourId}`, data).then((res) => res.data),

  updateTourSettings: (tourId: string, body: TourSettingsPatchRequest) =>
    api.patch<void>(`/tours/${tourId}/settings`, body).then(() => undefined),

  deleteTour: (tourId: string) => api.delete(`/tours/${tourId}`),

  createTour: (appId: string, body: CreateTourRequest) =>
    api.post<TourListItem>("/tours", body, { params: { appId } }).then((r) => r.data),

  publishTour: (tourId: string) => api.post(`/tours/${tourId}/publish`).then((res) => res.data),

  getTourPreview: (tourId: string) => api.get<TourPreviewResponse>(`/tours/${tourId}/preview`).then((response) => response.data),
  


  getHints: (tourId: string) => api.get<Hint[]>(`/tours/${tourId}/hints`).then((r) => r.data),

  createHint: (tourId: string, body: CreateHintRequest) => api.post<Hint>(`/tours/${tourId}/hints`, body).then((r) => r.data),

  patchHint: (tourId: string, hintId: string, body: HintPatchRequest) =>
    api.patch<Hint>(`/tours/${tourId}/hints/${hintId}`, body).then((r) => r.data),

  deleteHint: (tourId: string, hintId: string) => api.delete(`/tours/${tourId}/hints/${hintId}`),

  reorderHints: (tourId: string, hintIds: string[]) =>
    api.put<Hint[]>(`/tours/${tourId}/hints/order`, { hint_ids: hintIds }).then((r) => r.data),

  
  
  getTourVersionPreview: (tourId: string, versionId: string, signal?: AbortSignal) =>
    api.get<TourPreviewResponse<TourVersionStatus>>(`/tours/${tourId}/preview`, {
      params: { version_id: versionId },
      signal,
    }).then((response) => response.data),

  getTourVersions: (tourId: string) =>
    api.get<TourVersionHistoryItem[]>(`/tours/${tourId}/versions`).then((response) => response.data),

  restoreTourVersion: (tourId: string, versionId: string) =>
    api.post<RestoreTourVersionResult>(
      `/tours/${tourId}/versions/${versionId}/restore`,
      { confirm_replace_draft: true },
    ).then((response) => response.data),

  getTourAnalytics: (tourId: string, versionId: string) =>
    api.get<TourAnalytics>(`/tours/${tourId}/analytics`, {
      params: { version_id: versionId } }).then((response) => response.data)
};
