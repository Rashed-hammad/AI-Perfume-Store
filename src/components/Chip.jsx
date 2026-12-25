export default function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition ${
        active
          ? 'border-gold bg-gold text-on-gold shadow-soft'
          : 'border-line bg-surface text-ink hover:border-gold hover:text-gold'
      }`}
    >
      {children}
    </button>
  );
}
