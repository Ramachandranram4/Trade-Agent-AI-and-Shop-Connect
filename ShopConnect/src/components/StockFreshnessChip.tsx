import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import { STALE_DAYS } from "../types";

interface Props {
  lastUpdated: string | null;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

export default function StockFreshnessChip({ lastUpdated }: Props) {
  const days = daysSince(lastUpdated);

  if (days === null) {
    return (
      <Tooltip title="Stock has never been updated">
        <Chip label="Never updated" color="error" size="small" />
      </Tooltip>
    );
  }

  if (days === 0) {
    return <Chip label="Updated today" color="success" size="small" />;
  }

  if (days <= 3) {
    return <Chip label={`${days}d`} color="success" size="small" />;
  }

  if (days <= STALE_DAYS) {
    return <Chip label={`${days}d`} color="warning" size="small" />;
  }

  return (
    <Tooltip title={`Last updated ${days} days ago. Electricians won't see your shop until you refresh stock.`}>
      <Chip label={`Stale`} color="error" size="small" />
    </Tooltip>
  );
}