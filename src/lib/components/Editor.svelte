<script lang="ts">
  import { ArrowLeftIcon, SaveIcon } from "@lucide/svelte";
  import { editorOpened } from "../state.svelte";
  import type { NodeJsFs } from "../types.ts";
  import { onMount } from "svelte";

  let { fs }: { fs: NodeJsFs } = $props();
  let text = $state("");
  let saving = $state(false);

  onMount(async () => {
    text = await fs.promises.readFile(editorOpened.path!, { encoding: "utf8" });
  });

  async function save() {
    saving = true;
    try {
      await fs.promises.writeFile(editorOpened.path!, text);
    } catch (err) {
      console.log(err);
    } finally {
      saving = false;
    }
  }

  function close() {
    editorOpened.path = null;
  }
</script>

<div class="container">
  <section role="toolbar">
    <button onclick={close} title="Close" aria-label="Close">
      <ArrowLeftIcon />
    </button>
    <button disabled={saving} onclick={save}>
      <SaveIcon />
      {#if saving}
        Saving...
      {:else}
        Save
      {/if}
    </button>
  </section>
  <textarea aria-label="File contents" bind:value={text}></textarea>
</div>

<style>
  textarea {
    flex: 1;
    resize: none;
    font-family: "Courier New", Courier, monospace;
    padding: 10px;
  }

  button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .container {
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: 5px;
  }
</style>
