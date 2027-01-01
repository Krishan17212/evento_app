"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useUploadThing } from "@/lib/uploadthing";
import { cn } from "@/lib/utils";

type Props = { value: string; onChange: (url: string) => void; invalid?: boolean };

const ImageDrop = ({ value, onChange, invalid }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState("");

  const { startUpload, isUploading } = useUploadThing("eventImage", {
    onClientUploadComplete: (res) => {
      if (res?.[0]) onChange(res[0].ufsUrl);
      setPreview("");
    },
    onUploadError: (error) => {
      toast.error(error.message || "Upload failed");
      setPreview("");
    },
  });

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Pick an image file");
    if (file.size > 4 * 1024 * 1024) return void toast.error("Keep the image under 4 MB");
    setPreview(URL.createObjectURL(file));
    startUpload([file]);
  };

  const shown = preview || value;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFile(e.dataTransfer.files[0]);
      }}
      className={cn(
        "relative grid aspect-[16/7] place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-secondary transition-colors",
        dragging ? "border-primary bg-primary/8" : invalid ? "border-destructive" : "border-input"
      )}
    >
      {shown ? (
        <>
          <Image src={shown} alt="Cover preview" fill sizes="720px" className="object-cover" unoptimized={!!preview} />
          {isUploading && (
            <div role="status" className="absolute inset-0 grid place-items-center bg-black/45 text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><Loader2 aria-hidden="true" className="size-4 animate-spin" /> Uploading…</span>
            </div>
          )}
          {!isUploading && (
            <div className="absolute right-3 bottom-3 flex gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()}>Change</button>
              <button type="button" className="icon-btn icon-btn-sm" aria-label="Remove image" onClick={() => onChange("")}>
                <X className="size-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()} className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary">
            <ImagePlus className="size-6" />
          </span>
          <b className="text-[15px]">Drop a cover image or click to upload</b>
          <span className="text-[13px] text-muted-foreground">PNG or JPG up to 4 MB. 16:9 looks best. Skip it to use a poster in your category colours.</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
    </div>
  );
};

export default ImageDrop;
