'use client';

// Replaces the root layout when it fails, so it cannot rely on app styles.
export default function GlobalError({ retry }: { retry: () => void }): React.JSX.Element {
  return (
    <html lang="en">
      <body
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          margin: 0,
          fontFamily: 'system-ui, sans-serif',
          background: '#0b0a0c',
          color: '#faf9f7',
          textAlign: 'center',
        }}
      >
        <div>
          <h1>Something went wrong</h1>
          <p>Aureon could not load. Please try again.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              border: 0,
              borderRadius: 999,
              padding: '12px 24px',
              background: '#f59e0b',
              color: '#0b0a0c',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
