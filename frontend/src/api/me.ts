import axios from "axios";
import { BuyRequest, UpdateMyRequestDto } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const meApi = {
  getMyRequests: async (token: string): Promise<BuyRequest[]> => {
    const response = await axios.get<BuyRequest[]>(
      `${API_BASE_URL}/me/requests`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  },

  updateMyRequest: async (
    token: string,
    id: string,
    payload: UpdateMyRequestDto
  ): Promise<BuyRequest> => {
    const response = await axios.patch<BuyRequest>(
      `${API_BASE_URL}/me/requests/${id}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  },
};
