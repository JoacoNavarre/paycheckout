import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pay } from "@/app/actions";
import { OrderSummary } from "@/components/OrderSummary";
import { PaymentForm } from "@/components/PaymentForm";
import { PaymentReceipt } from "@/components/PaymentReceipt";
import { getPaymentMethods, getSession } from "@/lib/api";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/**
 * Not async: the heading and skeleton are prerendered into the static shell,
 * and the session-specific content streams in behind <Suspense>.
 */
export default function CheckoutPage({ params }: PageProps<"/checkout/[sessionId]">) {
  return (
    <Stack spacing={3}>
      <Typography variant="h1">Checkout</Typography>
      <Suspense fallback={<CheckoutSkeleton />}>
        {params.then(({ sessionId }) => (
          <CheckoutContent sessionId={sessionId} />
        ))}
      </Suspense>
    </Stack>
  );
}

async function CheckoutContent({ sessionId }: { sessionId: string }) {
  // Parallel fetches: the session (dynamic) and the methods catalog (cached).
  const [session, methods] = await Promise.all([getSession(sessionId), getPaymentMethods()]);
  if (!session) notFound();

  if (session.status === "paid") return <PaymentReceipt session={session} />;

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 7 }} sx={{ order: { xs: 2, md: 1 } }}>
        <PaymentForm
          action={pay.bind(null, session.id)}
          methods={methods}
          subtotal={session.subtotal}
          currency={session.currency}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 5 }} sx={{ order: { xs: 1, md: 2 } }}>
        <OrderSummary items={session.items} currency={session.currency} />
      </Grid>
    </Grid>
  );
}

function CheckoutSkeleton() {
  return (
    <Grid container spacing={3} aria-label="Loading checkout">
      <Grid size={{ xs: 12, md: 7 }} sx={{ order: { xs: 2, md: 1 } }}>
        <Skeleton variant="rounded" height={420} />
      </Grid>
      <Grid size={{ xs: 12, md: 5 }} sx={{ order: { xs: 1, md: 2 } }}>
        <Skeleton variant="rounded" height={200} />
      </Grid>
    </Grid>
  );
}
