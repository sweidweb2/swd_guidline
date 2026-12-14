/** Title + item count for the nested media pages. */
export function MediaPageHeader({
  title,
  count,
  noun,
}: {
  title: string;
  count: number;
  /** [singular, plural] */
  noun: [string, string];
}) {
  return (
    <header className="mt-2 mb-6 sm:mb-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground tabular-nums sm:text-base">
        {count} {count === 1 ? noun[0] : noun[1]}
      </p>
    </header>
  );
}
