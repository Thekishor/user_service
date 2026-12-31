import { Router } from "express";
import {
    createNoteHandler,
    deleteNoteHandler,
    getAllNotesHandler
} from "../controllers/notes.controller.js";
import verifyToken from "../middleware/auth.middleware.js";
import { validateQuery, validateRequest } from "../middleware/validate.middleware.js";
import { noteSchema, paginationSchema } from "../schema/model.schema.js";

const notesRoute = Router();

notesRoute.post("/notes", verifyToken, validateRequest(noteSchema), createNoteHandler);
notesRoute.get("/notes", verifyToken, validateQuery(paginationSchema), getAllNotesHandler);
notesRoute.delete("/notes/:id", verifyToken, deleteNoteHandler);

export default notesRoute;
