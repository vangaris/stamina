export interface CarouselProps {
  /** How many slides there are; the `slide` slot is rendered once per index. */
  count: number;
  /** Accessible name of the whole carousel. */
  label: string;
  /** Accessible name of the previous button. */
  previousLabel: string;
  /** Accessible name of the next button. */
  nextLabel: string;
  /** Accessible name of one slide and of its dot: "1 of 4". */
  slideLabel: (index: number, total: number) => string;
}
