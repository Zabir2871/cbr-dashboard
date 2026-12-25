import CBRDashboard from "@/components/CBRDashboard";
import { getRankings } from "@/lib/goodreads";

export default function Page() {
  const { top, percentiles } = getRankings();
  return <CBRDashboard top={top} percentiles={percentiles} />;
}
