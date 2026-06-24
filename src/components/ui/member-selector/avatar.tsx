"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { getInitials, type Member } from "./types";

interface AvatarProps {
  member: Member;
  isSelected: boolean;
  onClick: () => void;
}

export function Avatar({ member, isSelected, onClick }: AvatarProps) {
  return (
    <motion.button
      layoutId={`member-${member.id}`}
      onClick={onClick}
      className="group relative flex cursor-pointer flex-col items-center gap-1.5 outline-none"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <div
        className={cn(
          "relative h-12 w-12 overflow-hidden rounded-full transition-all duration-200",
          "group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2",
          !isSelected && "opacity-50 hover:opacity-75",
        )}
      >
        {member.avatar ? (
          <img
            src={member.avatar}
            alt={member.name}
            className={cn(
              "h-full w-full object-cover transition-all duration-200",
              !isSelected && "grayscale",
            )}
          />
        ) : (
          <div
            className={cn(
              "flex h-full w-full items-center justify-center text-sm font-medium transition-colors duration-200",
              isSelected
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground",
            )}
          >
            {getInitials(member.name)}
          </div>
        )}
      </div>

      <AnimatePresence>
        {!isSelected ? (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="absolute bottom-5 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-foreground shadow-sm dark:bg-white"
          >
            <Plus
              className="h-2.5 w-2.5 text-background dark:text-black"
              strokeWidth={2.5}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.span
        layoutId={`member-name-${member.id}`}
        className={cn(
          "max-w-[60px] truncate text-xs font-medium transition-colors duration-200",
          isSelected ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {member.name.split(" ")[0]}
      </motion.span>
    </motion.button>
  );
}
