import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  Eye,
  X,
  LoaderCircle,
  StickyNote,
} from "lucide-react";
import { toast } from "sonner";
import Loading from "../components/Loading";
import {
  createNote,
  deleteNoteById,
  getAllNotes,
  getNoteById,
} from "../services/notesService";

const NOTE_COLORS = {
  default: {
    label: "Default",
    card: "bg-white border-slate-200",
    dot: "bg-white border-slate-300",
    tag: "bg-slate-100 text-slate-600",
  },
  yellow: {
    label: "Yellow",
    card: "bg-amber-50/80 border-amber-200",
    dot: "bg-amber-200 border-amber-300",
    tag: "bg-amber-100 text-amber-800",
  },
  blue: {
    label: "Blue",
    card: "bg-sky-50/80 border-sky-200",
    dot: "bg-sky-200 border-sky-300",
    tag: "bg-sky-100 text-sky-800",
  },
  green: {
    label: "Green",
    card: "bg-emerald-50/80 border-emerald-200",
    dot: "bg-emerald-200 border-emerald-300",
    tag: "bg-emerald-100 text-emerald-800",
  },
  pink: {
    label: "Pink",
    card: "bg-rose-50/80 border-rose-200",
    dot: "bg-rose-200 border-rose-300",
    tag: "bg-rose-100 text-rose-800",
  },
  purple: {
    label: "Purple",
    card: "bg-purple-50/80 border-purple-200",
    dot: "bg-purple-200 border-purple-300",
    tag: "bg-purple-100 text-purple-800",
  },
};

const Notes = () => {
  // Notes list & pagination state
  const [notes, setNotes] = useState([]);
  const [totalNotes, setTotalNotes] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("-1");
  const [refresh, setRefresh] = useState(0);
  const limit = 9;

  // Create form state
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");
  const [tagsInput, setTagsInput] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // View by ID & Delete modal state
  const [selectedNote, setSelectedNote] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // 1. Get all notes
  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const res = await getAllNotes({
          page,
          limit,
          search: debouncedSearch,
          sortBy,
          sortOrder,
        });
        setNotes(res.data?.notes || []);
        setTotalNotes(res.data?.totalNotes || 0);
        setTotalPages(res.data?.totalPages || 0);
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to load notes");
      } finally {
        setLoading(false);
      }
    };

    void fetchNotes();
  }, [page, debouncedSearch, sortBy, sortOrder, refresh]);

  // 2. Create note
  const handleCreateNote = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      return toast.error("Title is required");
    }
    if (title.trim().length > 150) {
      return toast.error("Title cannot exceed 150 characters");
    }
    if (!content.trim()) {
      return toast.error("Content is required");
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      setIsCreating(true);
      const res = await createNote({
        title: title.trim(),
        content: content.trim(),
        color,
        tags,
      });

      toast.success(res.data?.message || "Note created");
      setTitle("");
      setContent("");
      setColor("default");
      setTagsInput("");
      setShowForm(false);

      if (page !== 1) {
        setPage(1);
      } else {
        setRefresh((r) => r + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create note");
    } finally {
      setIsCreating(false);
    }
  };

  // 3. Get note by ID
  const handleViewNote = async (note) => {
    setSelectedNote(note);
    setLoadingDetail(true);
    try {
      const res = await getNoteById(note.id);
      if (res.data?.note) {
        setSelectedNote(res.data.note);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load note");
    } finally {
      setLoadingDetail(false);
    }
  };

  // 4. Delete note
  const handleDeleteNote = async (noteId) => {
    try {
      setIsDeleting(true);
      const res = await deleteNoteById(noteId);
      toast.success(res.data?.message || "Note deleted");

      setNoteToDelete(null);
      if (selectedNote?.id === noteId) {
        setSelectedNote(null);
      }

      if (notes.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setRefresh((r) => r + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete note");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notes</h1>
          <p className="text-sm text-slate-500">
            {totalNotes} {totalNotes === 1 ? "note" : "notes"} saved
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className={`inline-flex items-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm font-medium shadow-sm transition active:scale-95 sm:self-auto ${
            showForm
              ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
              : "bg-slate-900 text-white hover:bg-slate-800"
          }`}
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              New Note
            </>
          )}
        </button>
      </div>

      {/* Create Note Card */}
      {showForm && (
        <form
          onSubmit={handleCreateNote}
          className={`rounded-2xl border p-5 shadow-sm transition ${NOTE_COLORS[color].card}`}
        >
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Note title..."
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-transparent text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />

            <textarea
              rows={4}
              placeholder="Write your note here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full resize-none bg-transparent text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:outline-none"
            />

            <input
              type="text"
              placeholder="Tags (comma separated, e.g. work, idea, todo)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full border-t border-black/10 bg-transparent pt-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-3">
              {/* Color Picker */}
              <div className="flex items-center gap-2">
                {Object.entries(NOTE_COLORS).map(([key, theme]) => (
                  <button
                    key={key}
                    type="button"
                    title={theme.label}
                    onClick={() => setColor(key)}
                    className={`h-6 w-6 rounded-full border transition ${theme.dot} ${
                      color === key
                        ? "ring-2 ring-slate-900 ring-offset-1 scale-110"
                        : "hover:scale-105"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-black/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isCreating && (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {isCreating ? "Saving..." : "Save Note"}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Search & Sort Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search notes..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-800 outline-none transition focus:border-slate-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="createdAt">Created Date</option>
            <option value="title">Title</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="-1">Newest</option>
            <option value="1">Oldest</option>
          </select>
        </div>
      </div>

      {/* Notes Grid */}
      {notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <StickyNote className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-semibold text-slate-800">
            {debouncedSearch ? "No matching notes found" : "No notes yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {debouncedSearch
              ? "Try a different search keyword."
              : "Click 'New Note' to create your first note."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => {
            const theme = NOTE_COLORS[note.color] || NOTE_COLORS.default;
            return (
              <div
                key={note.id}
                className={`group relative rounded-2xl border p-5 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:shadow-md ${theme.card}`}
              >
                <button
                  type="button"
                  onClick={() => void handleViewNote(note)}
                  className="flex w-full cursor-pointer flex-col justify-between text-left"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-1 pr-14 text-base font-semibold text-slate-900">
                        {note.title}
                      </h3>
                    </div>

                    <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {note.content}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/5 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {note.tags?.slice(0, 3).map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${theme.tag}`}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {new Date(note.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </button>

                <div className="absolute right-4 top-4 flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => void handleViewNote(note)}
                    title="View note"
                    aria-label="View note"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-black/5 hover:text-slate-700"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteToDelete(note)}
                    title="Delete note"
                    aria-label="Delete note"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => {
              const pageNumber = index + 1;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={`h-8 min-w-8 rounded-lg px-2.5 text-sm font-medium transition ${
                    page === pageNumber
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-200/70"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* View Note Modal */}
      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close note dialog"
            onClick={() => setSelectedNote(null)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
          />
          <dialog
            open
            aria-labelledby="note-dialog-title"
            className={`relative z-10 w-full max-w-xl rounded-2xl border p-6 shadow-2xl ${
              (NOTE_COLORS[selectedNote.color] || NOTE_COLORS.default).card
            }`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-3">
              <div>
                <h2
                  id="note-dialog-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {selectedNote.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(selectedNote.createdAt).toLocaleString()}
                  {loadingDetail && " · Refreshing..."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-black/5 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {selectedNote.content}
            </div>

            {selectedNote.tags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {selectedNote.tags.map((tag, idx) => (
                  <span
                    key={`${tag}-${idx}`}
                    className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                      (NOTE_COLORS[selectedNote.color] || NOTE_COLORS.default)
                        .tag
                    }`}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2 border-t border-black/10 pt-4">
              <button
                type="button"
                onClick={() => setNoteToDelete(selectedNote)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </dialog>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {noteToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close delete confirmation"
            disabled={isDeleting}
            onClick={() => setNoteToDelete(null)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">Delete Note</h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {noteToDelete.title}
              </span>
              {"?"}
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setNoteToDelete(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleDeleteNote(noteToDelete.id)}
                className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isDeleting && (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                )}
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notes;
