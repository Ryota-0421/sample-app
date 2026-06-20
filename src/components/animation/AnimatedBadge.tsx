'use client'

import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'

type AnimatedBadgeProps = {
  children: ReactNode
  show: boolean
  className?: string
}

export const AnimatedBadge = ({
  children,
  show,
  className
}: AnimatedBadgeProps) => (
  <AnimatePresence>
    {show && (
      <motion.span
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 20
        }}
        className={className}
      >
        {children}
      </motion.span>
    )}
  </AnimatePresence>
)
