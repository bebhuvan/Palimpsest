<script lang="ts">
import AstrolabeMark from "./AstrolabeMark.svelte";
</script>

<!-- The colophon: it closes every page the way the header opens it, under the same double rule. -->
<footer class="site-footer">
  <div class="inner">
    <div class="imprint">
      <a href="/" class="brand" aria-label="Atlas of When, home">
        <span class="mark"><AstrolabeMark /></span>
        <span class="wordmark">Atlas<em>of</em>When</span>
      </a>
      <p class="motto">The world's history is braided together. Every claim here carries its source.</p>
    </div>
    <nav class="columns" aria-label="Footer">
      <div>
        <h2 class="gz-label">Read</h2>
        <a href="/explore">Explore everything</a>
        <a href="/explore#trails">Everyday origin trails</a>
        <a href="/explore#dossiers">Dossiers by region</a>
      </div>
      <div>
        <h2 class="gz-label">The atlas</h2>
        <a href="/about">How it is made</a>
        <a href="/about#sources">Sources and licences</a>
      </div>
      <div>
        <h2 class="gz-label">Open data</h2>
        <a href="/api/v1/manifest.json">Everything as static JSON</a>
      </div>
    </nav>
  </div>
</footer>

<style>
  .site-footer {
    margin-top: 40px;
    border-top: 4px double var(--ink);
  }
  .inner {
    max-width: 1240px;
    margin: 0 auto;
    padding: 44px 32px 56px;
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.4fr);
    gap: 40px 64px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    color: var(--ink);
  }
  .mark {
    display: block;
    width: 30px;
    height: 30px;
  }
  .wordmark {
    font-family: var(--serif);
    font-size: 15px;
    font-weight: 500;
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .wordmark em {
    margin: 0 0.3em 0 0.1em;
    font-size: 1.3em;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    color: var(--rubric);
  }
  .motto {
    max-width: 28em;
    margin: 18px 0 0;
    font-family: var(--serif);
    font-style: italic;
    font-size: 17px;
    line-height: 1.5;
    color: var(--ink-2);
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px;
  }
  .columns div {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--line-strong);
  }
  .columns h2 {
    margin: 0 0 4px;
    color: var(--ink);
  }
  .columns a {
    font-family: var(--serif);
    font-size: 17px;
    color: var(--ink-2);
    transition: color 180ms ease;
  }
  .columns a:hover {
    color: var(--rubric);
  }
  @media (max-width: 900px) {
    .inner {
      grid-template-columns: 1fr;
      padding: 32px 20px 44px;
    }
    .columns {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
