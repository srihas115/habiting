import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconCoffee,
} from "@tabler/icons-react";

const links = [
  {
    label: "GitHub",
    href: "https://github.com/srihas115/habiting",
    Icon: IconBrandGithub,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/srihas115/",
    Icon: IconBrandLinkedin,
  },
  {
    label: "Buy me a coffee",
    href: "https://buymeacoffee.com/srihas",
    Icon: IconCoffee,
  },
] as const;

export function SocialLinks({ className }: { className?: string }) {
  return (
    <nav className={className} aria-label="Project links">
      {links.map(({ label, href, Icon }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          title={label}
        >
          <Icon size={18} stroke={1.75} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}
