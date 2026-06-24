'use client'

import React, { useEffect, useRef, useState } from 'react'
import { StreamableValue, useStreamableValue } from 'ai/rsc'
import { cn } from '@/lib/utils'
import { Sparkles, ChevronUp, ChevronDown, Maximize2, Minimize2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Spinner } from './ui/spinner'
import { MemoizedReactMarkdown } from './ui/markdown'
import rehypeExternalLinks from 'rehype-external-links'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

interface ReasoningPartViewProps {
  content: StreamableValue<string>
}

export const ReasoningPartView: React.FC<ReasoningPartViewProps> = ({ content }) => {
  const [text, error, pending] = useStreamableValue(content)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [isExpanded, setIsExpanded] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isThinking, setIsThinking] = useState(true)
  const thinkingTimerRef = useRef<NodeJS.Timeout | null>(null)

  const isComplete = !pending

  useEffect(() => {
    if (!isComplete) {
      if (thinkingTimerRef.current) {
        clearTimeout(thinkingTimerRef.current)
        thinkingTimerRef.current = null
      }
      setIsThinking(true)
    } else {
      if (!thinkingTimerRef.current) {
        thinkingTimerRef.current = setTimeout(() => {
          setIsThinking(false)
          setIsExpanded(false)
          thinkingTimerRef.current = null
        }, 900)
      }
    }
    return () => {
      if (thinkingTimerRef.current) clearTimeout(thinkingTimerRef.current)
    }
  }, [isComplete])

  // Auto-scroll to bottom during thinking
  useEffect(() => {
    if (isThinking && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [isThinking, text])

  if (!text && isComplete) return null

  return (
    <div className="my-2">
      <div className={cn('bg-accent', 'border border-border/80 rounded-lg overflow-hidden')}>
        {/* Header */}
        <div
          onClick={() => !isThinking && setIsExpanded(!isExpanded)}
          className={cn(
            'flex items-center justify-between py-2 px-2.5',
            !isThinking && 'cursor-pointer hover:bg-muted/50 transition-colors',
            'bg-background/80'
          )}
        >
          <div className="flex items-center gap-2">
            {isThinking ? (
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    'px-1.5 py-0.5 rounded-md',
                    'border border-border/80',
                    'bg-muted/50',
                    'text-muted-foreground',
                    'flex items-center gap-1.5',
                    'animate-pulse'
                  )}
                >
                  <div className="size-4 flex items-center justify-center">
                     <Spinner />
                  </div>
                  <span className="text-xs font-normal">Thinking</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Sparkles className="size-3 text-muted-foreground" strokeWidth={2} />
                <div className="text-xs font-normal text-muted-foreground">Reasoning</div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isThinking && (
              <div className="text-muted-foreground">
                {isExpanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
              </div>
            )}

            {(isThinking || isExpanded) && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setIsFullscreen(!isFullscreen)
                }}
                className="p-0.5 hover:bg-muted rounded text-muted-foreground transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="size-3 text-muted-foreground" strokeWidth={2} />
                ) : (
                  <Maximize2 className="size-3 text-muted-foreground" strokeWidth={2} />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <AnimatePresence initial={false}>
          {(isThinking || isExpanded) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className="h-px w-full bg-border/80" />
              <div
                ref={scrollRef}
                className={cn(
                  'overflow-y-auto bg-muted/20',
                  'scrollbar-thin scrollbar-thumb-rounded-full scrollbar-thumb-border',
                  {
                    'max-h-[180px]': !isFullscreen,
                    'max-h-[60vh]': isFullscreen
                  }
                )}
              >
                <div className="px-2.5 py-2 text-xs leading-relaxed">
                  <div className="text-muted-foreground prose prose-sm max-w-none prose-neutral dark:prose-invert">
                    {text ? (
                      !isThinking ? (
                        <MemoizedReactMarkdown
                          rehypePlugins={[[rehypeExternalLinks, { target: '_blank' }], rehypeKatex]}
                          remarkPlugins={[remarkGfm, remarkMath]}
                        >
                          {text}
                        </MemoizedReactMarkdown>
                      ) : (
                        <p className="whitespace-pre-wrap">{text}</p>
                      )
                    ) : (
                      <div className="text-xs text-muted-foreground/70">Thinking…</div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
