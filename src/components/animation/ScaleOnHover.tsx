'use client'

import { type HTMLMotionProps, motion } from 'motion/react'
import type { ReactNode } from 'react'

type ScaleOnHoverProps = HTMLMotionProps<'div'> & {
  children: ReactNode
  scale?: number
}

export const ScaleOnHover = ({
  children,
  scale = 1.02,
  ...props
}: ScaleOnHoverProps) => (
  <motion.div
    whileHover={{ scale }}
    whileTap={{ scale: 0.98 }}
    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    {...props}
  >
    {children}
  </motion.div>
)
