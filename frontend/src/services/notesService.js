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
