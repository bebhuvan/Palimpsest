<svelte:head>
  <title>Not Found — Atlas of When</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="not-found">
  <h1 class="serif">404 — Uncharted Territory</h1>
  <p>This coordinate or dossier path does not exist in the current build.</p>
  <div class="links">
    <a href="/" class="back-btn">Return to the 3D Globe →</a>
    <a href="/explore" class="dir-btn">Browse Directory</a>
  </div>
</main>

<style>
  .not-found {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    text-align: center;
    padding: 24px;
  }
  .links {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .back-btn,
  .dir-btn {
    padding: 8px 14px;
    border-radius: 7px;
    font-weight: 600;
  }
  .back-btn {
    background: var(--ink);
    color: #ffffff;
  }
  .dir-btn {
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--ink);
  }
</style>
