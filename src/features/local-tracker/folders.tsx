"use client";

import {
  IconCheck,
  IconFolder,
  IconFolderPlus,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import type { Folder, TrackerCommand } from "./model";
import styles from "./tracker.module.css";

export type FolderFilter = "all" | "unfiled" | string;
export type FolderPerform = (command: TrackerCommand) => Promise<boolean>;

export function filterByFolder<T extends { folderId?: string }>(
  items: readonly T[],
  filter: FolderFilter,
  folders: readonly Folder[],
): T[] {
  if (filter === "all") return [...items];
  if (filter === "unfiled") {
    const valid = new Set(folders.map((folder) => folder.id));
    return items.filter((item) => !item.folderId || !valid.has(item.folderId));
  }
  return items.filter((item) => item.folderId === filter);
}

export function FolderBar({
  folders,
  selected,
  showUnfiled,
  onSelect,
  onManage,
}: {
  folders: readonly Folder[];
  selected: FolderFilter;
  showUnfiled: boolean;
  onSelect: (filter: FolderFilter) => void;
  onManage: () => void;
}) {
  if (folders.length === 0) return null;
  return (
    <div
      className={styles.folderBar}
      role="group"
      aria-label="Filter by folder"
    >
      <button
        type="button"
        className={styles.folderChip}
        aria-pressed={selected === "all"}
        onClick={() => onSelect("all")}
      >
        All
      </button>
      {folders.map((folder) => (
        <button
          key={folder.id}
          type="button"
          className={styles.folderChip}
          aria-pressed={selected === folder.id}
          onClick={() => onSelect(folder.id)}
        >
          <IconFolder size={15} aria-hidden="true" />
          {folder.name}
        </button>
      ))}
      {showUnfiled && (
        <button
          type="button"
          className={styles.folderChip}
          aria-pressed={selected === "unfiled"}
          onClick={() => onSelect("unfiled")}
        >
          Unfiled
        </button>
      )}
      <button
        type="button"
        className={styles.folderChip}
        onClick={onManage}
        aria-label="Manage folders"
      >
        <IconFolderPlus size={15} aria-hidden="true" />
        Manage
      </button>
    </div>
  );
}

export function ManageFoldersDialog({
  open,
  folders,
  today,
  pending,
  perform,
  onClose,
}: {
  open: boolean;
  folders: readonly Folder[];
  today: string;
  pending: boolean;
  perform: FolderPerform;
  onClose: () => void;
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const done = await perform({
      type: "folderAdd",
      name: trimmed,
      expectedToday: today,
    });
    if (done) setNewName("");
  }

  async function saveRename(folderId: string) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const done = await perform({
      type: "folderRename",
      folderId,
      name: trimmed,
      expectedToday: today,
    });
    if (done) {
      setEditingId(null);
      setEditName("");
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Folders"
      onClose={() => {
        setEditingId(null);
        onClose();
      }}
      actions={
        <button
          type="button"
          className={styles.button}
          onClick={() => {
            setEditingId(null);
            onClose();
          }}
        >
          Done
        </button>
      }
    >
      <div className={styles.stack}>
        <form className={styles.form} onSubmit={createFolder}>
          <div>
            <label htmlFor="new-folder-name">New folder</label>
            <div className={styles.actions}>
              <input
                id="new-folder-name"
                type="text"
                maxLength={60}
                placeholder="e.g. Morning, Health, Work"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                disabled={pending}
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                className={styles.primary}
                disabled={pending || !newName.trim()}
              >
                Create
              </button>
            </div>
          </div>
        </form>
        {folders.length === 0 ? (
          <p className={styles.hint}>
            No folders yet. Create one to group your habits and quits.
          </p>
        ) : (
          folders.map((folder) => (
            <div key={folder.id} className={styles.archivedRow}>
              {editingId === folder.id ? (
                <div className={styles.actions} style={{ width: "100%" }}>
                  <input
                    type="text"
                    maxLength={60}
                    aria-label={`Rename ${folder.name}`}
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void saveRename(folder.id);
                      } else if (event.key === "Escape") {
                        setEditingId(null);
                      }
                    }}
                    autoFocus
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={pending || !editName.trim()}
                    onClick={() => void saveRename(folder.id)}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <strong>
                      <IconFolder
                        size={16}
                        className={styles.habitIcon}
                        aria-hidden="true"
                      />
                      {folder.name}
                    </strong>
                  </div>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.button}
                      disabled={pending}
                      aria-label={`Rename ${folder.name}`}
                      onClick={() => {
                        setEditingId(folder.id);
                        setEditName(folder.name);
                      }}
                    >
                      <IconPencil size={16} aria-hidden="true" />
                      Rename
                    </button>
                    <button
                      type="button"
                      className={styles.dangerOutline}
                      disabled={pending}
                      aria-label={`Delete folder ${folder.name}`}
                      onClick={() =>
                        void perform({
                          type: "folderDelete",
                          folderId: folder.id,
                          expectedToday: today,
                        })
                      }
                    >
                      <IconTrash size={16} aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
        {folders.length > 0 && (
          <p className={styles.hint}>
            Deleting a folder keeps all of its habits and quits unfiled.
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}

export function MoveToFolderDialog({
  open,
  itemName,
  currentFolderId,
  folders,
  today,
  pending,
  perform,
  onSelectFolder,
  onClose,
}: {
  open: boolean;
  itemName: string;
  currentFolderId?: string;
  folders: readonly Folder[];
  today: string;
  pending: boolean;
  perform: FolderPerform;
  onSelectFolder: (folderId: string | null) => Promise<boolean>;
  onClose: () => void;
}) {
  const [newName, setNewName] = useState("");

  async function createAndKeepOpen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const done = await perform({
      type: "folderAdd",
      name: trimmed,
      expectedToday: today,
    });
    if (done) setNewName("");
  }

  return (
    <ConfirmDialog
      open={open}
      title={`Move "${itemName}" to folder`}
      onClose={onClose}
      actions={
        <button type="button" className={styles.button} onClick={onClose}>
          Close
        </button>
      }
    >
      <div className={styles.stack}>
        <div className={styles.actions}>
          <button
            type="button"
            className={currentFolderId ? styles.button : styles.primary}
            disabled={pending}
            onClick={() =>
              void onSelectFolder(null).then((ok) => ok && onClose())
            }
          >
            {!currentFolderId && <IconCheck size={16} aria-hidden="true" />}
            No folder (Unfiled)
          </button>
          {folders.map((folder) => {
            const active = currentFolderId === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                className={active ? styles.primary : styles.button}
                disabled={pending}
                onClick={() =>
                  void onSelectFolder(folder.id).then((ok) => ok && onClose())
                }
              >
                {active ? (
                  <IconCheck size={16} aria-hidden="true" />
                ) : (
                  <IconFolder size={16} aria-hidden="true" />
                )}
                {folder.name}
              </button>
            );
          })}
        </div>
        <form className={styles.form} onSubmit={createAndKeepOpen}>
          <div>
            <label htmlFor="quick-folder-name">Create a new folder</label>
            <div className={styles.actions}>
              <input
                id="quick-folder-name"
                type="text"
                maxLength={60}
                placeholder="Folder name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                disabled={pending}
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                className={styles.button}
                disabled={pending || !newName.trim()}
              >
                <IconFolderPlus size={16} aria-hidden="true" />
                Add
              </button>
            </div>
          </div>
        </form>
      </div>
    </ConfirmDialog>
  );
}
