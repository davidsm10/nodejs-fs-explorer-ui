<script lang="ts">
  import Entry from "./Entry.svelte";
  import { onMount } from "svelte";
  import { addFiles } from "../lib.ts";
  import { dirPath } from "../state.svelte";
  import type { NodeJsFs } from "../types.ts";
  import type { Dirent } from "fs";
  import { dirname, join } from "path-unified/posix";

  let {
    fs,
    dirData,
    loadDirData,
  }: { fs: NodeJsFs; dirData: Dirent[]; loadDirData: () => void } = $props();

  let dropZone: HTMLElement;
  onMount(() => {
    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
      dropZone.addEventListener(eventName, preventDefault, false);
    });

    function preventDefault(e: Event) {
      e.preventDefault();
      e.stopPropagation();
    }

    dropZone.addEventListener("drop", onDrop);
  });

  async function onDrop(e: DragEvent) {
    if (!e.dataTransfer) return;
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    let dir = dirPath.path!;
    if (!dir.endsWith("/")) dir += "/";
    try {
      await addFiles(fs, dir, files);
    } catch (err) {
      console.log(err);
    }

    const items = e.dataTransfer.items;
    for (const item of items) {
      const entry = item.webkitGetAsEntry();
      if (!entry || !(entry instanceof FileSystemDirectoryEntry)) continue;
      const dirContent = await readFileSystemDir(entry);
      for (const fileEntry of dirContent) {
        const path = join(dir, fileEntry.fullPath);
        const file = await readFileSystemFile(fileEntry);
        const uint8arr = new Uint8Array(await file.arrayBuffer());
        try {
          await fs.promises.mkdir(dirname(path), { recursive: true });
          await fs.promises.writeFile(path, uint8arr);
        } catch (err) {
          console.log(err);
        }
      }
    }

    loadDirData();
  }

  async function readFileSystemDir(
    dirEntry: FileSystemDirectoryEntry,
  ): Promise<FileSystemFileEntry[]> {
    const dirReader = dirEntry.createReader();
    const entries = [];

    while (true) {
      const results = await new Promise<Array<FileSystemEntry>>(
        (resolve, reject) => {
          dirReader.readEntries(resolve, reject);
        },
      );

      if (!results.length) {
        break;
      }

      for (const entry of results) {
        if (entry instanceof FileSystemDirectoryEntry) {
          const dirContent = await readFileSystemDir(entry);
          for (const entry of dirContent) {
            entries.push(entry);
          }
        } else if (entry instanceof FileSystemFileEntry) {
          entries.push(entry);
        }
      }
    }

    return entries;
  }

  async function readFileSystemFile(fileEntry: FileSystemFileEntry) {
    return new Promise<File>((resolve, reject) => {
      fileEntry.file(resolve, reject);
    });
  }
</script>

<section
  class="folder-content"
  aria-label="Folder content"
  bind:this={dropZone}
>
  {#if dirData.length > 0}
    {#each dirData as entry (entry.name)}
      <Entry {fs} {entry} {loadDirData} />
    {/each}
  {:else}
    <div class="empty-info">
      <div>This folder is empty</div>
    </div>
  {/if}
</section>

<style>
  .folder-content {
    height: 100%;
    display: flex;
    flex-direction: column;
    row-gap: 5px;
  }
  .empty-info {
    height: 100%;
    color: gray;
    display: flex;
    justify-content: center;
    align-items: center;
  }
</style>
