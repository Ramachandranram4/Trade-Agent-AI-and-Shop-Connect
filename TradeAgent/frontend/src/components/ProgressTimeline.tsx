import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import {
  Box,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";

interface ProgressTimelineProps {
  currentStep: "searching" | "aggregating" | "analyzing" | "generating";
  progress: number; // 0-100
  onCancel?: () => void;
}

const steps = [
  { id: "searching", label: "Searching Products" },
  { id: "aggregating", label: "Aggregating Prices" },
  { id: "analyzing", label: "Analyzing Trust" },
  { id: "generating", label: "Generating Recommendations" },
];

export default function ProgressTimeline({
  currentStep,
  progress,
  onCancel,
}: ProgressTimelineProps) {
  const currentStepIndex = steps.findIndex((s) => s.id === currentStep);

  return (
    <Box
      sx={{
        p: 3,
        borderRadius: 2,
        bgcolor: "background.paper",
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
        <CircularProgress size={24} />
        <Typography variant="h6" fontWeight={600}>
          Loading... {progress}%
        </Typography>
        {onCancel && (
          <Typography
            variant="caption"
            component="button"
            onClick={onCancel}
            sx={{
              color: "text.secondary",
              textDecoration: "underline",
              cursor: "pointer",
              background: "none",
              border: "none",
              padding: 0,
              ml: "auto",
            }}
          >
            Cancel
          </Typography>
        )}
      </Stack>

      <Stack spacing={1}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;

          return (
            <Box
              key={step.id}
              display="flex"
              alignItems="center"
              sx={{
                opacity: isCompleted ? 1 : isCurrent ? 0.7 : 0.4,
              }}
            >
              {isCompleted ? (
                <CheckCircleRoundedIcon fontSize="small" color="success" />
              ) : isCurrent ? (
                <HourglassBottomIcon fontSize="small" color="action" />
              ) : (
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    bgcolor: "divider",
                  }}
                />
              )}
              <Typography
                variant="body2"
                sx={{
                  ml: 1.5,
                  fontWeight: isCurrent ? 600 : "normal",
                }}
              >
                {step.label}
              </Typography>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}