import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export default function NotFound() {
  return (
    <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
      <Typography variant="h1">Checkout not found</Typography>
      <Typography color="text.secondary">This checkout session doesn&apos;t exist or has expired.</Typography>
      <Button href="/" variant="outlined">
        Back to cart
      </Button>
    </Stack>
  );
}
