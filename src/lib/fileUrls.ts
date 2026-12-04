/** Releases the object URLs a rendered file holds, so the blobs can be collected. */
export function revokeFileUrls(file: { previewUrl: string; pages?: string[] }): void {
  URL.revokeObjectURL(file.previewUrl)
  file.pages?.forEach((url) => URL.revokeObjectURL(url))
}
