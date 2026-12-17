import credits from "../../data/photo-credits.json";

/** Most of the free photos are only free if we say who took them. */
export function CreditsPage() {
  return (
    <>
      <h1>Photo credits</h1>
      <p>These photos were cropped or resized. They show the kind of item, not always our exact one.</p>
      <ul className="credits">
        {credits.map((credit) => (
          <li key={credit.id}>
            <a href={credit.source}>{credit.id.replaceAll("-", " ")}</a>: {credit.author}, {credit.license}
          </li>
        ))}
      </ul>
    </>
  );
}
