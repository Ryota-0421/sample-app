'use client'

import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'

type ListItemActionProps = {
  children: ReactNode
  layoutId?: string
  className?: string
}

export const AnimatedList = ({
  children,
  className
}: {
  children: ReactNode
  className?: string
}) => (
  <AnimatePresence mode="popLayout">
    <div className={className}>{children}</div>
  </AnimatePresence>
)

export const AnimatedListItem = ({
  children,
  layoutId,
  className
}: ListItemActionProps) => (
  <motion.div
    layout
    layoutId={layoutId}
    initial={{ opacity: 0, scale: 0.96, y: -8 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.96, x: -20 }}
    transition={{
      duration: 0.3,
      ease: [0.25, 0.1, 0.25, 1],
      layout: {
        type: 'spring',
        stiffness: 300,
        damping: 25
      }
    }}
    className={className}
  >
    {children}
  </motion.div>
)
