# コンポーネントリファレンス

`src/components/animation/` に配置する共通アニメーションコンポーネントの実装コード。

---

## FadeIn.tsx
```tsx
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
  none: {},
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
      ease: [0.25, 0.1, 0.25, 1],
    }}
    {...props}
  >
    {children}
  </motion.div>
)
```

## StaggerContainer.tsx
```tsx
'use client'

import { motion } from 'motion/react'
import type { ReactNode } from 'react'

type StaggerContainerProps = {
  children: ReactNode
  staggerDelay?: number
  className?: string
}

export const StaggerContainer = ({
  children,
  staggerDelay = 0.08,
  className,
}: StaggerContainerProps) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: staggerDelay,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
)

export const StaggerItem = ({
  children,
  className,
}: { children: ReactNode; className?: string }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 16 },
      visible: {
        opacity: 1,
        y: 0,
        transition: {
          duration: 0.4,
          ease: [0.25, 0.1, 0.25, 1],
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
)
```

## ScaleOnHover.tsx
```tsx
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
```

## ScrollReveal.tsx
```tsx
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
  none: {},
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
    margin: '-60px',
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
        ease: [0.25, 0.1, 0.25, 1],
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
```

## CountUp.tsx
```tsx
'use client'

import {
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from 'motion/react'
import { useEffect, useRef } from 'react'

type CountUpProps = {
  target: number
  duration?: number
  className?: string
}

const AnimatedNumber = ({
  value,
  className,
}: { value: MotionValue<number>; className?: string }) => {
  const rounded = useTransform(value, (v) => Math.round(v))
  return <motion.span className={className}>{rounded}</motion.span>
}

export const CountUp = ({
  target,
  duration = 1.5,
  className,
}: CountUpProps) => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })
  const count = useMotionValue(0)

  useEffect(() => {
    if (isInView) {
      const controls = {
        start: 0,
        end: target,
        duration: duration * 1000,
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
```

## TapReaction.tsx
```tsx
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
      damping: 17,
    }}
    style={{ cursor: 'pointer' }}
    {...props}
  >
    {children}
  </motion.div>
)
```

## SuccessPop.tsx
```tsx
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
  className,
}: SuccessPopProps) => (
  <motion.div
    animate={
      isActive
        ? { scale: [1, 1.25, 1] }
        : { scale: 1 }
    }
    transition={{
      duration: 0.35,
      ease: [0.25, 0.1, 0.25, 1],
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
  color = 'var(--mantine-color-green-6)',
}: SuccessCheckProps) => (
  <AnimatePresence>
    {show && (
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        transition={{
          type: 'spring',
          stiffness: 350,
          damping: 15,
        }}
      >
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
```

## ToggleReaction.tsx
```tsx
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
  className,
}: ToggleReactionProps) => (
  <motion.button
    type="button"
    onClick={onToggle}
    whileTap={{ scale: 0.85 }}
    animate={
      isActive
        ? { scale: [1, 1.3, 1] }
        : { scale: 1 }
    }
    transition={{
      type: 'spring',
      stiffness: 400,
      damping: 15,
    }}
    className={className}
    style={{
      background: 'none',
      border: 'none',
      padding: 0,
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
    }}
  >
    {children}
  </motion.button>
)
```

## SlideSwitch.tsx
```tsx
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
  className,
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
          ease: [0.25, 0.1, 0.25, 1],
        }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
```

## AnimatedBadge.tsx
```tsx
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
  className,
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
          damping: 20,
        }}
        className={className}
      >
        {children}
      </motion.span>
    )}
  </AnimatePresence>
)
```

## ListItemAction.tsx
```tsx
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
  className,
}: { children: ReactNode; className?: string }) => (
  <AnimatePresence mode="popLayout">
    <div className={className}>{children}</div>
  </AnimatePresence>
)

export const AnimatedListItem = ({
  children,
  layoutId,
  className,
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
        damping: 25,
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
)
```

## index.ts
```tsx
// Display animations
export { FadeIn } from './FadeIn'
export { StaggerContainer, StaggerItem } from './StaggerContainer'
export { ScaleOnHover } from './ScaleOnHover'
export { ScrollReveal } from './ScrollReveal'
export { CountUp } from './CountUp'

// Interaction/Reaction animations
export { TapReaction } from './TapReaction'
export { SuccessPop, SuccessCheck } from './SuccessPop'
export { ToggleReaction } from './ToggleReaction'
export { SlideSwitch } from './SlideSwitch'
export { AnimatedBadge } from './AnimatedBadge'
export { AnimatedList, AnimatedListItem } from './ListItemAction'
```
