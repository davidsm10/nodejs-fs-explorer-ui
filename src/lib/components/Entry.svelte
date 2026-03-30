<script lang="ts">
  import {
    DownloadIcon,
    FileIcon,
    FileSymlink,
    FolderIcon,
    EllipsisVerticalIcon,
    TrashIcon,
  } from "@lucide/svelte";
  import { dirPath, editorOpened } from "../state.svelte";
  import type { NodeJsFs } from "../types.ts";
  import type { Dirent } from "fs";
  import { resolve } from "path-unified/posix";
  import { createFloatingActions } from "svelte-floating-ui";
  import { offset, shift } from "svelte-floating-ui/dom";
  import { tick } from "svelte";

  let {
    fs,
    entry,
    loadDirData,
  }: { fs: NodeJsFs; entry: Dirent; loadDirData: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let path = resolve(dirPath.path!, entry.name);

  // svelte-ignore non_reactive_update
  let actionsDiv: HTMLDivElement;
  let showActions = $state(false);
  const [actionsFloatingRef, actionsFloatingContent] = createFloatingActions({
    strategy: "absolute",
    placement: "left-start",
    middleware: [offset(6), shift()],
  });
  async function openActions() {
    showActions = true;
    await tick();
    actionsDiv.focus();
  }
  function onActionsFocusout(
    event: FocusEvent & {
      currentTarget: EventTarget & HTMLDivElement;
    },
  ) {
    if (
      !event.relatedTarget ||
      !event.currentTarget.contains(event.relatedTarget as HTMLElement)
    ) {
      showActions = false;
    }
  }

  let deleteDialog: HTMLDialogElement;

  function onclick() {
    if (entry.isDirectory()) {
      dirPath.path = path;
    }
    if (entry.isFile()) {
      editorOpened.path = path;
    }
  }

  async function download() {
    const file = new Blob([await fs.promises.readFile(path)]);

    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = entry.name;

    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      URL.revokeObjectURL(link.href);
      document.body.removeChild(link);
    }, 1000);
  }

  async function remove() {
    try {
      if (entry.isFile()) {
        await fs.promises.unlink(path);
      } else if (entry.isDirectory()) {
        await fs.promises.rm(path, { recursive: true });
      }
    } catch (err) {
      console.log(err);
    }
    loadDirData();
    deleteDialog.close();
  }
</script>

{#if showActions}
  <div
    class="actions"
    bind:this={actionsDiv}
    use:actionsFloatingContent
    tabindex="-1"
    onfocusout={onActionsFocusout}
  >
    <div class="container">
      <div class="buttons">
        {#if entry.isFile()}
          <button onclick={download}>
            <DownloadIcon />
            Download
          </button>
        {/if}
        <button
          onclick={() => {
            showActions = false;
            deleteDialog.showModal();
          }}
        >
          <TrashIcon />
          Delete
        </button>
      </div>
    </div>
  </div>
{/if}

<dialog class="delete-dialog" bind:this={deleteDialog}>
  <div>
    Are you sure you want to delete "{entry.name}" ?
  </div>
  <br />
  <div style="display: flex; justify-content: space-between;">
    <button onclick={() => deleteDialog.close()}>Cancel</button>
    <button onclick={remove}>Delete</button>
  </div>
</dialog>

<div class="container">
  <button {onclick}>
    {#if entry.isDirectory()}
      <FolderIcon aria-label="Directory" />
    {:else if entry.isFile()}
      <FileIcon aria-label="File" />
    {:else if entry.isSymbolicLink()}
      <FileSymlink aria-label="Symlink" />
    {/if}
    {entry.name}
  </button>
  {#if entry.isFile() || entry.isDirectory()}
    <button aria-label="More" onclick={openActions} use:actionsFloatingRef>
      <EllipsisVerticalIcon />
    </button>
  {/if}
</div>

<style>
  .container {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 5px;
  }
  button {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    height: 30px;
  }
  dialog {
    min-width: 300px;
    min-height: 300px;
    max-width: 500px;
    padding: 5px;
    border: 2px solid;
    border-radius: 5px;
  }
  .actions .container,
  .actions .buttons {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .actions .buttons button {
    width: 100%;
  }

  .delete-dialog button {
    width: 40%;
    text-align: center;
    display: inline-block;
  }
</style>
