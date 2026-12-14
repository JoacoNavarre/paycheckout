import type { Metadata } from "next";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { ThemeRegistry } from "@/theme/ThemeRegistry";

export const metadata: Metadata = {
  title: { default: "PayCheckout", template: "%s · PayCheckout" },
  description: "Server-rendered checkout with multiple payment methods.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <ThemeRegistry>
          <Box component="header" sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
            <Container maxWidth="md" sx={{ py: 2 }}>
              <Link href="/" style={{ color: "inherit", textDecoration: "none" }}>
                <Typography component="span" variant="h6" sx={{ fontWeight: 700 }}>
                  PayCheckout
                </Typography>
              </Link>
            </Container>
          </Box>
          <Container component="main" maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
            {children}
          </Container>
        </ThemeRegistry>
      </body>
    </html>
  );
}
