import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import { Alert, Box, Stack, Typography } from "@mui/material";

export default function OrdersPage() {
  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={2}>
        Orders / Requests
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        No order or enquiry table is currently configured for this app. This screen will remain empty until a shared request record exists.
      </Alert>
      <Stack alignItems="center" py={6} spacing={1}>
        <ReceiptLongRoundedIcon sx={{ fontSize: 56, color: "text.disabled" }} />
        <Typography variant="h6">No customer requests yet</Typography>
        <Typography variant="body2" color="text.secondary" align="center">
          Shop enquiries and supplier quotation requests will appear here when connected.
        </Typography>
      </Stack>
    </Box>
  );
}
