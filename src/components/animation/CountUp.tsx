'use client'

import {
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useTransform
} from 'motion/react'
import { useEffect, useRef } from 'react'

type CountUpProps = {
  target: number
  duration?: number
  className?: string
}

const AnimatedNumber = ({
  value,
  className
}: {
  value: MotionValue<number>
  className?: string
}) => {
  const rounded = useTransform(value, (v) => Math.round(v))
  return <motion.span className={className}>{rounded}</motion.span>
}

export const CountUp = ({
  target,
  duration = 1.5,
  className
}: CountUpProps) => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })
  const count = useMotionValue(0)

  useEffect(() => {
    if (isInView) {
      const controls = {
        start: 0,
        end: target,
        duration: duration * 1000
      }
      const startTime = performance.now()
      const animate = (now: number) => {
        const elapsed = now - startTime
        const progress = Math.min(elapsed / controls.duration, 1)
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - (-2 * progress + 2) ** 3 / 2
        count.set(controls.start + (controls.end - controls.start) * eased)
        if (progress < 1) requestAnimationFrame(animate)
      }
      requestAnimationFrame(animate)
    }
  }, [isInView, target, duration, count])

  return (
    <span ref={ref}>
      <AnimatedNumber value={count} className={className} />
    </span>
  )
}
