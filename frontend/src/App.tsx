import {Feedback} from './ui/Feedback';
import { ThemeToggle } from './ui/theme';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { MessageSquare, Box, LayoutDashboard, FolderOpen, Cuboid, Layers3, Package, FlaskConical, Armchair, Settings, Menu, X, Building2, PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { useState } from 'react';
import { OrganizationSwitcher } from './auth';
import { useSession } from './session';
import { PageTitle } from './components';

const groups = [
  { label: 'Planning', links: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderOpen },
    { to: '/studio', label: '3D Studio', icon: Cuboid },
    { to: '/scenarios', label: 'Scenarios', icon: Layers3 },
    { to: '/optimization-lab', label: 'Optimization Lab', icon: FlaskConical },
  ] },
  { label: 'Assets', links: [
    { to: '/library', label: 'Object Library', icon: Package },
    { to: '/shapes', label: 'Shape Studio', icon: Box },
    { to: '/furniture', label: 'Furniture Library', icon: Armchair },
  ] },
  { label: 'Administration', links: [
    { to: '/chat', label: 'Team Chat', icon: MessageSquare },
    { to: '/organization', label: 'Organization', icon: Building2 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ] },
];

const sidebarKey = 'spacium.sidebar.collapsed';

function initialSidebarState(defaultCollapsed: boolean) {
  try {
    const saved = localStorage.getItem(sidebarKey);
    if (saved === 'true' || saved === 'false') return saved === 'true';
  } catch {
    // Storage can be disabled. The toggle still works for this session.
  }
  return defaultCollapsed;
}

export function App() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const hasOrganization = useSession(s => !!s.session?.activeOrganizationId);
  const workspace = pathname.startsWith('/studio/');
  // Preserve the compact default on direct Studio entry until a preference is saved.
  const [collapsed, setCollapsed] = useState(() => initialSidebarState(workspace));
  const toggleLabel = collapsed ? 'Expand navigation and account' : 'Collapse sidebar';
  function toggleSidebar() {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(sidebarKey, String(!collapsed));
    } catch {
      // Keep the in-memory preference when persistence is unavailable.
    }
  }
  const blueprint = workspace || pathname === '/projects' || pathname === '/projects/new';
  const page = groups.flatMap(group => group.links).find(({ to }) =>
    pathname === to || (to !== '/' && pathname.startsWith(to + '/'))
  );
  return <div className={`app-shell spatial-blueprint${blueprint ? '' : ' spatial-rollout'}${collapsed ? ' sidebar-collapsed' : ''}`} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      setOpen(false);
      document.getElementById('navigation-toggle')?.focus();
    }
  }}>
    <a className="button skip-link" href="#workspace-content">Skip to content</a>
    {open && <div className="mobile-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
    <aside id="workspace-navigation" className={open ? 'sidebar open' : 'sidebar'}>
      <NavLink className="brand" to="/" aria-label="SPACIUM dashboard" title={collapsed ? 'SPACIUM dashboard' : undefined} onClick={() => setOpen(false)}>
        <Box size={26} aria-hidden="true" /><span>SPACIUM<span className="brand-dot">.</span></span>
      </NavLink>
      <button className="icon-button ghost sidebar-close" aria-label="Close navigation" onClick={() => {
        setOpen(false);
        document.getElementById('navigation-toggle')?.focus();
      }}><X size={18} /></button>
      <nav aria-label="Main navigation">
        {groups.map(({ label, links }) => <div key={label}>
          <div className="workspace-label">{label}</div>
          {links.map(({ to, label: text, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} title={collapsed ? text : undefined}
            onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <Icon size={17} aria-hidden="true" /><span>{text}</span>
          </NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-utilities">
        <button className="sidebar-toggle ghost" type="button" aria-expanded={!collapsed}
          aria-controls="workspace-navigation" aria-label={toggleLabel} title={toggleLabel} onClick={toggleSidebar}>
          {collapsed ? <PanelLeftOpen size={20} aria-hidden="true"/> : <><PanelLeftClose size={20} aria-hidden="true"/>Collapse sidebar</>}
        </button>
        <div className="sidebar-account"><OrganizationSwitcher /></div>
      </div>
    </aside>
    <div className="main-shell"><Feedback/>
      <header className="topbar">
        <button id="navigation-toggle" className="mobile-menu" aria-label="Toggle menu"
          aria-expanded={open} aria-controls="workspace-navigation" onClick={() => {
            setOpen(!open);
            if (!open) requestAnimationFrame(() => document.querySelector<HTMLElement>('.sidebar-close')?.focus());
          }}><Menu size={20} /></button>
        <div className="breadcrumb">Workspace <span aria-hidden="true">/</span> <strong>{page?.label ?? 'Overview'}</strong></div>
        <ThemeToggle/>
      </header>
      <main id="workspace-content" tabIndex={-1} className={workspace ? 'content studio-content' : 'content'}>
        {hasOrganization || pathname === '/organization' ? <Outlet /> : <div className="empty">
          <h2>Select or create an organization</h2>
          <p>Use the organization switcher, or create your own private workspace.</p>
          <NavLink className="button primary" to="/organization">Organization settings</NavLink>
        </div>}
      </main>
    </div>
  </div>;
}

export function SettingsPage() {
  return <>
    <PageTitle eyebrow="" title="Settings" description="Connection and geometric conventions."/>
    <div className="settings-register">
      <section><h2>Units &amp; coordinates</h2><div>
        <dl className="coordinate-reference"><div><dt>X</dt><dd>Width</dd></div><div><dt>Y</dt><dd>Vertical height</dd></div><div><dt>Z</dt><dd>Depth</dd></div></dl>
        <p>Dimensions and positions use integer millimeters. Weights use integer grams. The floor is Y = 0. Positions identify minimum corners of the derived object envelopes.</p>
      </div></section>
      <section><h2>Connection</h2><div><p>SPACIUM uses the same origin for the workspace and its <code>/api</code> requests. Sign out when you finish on a shared computer.</p></div></section>
      <section><h2>Milestone scope</h2><div><p>One working arrangement per project. Optimization uses a deterministic heuristic with full-footprint support, weight and orientation constraints. Organization memberships, session authentication and role permissions protect each workspace. Physical stability and report generation are not implemented.</p></div></section>
    </div>
  </>;
}
