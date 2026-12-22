import Link from "next/link";
import Logo from "@/components/shared/Logo";

const footerLinks = [
  {
    title: "Explore",
    links: [
      { name: "This weekend", link: "/?date=weekend#events" },
      { name: "Free events", link: "/?price=free#events" },
      { name: "Online events", link: "/?mode=online#events" },
      { name: "Most popular", link: "/?sort=popular#events" },
    ],
  },
  {
    title: "Host",
    links: [
      { name: "Create an event", link: "/events/create" },
      { name: "Dashboard", link: "/dashboard" },
      { name: "Orders", link: "/dashboard/orders" },
    ],
  },
  {
    title: "You",
    links: [
      { name: "My tickets", link: "/tickets" },
      { name: "Saved events", link: "/tickets?tab=saved" },
      { name: "Sign in", link: "/sign-in" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="footer_main wrap pt-12 pb-7">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
              Find events you&apos;ll love, or host your own and sell tickets in minutes.
            </p>
          </div>
          {footerLinks.map((col) => (
            <div key={col.title}>
              <h4 className="mb-3 text-sm font-bold">{col.title}</h4>
              <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
                {col.links.map((item) => (
                  <li key={item.link}>
                    <Link href={item.link} className="hover:text-primary">
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-border pt-5 text-[13px] text-muted-foreground">
          <span>© 2026 Evento. All rights reserved.</span>
          <span>Payments by Stripe (test mode)</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
