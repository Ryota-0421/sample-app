'use client'

import { type HTMLMotionProps, motion } from 'motion/react'
import type { ReactNode } from 'react'

type FadeInProps = HTMLMotionProps<'div'> & {
  children: ReactNode
  delay?: number
  duration?: number
  direction?: 'up' | 'down' | 'left' | 'right' | 'none'
}

const directionOffset = {
  up: { y: 20 },
  down: { y: -20 },
  left: { x: 20 },
  right: { x: -20 },
  none: {}
} as const

export const FadeIn = ({
  children,
  delay = 0,
  duration = 0.5,
  direction = 'up',
  ...props
}: FadeInProps) => (
  <motion.div
    initial={{ opacity: 0, ...directionOffset[direction] }}
    animate={{ opacity: 1, x: 0, y: 0 }}
    transition={{
      duration,
      delay,
      ease: [0.25, 0.1, 0.25, 1]
    }}
    {...props}
  >
    {children}
  </motion.div>
)
