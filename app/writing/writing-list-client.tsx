'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'motion/react';
import type { NotionBlogPost } from '@/lib/notion/blog';

interface WritingListClientProps {
  posts: NotionBlogPost[];
}

// Animation variants matching homepage
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.4,
      staggerChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut',
    },
  },
};

export function WritingListClient({ posts }: WritingListClientProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  // Group posts by year
  const postsByYear = posts.reduce(
    (acc, post) => {
      const year = new Date(post.date).getFullYear();
      if (!acc[year]) {
        acc[year] = [];
      }
      acc[year].push(post);
      return acc;
    },
    {} as Record<number, typeof posts>
  );

  // Sort years in descending order
  const years = Object.keys(postsByYear)
    .map(Number)
    .sort((a, b) => b - a);

  return (
    <>
      <div className="top-blur" />

      <div className="page-container">
        <motion.div
          className="space-y-0"
          initial="hidden"
          animate="visible"
          variants={containerVariants}
        >
          {years.map((year, yearIndex) => (
            <div key={year}>
              {/* Separator above each year section */}
              {yearIndex > 0 && (
                <motion.div
                  className="border-b border-base transition-colors duration-300"
                  variants={itemVariants}
                />
              )}

              {postsByYear[year].map((post, index) => {
                const isHovered = hoveredId === post.id;
                const isMuted = hoveredId !== null && !isHovered;

                return (
                  <motion.div key={post.id} variants={itemVariants}>
                    <Link
                      href={`/writing/${post.slug}`}
                      className="flex items-center gap-8 py-[12px] rounded-lg"
                      style={{
                        marginInline: 'calc(var(--page-padding-x) * -1)',
                        paddingInline: 'var(--page-padding-x)',
                      }}
                      onMouseEnter={() => setHoveredId(post.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      prefetch={true}
                    >
                      {/* Year - only show for first post of each year, always full opacity */}
                      <div className="w-20 shrink-0">
                        {index === 0 && (
                          <span
                            className="fg-muted transition-colors duration-300"
                            style={{ fontSize: '14px', lineHeight: '20px' }}
                          >
                            {year}
                          </span>
                        )}
                      </div>

                      {/* Title - opacity changes on hover */}
                      <div
                        className="flex-1 transition-opacity duration-300"
                        style={{
                          opacity: isMuted ? 0.32 : 1,
                        }}
                      >
                        <h3
                          className="fg-base transition-colors duration-300"
                          style={{ fontSize: '14px', lineHeight: '20px' }}
                        >
                          {post.title}
                        </h3>
                      </div>

                      {/* Date - opacity changes on hover */}
                      <div
                        className="w-16 shrink-0 text-right transition-opacity duration-300"
                        style={{
                          opacity: isMuted ? 0.32 : 1,
                        }}
                      >
                        <span
                          className="fg-muted transition-colors duration-300"
                          style={{ fontSize: '14px', lineHeight: '20px' }}
                        >
                          {new Date(post.date).toLocaleDateString('en-US', {
                            month: '2-digit',
                            day: '2-digit',
                          })}
                        </span>
                      </div>
                    </Link>

                    {/* Divider after each post except the last one in each year */}
                    {index < postsByYear[year].length - 1 && (
                      <div className="ml-28 border-b border-base transition-colors duration-300" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          ))}
        </motion.div>
      </div>
    </>
  );
}
