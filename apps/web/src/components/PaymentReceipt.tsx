import { formatMoney, type CheckoutSession } from "@paycheckout/contracts";
import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export function PaymentReceipt({ session }: { session: CheckoutSession }) {
  const approved = session.attempts.find((a) => a.status === "approved");
  if (!approved) return null;
  const total = session.subtotal + approved.fee;
  return (
    <Paper component="section" aria-labelledby="receipt-title" sx={{ p: 3 }}>
      <Alert severity="success" sx={{ mb: 2 }}>
        Payment approved
      </Alert>
      <Typography id="receipt-title" variant="h2" gutterBottom>
        Receipt
      </Typography>
      <Stack spacing={1}>
        <Row label="Paid with" value={approved.reference} />
        <Row label="Subtotal" value={formatMoney(session.subtotal, session.currency)} />
        <Row label="Processing fee" value={formatMoney(approved.fee, session.currency)} />
        <Row label="Total charged" value={formatMoney(total, session.currency)} strong />
        <Row label="Reference" value={approved.id} />
      </Stack>
    </Paper>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ fontWeight: strong ? 700 : 400, fontVariantNumeric: "tabular-nums", wordBreak: "break-all", textAlign: "right" }}
      >
        {value}
      </Typography>
    </Stack>
  );
}
