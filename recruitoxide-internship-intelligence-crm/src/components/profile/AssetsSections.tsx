"use client";

import { useState, type FormEvent } from "react";
import {
  Link2,
  Plus,
  Trash2,
  ExternalLink,
  FileText,
  Upload,
  StickyNote,
  Eye,
} from "lucide-react";
import { Card, CardHeader, Button, Input, Select, Textarea, Modal, Badge, useToast } from "@/components/ui";
import type { InternLink, InternDocument, Note } from "@/lib/types";
import { fmtBytes, fmtDate, DOC_TYPE_LABELS } from "@/lib/performanceUtils";

/* ─── Links ───────────────────────────────────────────────────────────── */

export function LinksSection({
  internId,
  links,
  onChanged,
}: {
  internId: string;
  links: InternLink[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      toast("Link name and URL are required.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/interns/${internId}/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url }),
      });
      if (!res.ok) {
        toast("Failed to add link.", "error");
        return;
      }
      toast("Link added.");
      setName("");
      setUrl("");
      setOpen(false);
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function remove(linkId: string) {
    const res = await fetch(`/api/interns/${internId}/links?linkId=${linkId}`, { method: "DELETE" });
    if (res.ok) {
      toast("Link removed.");
      onChanged();
    }
  }

  return (
    <Card>
      <CardHeader
        title="Links"
        subtitle="LinkedIn, portfolio, CRM boards, sheets…"
        action={
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Link
          </Button>
        }
      />
      <div className="divide-y divide-[#F0F3F8]">
        {links.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-slate-400">No links added yet.</p>
        )}
        {links.map((l) => (
          <div key={l.id} className="flex items-center justify-between px-5 py-3">
            <a
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 text-sm font-medium text-[#0B1F3B] hover:text-[#1DB7A6]"
            >
              <Link2 className="h-4 w-4 text-[#1DB7A6]" />
              {l.name}
              <ExternalLink className="h-3 w-3 text-slate-300" />
            </a>
            <button onClick={() => remove(l.id)} className="text-slate-300 hover:text-red-500">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add Link">
        <form onSubmit={add} className="space-y-4">
          <Input label="Link Name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="LinkedIn Profile" />
          <Input label="URL *" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://linkedin.com/in/…" />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="teal" loading={saving}>Add Link</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

/* ─── Documents ───────────────────────────────────────────────────────── */

export function DocumentsSection({
  internId,
  documents,
  onChanged,
}: {
  internId: string;
  documents: InternDocument[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [docType, setDocType] = useState("resume");
  const [file, setFile] = useState<File | null>(null);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      toast("Please choose a file.", "error");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("docType", docType);
      const res = await fetch(`/api/interns/${internId}/documents`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Upload failed.", "error");
        return;
      }
      toast("Document uploaded.");
      setFile(null);
      setOpen(false);
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function remove(documentId: string) {
    if (!confirm("Delete this document?")) return;
    const res = await fetch(`/api/interns/${internId}/documents?documentId=${documentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast("Document deleted.");
      onChanged();
    }
  }

  return (
    <Card>
      <CardHeader
        title="Documents"
        subtitle="Resume, offer letter, CNIC & other files"
        action={
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <Upload className="h-4 w-4" /> Upload
          </Button>
        }
      />
      <div className="divide-y divide-[#F0F3F8]">
        {documents.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-slate-400">No documents uploaded yet.</p>
        )}
        {documents.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-3 px-5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-4 w-4 shrink-0 text-[#1DB7A6]" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#0B1F3B]">{d.fileName}</p>
                <p className="text-xs text-slate-400">
                  {DOC_TYPE_LABELS[d.docType]} · {fmtBytes(d.sizeBytes)} · {fmtDate(d.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={d.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-[#1DB7A6]"
                title="View / download"
              >
                <Eye className="h-4 w-4" />
              </a>
              <button onClick={() => remove(d.id)} className="rounded-lg p-1.5 text-slate-300 hover:bg-red-50 hover:text-red-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Upload Document">
        <form onSubmit={upload} className="space-y-4">
          <Select label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="resume">Resume</option>
            <option value="offer_letter">Offer Letter</option>
            <option value="cnic">CNIC</option>
            <option value="other">Other</option>
          </Select>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#E5EAF0] bg-[#F7F9FC] px-3 py-3 text-sm text-slate-500 hover:border-[#1DB7A6]">
            <Upload className="h-4 w-4" />
            <span className="truncate">{file ? file.name : "Choose a file (max 10 MB)"}</span>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="teal" loading={saving}>Upload</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

/* ─── Notes & timeline ────────────────────────────────────────────────── */

export function NotesSection({
  internId,
  notes,
  onChanged,
}: {
  internId: string;
  notes: Note[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      toast("Note text is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/interns/${internId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      if (!res.ok) {
        toast("Failed to add note.", "error");
        return;
      }
      toast("Note added to timeline.");
      setTitle("");
      setBody("");
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function remove(noteId: string) {
    const res = await fetch(`/api/interns/${internId}/notes?noteId=${noteId}`, { method: "DELETE" });
    if (res.ok) {
      toast("Note deleted.");
      onChanged();
    }
  }

  return (
    <Card>
      <CardHeader title="Notes & Timeline" subtitle="Observations, milestones, coaching notes" />
      <form onSubmit={add} className="space-y-3 border-b border-[#E5EAF0] p-5">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Week 2 check-in" />
        <Textarea label="Note *" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What happened, what was observed…" />
        <div className="flex justify-end">
          <Button type="submit" variant="teal" loading={saving}>
            <StickyNote className="h-4 w-4" /> Add Note
          </Button>
        </div>
      </form>
      <div className="space-y-0 p-5">
        {notes.length === 0 && <p className="py-4 text-center text-sm text-slate-400">No notes yet.</p>}
        {notes.map((n, idx) => (
          <div key={n.id} className="relative flex gap-4 pb-6 last:pb-0">
            <div className="flex flex-col items-center">
              <div className="mt-1 h-2.5 w-2.5 rounded-full bg-[#1DB7A6]" />
              {idx < notes.length - 1 && <div className="w-px flex-1 bg-[#E5EAF0]" />}
            </div>
            <div className="flex-1 pb-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  {n.title && <p className="text-sm font-semibold text-[#0B1F3B]">{n.title}</p>}
                  <Badge className="mt-0.5 border-slate-200 bg-slate-50 text-slate-500">
                    {fmtDate(n.createdAt)}
                  </Badge>
                </div>
                <button onClick={() => remove(n.id)} className="text-slate-300 hover:text-red-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">{n.body}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
