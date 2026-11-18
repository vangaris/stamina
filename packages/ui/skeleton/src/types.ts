export interface SkeletonProps {
  /** What is loading, read by assistive technology ("Loading your meals"). The shapes are decoration. */
  label: string;
  /** How many placeholder lines to draw. */
  lines?: number | undefined;
}
