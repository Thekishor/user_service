import axiosConfig, { API_ENDPOINTS } from "./axiosConfig";

export const createNote = async (data) => {
  return await axiosConfig.post(API_ENDPOINTS.NOTES, data);
};

export const getAllNotes = async (params) => {
  return await axiosConfig.get(API_ENDPOINTS.NOTES, { params });
};

export const getNoteById = async (noteId) => {
  return await axiosConfig.get(`${API_ENDPOINTS.NOTES}/${noteId}`);
};

export const deleteNoteById = async (noteId) => {
  return await axiosConfig.delete(`${API_ENDPOINTS.NOTES}/${noteId}`);
};


export const CARD_COLORS = {
  default: "bg-white border-gray-200",
  yellow: "bg-amber-50 border-amber-200",
  blue: "bg-sky-50 border-sky-200",
  green: "bg-emerald-50 border-emerald-200",
  pink: "bg-rose-50 border-rose-200",
  purple: "bg-purple-50 border-purple-200",
};
