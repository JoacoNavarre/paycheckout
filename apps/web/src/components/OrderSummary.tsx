import { formatMoney, type CartItem, type Currency } from "@paycheckout/contracts";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export function OrderSummary({ items, currency }: { items: CartItem[]; currency: Currency }) {
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  return (
    <Paper component="section" aria-labelledby="summary-title" sx={{ p: 3 }}>
      <Typography id="summary-title" variant="h2" gutterBottom>
        Order summary
      </Typography>
      <Stack component="ul" spacing={1.5} sx={{ listStyle: "none", p: 0, m: 0 }}>
        {items.map((item) => (
          <Stack component="li" key={item.sku} direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
            <Typography variant="body2">
              {item.name} <Typography component="span" variant="inherit" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                × {item.quantity}
              </Typography>
            </Typography>
            <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {formatMoney(item.unitPrice * item.quantity, currency)}
            </Typography>
          </Stack>
        ))}
      </Stack>
      <Divider sx={{ my: 2 }} />
      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
        <Typography sx={{ fontWeight: 600 }}>Subtotal</Typography>
        <Typography sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
          {formatMoney(subtotal, currency)}
        </Typography>
      </Stack>
    </Paper>
  );
}
