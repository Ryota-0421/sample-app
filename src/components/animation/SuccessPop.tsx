'use client'

import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'

type SuccessPopProps = {
  children: ReactNode
  isActive: boolean
  className?: string
}

export const SuccessPop = ({
  children,
  isActive,
  className
}: SuccessPopProps) => (
  <motion.div
    animate={isActive ? { scale: [1, 1.25, 1] } : { scale: 1 }}
    transition={{
      duration: 0.35,
      ease: [0.25, 0.1, 0.25, 1]
    }}
    className={className}
  >
    {children}
  </motion.div>
)

type SuccessCheckProps = {
  show: boolean
  size?: number
  color?: string
}

export const SuccessCheck = ({
  show,
  size = 24,
  color = 'var(--mantine-color-green-6)'
}: SuccessCheckProps) => (
  <AnimatePresence>
    {show && (
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        role="img"
        aria-label="Success checkmark"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        transition={{
          type: 'spring',
          stiffness: 350,
          damping: 15
        }}
      >
        <title>Success</title>
        <motion.path
          d="M5 13l4 4L19 7"
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        />
      </motion.svg>
    )}
  </AnimatePresence>
)
