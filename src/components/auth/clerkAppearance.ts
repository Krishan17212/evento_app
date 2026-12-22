// Makes Clerk's sign in / sign up cards match the Electric Blue theme
export const clerkAppearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--primary-foreground)",
    colorBackground: "var(--card)",
    colorForeground: "var(--foreground)",
    colorMuted: "var(--secondary)",
    colorMutedForeground: "var(--muted-foreground)",
    colorInput: "var(--secondary)",
    colorInputForeground: "var(--foreground)",
    colorBorder: "var(--border)",
    colorDanger: "var(--destructive)",
    borderRadius: "0.875rem",
    fontFamily: "var(--font-sans)",
  },
  elements: {
    rootBox: "w-full max-w-[420px]",
    cardBox: "w-full rounded-[22px] border border-border shadow-[var(--soft)]",
    headerTitle: "text-xl font-extrabold",
    formButtonPrimary: "shadow-[var(--glow)]",
  },
};
