// A template re-mounts on every navigation within this route group, so the
// CSS entrance animation replays — giving a soft fade between pages while the
// persistent shell (bottom nav / sidebar) stays put. No JS needed.
export default function AppTransition({ children }: { children: React.ReactNode }) {
  return <div className="cg-fade">{children}</div>;
}
