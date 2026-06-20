'use client'

import { type HTMLMotionProps, motion, useInView } from 'motion/react'
import { type ReactNode, useRef } from 'react'

type ScrollRevealProps = HTMLMotionProps<'div'> & {
  children: ReactNode
  direction?: 'up' | 'down' | 'left' | 'right' | 'none'
  delay?: number
  once?: boolean
}

const directionOffset = {
  up: { y: 30 },
  down: { y: -30 },
  left: { x: 30 },
  right: { x: -30 },
  none: {}
} as const

export const ScrollReveal = ({
  children,
  direction = 'up',
  delay = 0,
  once = true,
  ...props
}: ScrollRevealProps) => {
  const ref = useRef(null)
  const isInView = useInView(ref, {
    once,
    margin: '-60px'
  })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, ...directionOffset[direction] }}
      animate={
        isInView
          ? { opacity: 1, x: 0, y: 0 }
          : { opacity: 0, ...directionOffset[direction] }
      }
      transition={{
        duration: 0.6,
        delay,
        ease: [0.25, 0.1, 0.25, 1]
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
