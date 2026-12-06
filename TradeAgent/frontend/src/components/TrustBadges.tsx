import {
  Chip,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

export interface TrustBadge {
  id: string;
  label: string;
  description: string;
  icon: string;
  severity: "high" | "medium" | "low";
}

const SEVERITY_COLOR: Record<TrustBadge["severity"], "success" | "warning" | "default"> = {
  high: "success",
  medium: "warning",
  low: "default",
};

const SEVERITY_ICON: Record<TrustBadge["severity"], string> = {
  high: "✓",
  medium: "⚠",
  low: "ℹ",
};

interface TrustBadgesProps {
  badges: TrustBadge[];
  maxVisible?: number;
  showTooltips?: boolean;
}

export default function TrustBadges({
  badges,
  maxVisible = 5,
  showTooltips = true,
}: TrustBadgesProps) {
  if (!badges.length) return null;

  const visibleBadges = badges.slice(0, maxVisible);
  const remaining = badges.length - maxVisible;

  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap">
      {visibleBadges.map((badge) => (
        <Tooltip
          key={badge.id}
          title={showTooltips ? badge.description : ""}
          disableHoverListener={!showTooltips}
        >
          <Chip
            label={
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Typography variant="caption" sx={{ color: "inherit" }}>
                  {SEVERITY_ICON[badge.severity]}
                </Typography>
                <Typography variant="caption" fontWeight={500}>
                  {badge.label}
                </Typography>
              </Stack>
            }
            size="small"
            color={SEVERITY_COLOR[badge.severity]}
            variant="outlined"
            sx={{
              fontWeight: 500,
              "& .MuiChip-label": { py: 0 },
              height: 24,
            }}
          />
        </Tooltip>
      ))}
      {remaining > 0 && (
        <Chip
          label={`+${remaining} more`}
          size="small"
          variant="outlined"
          color="default"
          sx={{ fontWeight: 500 }}
        />
      )}
    </Stack>
  );
}