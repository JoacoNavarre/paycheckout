"use client";
import {
  feeFor,
  formatMoney,
  type Currency,
  type PaymentMethod,
  type PaymentMethodId,
} from "@paycheckout/contracts";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Paper from "@mui/material/Paper";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useActionState, useState } from "react";
import { initialPayState, type PayState } from "@/lib/pay-state";

export type PayAction = (prev: PayState, form: FormData) => Promise<PayState>;

interface Props {
  action: PayAction;
  methods: PaymentMethod[];
  subtotal: number;
  currency: Currency;
}

const formatCardNumber = (v: string) =>
  v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");

const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export function PaymentForm({ action, methods, subtotal, currency }: Props) {
  const [state, formAction, pending] = useActionState(action, initialPayState);
  const [method, setMethod] = useState<PaymentMethodId>(methods[0]?.id ?? "card");
  // Controlled fields so values survive the form reset after a declined attempt.
  const [card, setCard] = useState({ holder: "", number: "", expiry: "", cvc: "" });
  const [email, setEmail] = useState("");

  const selected = methods.find((m) => m.id === method);
  const fee = selected ? feeFor(subtotal, selected.feeBps) : 0;
  const errors = state.status === "invalid" ? state.fieldErrors : {};
  const err = (field: string) => errors[field]?.[0];

  return (
    <Paper component="form" action={formAction} noValidate sx={{ p: 3 }} aria-busy={pending}>
      <Stack spacing={3}>
        <FormControl>
          <FormLabel id="method-label" sx={{ mb: 1, fontWeight: 600, color: "text.primary" }}>
            Payment method
          </FormLabel>
          <RadioGroup
            aria-labelledby="method-label"
            name="method"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethodId)}
          >
            {methods.map((m) => (
              <FormControlLabel
                key={m.id}
                value={m.id}
                control={<Radio />}
                sx={{ alignItems: "flex-start", my: 0.5, "& .MuiRadio-root": { pt: 0.5 } }}
                label={
                  <span>
                    <Typography component="span" sx={{ display: "block", fontWeight: 500 }}>
                      {m.label}
                    </Typography>
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ display: "block" }}>
                      {m.description}
                      {m.feeBps > 0 ? ` · ${(m.feeBps / 100).toFixed(2)}% fee` : ""}
                    </Typography>
                  </span>
                }
              />
            ))}
          </RadioGroup>
        </FormControl>

        {method === "card" && (
          <Stack spacing={2}>
            <TextField
              label="Name on card"
              name="holder"
              autoComplete="cc-name"
              value={card.holder}
              onChange={(e) => setCard({ ...card, holder: e.target.value })}
              error={!!err("holder")}
              helperText={err("holder")}
              required
            />
            <TextField
              label="Card number"
              name="number"
              autoComplete="cc-number"
              inputMode="numeric"
              value={card.number}
              onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
              error={!!err("number")}
              helperText={err("number") ?? "Test: 4242 4242 4242 4242 (approved), 4000 0000 0000 0002 (declined)"}
              required
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Expiry"
                placeholder="MM/YY"
                name="expiry"
                autoComplete="cc-exp"
                inputMode="numeric"
                value={card.expiry}
                onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                error={!!err("expiry")}
                helperText={err("expiry")}
                required
                fullWidth
              />
              <TextField
                label="CVC"
                name="cvc"
                autoComplete="cc-csc"
                inputMode="numeric"
                value={card.cvc}
                onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                error={!!err("cvc")}
                helperText={err("cvc")}
                required
                fullWidth
              />
            </Stack>
          </Stack>
        )}

        {method === "mercado_pago" && (
          <TextField
            label="Mercado Pago email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={!!err("email")}
            helperText={err("email") ?? "Use any@decline.test to simulate a rejection"}
            required
          />
        )}

        {method === "bank_transfer" && (
          <Alert severity="info" role="status">
            You&apos;ll transfer from your bank app to our CVU. In this demo it&apos;s approved instantly.
          </Alert>
        )}

        {(state.status === "declined" || state.status === "error") && (
          <Alert severity="error" role="alert">
            {state.message}
          </Alert>
        )}

        <Stack spacing={0.5}>
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Typography variant="body2" color="text.secondary">Processing fee</Typography>
            <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums" }}>
              {formatMoney(fee, currency)}
            </Typography>
          </Stack>
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Typography sx={{ fontWeight: 700 }}>Total</Typography>
            <Typography sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {formatMoney(subtotal + fee, currency)}
            </Typography>
          </Stack>
        </Stack>

        <Button type="submit" variant="contained" size="large" loading={pending}>
          Pay {formatMoney(subtotal + fee, currency)}
        </Button>
      </Stack>
    </Paper>
  );
}
