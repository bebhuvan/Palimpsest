<script lang="ts">
import Icon from "./Icon.svelte";

interface Props {
  /** "may" when the text might be model-drafted but this view cannot tell for certain. */
  certainty?: "is" | "may";
}

const { certainty = "is" }: Props = $props();
</script>

<p class="model-note">
  <Icon name="quill" size={14} />
  <em>
    {certainty === "is"
      ? "Drafted by a language model from the cited sources."
      : "This note may be drafted by a language model from the dossier's cited sources."}
  </em>
</p>

<style>
  .model-note {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 18px;
    color: var(--muted);
  }
  em {
    font-family: var(--serif);
    font-size: 14px;
    font-weight: 400;
  }
</style>
