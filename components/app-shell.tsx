"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  BookOpen,
  Folder,
  LogOut,
  Menu,
  Search,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { flushPendingSaves } from "@/hooks/use-autosave";
import { markNoticesSeenAction } from "@/lib/actions";
import { authClient } from "@/lib/auth-client";
import type { NoticeItem } from "@/lib/data/notices";
import { roleNames, type Role } from "@/lib/permissions";
import { Brand, Dialog, LocalDate } from "./patterns";
import { Button } from "./ui/button";

const pages = [
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help", icon: BookOpen },
];
type Membership = { id: string; name: string; role: Role };

export function AppShell({
  person,
  workspace,
  memberships,
  projects,
  notices,
  children,
}: {
  person: { name: string; email: string };
  workspace: Membership;
  memberships: Membership[];
  projects: { id: string; name: string }[];
  notices: NoticeItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [showNotices, setShowNotices] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const noticeArea = useRef<HTMLDivElement>(null);
  const unread = notices.some((notice) => notice.unread);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching(true);
      }
      if (event.key === "Escape") setShowNotices(false);
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  // The phone menu takes focus while open and gives it back when closed.
  useEffect(() => {
    if (!menu) return;
    const toggle = menuToggle.current;
    sidebar.current?.querySelector("a")?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      requestAnimationFrame(() => toggle?.focus());
    };
  }, [menu]);
  useEffect(() => {
    if (!showNotices) return;
    const close = (event: PointerEvent) => {
      if (!noticeArea.current?.contains(event.target as Node))
        setShowNotices(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [showNotices]);
  useEffect(() => {
    setMenu(false);
    setShowNotices(false);
  }, [pathname]);

  async function switchWorkspace(organizationId: string) {
    if (!(await flushPendingSaves())) return;
    const { error } = await authClient.organization.setActive({
      organizationId,
    });
    if (error) toast.error("Could not switch workspace. Please try again.");
    else window.location.assign("/projects");
  }
  async function signOut() {
    if (!(await flushPendingSaves())) return;
    await authClient.signOut();
    window.location.assign("/sign-in");
  }

  return (
    <div className="shell">
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <aside ref={sidebar} className={"sidebar " + (menu ? "open" : "")}>
        <Link href="/projects" className="side-brand">
          <Brand />
        </Link>
        <div className="workspace-picker">
          {memberships.length > 1 ? (
            <select
              className="input"
              aria-label="Workspace"
              value={workspace.id}
              onChange={(event) => void switchWorkspace(event.target.value)}
            >
              {memberships.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          ) : (
            <strong>{workspace.name}</strong>
          )}
        </div>
        <nav aria-label="Main">
          {pages.map(({ href, label, icon: Icon }) => {
            const current = pathname.startsWith(href);
            return (
              <Link
                className={"nav-link " + (current ? "current" : "")}
                aria-current={current ? "page" : undefined}
                href={href}
                key={href}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="side-bottom">
          <div className="profile">
            <span className="profile-copy">
              <strong>{person.name}</strong>
              <small>{roleNames[workspace.role]}</small>
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => void signOut()}
            >
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      </aside>
      <div className="shell-main" inert={menu}>
        <header className="topbar">
          <Button
            className="menu-toggle"
            variant="ghost"
            size="icon"
            aria-label="Open menu"
            aria-expanded={menu}
            ref={menuToggle}
            onClick={() => setMenu(true)}
          >
            <Menu size={18} />
          </Button>
          <div className="top-actions">
            <Button
              variant="ghost"
              className="search-button"
              onClick={() => setSearching(true)}
            >
              <Search size={15} />
              <span>Find a project</span>
              <kbd>Ctrl K</kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Switch between light and dark"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              <Sun size={17} />
            </Button>
            <div className="notification-wrap" ref={noticeArea}>
              <Button
                variant="ghost"
                size="icon"
                aria-expanded={showNotices}
                aria-label={
                  unread ? "Notifications, some unread" : "Notifications"
                }
                onClick={() => {
                  setShowNotices(!showNotices);
                  if (!showNotices && unread) void markNoticesSeenAction();
                }}
              >
                <Bell size={18} />
                {unread && <i className="bell-dot" />}
              </Button>
              {showNotices && (
                <div className="popover notification-menu">
                  <h2>Notifications</h2>
                  {!notices.length && <p>Nothing yet.</p>}
                  {notices.map((notice) => (
                    <p key={notice.id}>
                      {notice.projectId ? (
                        <Link
                          href={"/projects/" + notice.projectId + "/automations"}
                        >
                          {notice.text}
                        </Link>
                      ) : (
                        notice.text
                      )}{" "}
                      <small><LocalDate value={notice.created} /></small>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" className="content">
          {children}
        </main>
      </div>
      {searching && (
        <Dialog title="Find a project" close={() => setSearching(false)}>
          <ProjectSearch
            projects={projects}
            select={(id) => {
              setSearching(false);
              router.push("/projects/" + id);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

function ProjectSearch({
  projects,
  select,
}: {
  projects: { id: string; name: string }[];
  select: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const matches = projects.filter((project) =>
    project.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (matches[0]) select(matches[0].id);
      }}
    >
      <input
        autoFocus
        className="input"
        aria-label="Project name"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="search-results">
        {matches.map((project) => (
          <button
            type="button"
            key={project.id}
            onClick={() => select(project.id)}
          >
            {project.name}
          </button>
        ))}
        {!matches.length && <p className="muted">No project matches.</p>}
      </div>
    </form>
  );
}
