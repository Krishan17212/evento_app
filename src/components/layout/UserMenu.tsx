"use client";

import Link from "next/link";
import Image from "next/image";
import { useClerk } from "@clerk/nextjs";
import { LayoutDashboard, LogOut, Settings, Ticket } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/utils";

const UserMenu = ({ name, email, photo }: { name: string; email: string; photo: string }) => {
  const { openUserProfile, signOut } = useClerk();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="grid size-[42px] shrink-0 place-items-center overflow-hidden rounded-full bg-grad text-[13px] font-bold text-white outline-none focus-visible:ring-4 focus-visible:ring-ring/30">
        {photo ? <Image src={photo} alt="" width={42} height={42} className="size-full object-cover" /> : initials(name)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-60 rounded-2xl p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-2">
            <b className="block truncate text-sm text-foreground">{name}</b>
            <span className="block truncate">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href="/tickets" />}>
          <Ticket /> My tickets
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" render={<Link href="/dashboard" />}>
          <LayoutDashboard /> Dashboard
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2.5 rounded-lg px-2.5 py-2" onClick={() => openUserProfile()}>
          <Settings /> Account
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="gap-2.5 rounded-lg px-2.5 py-2" onClick={() => signOut({ redirectUrl: "/" })}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserMenu;
