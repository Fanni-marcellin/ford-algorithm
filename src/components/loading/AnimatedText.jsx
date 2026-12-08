/** Texte qui apparaît mot par mot (léger flou + glissement), comme une diapositive animée. */
export default function AnimatedText({ text, delayMs = 0, stepMs = 55, className = '' }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden className="mr-[0.28em] inline-block animate-word-in" style={{ animationDelay: `${delayMs + i * stepMs}ms` }}>{w}</span>
      ))}
    </span>
  );
}
