<svelte:head>
  <title>Not Found — Atlas of When</title>
</svelte:head>

<main class="not-found">
  <h1 class="serif">404 — Uncharted Territory</h1>
  <p>This coordinate or dossier path does not exist in the current build.</p>
  <a href="/" class="back-btn">Return to the 3D Globe →</a>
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
  .back-btn {
    padding: 8px 14px;
    border-radius: 7px;
    background: var(--ink);
    color: #ffffff;
    font-weight: 600;
  }
</style>
