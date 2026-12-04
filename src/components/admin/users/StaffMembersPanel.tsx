"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Camera, CalendarOff, MoreHorizontal, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import PhoneInput from "@/components/PhoneInput";
import { isPhMobile, phMobileDigits, PH_MOBILE_HINT } from "@/lib/phMobile";
import StaffRatingBlock from "@/components/staff/StaffRatingBlock";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import AvatarCropModal from "@/components/admin/users/AvatarCropModal";
import AdminLeaveRequestModal from "@/components/admin/users/AdminLeaveRequestModal";
import AdminTransferModal from "@/components/admin/users/AdminTransferModal";
import { getUpcomingApprovedLeaves } from "@/lib/supabase/queries/leaveRequests";
import { getUpcomingApprovedTransfers } from "@/lib/supabase/queries/branchTransferRequests";
import { toDateKey } from "@/lib/supabase/queries/staffShifts";
import { summarizeRatings } from "@/lib/reviews";
import { logQueryError } from "@/lib/supabase/logQueryError";
import { TABLE_HEAD, TABLE_ROW, TABLE_WRAP } from "@/components/admin/users/tableStyle";

type Branch = { id: string; name: string };

type StaffMember = {
  id: string;
  full_name: string;
  department: string;
  branch_id: string | null;
  phone: string | null;
  avatar_url: string | null;
  branches?: { name: string } | null;
};

const DEPARTMENTS = [
  "Nails",
  "Hair",
  "Clinic",
];

const empty = {
  full_name: "",
  department: DEPARTMENTS[0],
  branch_id: "",
  phone: "",
  avatar_url: "",
};

export default function StaffMembersPanel({ query = "" }: { query?: string }) {
  const supabase = createClient();
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [form, setForm] = useState(empty);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  // The row menu is placed on screen (not inside the table, which scrolls
  // sideways and would cut it off), opening upward near the bottom.
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  useEffect(() => {
    if (!menuOpenId) return;
    // Ignore the scroll that a click itself can cause, right after opening.
    const openedAt = Date.now();
    const close = () => {
      if (Date.now() - openedAt > 300) setMenuOpenId(null);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menuOpenId]);
  function toggleMenu(id: string, button: HTMLElement) {
    if (menuOpenId === id) return setMenuOpenId(null);
    const r = button.getBoundingClientRect();
    const MENU_H = 240;
    const top = r.bottom + 4 + MENU_H > window.innerHeight ? Math.max(8, r.top - 4 - MENU_H) : r.bottom + 4;
    setMenuPos({ top, right: Math.max(8, window.innerWidth - r.right) });
    setMenuOpenId(id);
  }
  const [leaveTarget, setLeaveTarget] = useState<StaffMember | null>(null);
  const [leaveSavedMsg, setLeaveSavedMsg] = useState<string | null>(null);
  const [transferTarget, setTransferTarget] = useState<StaffMember | null>(null);
  const [transferSavedMsg, setTransferSavedMsg] = useState<string | null>(null);
  const [leaveDatesByStaff, setLeaveDatesByStaff] = useState<Record<string, string[]>>({});
  const [transfersByStaff, setTransfersByStaff] = useState<Record<string, { dates: string[]; branchName: string }>>({});
  const [ratings, setRatings] = useState<Record<string, { average: number; count: number }>>({});
  const [reviewsTarget, setReviewsTarget] = useState<StaffMember | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from("staff_members")
      .select("*, branches(name)")
      .order("full_name");
    setMembers((data as StaffMember[]) ?? []);
    setLoading(false);
  }

  async function loadRatings() {
    const { data, error } = await supabase
      .from("reviews")
      .select("staff_id, rating")
      .eq("target_type", "staff")
      .in("status", ["visible", "flagged"])
      .not("staff_id", "is", null);
    if (error) logQueryError("loadRatings", error);
    const byStaff: Record<string, number[]> = {};
    for (const r of (data ?? []) as { staff_id: string; rating: number }[]) (byStaff[r.staff_id] ??= []).push(r.rating);
    setRatings(
      Object.fromEntries(Object.entries(byStaff).map(([id, list]) => [id, (({ average, count }) => ({ average, count }))(summarizeRatings(list))]))
    );
  }

  async function loadLeaves() {
    const rows = await getUpcomingApprovedLeaves(supabase);
    const todayKey = toDateKey(new Date());
    const map: Record<string, string[]> = {};
    for (const row of rows) {
      const upcoming = row.dates.filter((d) => d >= todayKey);
      if (upcoming.length === 0) continue;
      map[row.staff_member_id] = [...(map[row.staff_member_id] ?? []), ...upcoming].sort();
    }
    setLeaveDatesByStaff(map);
  }

  async function loadTransfers() {
    const rows = await getUpcomingApprovedTransfers(supabase);
    const todayKey = toDateKey(new Date());
    const map: Record<string, { dates: string[]; branchName: string }> = {};
    for (const row of rows) {
      const upcoming = row.dates.filter((d) => d >= todayKey);
      if (upcoming.length === 0) continue;
      const existing = map[row.staff_member_id];
      map[row.staff_member_id] = {
        dates: [...(existing?.dates ?? []), ...upcoming].sort(),
        branchName: row.branch_name,
      };
    }
    setTransfersByStaff(map);
  }

  useEffect(() => {
    load();
    loadRatings();
    loadLeaves();
    loadTransfers();
    supabase.from("branches").select("id, name").order("name")
      .then(({ data }) => setBranches(data ?? []));
  }, []);

  function formatDateRange(dates: string[]) {
    const unique = Array.from(new Set(dates)).sort();
    const fmt = (key: string) => {
      const [y, m, d] = key.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    };
    if (unique.length === 1) return fmt(unique[0]);
    return `${fmt(unique[0])} – ${fmt(unique[unique.length - 1])}`;
  }

  function formatLeaveBadge(dates: string[]) {
    return `On leave: ${formatDateRange(dates)}`;
  }

  function formatTransferBadge(t: { dates: string[]; branchName: string }) {
    return `Transferred to ${t.branchName}: ${formatDateRange(t.dates)}`;
  }

  function openAdd() {
    setEditing(null);
    setForm(empty);
    setAvatarFile(null);
    setAvatarPreview(null);
    setMsg(null);
    setModalOpen(true);
  }

  function openEdit(m: StaffMember) {
    setEditing(m);
    setForm({
      full_name: m.full_name,
      department: m.department,
      branch_id: m.branch_id ?? "",
      phone: m.phone ?? "",
      avatar_url: m.avatar_url ?? "",
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setMsg(null);
    setModalOpen(true);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropSrc(URL.createObjectURL(file));
    e.target.value = "";
  }

  function handleCropDone(blob: Blob) {
    const url = URL.createObjectURL(blob);
    setAvatarPreview(url);
    setAvatarFile(new File([blob], "avatar.jpg", { type: "image/jpeg" }));
    setCropSrc(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!isPhMobile(form.phone)) { setMsg(PH_MOBILE_HINT); return; }
    setSaving(true);
    setMsg(null);

    let avatar_url = form.avatar_url;

    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop();
      const path = `staff/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, avatarFile, { upsert: true });
      if (upErr) { setMsg(upErr.message); setSaving(false); return; }
      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
      avatar_url = urlData.publicUrl;
    }

    const payload = {
      full_name: form.full_name.trim(),
      department: form.department,
      branch_id: form.branch_id || null,
      phone: phMobileDigits(form.phone) || null,
      avatar_url: avatar_url || null,
    };

    if (editing) {
      const { error } = await supabase.from("staff_members").update(payload).eq("id", editing.id);
      if (error) { setMsg(error.message); setSaving(false); return; }
    } else {
      const { error } = await supabase.from("staff_members").insert(payload);
      if (error) { setMsg(error.message); setSaving(false); return; }
    }

    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function handleDelete(id: string) {
    setConfirmDeleteId(id);
  }

  async function confirmDeleteStaff() {
    if (!confirmDeleteId) return;
    await supabase.from("staff_members").delete().eq("id", confirmDeleteId);
    setConfirmDeleteId(null);
    load();
  }

  const displayAvatar = avatarPreview ?? (editing?.avatar_url || null);

  const filtered = query.trim()
    ? members.filter((m) =>
        m.full_name.toLowerCase().includes(query.toLowerCase()) ||
        m.department.toLowerCase().includes(query.toLowerCase()) ||
        (m.branches as { name: string } | null)?.name?.toLowerCase().includes(query.toLowerCase())
      )
    : members;

  return (
    <div>
      {leaveSavedMsg && (
        <div className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{leaveSavedMsg}</div>
      )}
      {transferSavedMsg && (
        <div className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{transferSavedMsg}</div>
      )}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-base text-ink/50">{members.length} staff member{members.length !== 1 ? "s" : ""}</p>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white hover:bg-coral-dark"
        >
          <Plus className="h-4 w-4" /> Add Staff
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-ink/40">Loading...</p>
      ) : members.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink/40">No staff members yet.</p>
      ) : filtered.length === 0 && query.trim() ? (
        <p className="py-12 text-center text-sm text-ink/40">No staff members match your search.</p>
      ) : (
        <div className={TABLE_WRAP}>
          <table className="w-full text-base">
            <thead>
              <tr className={TABLE_HEAD}>
                <th className="px-4 py-3 text-left">Staff</th>
                <th className="px-4 py-3 text-left">Department</th>
                <th className="px-4 py-3 text-left">Branch</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Rating</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} className={TABLE_ROW}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-base font-bold text-coral-dark overflow-hidden">
                        {m.avatar_url
                          ? <Image src={m.avatar_url} alt={m.full_name} fill className="object-cover" />
                          : m.full_name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <span className="font-medium text-ink">{m.full_name}</span>
                        {leaveDatesByStaff[m.id] && (
                          <p className="mt-0.5 text-xs font-medium text-amber-600">
                            {formatLeaveBadge(leaveDatesByStaff[m.id])}
                          </p>
                        )}
                        {transfersByStaff[m.id] && (
                          <p className="mt-0.5 text-xs font-medium text-blue-600">
                            {formatTransferBadge(transfersByStaff[m.id])}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink/60">{m.department}</td>
                  <td className="px-4 py-3 text-ink/60">
                    {(m.branches as { name: string } | null)?.name ?? <span className="text-ink/30">—</span>}
                  </td>
                  <td className="px-4 py-3 text-ink/60">{m.phone ?? <span className="text-ink/30">—</span>}</td>
                  <td className="px-4 py-3 text-ink/60">
                    <button
                      type="button"
                      onClick={() => setReviewsTarget(m)}
                      aria-label={`View reviews for ${m.full_name}`}
                      className="hover:text-coral-dark hover:underline"
                    >
                      {ratings[m.id] ? (
                        <>★ {ratings[m.id].average} · {ratings[m.id].count}</>
                      ) : (
                        <span className="text-ink/30">—</span>
                      )}
                    </button>
                  </td>
                  <td className="relative px-4 py-3 text-right">
                    <button
                      onClick={(e) => toggleMenu(m.id, e.currentTarget)}
                      aria-label={`Actions for ${m.full_name}`}
                      aria-expanded={menuOpenId === m.id}
                      className="rounded-full p-2 text-ink/40 hover:bg-blush hover:text-ink"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                    {menuOpenId === m.id && menuPos && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setMenuOpenId(null)} />
                        <div role="menu" className="fixed z-50 w-44 overflow-hidden rounded-xl border border-ink/10 bg-white text-left shadow-lg" style={{ top: menuPos.top, right: menuPos.right }}>
                          <button
                            onClick={() => { setMenuOpenId(null); setTransferTarget(m); }}
                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-base text-ink/70 hover:bg-blush"
                          >
                            <ArrowLeftRight className="h-4 w-4" /> Transfer
                          </button>
                          <button
                            onClick={() => { setMenuOpenId(null); setLeaveTarget(m); }}
                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-base text-ink/70 hover:bg-blush"
                          >
                            <CalendarOff className="h-4 w-4" /> Leave
                          </button>
                          <button
                            onClick={() => { setMenuOpenId(null); setReviewsTarget(m); }}
                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-base text-ink/70 hover:bg-blush"
                          >
                            <Star className="h-4 w-4" /> Reviews
                          </button>
                          <div className="border-t border-ink/10" />
                          <button
                            onClick={() => { setMenuOpenId(null); openEdit(m); }}
                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-base text-ink/70 hover:bg-blush"
                          >
                            <Pencil className="h-4 w-4" /> Edit
                          </button>
                          <button
                            onClick={() => { setMenuOpenId(null); handleDelete(m.id); }}
                            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-base text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" /> Delete
                          </button>
                        </div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reviewsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setReviewsTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Reviews for ${reviewsTarget.full_name}`}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-blush/40 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-semibold text-ink">{reviewsTarget.full_name}</h2>
              <button onClick={() => setReviewsTarget(null)} aria-label="Close" className="text-ink/40 hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <StaffRatingBlock key={reviewsTarget.id} staffId={reviewsTarget.id} showManageLink includeHidden />
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">{editing ? "Edit Staff" : "Add Staff Member"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-ink/40 hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Avatar */}
            <div className="mt-5 flex justify-center">
              <div className="relative">
                <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-blush text-2xl font-bold text-coral-dark overflow-hidden">
                  {displayAvatar
                    ? <Image src={displayAvatar} alt="preview" fill className="object-cover" />
                    : (form.full_name.charAt(0).toUpperCase() || "?")}
                </span>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-coral text-white shadow hover:bg-coral-dark"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </div>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-medium uppercase text-ink/40">Full Name</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm outline-none focus:border-coral"
                />
              </div>
              <div>
                <label className="text-xs font-medium uppercase text-ink/40">Department</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm outline-none focus:border-coral"
                >
                  {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium uppercase text-ink/40">Branch</label>
                <select
                  required
                  value={form.branch_id}
                  onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm outline-none focus:border-coral"
                >
                  <option value="">— Select branch —</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium uppercase text-ink/40">Phone Number</label>
                <PhoneInput
                  value={form.phone}
                  onChange={(phone) => setForm({ ...form, phone })}
                  className="mt-1 w-full rounded-lg border border-ink/15 px-3 py-2 text-sm outline-none focus:border-coral"
                />
              </div>

              {msg && <p className="text-sm text-red-600">{msg}</p>}

              <div className="flex gap-3 border-t border-ink/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink/70 hover:border-coral"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white hover:bg-coral-dark disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Add Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cropSrc && (
        <AvatarCropModal
          src={cropSrc}
          onDone={handleCropDone}
          onCancel={() => setCropSrc(null)}
        />
      )}

      {leaveTarget && (
        <AdminLeaveRequestModal
          staffMemberId={leaveTarget.id}
          staffMemberName={leaveTarget.full_name}
          staffMemberDepartment={leaveTarget.department}
          branchId={leaveTarget.branch_id}
          onClose={() => setLeaveTarget(null)}
          onSaved={() => {
            setLeaveSavedMsg(`Leave request submitted for ${leaveTarget.full_name}.`);
            setLeaveTarget(null);
            loadLeaves();
            setTimeout(() => setLeaveSavedMsg(null), 6000);
          }}
        />
      )}

      {transferTarget && (
        <AdminTransferModal
          staffMemberId={transferTarget.id}
          staffMemberName={transferTarget.full_name}
          staffMemberDepartment={transferTarget.department}
          homeBranchId={transferTarget.branch_id}
          onClose={() => setTransferTarget(null)}
          onSaved={() => {
            setTransferSavedMsg(`${transferTarget.full_name} transferred successfully.`);
            setTransferTarget(null);
            loadTransfers();
            setTimeout(() => setTransferSavedMsg(null), 6000);
          }}
        />
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 mx-auto">
              <Trash2 className="h-6 w-6 text-red-500" />
            </div>
            <h3 className="mt-4 text-center text-lg font-semibold text-ink">Remove Staff Member?</h3>
            <p className="mt-2 text-center text-sm text-ink/50">This will permanently delete the staff member. This action cannot be undone.</p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={confirmDeleteStaff}
                className="w-full rounded-full bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600"
              >
                Yes, Remove
              </button>
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="w-full rounded-full border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink/70 hover:border-coral"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
