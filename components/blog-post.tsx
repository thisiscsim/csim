'use client';
import { useState, useEffect, memo, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import type { NotionBlogPost } from '@/lib/notion/blog';
import MarkdownContent from './markdown-content';

interface Heading {
  id: string;
  text: string;
}

const LoadingSkeleton = memo(function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="skeleton_wrapper w-full h-4"></div>
      <div className="skeleton_wrapper w-5/6 h-4"></div>
      <div className="skeleton_wrapper w-4/6 h-4"></div>
    </div>
  );
});

const VARIANTS_CONTAINER = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.4,
      staggerChildren: 0.05,
    },
  },
};

const VARIANTS_SECTION = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut',
    },
  },
};

interface BlogPostProps {
  post: NotionBlogPost;
  content: string;
}

function getPagePaddingTop(): number {
  if (typeof window === 'undefined') return 160;
  const container = document.querySelector('.page-container');
  if (!container) return 160;
  const parsed = Number.parseFloat(getComputedStyle(container).paddingTop);
  return Number.isFinite(parsed) ? parsed : 160;
}

function formatPostDate(date: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatToParts(new Date(date));

  const day = parts.find((part) => part.type === 'day')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const year = parts.find((part) => part.type === 'year')?.value;

  return `${day} ${month}, ${year}`;
}

export default function BlogPost({ post, content }: BlogPostProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [activeId, setActiveId] = useState<string>('');
  const [isTitleVisible, setIsTitleVisible] = useState(true);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Extract headings from markdown content
  const headings = useMemo(() => {
    const headingRegex = /^(#{1,6})\s+(.+)$/gm;
    const extractedHeadings: Heading[] = [];
    let match;

    while ((match = headingRegex.exec(content)) !== null) {
      const text = match[2].trim();
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      extractedHeadings.push({ id, text });
    }

    return extractedHeadings;
  }, [content]);

  // Reset scroll on post change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [post.slug]);

  useEffect(() => {
    // Reset loading state when post changes
    setIsLoading(true);

    // Simulate loading time
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 50); // Reduced from 100ms for faster transition

    return () => clearTimeout(timer);
  }, [post.slug]);

  // Track when the title scrolls out of view
  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;

    let observer: IntersectionObserver;
    const observeTitle = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(
        ([entry]) => {
          setIsTitleVisible(entry.isIntersecting);
        },
        {
          threshold: 0,
          rootMargin: `-${getPagePaddingTop()}px 0px 0px 0px`,
        }
      );
      observer.observe(title);
    };

    observeTitle();
    window.addEventListener('resize', observeTitle);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observeTitle);
    };
  }, [isLoading]);

  // Track active heading on scroll
  useEffect(() => {
    const handleScroll = () => {
      const headingElements = headings
        .map((h) => ({
          id: h.id,
          element: document.getElementById(h.id),
        }))
        .filter((h) => h.element !== null);

      // Select the final section when scrolling can no longer align it with the offset.
      const isAtBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;

      if (isAtBottom && headingElements.length > 0) {
        setActiveId(headingElements[headingElements.length - 1].id);
        return;
      }

      // Use the same offset as section links, allowing for subpixel scroll rounding.
      const activationTop = getPagePaddingTop() + 1;
      let currentId = '';
      for (const { id, element } of headingElements) {
        if (element && element.getBoundingClientRect().top <= activationTop) {
          currentId = id;
        }
      }

      setActiveId(currentId);
    };

    handleScroll(); // Initial call
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [headings, isLoading]);

  return (
    <>
      <div className="top-blur" />

      {/* Table of Contents - Fixed Left Side */}
      {headings.length > 0 && (
        <motion.aside
          className="page-aside"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' }}
        >
          <nav aria-label="Table of contents">
            <button
              type="button"
              className="page-toc-title"
              style={{
                opacity: isTitleVisible ? 0 : 1,
                pointerEvents: isTitleVisible ? 'none' : 'auto',
              }}
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              {post.title}
            </button>

            <ul className="page-toc-list">
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    aria-current={activeId === heading.id ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      const element = document.getElementById(heading.id);
                      if (element) {
                        const yOffset = -getPagePaddingTop();
                        const y =
                          element.getBoundingClientRect().top + window.pageYOffset + yOffset;
                        window.scrollTo({ top: y, behavior: 'smooth' });
                      }
                    }}
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </motion.aside>
      )}

      {/* Main Content */}
      <div className="page-container">
        <motion.div
          key={post.slug}
          className="article-measure flex flex-col"
          variants={VARIANTS_CONTAINER}
          initial="hidden"
          animate="visible"
        >
          <motion.header className="page-header" variants={VARIANTS_SECTION}>
            <h1
              ref={titleRef}
              className="text-[14px]/[20px] font-medium tracking-[-0.09px] transition-colors duration-300 fg-base"
            >
              {post.title}
            </h1>
            <p className="text-[14px]/[20px] tracking-[-0.09px] transition-colors duration-300 fg-muted">
              {formatPostDate(post.date)}
            </p>
          </motion.header>

          <motion.main variants={VARIANTS_SECTION}>
            <div className="relative">
              {isLoading ? (
                <LoadingSkeleton />
              ) : (
                <div className="w-full fg-base transition-colors duration-300">
                  <MarkdownContent content={content} />
                </div>
              )}
            </div>
          </motion.main>
        </motion.div>
      </div>
    </>
  );
}
