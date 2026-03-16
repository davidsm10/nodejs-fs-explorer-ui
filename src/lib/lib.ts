import type { NodeJsFs } from "./types.ts";

async function addFile(fs: NodeJsFs, dir: string, file: File) {
  const path = dir + file.name;
  const uint8arr = new Uint8Array(await file.arrayBuffer());
  await fs.promises.writeFile(path, uint8arr);
}

export async function addFiles(fs: NodeJsFs, dir: string, files: File[]) {
  await Promise.all(
    files.map(async (file) => {
      await addFile(fs, dir, file);
    }),
  );
}
