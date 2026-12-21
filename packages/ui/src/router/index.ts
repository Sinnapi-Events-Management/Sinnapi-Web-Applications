// Router-aware primitives, layered atoms → molecules like the rest of the
// design system. Deliberately NOT re-exported from the root barrel: these
// depend on react-router-dom, which only the SPA portals install — the Next.js
// `web-public` app must never pull them into its module graph.
export * from './atoms/AppLink';
export * from './atoms/BackButton';
export * from './molecules/AuthSwitchPrompt';
export * from './molecules/StatCard';
// Quiet card + phone action bar shared by both portals' quotation pages.
export * from './molecules/QuietPanel';
export * from './molecules/StickyActionBar';
export * from './molecules/RecordTabsPanel';
export * from './organisms/EmptyState';
export * from './organisms/portalShell';
export * from './hooks/useAppLinkSx';
export * from './hooks/useGoBack';
// Keeps the open section of a tabbed page in the URL. Lives here rather than
// with the tab bars in the root barrel because it reads the router's search
// params — `web-public` must never pull react-router-dom into its graph.
export * from './hooks/useUrlTab';
// Debounced search term + URL-backed list filters, shared by every portal list
// that searches (Bookings, Quotations, Discover, public events).
export * from './hooks/useSearchTerm';
export * from './hooks/useListFilters';
export * from './types';
