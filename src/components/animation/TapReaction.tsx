'use client'

import { type HTMLMotionProps, motion } from 'motion/react'
import type { ReactNode } from 'react'

type TapReactionProps = HTMLMotionProps<'div'> & {
  children: ReactNode
  scaleOnTap?: number
  scaleOnHover?: number
}

export const TapReaction = ({
  children,
  scaleOnTap = 0.96,
  scaleOnHover = 1.02,
  ...props
}: TapReactionProps) => (
  <motion.div
    whileHover={{ scale: scaleOnHover }}
    whileTap={{ scale: scaleOnTap }}
    transition={{
      type: 'spring',
      stiffness: 400,
      damping: 17
    }}
    style={{ cursor: 'pointer' }}
    {...props}
  >
    {children}
  </motion.div>
)
