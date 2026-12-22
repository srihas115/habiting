import Link from "next/link";
import { ThemeControl } from "@/components/theme-control";
import styles from "./auth.module.css";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link className="brand" href="/">
          habiting
        </Link>
        <ThemeControl />
      </header>
      <main id="main" className={styles.content}>
        {children}
      </main>
    </div>
  );
}
