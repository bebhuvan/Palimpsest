<!-- A hand-ruled division: two hairlines and a small engraved lozenge in rubric red. -->
<div class="ornament" aria-hidden="true">
  <svg width="34" height="12" viewBox="0 0 34 12">
    <path d="M17 1.5 21.5 6 17 10.5 12.5 6z" fill="none" stroke="currentColor" stroke-width="1" />
    <circle cx="17" cy="6" r="1.4" fill="currentColor" />
    <circle cx="6" cy="6" r="1" fill="currentColor" />
    <circle cx="28" cy="6" r="1" fill="currentColor" />
  </svg>
</div>

<style>
  .ornament {
    display: flex;
    align-items: center;
    gap: 14px;
    color: var(--rubric-ink);
  }
  .ornament::before,
  .ornament::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--line-strong);
  }
</style>
