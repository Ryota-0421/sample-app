'use client'

import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'

type SlideSwitchProps = {
  children: ReactNode
  switchKey: string
  direction?: 'left' | 'right'
  className?: string
}

export const SlideSwitch = ({
  children,
  switchKey,
  direction = 'right',
  className
}: SlideSwitchProps) => {
  const xOffset = direction === 'right' ? 16 : -16

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={switchKey}
        initial={{ opacity: 0, x: xOffset }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -xOffset }}
        transition={{
          duration: 0.25,
          ease: [0.25, 0.1, 0.25, 1]
        }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
