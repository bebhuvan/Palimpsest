<script lang="ts">
import { formatModelDisplayName } from "@palimpsest/schema";
import Icon from "./Icon.svelte";

interface Props {
  /** "may" when the text might be model-drafted but this view cannot tell for certain. */
  certainty?: "is" | "may";
  model?: string | undefined;
  promptVersion?: string | undefined;
}

const { certainty = "is", model, promptVersion }: Props = $props();
const actor = $derived.by(() => {
  if (!model) return "a language model";
  const name = formatModelDisplayName(model);
  return promptVersion ? `${name} (${promptVersion})` : name;
});
</script>

<p class="model-note">
  <Icon name="quill" size={14} />
  <em>
    {certainty === "is"
      ? `Drafted by ${actor} from the cited sources.`
      : `This note may be drafted by ${actor} from the dossier's cited sources.`}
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
    font-size: var(--fs-small);
    font-weight: 400;
  }
</style>
