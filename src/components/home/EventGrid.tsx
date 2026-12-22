"use client";

import { motion } from "motion/react";
import EventCard from "@/components/home/EventCard";
import type { EventItem } from "@/types";

type Props = { events: EventItem[]; savedIds?: string[]; signedIn?: boolean };

const EventGrid = ({ events, savedIds = [], signedIn = false }: Props) => {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.06 } } }}
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {events.map((event) => (
        <motion.div
          key={event.id}
          variants={{
            hidden: { opacity: 0, y: 22, scale: 0.98 },
            show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } },
          }}
        >
          <EventCard event={event} saved={savedIds.includes(event.id)} signedIn={signedIn} />
        </motion.div>
      ))}
    </motion.div>
  );
};

export default EventGrid;
