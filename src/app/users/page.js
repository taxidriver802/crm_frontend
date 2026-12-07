"use client";

import { AdminOnly } from "@/components/workspace/admin-only";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { useConfirmModal } from "@/components/modals/confirm-modal";
import { InviteUserModal } from "@/components/modals/invite-user-modal";
import {
  AccountHistoryModal,
  LinkHandoffModal,
} from "@/components/modals/account-modals";
import { api } from "@/lib/api";
import { TableRowSkeleton } from "@/components/loading/loadingSkeletons";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/error-boundary";
import { DataTable, Td } from "@/components/ui/data-table";
import { PageToolbar } from "@/components/page-toolbar";
import { Segmented } from "@/components/ui/segmented";
import { Icon } from "@/components/icons";

/** 12rem — matches `min-w-[12rem]` menus */
const TABLE_DROPDOWN_MENU_WIDTH_PX = 192;
const TABLE_DROPDOWN_MENU_GAP_PX = 4;

function getTableDropdownMenuPosition(triggerEl) {
  const rect = triggerEl.getBoundingClientRect();
  let left = rect.right - TABLE_DROPDOWN_MENU_WIDTH_PX;
  const pad = 8;
  left = Math.max(
    pad,
    Math.min(left, window.innerWidth - TABLE_DROPDOWN_MENU_WIDTH_PX - pad),
  );
  return {
    top: rect.bottom + TABLE_DROPDOWN_MENU_GAP_PX,
    left,
    width: TABLE_DROPDOWN_MENU_WIDTH_PX,
  };
}

export default function UsersPage() {
  return (
    <AdminOnly title="Team" area="The team">
      <UsersPageContent />
    </AdminOnly>
  );
}

function UsersPageContent() {
  const router = useRouter();
  const { askConfirm, confirmModal } = useConfirmModal();

  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState("");
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [openActionsUserId, setOpenActionsUserId] = useState(null);
  /** Viewport-fixed placement so the menu does not expand `overflow-x-auto` scroll height */
  const [actionsMenuPosition, setActionsMenuPosition] = useState(null);
  const [openRoleUserId, setOpenRoleUserId] = useState(null);
  const [roleMenuPosition, setRoleMenuPosition] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  /** A link just made for someone: emailed, or shown once to copy. */
  const [handoff, setHandoff] = useState(null);
  /** { id, name } whose account history is open. */
  const [historyPerson, setHistoryPerson] = useState(null);

  function personLabel(user) {
    return (
      [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
      user?.email ||
      "them"
    );
  }

  async function loadCurrentUser() {
    const res = await fetch("/api/auth/me", {
      credentials: "include",
      cache: "no-store",
    });

    if (!res.ok) {
      router.replace("/login");
      return null;
    }

    const data = await res.json();
    return data.user;
  }

  async function loadUsers() {
    setLoadingUsers(true);
    setError("");

    try {
      const data = await api("/users");
      setUsers(data.users ?? []);
    } catch (err) {
      console.error(err);
      setError("Failed to load users.");
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    async function boot() {
      try {
        const user = await loadCurrentUser();
        setCurrentUser(user);

        if (!user) return;

        if (user.role !== "owner" && user.role !== "admin") {
          router.replace("/dashboard");
          return;
        }

        await loadUsers();
      } catch (err) {
        console.error(err);
        router.replace("/login");
      } finally {
        setLoadingUser(false);
      }
    }

    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  function syncActionsMenuPosition(userId) {
    if (userId == null) {
      setActionsMenuPosition(null);
      return;
    }
    const el = document.querySelector(`[data-user-actions-menu="${userId}"]`);
    if (el) {
      setActionsMenuPosition(getTableDropdownMenuPosition(el));
    }
  }

  function syncRoleMenuPosition(userId) {
    if (userId == null) {
      setRoleMenuPosition(null);
      return;
    }
    const el = document.querySelector(`[data-user-role-menu="${userId}"]`);
    if (el) {
      setRoleMenuPosition(getTableDropdownMenuPosition(el));
    }
  }

  useLayoutEffect(() => {
    syncActionsMenuPosition(openActionsUserId);
    syncRoleMenuPosition(openRoleUserId);
  }, [openActionsUserId, openRoleUserId]);

  useEffect(() => {
    if (openActionsUserId == null && openRoleUserId == null) return undefined;

    function handlePointerDown(e) {
      if (e.target.closest("[data-user-actions-menu]")) {
        return;
      }
      if (e.target.closest("[data-user-role-menu]")) {
        return;
      }
      setOpenActionsUserId(null);
      setActionsMenuPosition(null);
      setOpenRoleUserId(null);
      setRoleMenuPosition(null);
    }

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setOpenActionsUserId(null);
        setActionsMenuPosition(null);
        setOpenRoleUserId(null);
        setRoleMenuPosition(null);
      }
    }

    function handleReposition() {
      syncActionsMenuPosition(openActionsUserId);
      syncRoleMenuPosition(openRoleUserId);
    }

    window.addEventListener("resize", handleReposition);
    document.addEventListener("scroll", handleReposition, true);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleReposition);
      document.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openActionsUserId, openRoleUserId]);

  const counts = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.status === "active").length,
      invited: users.filter((u) => u.status === "invited").length,
      disabled: users.filter((u) => u.status === "disabled").length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (statusFilter !== "all" && user.status !== statusFilter) {
        return false;
      }

      if (roleFilter !== "all" && user.role !== roleFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const fullName = `${user.first_name ?? ""} ${user.last_name ?? ""}`.toLowerCase();
        const email = user.email?.toLowerCase() ?? "";

        if (!fullName.includes(query) && !email.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [users, statusFilter, roleFilter, searchQuery]);

  async function updateUser(id, patch) {
    setBusyId(id);
    setError("");

    try {
      await api(`/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });

      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to update user.");
    } finally {
      setBusyId(null);
    }
  }

  function deleteUser(id) {
    askConfirm({
      title: "Delete this user?",
      description: "This is best reserved for test accounts or unused invited users.",
      confirmLabel: "Delete",
      onConfirm: async () => {
        setBusyId(id);
        setError("");

        try {
          await api(`/users/${id}`, {
            method: "DELETE",
          });

          await loadUsers();
        } catch (err) {
          console.error(err);
          setError(err.message || "Failed to delete user.");
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  async function resendInvite(id) {
    setBusyId(id);
    setError("");
    setSuccessMessage("");

    try {
      const data = await api(`/users/invite/${id}/resend`, {
        method: "POST",
      });
      const who = personLabel(data.user);
      setHandoff(
        data.email_sent
          ? {
              title: "Invite sent again",
              message: `We emailed ${who} a new invite. It lasts 7 days, and the old link no longer works.`,
            }
          : {
              title: "New invite link",
              message: `${data.email_error || "This invite wasn’t emailed"}. Copy the new link and send it to ${who} yourself. It lasts 7 days, and the old link no longer works.`,
              url: data.invite_url,
            },
      );

      await loadUsers();
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to resend invite.");
    } finally {
      setBusyId(null);
    }
  }

  async function copyInviteLink(id) {
    setBusyId(id);
    setError("");
    setSuccessMessage("");

    try {
      const data = await api(`/users/invite/${id}/resend`, {
        method: "POST",
        body: JSON.stringify({ send_email: false }),
      });

      const url = data?.invite_url;
      if (url && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setSuccessMessage("Invite link copied to clipboard.");
        window.setTimeout(() => setSuccessMessage(""), 4000);
      } else if (url) {
        setError("Clipboard is not available in this browser.");
      }

      await loadUsers();
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to copy invite link.");
    } finally {
      setBusyId(null);
    }
  }

  function sendResetLink(user) {
    const who = personLabel(user);
    askConfirm({
      title: `Send ${who} a password reset link?`,
      description:
        "They choose a new password with it. The link lasts an hour and works once. When they use it, they’re signed out on every device.",
      confirmLabel: "Make the link",
      onConfirm: async () => {
        setBusyId(user.id);
        setError("");
        setSuccessMessage("");
        try {
          const data = await api(`/users/${user.id}/reset-link`, { method: "POST" });
          setHandoff(
            data.email_sent
              ? {
                  title: "Reset link emailed",
                  message: `We emailed ${who} a link to set a new password. It lasts an hour.`,
                }
              : {
                  title: "Password reset link",
                  message: `${data.email_error || "This link wasn’t emailed"}. Copy it and send it to ${who} yourself. It lasts an hour and works once.`,
                  url: data.reset_url,
                },
          );
        } catch (err) {
          console.error(err);
          setError(err.message || "Couldn’t make a reset link.");
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function revokeInvite(id) {
    askConfirm({
      title: "Revoke this invite?",
      description: "The link will stop working. You can send a new invite later.",
      confirmLabel: "Revoke",
      onConfirm: async () => {
        setBusyId(id);
        setError("");
        setSuccessMessage("");

        try {
          await api(`/users/invite/${id}/revoke`, {
            method: "POST",
          });

          await loadUsers();
        } catch (err) {
          console.error(err);
          setError(err.message || "Failed to revoke invite.");
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function getDisplayStatus(user) {
    if (user.status === "active") return "Active";
    if (user.status === "disabled") return "Disabled";

    if (user.status === "invited" && user.invite_revoked_at) {
      return "Revoked";
    }

    if (
      user.status === "invited" &&
      user.invite_expires_at &&
      new Date(user.invite_expires_at) < new Date()
    ) {
      return "Expired";
    }

    if (user.status === "invited") return "Pending";

    return user.status;
  }

  const isOwner = currentUser?.role === "owner";
  const isAdmin = currentUser?.role === "admin";

  const statusOptions = [
    {
      value: "all",
      label: "All",
      count: loadingUsers ? undefined : counts.total,
    },
    {
      value: "active",
      label: "Active",
      count: loadingUsers ? undefined : counts.active,
    },
    {
      value: "invited",
      label: "Invited",
      count: loadingUsers ? undefined : counts.invited,
    },
    {
      value: "disabled",
      label: "Disabled",
      count: loadingUsers ? undefined : counts.disabled,
    },
  ];

  if (loadingUser) {
    return (
      <AppShell title="Users" description="Loading…">
        <div className="card p-4">
          <div className="text-sm text-muted">Loading…</div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Users"
      description={loadingUsers ? "Loading…" : `${filteredUsers.length} in this view`}
    >
      <div className="space-y-6">
        {error ? <Alert variant="inline">{error}</Alert> : null}

        {successMessage ? (
          <Alert variant="inline" tone="success">
            {successMessage}
          </Alert>
        ) : null}

        {isAdmin ? (
          <p className="text-sm text-muted">
            As an admin, you cannot change roles or account status for workspace owners.
            Ask an owner if you need changes to an owner account.
          </p>
        ) : null}

        <Segmented
          className="w-full min-w-0"
          aria-label="User status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={statusOptions}
        />

        <PageToolbar
          search={
            <input
              className="input w-full min-w-0 flex-1 basis-48"
              placeholder="Search name or email…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          }
          refresh={
            <button
              type="button"
              className="icon-btn"
              onClick={loadUsers}
              disabled={loadingUsers}
              title="Refresh"
              aria-label="Refresh"
            >
              <Icon name="refreshCcw" className="h-4 w-4" />
            </button>
          }
          create={
            isAdmin || isOwner ? (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                className="btn btn-primary"
              >
                Invite user
              </button>
            ) : null
          }
        >
          <select
            className="input w-full min-w-0 sm:w-40"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Role"
          >
            <option value="all">All roles</option>
            <option value="owner">Owner</option>
            <option value="admin">Admin</option>
            <option value="agent">Agent</option>
          </select>
        </PageToolbar>

        {loadingUsers ? (
          <DataTable>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Invited</th>
                <th>Accepted</th>
                <th>Last sign-in</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <TableRowSkeleton key={i} cols={7} />
              ))}
            </tbody>
          </DataTable>
        ) : users.length === 0 ? (
          <EmptyState title="No users found yet" />
        ) : filteredUsers.length === 0 ? (
          <EmptyState title="No users match the selected filters" />
        ) : (
          <DataTable>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Invited</th>
                <th>Accepted</th>
                <th>Last sign-in</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => {
                const isSelf = currentUser?.id === user.id;
                const adminLockedOwnerRow =
                  currentUser?.role === "admin" && user.role === "owner" && !isSelf;
                const canDelete = user.status === "invited" || user.status === "disabled";
                const displayStatus = getDisplayStatus(user);
                const canInviteActions =
                  user.status === "invited" && !adminLockedOwnerRow;
                const canRevokeInvite =
                  user.status === "invited" &&
                  !user.invite_revoked_at &&
                  !adminLockedOwnerRow;
                const isExpired =
                  user.status === "invited" &&
                  !user.invite_revoked_at &&
                  user.invite_expires_at &&
                  new Date(user.invite_expires_at) < new Date();

                return (
                  <tr key={user.id}>
                    <Td primary label="User" className="align-top">
                      <div className="min-w-0">
                        <div className="font-medium md:truncate">
                          {[user.first_name, user.last_name].filter(Boolean).join(" ") ||
                            "Unnamed User"}
                        </div>
                        <div className="text-xs text-muted sm:text-sm md:truncate">
                          {user.email}
                        </div>
                        {user.status === "active" ? (
                          <Link
                            href={`/reports/team/${user.id}`}
                            className="text-link mt-1 inline-block text-xs"
                          >
                            Performance
                          </Link>
                        ) : null}
                      </div>
                    </Td>

                    <Td label="Role" className="align-top">
                      {(() => {
                        const roleLocked =
                          busyId === user.id || isSelf || adminLockedOwnerRow;
                        const roleOptions = [
                          { value: "agent", label: "Agent" },
                          { value: "admin", label: "Admin" },
                          ...(isOwner ? [{ value: "owner", label: "Owner" }] : []),
                        ];
                        const roleMenuOpen = openRoleUserId === user.id;

                        if (roleLocked) {
                          return (
                            <span
                              className="inline-block max-w-none text-sm capitalize text-muted md:max-w-[160px] md:truncate"
                              title={
                                isSelf
                                  ? "You can't change your own role"
                                  : adminLockedOwnerRow
                                    ? "Only an owner can change another owner's role or status."
                                    : undefined
                              }
                            >
                              {user.role}
                            </span>
                          );
                        }

                        return (
                          <div
                            className="relative flex justify-start"
                            data-user-role-menu={user.id}
                          >
                            <button
                              type="button"
                              className="btn flex max-w-[160px] items-center gap-1 px-3 py-1.5 text-xs capitalize"
                              aria-expanded={roleMenuOpen}
                              aria-haspopup="listbox"
                              aria-label={`Role for ${user.email}`}
                              disabled={busyId === user.id}
                              onClick={(e) => {
                                setOpenActionsUserId(null);
                                setActionsMenuPosition(null);
                                const wrap = e.currentTarget.closest(
                                  "[data-user-role-menu]",
                                );
                                if (openRoleUserId === user.id) {
                                  setOpenRoleUserId(null);
                                  setRoleMenuPosition(null);
                                  return;
                                }
                                if (wrap) {
                                  setRoleMenuPosition(getTableDropdownMenuPosition(wrap));
                                }
                                setOpenRoleUserId(user.id);
                              }}
                            >
                              <span className="min-w-0 truncate">{user.role}</span>
                              <span className="shrink-0 text-muted" aria-hidden>
                                ▾
                              </span>
                            </button>

                            {roleMenuOpen && roleMenuPosition ? (
                              <div
                                role="listbox"
                                aria-label={`Choose role for ${user.email}`}
                                className="dropdown-panel fixed z-dialog min-w-[12rem] overflow-hidden py-1 shadow-lg"
                                style={{
                                  top: roleMenuPosition.top,
                                  left: roleMenuPosition.left,
                                  width: roleMenuPosition.width,
                                }}
                              >
                                {roleOptions.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    role="option"
                                    aria-selected={user.role === opt.value}
                                    className={`block w-full px-3 py-2 text-left text-xs capitalize transition-colors hover:bg-accent focus-visible:bg-accent ${
                                      user.role === opt.value
                                        ? "bg-accent-soft font-medium"
                                        : ""
                                    }`}
                                    onClick={() => {
                                      setOpenRoleUserId(null);
                                      setRoleMenuPosition(null);
                                      if (opt.value !== user.role) {
                                        updateUser(user.id, { role: opt.value });
                                      }
                                    }}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        );
                      })()}
                    </Td>

                    <Td label="Status" className="align-top">
                      <div className="flex flex-col gap-1">
                        <StatusBadge kind="user" status={displayStatus} size="md" />

                        {user.status === "active" && !user.email_verified_at ? (
                          <span className="text-xs text-muted">Email not confirmed</span>
                        ) : null}

                        {user.status === "invited" && user.invite_revoked_at ? (
                          <span className="text-xs text-muted">Invite was revoked</span>
                        ) : null}

                        {user.status === "invited" &&
                        user.invite_expires_at &&
                        !user.invite_revoked_at ? (
                          <span className="text-xs text-muted">
                            {isExpired
                              ? "Invite expired"
                              : `Expires ${new Date(user.invite_expires_at).toLocaleDateString()}`}
                          </span>
                        ) : null}
                      </div>
                    </Td>

                    <Td label="Invited" className="align-top text-muted">
                      {user.invited_at
                        ? new Date(user.invited_at).toLocaleDateString()
                        : "—"}
                    </Td>

                    <Td label="Accepted" className="align-top text-muted">
                      {user.password_set_at
                        ? new Date(user.password_set_at).toLocaleDateString()
                        : "—"}
                    </Td>

                    <Td label="Last sign-in" className="align-top text-muted">
                      {user.last_login_at
                        ? new Date(user.last_login_at).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : user.status === "invited"
                          ? "Pending"
                          : "—"}
                    </Td>

                    <Td actions label="Actions" className="align-top">
                      {(() => {
                        const canDisable =
                          user.status === "active" && !isSelf && !adminLockedOwnerRow;
                        const canReenable =
                          user.status === "disabled" && !adminLockedOwnerRow;
                        const canDeleteUser =
                          canDelete && !isSelf && !adminLockedOwnerRow;
                        // Owners reset anyone else; admins, agents and admins.
                        // Every other row has at least its account history.
                        const canSendReset =
                          user.status === "active" && !isSelf && !adminLockedOwnerRow;

                        if (isSelf) {
                          return (
                            <span className="text-xs text-muted">Current account</span>
                          );
                        }

                        const menuOpen = openActionsUserId === user.id;
                        const busy = busyId === user.id;

                        const menuItems = [];
                        if (canDisable) {
                          menuItems.push({
                            key: "disable",
                            label: "Disable account",
                            itemClassName: "text-xs",
                            disabled: false,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              updateUser(user.id, { status: "disabled" });
                            },
                          });
                        }
                        if (canReenable) {
                          menuItems.push({
                            key: "reenable",
                            label: "Re-enable account",
                            itemClassName: "text-xs",
                            disabled: false,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              updateUser(user.id, { status: "active" });
                            },
                          });
                        }
                        if (canSendReset) {
                          menuItems.push({
                            key: "reset",
                            label: "Send password reset link",
                            itemClassName: "text-xs",
                            disabled: busy,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              sendResetLink(user);
                            },
                          });
                        }
                        menuItems.push({
                          key: "history",
                          label: "Account history",
                          itemClassName: "text-xs",
                          disabled: false,
                          onClick: () => {
                            setOpenActionsUserId(null);
                            setHistoryPerson({ id: user.id, name: personLabel(user) });
                          },
                        });
                        if (canInviteActions) {
                          menuItems.push({
                            key: "copy",
                            label: "Copy invite link",
                            itemClassName: "text-xs",
                            disabled: busy,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              copyInviteLink(user.id);
                            },
                          });
                          menuItems.push({
                            key: "resend",
                            label: "Resend invite",
                            itemClassName: "text-xs",
                            disabled: busy,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              resendInvite(user.id);
                            },
                          });
                        }
                        if (canRevokeInvite) {
                          menuItems.push({
                            key: "revoke",
                            label: "Revoke invite",
                            itemClassName: "text-xs text-danger",
                            disabled: busy,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              revokeInvite(user.id);
                            },
                          });
                        }
                        if (canDeleteUser) {
                          menuItems.push({
                            key: "delete",
                            label: "Delete user",
                            itemClassName: "text-xs text-danger",
                            disabled: busy,
                            onClick: () => {
                              setOpenActionsUserId(null);
                              deleteUser(user.id);
                            },
                          });
                        }

                        return (
                          <div
                            className="relative flex justify-end"
                            data-user-actions-menu={user.id}
                          >
                            <button
                              type="button"
                              className="btn flex items-center gap-1 px-3 py-1.5 text-xs"
                              aria-expanded={menuOpen}
                              aria-haspopup="menu"
                              disabled={busy}
                              onClick={(e) => {
                                const wrap = e.currentTarget.closest(
                                  "[data-user-actions-menu]",
                                );
                                if (openActionsUserId === user.id) {
                                  setOpenActionsUserId(null);
                                  setActionsMenuPosition(null);
                                  return;
                                }
                                setOpenRoleUserId(null);
                                setRoleMenuPosition(null);
                                if (wrap) {
                                  setActionsMenuPosition(
                                    getTableDropdownMenuPosition(wrap),
                                  );
                                }
                                setOpenActionsUserId(user.id);
                              }}
                            >
                              {busy ? "…" : "Actions"}
                              <span className="text-muted" aria-hidden>
                                ▾
                              </span>
                            </button>

                            {menuOpen && actionsMenuPosition ? (
                              <div
                                role="menu"
                                aria-label={`Actions for ${user.email}`}
                                className="dropdown-panel fixed z-dialog min-w-[12rem] overflow-hidden py-1 shadow-lg"
                                style={{
                                  top: actionsMenuPosition.top,
                                  left: actionsMenuPosition.left,
                                  width: actionsMenuPosition.width,
                                }}
                              >
                                {menuItems.map((item) => (
                                  <button
                                    key={item.key}
                                    type="button"
                                    role="menuitem"
                                    disabled={item.disabled}
                                    className={`block w-full px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:bg-accent ${item.itemClassName}`}
                                    onClick={item.onClick}
                                  >
                                    {item.label}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        );
                      })()}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        )}

        <InviteUserModal
          open={inviteModalOpen}
          onClose={() => {
            setInviteModalOpen(false);
            loadUsers();
          }}
        />
        <LinkHandoffModal handoff={handoff} onClose={() => setHandoff(null)} />
        <AccountHistoryModal
          person={historyPerson}
          onClose={() => setHistoryPerson(null)}
        />
        {confirmModal}
      </div>
    </AppShell>
  );
}
