export default function Home() {
  return (
    <main style={{ fontFamily: 'system-ui', padding: '4rem', maxWidth: 640, margin: '0 auto' }}>
      <h1>ArtJournal</h1>
      <p>
        The API backend for the ArtJournal mobile app. This Next.js app also reserves the
        surface for a future web client, sharing logic from <code>@artjournal/shared</code>.
      </p>
      <p>API: <code>/api/entries</code>, <code>/api/analyze</code>, <code>/api/wallpapers</code>.</p>
    </main>
  );
}
