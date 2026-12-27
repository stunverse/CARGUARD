import { PullToRefresh } from "@/components/mobile/pull-to-refresh";

// A template re-mounts on every navigation within this route group, so the
// CSS entrance animation replays — giving a soft fade between pages while the
// persistent shell (bottom nav / sidebar) stays put. PullToRefresh adds a
// native-feeling pull-to-refresh gesture on the mobile app column.
export default function AppTransition({ children }: { children: React.ReactNode }) {
  return (
    <PullToRefresh>
      <div className="cg-fade">{children}</div>
    </PullToRefresh>
  );
}
