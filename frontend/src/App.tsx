import { ThemeToggle } from './ui/theme';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Box, LayoutDashboard, FolderOpen, Cuboid, Layers3, Package, FlaskConical, Armchair, Settings, Menu, X, Building2, PanelLeftOpen, PanelLeftClose } from 'lucide-react';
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
  ] },
  { label: 'Assets', links: [
    { to: '/library', label: 'Object Library', icon: Package },
    { to: '/shapes', label: 'Shape Studio', icon: Box },
    { to: '/furniture', label: 'Furniture Library', icon: Armchair },
  ] },
  { label: 'Administration', links: [
    { to: '/organization', label: 'Organization', icon: Building2 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ] },
];

export function App() {
  const [open, setOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const { pathname } = useLocation();
  const hasOrganization = useSession(s => !!s.session?.activeOrganizationId);
  const workspace = pathname.startsWith('/studio/');
  const blueprint = workspace || pathname === '/projects' || pathname === '/projects/new';
  const page = groups.flatMap(group => group.links).find(({ to }) =>
    pathname === to || (to !== '/' && pathname.startsWith(to + '/'))
  );
  return <div className={blueprint ? 'app-shell spatial-blueprint' + (workspace && !railExpanded ? ' compact-studio-rail' : '') : 'app-shell spatial-blueprint spatial-rollout'} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      setOpen(false);
      document.getElementById('navigation-toggle')?.focus();
    }
  }}>
    <a className="button skip-link" href="#workspace-content">Skip to content</a>
    {open && <div className="mobile-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
    <aside id="workspace-navigation" className={open ? 'sidebar open' : 'sidebar'}>
      <NavLink className="brand" to="/" aria-label="SPACIUM dashboard" title={workspace ? 'SPACIUM dashboard' : undefined} onClick={() => setOpen(false)}>
        <Box size={26} aria-hidden="true" /><span>SPACIUM<span className="brand-dot">.</span></span>
      </NavLink>
      <button className="icon-button ghost sidebar-close" aria-label="Close navigation" onClick={() => {
        setOpen(false);
        document.getElementById('navigation-toggle')?.focus();
      }}><X size={18} /></button>
      <nav aria-label="Main navigation">
        {groups.map(({ label, links }) => <div key={label}>
          <div className="workspace-label">{label}</div>
          {links.map(({ to, label: text, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} title={workspace ? text : undefined}
            onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <Icon size={17} aria-hidden="true" /><span>{text}</span>
          </NavLink>)}
          {label === 'Planning' && <Link to="/studio" className="nav-link" title={workspace ? 'Optimization Lab' : undefined} onClick={() => setOpen(false)}>
            <FlaskConical size={17} aria-hidden="true" /><span>Optimization Lab</span>
          </Link>}
        </div>)}
      </nav>
      {workspace && <button className="studio-rail-toggle ghost" type="button" aria-expanded={railExpanded}
        aria-label={railExpanded ? 'Compact navigation' : 'Expand navigation and account'}
        title={railExpanded ? 'Compact navigation' : 'Expand navigation and account'}
        onClick={()=>setRailExpanded(!railExpanded)}>
        {railExpanded ? <PanelLeftClose size={20} aria-hidden="true"/> : <PanelLeftOpen size={20} aria-hidden="true"/>}
      </button>}
      <div className="sidebar-account"><OrganizationSwitcher /></div>
    </aside>
    <div className="main-shell">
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
    <PageTitle eyebrow="" title="Settings" description="Local development configuration and geometric conventions."/>
    <div className="settings-register">
      <section><h2>Units &amp; coordinates</h2><div>
        <dl className="coordinate-reference"><div><dt>X</dt><dd>Width</dd></div><div><dt>Y</dt><dd>Vertical height</dd></div><div><dt>Z</dt><dd>Depth</dd></div></dl>
        <p>Dimensions and positions use integer millimeters. Weights use integer grams. The floor is Y = 0. Positions identify minimum corners of the derived object envelopes.</p>
      </div></section>
      <section><h2>Local connection</h2><div><p>The frontend calls <code>/api</code> through the Vite development proxy to <code>127.0.0.1:8080</code>. Configure database credentials through backend environment variables. See README.md for the PowerShell commands.</p></div></section>
      <section><h2>Milestone scope</h2><div><p>One working arrangement per project. Optimization uses a deterministic heuristic with full-footprint support, weight and orientation constraints. Organization memberships, session authentication and role permissions protect each workspace. Physical stability and report generation are not implemented.</p></div></section>
    </div>
  </>;
}
