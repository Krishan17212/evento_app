"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleSave } from "@/lib/actions/event.actions";
import { cn } from "@/lib/utils";

type Props = { eventId: string; saved: boolean; signedIn: boolean; className?: string; label?: boolean };

const SaveButton = ({ eventId, saved, signedIn, className, label }: Props) => {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [isSaved, setSaved] = useOptimistic(saved);

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!signedIn) return router.push("/sign-in");

    startTransition(async () => {
      setSaved(!isSaved);
      const res = await toggleSave(eventId);
      if (!res.success) toast.error(res.message);
      else toast.success(res.data.saved ? "Saved. Find it under My tickets" : "Removed from saved");
    });
  };

  return (
    <button
      type="button"
      onClick={handleSave}
      aria-pressed={isSaved}
      aria-label={isSaved ? "Remove from saved" : "Save event"}
      className={cn(className, isSaved && "text-destructive")}
    >
      <motion.span key={String(isSaved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="grid">
        <Heart className={cn("size-[18px]", isSaved && "fill-current")} />
      </motion.span>
      {label && (isSaved ? "Saved" : "Save")}
    </button>
  );
};

export default SaveButton;
