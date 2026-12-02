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
  white: {
    label: "White",
    className: "bg-white border-gray-200",
  },
  yellow: {
    label: "Yellow",
    className: "bg-amber-50 border-amber-200",
  },
  blue: {
    label: "Blue",
    className: "bg-sky-50 border-sky-200",
  },
  green: {
    label: "Green",
    className: "bg-emerald-50 border-emerald-200",
  },
  pink: {
    label: "Pink",
    className: "bg-rose-50 border-rose-200",
  },
  purple: {
    label: "Purple",
    className: "bg-purple-50 border-purple-200",
  },
  orange: {
    label: "Orange",
    className: "bg-orange-50 border-orange-200",
  },
  red: {
    label: "Red",
    className: "bg-red-50 border-red-200",
  },
  indigo: {
    label: "Indigo",
    className: "bg-indigo-50 border-indigo-200",
  },
  teal: {
    label: "Teal",
    className: "bg-teal-50 border-teal-200",
  },
  cyan: {
    label: "Cyan",
    className: "bg-cyan-50 border-cyan-200",
  },
  lime: {
    label: "Lime",
    className: "bg-lime-50 border-lime-200",
  },
  slate: {
    label: "Slate",
    className: "bg-slate-50 border-slate-200",
  },
};