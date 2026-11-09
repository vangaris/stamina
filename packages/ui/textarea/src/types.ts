export interface TextAreaProps {
  /** Visible label; it is the accessible name. */
  label: string;
  /** Helper text under the box. Part of the accessible description. */
  hint?: string | undefined;
  /** The longest text, in characters. Unlimited when left out. */
  maxlength?: number | undefined;
  /** Visible lines of the box. */
  rows?: number;
  disabled?: boolean;
}
