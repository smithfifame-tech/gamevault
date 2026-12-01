/** Rendu sûr d'un texte légal saisi dans l'administration (## titres, - listes, paragraphes). Aucun HTML interprété. */
export function LegalText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose-legal">
      {blocks.map((b, i) => {
        if (b.startsWith('## ')) return <h2 key={i}>{b.slice(3)}</h2>;
        const lines = b.split('\n');
        if (lines.every((l) => l.startsWith('- '))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        if (lines[0].startsWith('## ')) return <div key={i}><h2>{lines[0].slice(3)}</h2><p>{lines.slice(1).join(' ')}</p></div>;
        return <p key={i}>{lines.join(' ')}</p>;
      })}
    </div>
  );
}
