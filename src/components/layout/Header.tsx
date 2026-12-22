import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import Logo from "@/components/shared/Logo";
import ThemeToggle from "@/components/shared/ThemeToggle";
import NavLinks from "@/components/layout/NavLinks";
import MobileNav from "@/components/layout/MobileNav";
import Notifications from "@/components/layout/Notifications";
import UserMenu from "@/components/layout/UserMenu";
import { getCurrentUser } from "@/lib/session";
import { getNotifications } from "@/lib/queries/orders";
import { fullName } from "@/lib/utils";

const HeaderActions = async () => {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <ThemeToggle />
        <Link href="/sign-in" className="btn btn-primary h-[42px]">
          Sign in
        </Link>
      </>
    );
  }

  const notifications = await getNotifications(user.id);

  return (
    <>
      <Link href="/events/create" className="btn btn-primary hidden h-[42px] lg:inline-flex">
        <Plus /> Create event
      </Link>
      <Notifications items={notifications} />
      <ThemeToggle className="hidden sm:grid" />
      <UserMenu name={fullName(user)} email={user.email} photo={user.photo} />
    </>
  );
};

const Header = () => {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="header_inner wrap relative flex h-[74px] items-center gap-5">
        <Logo />
        <Suspense fallback={<div className="hidden md:block md:w-[300px]" />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto flex items-center gap-2.5">
          <Suspense fallback={<div className="size-[42px] animate-pulse rounded-full bg-secondary" />}>
            <HeaderActions />
          </Suspense>
          <Suspense fallback={<span className="icon-btn md:hidden" />}>
            <MobileNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
};

export default Header;
