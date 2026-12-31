import Link from "next/link";
import { Brand } from "@/components/patterns";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="main-content" className="auth-page">
      <Link href="/" className="auth-brand">
        <Brand />
      </Link>
      {children}
    </main>
  );
}
