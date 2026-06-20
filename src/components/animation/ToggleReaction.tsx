'use client'

import { motion } from 'motion/react'
import type { ReactNode } from 'react'

type ToggleReactionProps = {
  children: ReactNode
  isActive: boolean
  onToggle: () => void
  className?: string
}

export const ToggleReaction = ({
  children,
  isActive,
  onToggle,
  className
}: ToggleReactionProps) => (
  <motion.button
    type="button"
    onClick={onToggle}
    whileTap={{ scale: 0.85 }}
    animate={isActive ? { scale: [1, 1.3, 1] } : { scale: 1 }}
    transition={{
      type: 'spring',
      stiffness: 400,
      damping: 15
    }}
    className={className}
    style={{
      background: 'none',
      border: 'none',
      padding: 0,
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center'
    }}
  >
    {children}
  </motion.button>
)
