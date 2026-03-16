<script lang="ts">
  import Toolbar from "./Toolbar.svelte";
  import FolderContent from "./FolderContent.svelte";
  import Editor from "./Editor.svelte";
  import { dirPath, editorOpened } from "../state.svelte.ts";
  import type { NodeJsFs } from "../types.ts";
  import type { Dirent } from "fs";

  let {
    fs,
    options = {},
  }: { fs: NodeJsFs; options?: { initialDir?: string } } = $props();
  // svelte-ignore state_referenced_locally
  let initialDir = options.initialDir || "/";
  dirPath.path = initialDir;
  let dirDataPromise: Promise<Dirent[]> | undefined = $state.raw();

  function loadDirData() {
    dirDataPromise = fs.promises.readdir(dirPath.path!, {
      withFileTypes: true,
    });
  }

  $effect(() => {
    loadDirData();
  });
</script>

<div class="container">
  {#if editorOpened.path !== null}
    <Editor {fs} />
  {:else}
    <Toolbar {fs} {loadDirData} />
    {#if dirDataPromise}
      {#await dirDataPromise then dirData}
        <FolderContent {fs} {dirData} {loadDirData} />
      {/await}
    {/if}
  {/if}
</div>

<style>
  .container {
    padding: 5px;
    height: calc(100% - 10px);
  }
</style>
