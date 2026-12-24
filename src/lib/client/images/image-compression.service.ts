export const compressImage = async (file: File) => {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return file;
  const { default: compress } = await import("browser-image-compression");
  const image = await compress(file, {
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: 0.85,
  });
  return new File([image], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
    type: "image/webp",
  });
};
