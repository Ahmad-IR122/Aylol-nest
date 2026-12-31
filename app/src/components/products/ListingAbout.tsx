/** Short, crawlable introduction shown below the first page of a listing. */
export function ListingAbout({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  return (
    <section className="mt-16 max-w-3xl border-t border-[#E8DED4] pt-10 dark:border-[#3B342D]">
      <h2 className="text-xl font-semibold md:text-2xl">{title}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-4 leading-8 text-[#6B5D4F] dark:text-[#C9B8A4]">
          {paragraph}
        </p>
      ))}
    </section>
  );
}
