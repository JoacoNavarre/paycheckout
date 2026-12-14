import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { OrderSummary } from "@/components/OrderSummary";
import { DEMO_CART, DEMO_CURRENCY } from "@/lib/catalog";
import { startCheckout } from "./actions";

// Fully static: prerendered at build time, served from the CDN.
export default function CartPage() {
  return (
    <Stack spacing={3}>
      <Typography variant="h1">Your cart</Typography>
      <OrderSummary items={DEMO_CART} currency={DEMO_CURRENCY} />
      <form action={startCheckout}>
        <Button type="submit" variant="contained" size="large" fullWidth>
          Continue to checkout
        </Button>
      </form>
    </Stack>
  );
}
