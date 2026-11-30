import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Plus,
  Search,
  Trash2,
  X,
  Loader2,
  FileText,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  StickyNote,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";

import Loading from "../components/Loading";
import { handleApiError } from "../utils/handleApiError";
import {
  createNote,
  deleteNoteById,
  getAllNotes,
  getNoteById,
  CARD_COLORS,
} from "../services/notesService";

const Notes = () => {
  const [notes, setNotes] = useState([]);
  const [totalNotes, setTotalNotes] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("-1");
  const [reload, setReload] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isViewingNote, setIsViewingNote] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: "",
      content: "",
      color: "default",
      tags: "",
    },
  });

  // Get all notes
  useEffect(() => {
    let isActive = true;

    const timer = setTimeout(async () => {
      try {
        const res = await getAllNotes({
          page,
          limit: 9,
          search: search.trim(),
          sortBy,
          sortOrder,
        });

        if (!isActive) return;

        setNotes(res.data?.notes || []);
        setTotalNotes(res.data?.totalNotes || 0);
        setTotalPages(res.data?.totalPages || 0);
      } catch (error) {
        if (isActive) {
          toast.error(error.response?.data?.message || "Failed to load notes");
        }
      } finally {
        if (isActive) setLoading(false);
      }
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [page, search, sortBy, sortOrder, reload]);

  // Create note
  const onSubmit = async (data) => {
    try {
      const tagsArray = data.tags
        ? data.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
            .slice(0, 10)
        : [];

      const res = await createNote({
        title: data.title,
        content: data.content,
        color: data.color,
        tags: tagsArray,
      });

      toast.success(res.data?.message || "Note created");

      reset();
      setShowForm(false);
      setPage(1);
      setReload((prev) => prev + 1);
    } catch (error) {
      const message = handleApiError(error, setError);
      if (message) toast.error(message);
    }
  };

  // View note
  const handleViewNote = async (id) => {
    setIsViewingNote(true);
    setSelectedNote(null);

    try {
      const res = await getNoteById(id);
      setSelectedNote(res.data?.note || null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load note");
      setSelectedNote(null);
    } finally {
      setIsViewingNote(false);
    }
  };

  // Delete note
  const handleDeleteNote = async () => {
    try {
      setIsDeleting(true);

      const res = await deleteNoteById(deleteId);

      toast.success(res.data?.message || "Note deleted");

      setDeleteId(null);
      setSelectedNote(null);

      if (notes.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        setReload((prev) => prev + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete note");
    } finally {
      setIsDeleting(false);
    }
  };

  // Close create form
  const handleCloseForm = () => {
    reset();
    setShowForm(false);
  };

  if (loading) return <Loading />;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <StickyNote size={21} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                My Notes
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Keep your thoughts and ideas organized.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          {showForm ? <X size={17} /> : <Plus size={18} />}
          {showForm ? "Close Form" : "Create Note"}
        </button>
      </div>

      {/* Notes Summary */}
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <FileText size={21} />
        </div>

        <div>
          <p className="text-sm text-slate-500">Total notes</p>
          <p className="text-xl font-bold text-slate-900">{totalNotes}</p>
        </div>
      </div>

      {/* Create Note Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Create a new note
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add your thoughts, ideas, or important information.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCloseForm}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Note title
            </label>

            <input
              id="title"
              type="text"
              placeholder="Enter a title..."
              {...register("title", {
                required: "Title is required",
                maxLength: {
                  value: 150,
                  message: "Maximum 150 characters",
                },
              })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
            />

            {errors.title && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Content */}
          <div>
            <label
              htmlFor="content"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Description
            </label>

            <textarea
              id="content"
              rows={5}
              placeholder="Write something worth remembering..."
              {...register("content", {
                required: "Content is required",
              })}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
            />

            {errors.content && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.content.message}
              </p>
            )}
          </div>

          {/* Color and Tags */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="color"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Note color
              </label>

              <select
                id="color"
                {...register("color")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
              >
                <option value="default">Default (White)</option>
                <option value="yellow">Yellow</option>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="pink">Pink</option>
                <option value="purple">Purple</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="tags"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Tags
              </label>

              <input
                id="tags"
                type="text"
                placeholder="work, ideas, personal"
                {...register("tags")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCloseForm}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {isSubmitting ? "Saving..." : "Save Note"}
            </button>
          </div>
        </form>
      )}

      {/* Search and Sort */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search your notes..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
          />
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 sm:flex-none">
            <ArrowUpDown
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-600 outline-none transition hover:bg-slate-50 focus:border-blue-500"
            >
              <option value="createdAt">Date</option>
              <option value="title">Title</option>
            </select>
          </div>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none transition hover:bg-slate-50 focus:border-blue-500 sm:flex-none"
          >
            <option value="-1">Newest first</option>
            <option value="1">Oldest first</option>
          </select>
        </div>
      </div>

      {/* Notes Grid */}
      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <StickyNote size={26} />
          </div>

          <h3 className="mt-4 text-base font-semibold text-slate-800">
            {search ? "No matching notes" : "No notes yet"}
          </h3>

          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            {search
              ? "Try another search term to find your notes."
              : "Create your first note to keep your important thoughts organized."}
          </p>

          {!search && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus size={16} />
              Create your first note
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <article
              key={note.id}
              className={`group relative flex min-h-52 flex-col rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${
                CARD_COLORS[note.color] || CARD_COLORS.default
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleViewNote(note.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <h3 className="line-clamp-1 text-base font-semibold text-slate-900">
                    {note.title}
                  </h3>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteId(note.id)}
                  aria-label={`Delete ${note.title}`}
                  className="rounded-lg p-2 text-slate-400 opacity-100 transition hover:bg-red-100 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Card Content */}
              <button
                type="button"
                onClick={() => void handleViewNote(note.id)}
                className="mt-3 flex-1 text-left"
              >
                <p className="line-clamp-4 whitespace-pre-line text-sm leading-6 text-slate-600">
                  {note.content}
                </p>
              </button>

              {/* Card Footer */}
              <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-black/5 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {note.tags?.slice(0, 3).map((tag) => (
                    <span
                      key={`${note.id}-${tag}`}
                      className="rounded-md bg-black/5 px-2 py-1 text-xs font-medium text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                  <CalendarDays size={13} />
                  {new Date(note.createdAt).toLocaleDateString()}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Page <span className="font-semibold text-slate-800">{page}</span> of{" "}
            <span className="font-semibold text-slate-800">{totalPages}</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((prev) => prev - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((prev) => prev + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* View Note Modal */}
      {(isViewingNote || selectedNote) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div
            className={`w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl ${
              selectedNote
                ? CARD_COLORS[selectedNote.color] || CARD_COLORS.default
                : "border-slate-200 bg-white"
            }`}
          >
            {isViewingNote && (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="animate-spin text-indigo-600" size={28} />
                <p className="mt-3 text-sm text-slate-500">Loading note...</p>
              </div>
            )}
            {selectedNote && (
              <>
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
                  <div className="min-w-0">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Note details
                    </p>

                    <h2 className="wrap-break-word text-xl font-bold text-slate-900">
                      {selectedNote.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedNote(null)}
                    className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-black/5 hover:text-slate-900"
                    aria-label="Close note"
                  >
                    <X size={19} />
                  </button>
                </div>

                {/* Content */}
                <div className="max-h-[60vh] overflow-y-auto p-5">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                    {selectedNote.content}
                  </p>

                  {/* Tags */}
                  {selectedNote.tags?.length > 0 && (
                    <div className="mt-6 border-t border-black/10 pt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Tags
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {selectedNote.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg bg-black/5 px-3 py-1.5 text-xs font-medium text-slate-700"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Created Date */}
                  <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    {new Date(selectedNote.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 border-t border-black/10 p-4">
                  <button
                    type="button"
                    onClick={() => setDeleteId(selectedNote.id)}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedNote(null)}
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={21} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Delete this note?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              This action cannot be undone. Are you sure you want to permanently
              delete this note?
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteId(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleDeleteNote()}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isDeleting && <Loader2 size={16} className="animate-spin" />}
                {isDeleting ? "Deleting..." : "Delete note"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notes;
