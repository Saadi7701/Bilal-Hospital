import React, { FormEvent, useCallback, useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "../ui/Modal";

interface LabOrderDeleteButtonProps {
  orderId: string;
  onDeleted: () => void;
  className: string;
}

export const LabOrderDeleteButton: React.FC<LabOrderDeleteButtonProps> = ({
  orderId,
  onDeleted,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const closeModal = useCallback(() => {
    if (isDeleting) return;
    setIsOpen(false);
    setPassword("");
    setError("");
  }, [isDeleting]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/lab-orders?id=${encodeURIComponent(orderId)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Failed to delete lab order (${response.status}).`);
      }

      setIsOpen(false);
      setPassword("");
      onDeleted();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete lab order.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className={className}>
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </button>
      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title="Confirm lab order deletion"
        subtitle="This action cannot be undone."
        maxWidth="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Deletion password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              disabled={isDeleting}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-200 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeModal}
              disabled={isDeleting}
              className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isDeleting || !password}
              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Confirm delete"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
