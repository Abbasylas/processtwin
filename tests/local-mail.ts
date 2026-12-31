/** Tests use the local inbox, even when .env.local has a real mail account. */
export const localMail = {
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: process.env.TEST_SMTP_PORT ?? "1025",
  SMTP_USER: "",
  SMTP_PASSWORD: "",
};
