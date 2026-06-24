import { useEffect, useRef, useState } from 'react'

interface TimerProps {
  seconds: number
  onExpire: () => void
  running: boolean
}

export default function Timer({ seconds, onExpire, running }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const expiredRef = useRef(false)

  useEffect(() => {
    setRemaining(seconds)
    expiredRef.current = false
  }, [seconds])

  useEffect(() => {
    if (!running) return

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          if (!expiredRef.current) {
            expiredRef.current = true
            setTimeout(onExpire, 0)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalRef.current!)
  }, [running, onExpire])

  const ratio = remaining / seconds
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference * (1 - ratio)

  let color = '#22C55E'
  let textColor = 'text-green-400'
  if (ratio <= 0.5 && ratio > 0.1) {
    color = '#EAB308'
    textColor = 'text-yellow-400'
  } else if (ratio <= 0.1) {
    color = '#EF4444'
    textColor = 'text-red-400'
  }

  const isUrgent = ratio <= 0.1 && remaining > 0

  return (
    <div className={`relative flex items-center justify-center w-16 h-16 ${isUrgent ? 'timer-shake' : ''}`}>
      <svg className="absolute" width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#374151" strokeWidth="4" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform="rotate(-90 32 32)"
          style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
        />
      </svg>
      <span className={`text-lg font-bold ${textColor} z-10`}>{remaining}</span>
    </div>
  )
}
