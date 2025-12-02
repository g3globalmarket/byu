import { apiClient } from "./client";
import { adminApiClient } from "./adminClient";
import { BuyRequest, CreateBuyRequestDto, BuyRequestStatus } from "../types";

export const buyRequestsApi = {
  // Admin: get all requests
  getAll: async (status?: BuyRequestStatus): Promise<BuyRequest[]> => {
    const response = await adminApiClient.get<BuyRequest[]>("/buy-requests", {
      params: status ? { status } : {},
    });
    return response.data;
  },

  // Admin: get single request
  getById: async (id: string): Promise<BuyRequest> => {
    const response = await adminApiClient.get<BuyRequest>(
      `/buy-requests/${id}`
    );
    return response.data;
  },

  // Public: create buy request
  create: async (data: CreateBuyRequestDto): Promise<BuyRequest> => {
    const response = await apiClient.post<BuyRequest>("/buy-requests", data);
    return response.data;
  },

  // Admin: update request status
  update: async (
    id: string,
    data: {
      status?: BuyRequestStatus;
      adminNotes?: string;
      finalPrice?: number;
    }
  ): Promise<BuyRequest> => {
    const response = await adminApiClient.patch<BuyRequest>(
      `/buy-requests/${id}`,
      data
    );
    return response.data;
  },

  // Admin: delete request
  delete: async (id: string): Promise<void> => {
    await adminApiClient.delete(`/buy-requests/${id}`);
  },

  // Admin: mark request as paid
  markPaid: async (id: string): Promise<BuyRequest> => {
    const response = await adminApiClient.patch<BuyRequest>(
      `/buy-requests/${id}/mark-paid`
    );
    return response.data;
  },
};
