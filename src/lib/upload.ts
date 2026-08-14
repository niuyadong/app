export interface UploadResult {
  id: number;
  url: string;
  filename: string;
}

export async function uploadImage(
  file: File,
  group: string,
  alt = ""
): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  form.append("group", group);
  form.append("alt", alt);
  const res = await fetch("/api/upload", {
    method: "POST",
    body: form,
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `上传失败（${res.status}）`);
  }
  return data as UploadResult;
}
