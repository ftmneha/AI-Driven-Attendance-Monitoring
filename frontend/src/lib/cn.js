// Minimal class joiner used by the Skiper UI and Watermelon UI ports in place of clsx + tailwind-merge.
export const cn = (...classes) => classes.filter(Boolean).join(' ');
